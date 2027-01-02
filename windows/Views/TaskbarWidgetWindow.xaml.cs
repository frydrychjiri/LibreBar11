using System;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;
using LibreBar11.Core;
using LibreBar11.Models;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class TaskbarWidgetWindow : Window
    {
        private static readonly Brush DarkPillBg = Freeze(Color.FromRgb(28, 33, 40));
        private static readonly Brush DarkPillBorder = Freeze(Color.FromRgb(63, 73, 90));
        private static readonly Brush DarkValueFg = Freeze(Color.FromRgb(248, 250, 252));
        private static readonly Brush DarkMutedFg = Freeze(Color.FromRgb(148, 163, 184));

        private static readonly Brush LightPillBg = Freeze(Color.FromRgb(255, 255, 255));
        private static readonly Brush LightPillBorder = Freeze(Color.FromRgb(186, 198, 214));
        private static readonly Brush LightValueFg = Freeze(Color.FromRgb(15, 23, 42));
        private static readonly Brush LightMutedFg = Freeze(Color.FromRgb(100, 116, 139));

        private static readonly Brush OledValueFg = Freeze(Color.FromRgb(212, 212, 212));
        private static readonly Brush OledMutedFg = Freeze(Color.FromRgb(133, 133, 133));
        private static readonly Brush OledStaleGray = Freeze(Color.FromRgb(82, 82, 82));
        private static readonly Brush OledGreenAccent = Freeze(Color.FromRgb(59, 165, 92));
        private static readonly Brush OledAmberAccent = Freeze(Color.FromRgb(201, 138, 46));
        private static readonly Brush OledRoseAccent = Freeze(Color.FromRgb(201, 74, 74));
        private static readonly Brush OledPredictiveAccent = Freeze(Color.FromRgb(74, 143, 231));
        private static readonly Brush OledInvertBorder = Freeze(Color.FromRgb(212, 212, 212));
        private static readonly Brush OledInvertDarkText = Freeze(Color.FromRgb(0, 0, 0));
        // Non-zero alpha (1/255) keeps Win32 layered-window hit-testing active while remaining invisible on OLED displays.
        private static readonly Brush OledHitTestBg = Freeze(Color.FromArgb(1, 0, 0, 0));
        private static readonly Brush TransparentBrush = Freeze(Colors.Transparent);

        private static readonly Brush InvertDarkText = Freeze(Color.FromRgb(15, 23, 42));
        private static readonly Brush InvertMutedText = Freeze(Color.FromRgb(30, 41, 59));
        private static readonly Brush WhiteBrush = Freeze(Colors.White);

        private static readonly Brush GreenAccent = Freeze(Color.FromRgb(16, 185, 129));
        private static readonly Brush AmberAccent = Freeze(Color.FromRgb(245, 158, 11));
        private static readonly Brush RoseAccent = Freeze(Color.FromRgb(244, 63, 94));
        private static readonly Brush NeutralAccent = Freeze(Color.FromRgb(148, 163, 184));

        private static readonly Brush StaleDarkGray = Freeze(Color.FromRgb(148, 163, 184));
        private static readonly Brush StaleLightGray = Freeze(Color.FromRgb(100, 116, 139));
        private static readonly Brush PredictivePillBg = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush PredictivePillBorder = Freeze(Color.FromRgb(71, 130, 181));
        private static readonly Brush PredictiveValueFg = Freeze(Color.FromRgb(248, 250, 252));
        private static readonly Brush PredictiveMutedFg = Freeze(Color.FromRgb(226, 232, 240));
        private static readonly Brush PredictiveElementDarkAccent = Freeze(Color.FromRgb(96, 165, 250));
        private static readonly Brush PredictiveElementLightAccent = Freeze(Color.FromRgb(37, 99, 235));

        public string ProfileId { get; set; } = string.Empty;
        public IntPtr TargetTaskbarHwnd { get; set; }
        public IntPtr TargetMonitorHandle { get; set; }
        public int TargetDisplayNumber { get; set; }
        public string TargetHardwareId { get; set; } = string.Empty;
        public uint TargetMonitorDpi { get; set; } = 96;
        public bool IsSecondaryTaskbar { get; set; }
        public double AnchoredLeftDip { get; set; }
        public double AnchoredTopDip { get; set; }
        public double AnchoredWidthDip { get; set; }
        public double AnchoredHeightDip { get; set; }
        public double AnchoredMonitorScale { get; set; } = 1.0;
        public bool HasAnchoredBounds { get; set; }
        private readonly System.Collections.Generic.List<Action> _pendingRevealActions = new();
        private bool _revealScheduled;
        private bool _isRevealing;
        private bool _dpiReanchorPending;
        private int _lastShiftPhysDx;
        private int _lastShiftPhysDy;
        private double _lastOuterMarginDip = WidgetLayoutPolicy.DefaultOuterMarginDip;
        private double _lastTargetWindowHeightDip = -1;
        private double _lastAppliedScale = -1;

        public bool IsRevealInProgress => _revealScheduled || _isRevealing;
        public bool IsClosed { get; private set; }
        public double CurrentOuterMarginDip => _lastOuterMarginDip;

        public event Action<TaskbarWidgetWindow>? Clicked;
        public event Action<TaskbarWidgetWindow>? OpenSettingsRequested;
        public event Action<TaskbarWidgetWindow>? AcknowledgeAlarmRequested;
        public event Action? RefreshRequested;
        public event Action? ExitRequested;
        public event Action<TaskbarWidgetWindow>? WidgetSizeChanged;
        public event Action<TaskbarWidgetWindow>? ReanchorRequested;

        public TaskbarWidgetWindow()
        {
            InitializeComponent();
            SourceInitialized += (_, _) =>
            {
                Win32TaskbarHelper.ConfigureTaskbarOverlayStyles(this);
            };
            Loaded += (_, _) =>
            {
                Win32TaskbarHelper.ConfigureTaskbarOverlayStyles(this);
                Win32TaskbarHelper.ForceTopMostAboveTaskbar(this);
                RefreshTranslations();
            };
            SizeChanged += (_, e) =>
            {
                if (IsVisible && e.WidthChanged)
                    WidgetSizeChanged?.Invoke(this);
            };
            Deactivated += (_, _) =>
            {
                if (IsVisible)
                    Win32TaskbarHelper.EnsureWidgetAboveTaskbar(this, TargetTaskbarHwnd, allowReshowFallback: false);
            };
            Closed += (_, _) =>
            {
                IsClosed = true;
                _revealScheduled = false;
                _isRevealing = false;
                _dpiReanchorPending = false;
                _pendingRevealActions.Clear();
            };
        }

        protected override void OnDpiChanged(DpiScale oldDpi, DpiScale newDpi)
        {
            base.OnDpiChanged(oldDpi, newDpi);
            uint nextDpi = (uint)Math.Max(96, Math.Round(newDpi.PixelsPerInchX));
            TargetMonitorDpi = nextDpi;
            ApplyPixelShift(_lastShiftPhysDx, _lastShiftPhysDy);
            if (IsVisible && !_dpiReanchorPending)
            {
                _dpiReanchorPending = true;
                Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
                {
                    _dpiReanchorPending = false;
                    if (IsVisible)
                    {
                        UpdateLayout();
                        ApplyPixelShift(_lastShiftPhysDx, _lastShiftPhysDy);
                        ReanchorRequested?.Invoke(this);
                    }
                });
            }
        }

        public double GetVisibleHeightDip()
        {
            double winH = !double.IsNaN(Height) && Height > 0
                ? Height
                : (!double.IsNaN(ActualHeight) && ActualHeight > 0 ? ActualHeight : 44.0);
            return Math.Max(20.0, winH - 2.0 * _lastOuterMarginDip);
        }

        public void ApplyPixelShift(int physDx, int physDy)
        {
            _lastShiftPhysDx = physDx;
            _lastShiftPhysDy = physDy;
            // OLED shift is now applied directly to the window position in Win32TaskbarHelper
            // so the click/hover hit area always matches the visible widget pixel-for-pixel.
            PillShiftTransform.X = 0;
            PillShiftTransform.Y = 0;
            return;
        }
        private void DrainPendingRevealActions()
        {
            if (_pendingRevealActions.Count == 0) return;
            var actions = _pendingRevealActions.ToArray();
            _pendingRevealActions.Clear();
            foreach (var action in actions)
            {
                try { action(); } catch { }
            }
        }

        public void RunWhenRevealed(Action action)
        {
            if (action == null) return;
            if (IsVisible && Opacity >= 0.99 && !_revealScheduled && !_isRevealing)
            {
                Dispatcher.BeginInvoke(DispatcherPriority.Loaded, action);
                return;
            }
            _pendingRevealActions.Add(action);
        }

        public void HidePrepared()
        {
            _revealScheduled = false;
            _isRevealing = false;
            _dpiReanchorPending = false;
            BeginAnimation(OpacityProperty, null);
            Opacity = 0;
            Hide();
            DrainPendingRevealActions();
        }

        public void RevealAfterAnchor()
        {
            if (!IsVisible)
            {
                _revealScheduled = false;
                _isRevealing = false;
                DrainPendingRevealActions();
                return;
            }
            if (Opacity >= 0.99 && !_revealScheduled && !_isRevealing)
            {
                DrainPendingRevealActions();
                return;
            }
            if (_revealScheduled || _isRevealing)
                return;

            _revealScheduled = true;
            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
            {
                _revealScheduled = false;
                if (!IsVisible)
                {
                    _isRevealing = false;
                    DrainPendingRevealActions();
                    return;
                }

                _isRevealing = true;
                try
                {
                    UpdateLayout();
                    ReanchorRequested?.Invoke(this);
                }
                catch
                {
                    // Ignore transient re-anchor failures during reveal
                }

                if (!IsVisible)
                {
                    _isRevealing = false;
                    DrainPendingRevealActions();
                    return;
                }

                if (Opacity >= 0.99)
                {
                    _isRevealing = false;
                    DrainPendingRevealActions();
                    return;
                }

                try
                {
                    var anim = new DoubleAnimation(0.0, 1.0, TimeSpan.FromMilliseconds(110))
                    {
                        EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
                    };
                    anim.Completed += (_, _) =>
                    {
                        _isRevealing = false;
                        BeginAnimation(OpacityProperty, null);
                        if (IsVisible)
                            Opacity = 1.0;
                        DrainPendingRevealActions();
                    };
                    BeginAnimation(OpacityProperty, anim);
                }
                catch
                {
                    _isRevealing = false;
                    BeginAnimation(OpacityProperty, null);
                    if (IsVisible)
                        Opacity = 1.0;
                    DrainPendingRevealActions();
                }
            });
        }

        public void SetWizardTooltip(string? text)
        {
            PillBorder.ToolTip = string.IsNullOrWhiteSpace(text) ? null : text;
        }

        public void RefreshTranslations()
        {
            MenuOpenData.Header = L.T("MenuOpenApp");
            MenuAckAlarm.Header = L.T("MenuSnoozeAlarm");
            MenuSettings.Header = L.T("MenuSettings");
            MenuRefresh.Header = L.T("MenuRefreshNow");
            MenuExit.Header = L.T("MenuExit");
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        private static Brush ResolveCachedStatusBrush(Color c, bool isOled)
        {
            if (isOled)
            {
                if ((c.R == 16 && c.G == 185 && c.B == 129) || (c.R == 59 && c.G == 165 && c.B == 92)) return OledGreenAccent;
                if ((c.R == 245 && c.G == 158 && c.B == 11) || (c.R == 201 && c.G == 138 && c.B == 46)) return OledAmberAccent;
                if ((c.R == 244 && c.G == 63 && c.B == 94) || (c.R == 201 && c.G == 74 && c.B == 74)) return OledRoseAccent;
                if ((c.R == 148 && c.G == 163 && c.B == 184) || (c.R == 82 && c.G == 82 && c.B == 82)) return OledStaleGray;
                return Freeze(c);
            }
            if (c.R == 16 && c.G == 185 && c.B == 129) return GreenAccent;
            if (c.R == 245 && c.G == 158 && c.B == 11) return AmberAccent;
            if (c.R == 244 && c.G == 63 && c.B == 94) return RoseAccent;
            if (c.R == 148 && c.G == 163 && c.B == 184) return NeutralAccent;
            return Freeze(c);
        }

        private static Geometry BuildTrendArrowGeometry(int trendCode, double arrowH, double boxW, double boxH, double strokeDip)
        {
            double cx = boxW / 2.0;
            double cy = boxH / 2.0;
            double halfH = arrowH / 2.0;

            var geo = new StreamGeometry();
            using (var ctx = geo.Open())
            {
                void DrawVerticalArrow(double x, bool down)
                {
                    double yTop = cy - halfH;
                    double yBot = cy + halfH;
                    double headLen = arrowH * 0.34;
                    double headW = arrowH * 0.27;
                    if (down)
                    {
                        ctx.BeginFigure(new Point(x, yTop), false, false);
                        ctx.LineTo(new Point(x, yBot), true, false);
                        ctx.BeginFigure(new Point(x - headW, yBot - headLen), false, false);
                        ctx.LineTo(new Point(x, yBot), true, false);
                        ctx.LineTo(new Point(x + headW, yBot - headLen), true, false);
                    }
                    else
                    {
                        ctx.BeginFigure(new Point(x, yBot), false, false);
                        ctx.LineTo(new Point(x, yTop), true, false);
                        ctx.BeginFigure(new Point(x - headW, yTop + headLen), false, false);
                        ctx.LineTo(new Point(x, yTop), true, false);
                        ctx.LineTo(new Point(x + headW, yTop + headLen), true, false);
                    }
                }

                switch (trendCode)
                {
                    case 0: // ↓↓
                    {
                        double offset = Math.Max(strokeDip * 1.15, arrowH * 0.25);
                        DrawVerticalArrow(cx - offset, down: true);
                        DrawVerticalArrow(cx + offset, down: true);
                        break;
                    }
                    case 1: // ↓
                        DrawVerticalArrow(cx, down: true);
                        break;
                    case 2: // ↘
                    {
                        double diagHalf = arrowH * 0.36;
                        double x0 = cx - diagHalf;
                        double y0 = cy - diagHalf;
                        double x1 = cx + diagHalf;
                        double y1 = cy + diagHalf;
                        double head = arrowH * 0.32;
                        ctx.BeginFigure(new Point(x0, y0), false, false);
                        ctx.LineTo(new Point(x1, y1), true, false);
                        ctx.BeginFigure(new Point(x1 - head, y1), false, false);
                        ctx.LineTo(new Point(x1, y1), true, false);
                        ctx.LineTo(new Point(x1, y1 - head), true, false);
                        break;
                    }
                    case 3: // →
                    {
                        double halfW = arrowH * 0.42;
                        double headLen = arrowH * 0.32;
                        double headH = arrowH * 0.27;
                        ctx.BeginFigure(new Point(cx - halfW, cy), false, false);
                        ctx.LineTo(new Point(cx + halfW, cy), true, false);
                        ctx.BeginFigure(new Point(cx + halfW - headLen, cy - headH), false, false);
                        ctx.LineTo(new Point(cx + halfW, cy), true, false);
                        ctx.LineTo(new Point(cx + halfW - headLen, cy + headH), true, false);
                        break;
                    }
                    case 4: // ↗
                    {
                        double diagHalf = arrowH * 0.36;
                        double x0 = cx - diagHalf;
                        double y0 = cy + diagHalf;
                        double x1 = cx + diagHalf;
                        double y1 = cy - diagHalf;
                        double head = arrowH * 0.32;
                        ctx.BeginFigure(new Point(x0, y0), false, false);
                        ctx.LineTo(new Point(x1, y1), true, false);
                        ctx.BeginFigure(new Point(x1 - head, y1), false, false);
                        ctx.LineTo(new Point(x1, y1), true, false);
                        ctx.LineTo(new Point(x1, y1 + head), true, false);
                        break;
                    }
                    case 5: // ↑
                        DrawVerticalArrow(cx, down: false);
                        break;
                    case 6: // ↑↑
                    {
                        double offset = Math.Max(strokeDip * 1.15, arrowH * 0.25);
                        DrawVerticalArrow(cx - offset, down: false);
                        DrawVerticalArrow(cx + offset, down: false);
                        break;
                    }
                    default: // unknown / no reading dot
                    {
                        double r = Math.Max(strokeDip * 0.7, arrowH * 0.14);
                        var ellipse = new EllipseGeometry(new Point(cx, cy), r, r);
                        ellipse.Freeze();
                        return ellipse;
                    }
                }
            }
            geo.Freeze();
            return geo;
        }

        private void ApplyTrendArrowBrush(Brush brush, bool isDot)
        {
            if (isDot)
            {
                TrendArrowPath.Stroke = null;
                TrendArrowPath.StrokeThickness = 0;
                TrendArrowPath.Fill = brush;
            }
            else
            {
                TrendArrowPath.Fill = null;
                TrendArrowPath.Stroke = brush;
            }
        }

        public void UpdateDisplay(
            string valueStr,
            string unitStr,
            string deltaStr,
            int trendCode,
            string compactAge,
            Color statusColor,
            WidgetSizeMode widgetSize,
            WidgetBorderWidthMode borderWidth,
            bool showUnit,
            bool showDelta,
            bool showAge,
            ResolvedThemeKind theme,
            bool isStale,
            bool alarmFlashInvert,
            bool hasUnackAlarm,
            bool showAlarmBorder,
            bool isPredictiveAlarm = false,
            string profileName = "",
            bool showProfileName = false,
            WidgetFrameMode frameMode = WidgetFrameMode.Classic,
            FramelessAlarmStyle framelessAlarmStyle = FramelessAlarmStyle.BorderAndTint,
            WidgetMainFontSize mainFontSize = WidgetMainFontSize.Standard,
            WidgetSecondaryFontSize secondaryFontSize = WidgetSecondaryFontSize.Standard,
            int taskbarHeightPhys = 0,
            double tbScale = 1.0,
            bool oledPixelShift = true,
            bool highlightValueDuringTimedSnooze = false,
            bool isTaskbarDark = true,
            bool isVisualAlertActive = false)
        {
            RefreshTranslations();
            bool darkTheme = theme != ResolvedThemeKind.Light;
            bool isOled = theme == ResolvedThemeKind.Oled;
            bool isFrameless = frameMode == WidgetFrameMode.Frameless;
            bool elementsOnlyAlarm = isFrameless && framelessAlarmStyle == FramelessAlarmStyle.ElementsOnly;
            bool transparentFrame = isOled || isFrameless;
            bool useDarkSurfaceColors = (isFrameless && !isOled) ? isTaskbarDark : darkTheme;

            // Frameless mode always uses the full taskbar height (Standard spacing/font ceiling) without overwriting saved WidgetSize.
            bool compact = !isFrameless && widgetSize == WidgetSizeMode.Compact;
            double borderPx = elementsOnlyAlarm ? 1.0 : (borderWidth == WidgetBorderWidthMode.Standard ? 1.5 : 1.0);
            if (Math.Abs(PillBorder.BorderThickness.Left - borderPx) >= 0.05)
                PillBorder.BorderThickness = new Thickness(borderPx);

            bool showDeltaEffective = showDelta && !isStale && !string.IsNullOrEmpty(deltaStr);
            bool showDualRow = showUnit && showDeltaEffective;
            double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1)
                ? tbScale
                : (TargetMonitorDpi > 0 ? TargetMonitorDpi / 96.0 : 1.0);
            int effectiveTbHeightPhys = taskbarHeightPhys > 0
                ? taskbarHeightPhys
                : (int)Math.Round(48.0 * safeScale);

            var (visibleHeightDip, _, outerMarginDip) = WidgetLayoutPolicy.ComputeWidgetHeightDip(
                (int)mainFontSize,
                (int)secondaryFontSize,
                compact,
                showDualRow,
                borderPx,
                effectiveTbHeightPhys,
                safeScale,
                oledPixelShift);

            // Snap outer margin and total height to exact physical pixels (AwayFromZero matches WPF)
            // so SetWindowPos and WPF never oscillate by 1 px on fractional DPI displays during 1 s age ticks.
            int outerMarginPhys = (int)Math.Round(outerMarginDip * safeScale, MidpointRounding.AwayFromZero);
            int visiblePhys = (int)Math.Round(visibleHeightDip * safeScale, MidpointRounding.AwayFromZero);
            int targetHeightPhys = visiblePhys + 2 * outerMarginPhys;
            if (targetHeightPhys > effectiveTbHeightPhys)
            {
                int maxOuterPhys = Math.Max(0, (effectiveTbHeightPhys - visiblePhys) / 2);
                outerMarginPhys = Math.Min(outerMarginPhys, maxOuterPhys);
                targetHeightPhys = Math.Min(effectiveTbHeightPhys, visiblePhys + 2 * outerMarginPhys);
            }
            double snappedOuterMarginDip = outerMarginPhys / safeScale;
            double snappedTargetHeightDip = targetHeightPhys / safeScale;
            double marginTolDip = 0.25 / safeScale;

            _lastOuterMarginDip = snappedOuterMarginDip;
            if (Math.Abs(PillBorder.Margin.Top - snappedOuterMarginDip) >= marginTolDip)
                PillBorder.Margin = new Thickness(snappedOuterMarginDip);

            bool targetHeightChanged = Math.Abs(_lastTargetWindowHeightDip - snappedTargetHeightDip) >= marginTolDip
                                    || Math.Abs(_lastAppliedScale - safeScale) >= 0.01;
            if (targetHeightChanged || Math.Abs(Height - snappedTargetHeightDip) >= (0.75 / safeScale))
            {
                _lastTargetWindowHeightDip = snappedTargetHeightDip;
                _lastAppliedScale = safeScale;
                Height = snappedTargetHeightDip;
            }

            double maxVisibleHeightDip = WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(
                effectiveTbHeightPhys,
                safeScale,
                oledPixelShift,
                fallbackVisibleDip: oledPixelShift ? 40.0 : 44.0);
            double snappedVisibleHeightDip = visiblePhys / safeScale;
            double innerHeightDip = Math.Max(15.0, snappedVisibleHeightDip - 2.0 * borderPx - 0.5);

            double mainFontDip = WidgetLayoutPolicy.ResolveMainFontSizeDip((int)mainFontSize, compact, maxVisibleHeightDip, borderPx);
            mainFontDip = Math.Min(mainFontDip, Math.Max(10.0, innerHeightDip - 0.5));
            double mainLineDip = Math.Min(Math.Max(mainFontDip * 1.02, mainFontDip + 0.5), innerHeightDip);

            double secFontDip = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip((int)secondaryFontSize, compact, maxVisibleHeightDip, borderPx);
            double secClampedDip = Math.Min(secFontDip, Math.Max(7.5, innerHeightDip - 0.5));
            double secLineDip = Math.Min(secClampedDip + 1.5, innerHeightDip);

            double profileFontDip = Math.Min(secFontDip, Math.Max(7.5, innerHeightDip - 0.5));
            double profileLineDip = Math.Min(profileFontDip + 1.5, innerHeightDip);

            double dotSize = Math.Clamp((compact ? 6.5 : 8.0) + ((int)mainFontSize - 1) * 1.1, 6.5, 12.5);

            double cornerR = Math.Clamp(Math.Round(snappedVisibleHeightDip * 0.21), 6.0, 9.0);
            PillBorder.CornerRadius = new CornerRadius(cornerR);
            PillBorder.Padding = compact ? new Thickness(8, 0, 8, 0) : new Thickness(10, 0, 10, 0);
            StatusDot.Width = dotSize;
            StatusDot.Height = dotSize;
            StatusDot.Margin = new Thickness(0, 0, compact ? 4 : 6, 0);
            bool displayProfileName = showProfileName && !string.IsNullOrWhiteSpace(profileName);
            ProfileNameText.Text = displayProfileName ? profileName.Trim() : string.Empty;
            ProfileNameText.FontSize = profileFontDip;
            ProfileNameText.LineHeight = profileLineDip;
            ProfileNameText.Visibility = displayProfileName ? Visibility.Visible : Visibility.Collapsed;
            ProfileNameText.Margin = new Thickness(0, 0, compact ? 4 : 5, 0);
            ValueText.FontSize = mainFontDip;
            ValueText.LineHeight = mainLineDip;

            var (arrowH, arrowStroke, arrowBoxW, arrowBoxH) = WidgetLayoutPolicy.ComputeTrendArrowMetrics(mainFontDip, safeScale, trendCode);
            bool isTrendDot = trendCode < 0;
            TrendArrowHost.Width = arrowBoxW;
            TrendArrowHost.Height = arrowBoxH;
            TrendArrowHost.Margin = new Thickness(compact ? 3.0 : 4.5, 0, 0, 0);
            TrendArrowPath.Width = arrowBoxW;
            TrendArrowPath.Height = arrowBoxH;
            TrendArrowPath.StrokeThickness = isTrendDot ? 0 : arrowStroke;
            TrendArrowPath.Data = BuildTrendArrowGeometry(trendCode, arrowH, arrowBoxW, arrowBoxH, arrowStroke);

            AgeText.FontSize = secClampedDip;
            AgeText.LineHeight = secLineDip;
            AgeText.Margin = compact ? new Thickness(4, 0.5, 0, 0) : new Thickness(5, 0.5, 0, 0);

            ValueText.Text = valueStr;
            UnitText.Text = unitStr;
            DeltaText.Text = deltaStr;

            if (showUnit && showDeltaEffective)
            {
                // Case A: 2-row stack (top = delta, bottom = unit) with hard ceiling based on inner height
                double secDualDip = WidgetLayoutPolicy.ResolveDualRowSecondaryFontDip(secFontDip);
                var dualCap = WidgetLayoutPolicy.ComputeDualRowFontCap(
                    innerHeightDip,
                    secDualDip,
                    secDualDip + 0.5,
                    rowGapDip: 0.5);
                UnitDeltaSlot.Visibility = Visibility.Visible;
                UnitDeltaSlot.Margin = compact ? new Thickness(3, 0, 0, 0) : new Thickness(4, 0, 0, 0);
                DeltaText.Visibility = Visibility.Visible;
                DeltaText.FontSize = dualCap.FontSize;
                DeltaText.LineHeight = dualCap.LineHeight;
                DeltaText.VerticalAlignment = VerticalAlignment.Top;
                DeltaText.Margin = new Thickness(0);

                UnitText.Visibility = Visibility.Visible;
                UnitText.FontSize = dualCap.FontSize;
                UnitText.LineHeight = dualCap.LineHeight;
                UnitText.VerticalAlignment = VerticalAlignment.Bottom;
                UnitText.Margin = new Thickness(0, 0.5, 0, 0);
            }
            else if (showDeltaEffective)
            {
                // Case B: delta centered vertically in the unit slot
                UnitDeltaSlot.Visibility = Visibility.Visible;
                UnitDeltaSlot.Margin = compact ? new Thickness(3, 0, 0, 0) : new Thickness(4, 0, 0, 0);
                DeltaText.Visibility = Visibility.Visible;
                DeltaText.FontSize = secClampedDip;
                DeltaText.LineHeight = secLineDip;
                DeltaText.VerticalAlignment = VerticalAlignment.Center;
                DeltaText.Margin = compact ? new Thickness(0, 1, 0, 0) : new Thickness(0, 1.5, 0, 0);
                UnitText.Visibility = Visibility.Collapsed;
            }
            else if (showUnit)
            {
                // Case C: standard unit only, vertically centered
                UnitDeltaSlot.Visibility = Visibility.Visible;
                UnitDeltaSlot.Margin = compact ? new Thickness(3, 0, 0, 0) : new Thickness(4, 0, 0, 0);
                DeltaText.Visibility = Visibility.Collapsed;
                UnitText.Visibility = Visibility.Visible;
                UnitText.FontSize = secClampedDip;
                UnitText.LineHeight = secLineDip;
                UnitText.VerticalAlignment = VerticalAlignment.Center;
                UnitText.Margin = compact ? new Thickness(0, 1, 0, 0) : new Thickness(0, 1.5, 0, 0);
            }
            else
            {
                UnitDeltaSlot.Visibility = Visibility.Collapsed;
                DeltaText.Visibility = Visibility.Collapsed;
                UnitText.Visibility = Visibility.Collapsed;
            }

            AgeText.Text = compactAge;
            AgeText.Visibility = showAge ? Visibility.Visible : Visibility.Collapsed;
            MenuAckAlarm.IsEnabled = hasUnackAlarm;

            Brush statusBrush = ResolveCachedStatusBrush(statusColor, isOled);
            Brush baseValueFg = isOled ? OledValueFg : (useDarkSurfaceColors ? DarkValueFg : LightValueFg);
            Brush baseMutedFg = isOled ? OledMutedFg : (useDarkSurfaceColors ? DarkMutedFg : LightMutedFg);

            if (elementsOnlyAlarm && isVisualAlertActive && !isStale)
            {
                // Variant B: value and trend arrow stay steadily colored while only the dot blinks (solid dot in Solid mode).
                PillBorder.Background = OledHitTestBg;
                PillBorder.BorderBrush = TransparentBrush;
                StatusDot.Fill = alarmFlashInvert ? statusBrush : TransparentBrush;
                ProfileNameText.Foreground = baseMutedFg;
                ValueText.Foreground = statusBrush;
                DeltaText.Foreground = baseMutedFg;
                UnitText.Foreground = baseMutedFg;
                ApplyTrendArrowBrush(statusBrush, isTrendDot);
                AgeText.Foreground = baseMutedFg;
                return;
            }

            if (alarmFlashInvert)
            {
                if (elementsOnlyAlarm)
                {
                    PillBorder.Background = OledHitTestBg;
                    PillBorder.BorderBrush = TransparentBrush;
                    StatusDot.Fill = statusBrush;
                    ProfileNameText.Foreground = baseMutedFg;
                    ValueText.Foreground = statusBrush;
                    DeltaText.Foreground = baseMutedFg;
                    UnitText.Foreground = baseMutedFg;
                    ApplyTrendArrowBrush(statusBrush, isTrendDot);
                    AgeText.Foreground = baseMutedFg;
                    return;
                }
                PillBorder.Background = statusBrush;
                PillBorder.BorderBrush = isOled ? OledInvertBorder : WhiteBrush;
                Brush invFg = isOled ? OledInvertDarkText : InvertDarkText;
                Brush invMuted = isOled ? OledInvertDarkText : InvertMutedText;
                StatusDot.Fill = invFg;
                ProfileNameText.Foreground = invFg;
                ValueText.Foreground = invFg;
                DeltaText.Foreground = invMuted;
                UnitText.Foreground = invMuted;
                ApplyTrendArrowBrush(invFg, isTrendDot);
                AgeText.Foreground = invMuted;
                return;
            }

            if (isStale)
            {
                Brush staleGray = isOled ? OledStaleGray : (useDarkSurfaceColors ? StaleDarkGray : StaleLightGray);
                PillBorder.Background = transparentFrame ? OledHitTestBg : (darkTheme ? DarkPillBg : LightPillBg);
                PillBorder.BorderBrush = transparentFrame ? TransparentBrush : (darkTheme ? DarkPillBorder : LightPillBorder);
                StatusDot.Fill = staleGray;
                ProfileNameText.Foreground = staleGray;
                ValueText.Foreground = staleGray;
                DeltaText.Foreground = staleGray;
                UnitText.Foreground = staleGray;
                ApplyTrendArrowBrush(staleGray, isTrendDot);
                AgeText.Foreground = staleGray;
                return;
            }

            if (isPredictiveAlarm && !hasUnackAlarm)
            {
                if (elementsOnlyAlarm)
                {
                    Brush predAccent = isOled
                        ? OledPredictiveAccent
                        : (useDarkSurfaceColors ? PredictiveElementDarkAccent : PredictiveElementLightAccent);
                    PillBorder.Background = OledHitTestBg;
                    PillBorder.BorderBrush = TransparentBrush;
                    StatusDot.Fill = predAccent;
                    ProfileNameText.Foreground = baseMutedFg;
                    ValueText.Foreground = predAccent;
                    DeltaText.Foreground = baseMutedFg;
                    UnitText.Foreground = baseMutedFg;
                    ApplyTrendArrowBrush(predAccent, isTrendDot);
                    AgeText.Foreground = baseMutedFg;
                }
                else if (isOled)
                {
                    PillBorder.Background = OledHitTestBg;
                    PillBorder.BorderBrush = OledPredictiveAccent;
                    StatusDot.Fill = OledPredictiveAccent;
                    ProfileNameText.Foreground = OledMutedFg;
                    ValueText.Foreground = OledValueFg;
                    DeltaText.Foreground = OledMutedFg;
                    UnitText.Foreground = OledMutedFg;
                    ApplyTrendArrowBrush(OledPredictiveAccent, isTrendDot);
                    AgeText.Foreground = OledMutedFg;
                }
                else
                {
                    PillBorder.Background = PredictivePillBg;
                    PillBorder.BorderBrush = PredictivePillBorder;
                    StatusDot.Fill = PredictiveValueFg;
                    ProfileNameText.Foreground = PredictiveValueFg;
                    ValueText.Foreground = PredictiveValueFg;
                    DeltaText.Foreground = PredictiveMutedFg;
                    UnitText.Foreground = PredictiveMutedFg;
                    ApplyTrendArrowBrush(PredictiveValueFg, isTrendDot);
                    AgeText.Foreground = PredictiveMutedFg;
                }
                return;
            }

            StatusDot.Fill = statusBrush;
            ApplyTrendArrowBrush(statusBrush, isTrendDot);

            if (transparentFrame)
            {
                bool highlightValue = isFrameless && highlightValueDuringTimedSnooze;
                PillBorder.Background = OledHitTestBg;
                PillBorder.BorderBrush = (!elementsOnlyAlarm && showAlarmBorder) ? statusBrush : TransparentBrush;
                ProfileNameText.Foreground = baseMutedFg;
                ValueText.Foreground = highlightValue ? statusBrush : baseValueFg;
                DeltaText.Foreground = baseMutedFg;
                UnitText.Foreground = baseMutedFg;
                AgeText.Foreground = baseMutedFg;
            }
            else if (darkTheme)
            {
                PillBorder.Background = DarkPillBg;
                PillBorder.BorderBrush = showAlarmBorder ? statusBrush : DarkPillBorder;
                ProfileNameText.Foreground = DarkMutedFg;
                ValueText.Foreground = DarkValueFg;
                DeltaText.Foreground = DarkMutedFg;
                UnitText.Foreground = DarkMutedFg;
                AgeText.Foreground = DarkMutedFg;
            }
            else
            {
                PillBorder.Background = LightPillBg;
                PillBorder.BorderBrush = showAlarmBorder ? statusBrush : LightPillBorder;
                ProfileNameText.Foreground = LightMutedFg;
                ValueText.Foreground = LightValueFg;
                DeltaText.Foreground = LightMutedFg;
                UnitText.Foreground = LightMutedFg;
                AgeText.Foreground = LightMutedFg;
            }
        }

        private void OnWidgetClick(object sender, MouseButtonEventArgs e) => Clicked?.Invoke(this);
        private void OnMenuOpenData(object sender, RoutedEventArgs e) => Clicked?.Invoke(this);
        private void OnMenuOpenSettings(object sender, RoutedEventArgs e) => OpenSettingsRequested?.Invoke(this);
        private void OnMenuAckAlarm(object sender, RoutedEventArgs e) => AcknowledgeAlarmRequested?.Invoke(this);
        private void OnMenuRefresh(object sender, RoutedEventArgs e) => RefreshRequested?.Invoke();
        private void OnMenuExit(object sender, RoutedEventArgs e) => ExitRequested?.Invoke();
    }
}
