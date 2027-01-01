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

        public bool IsRevealInProgress => _revealScheduled || _isRevealing;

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
            return Math.Max(20.0, winH - 2.0 * WidgetLayoutPolicy.PillOuterMarginDip);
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

        public void UpdateDisplay(
            string valueStr,
            string unitStr,
            string deltaStr,
            string trendArrow,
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
            bool useFullTaskbarHeight = false,
            WidgetMainFontSize mainFontSize = WidgetMainFontSize.Standard,
            WidgetSecondaryFontSize secondaryFontSize = WidgetSecondaryFontSize.Standard,
            double fullTaskbarHeightDip = 0.0,
            bool highlightValueDuringTimedSnooze = false)
        {
            RefreshTranslations();
            bool darkTheme = theme != ResolvedThemeKind.Light;
            bool isOled = theme == ResolvedThemeKind.Oled;
            bool isFrameless = frameMode == WidgetFrameMode.Frameless;
            bool elementsOnlyAlarm = isFrameless && framelessAlarmStyle == FramelessAlarmStyle.ElementsOnly;
            bool transparentFrame = isOled || isFrameless;

            bool compact = widgetSize == WidgetSizeMode.Compact;
            double targetHeight = useFullTaskbarHeight && fullTaskbarHeightDip > 0.0
                ? fullTaskbarHeightDip
                : (compact ? 38.0 : 44.0);
            if (Math.Abs(Height - targetHeight) >= 0.5)
                Height = targetHeight;

            double borderPx = borderWidth == WidgetBorderWidthMode.Standard ? 1.5 : 1.0;
            if (Math.Abs(PillBorder.BorderThickness.Left - borderPx) >= 0.05)
                PillBorder.BorderThickness = new Thickness(borderPx);

            double visibleHeightDip = Math.Max(20.0, targetHeight - 2.0 * WidgetLayoutPolicy.PillOuterMarginDip);
            double innerHeightDip = Math.Max(15.0, visibleHeightDip - 2.0 * borderPx - 1.0);

            double mainFontDip = WidgetLayoutPolicy.ResolveMainFontSizeDip((int)mainFontSize, compact);
            mainFontDip = Math.Min(mainFontDip, Math.Max(10.0, innerHeightDip - 1.0));
            double mainLineDip = Math.Min(mainFontDip + 2.5, innerHeightDip);

            double secFontDip = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip((int)secondaryFontSize, compact);
            double secClampedDip = Math.Min(secFontDip, Math.Max(7.5, innerHeightDip - 1.0));
            double secLineDip = Math.Min(secClampedDip + 2.0, innerHeightDip);

            double profileFontDip = Math.Min(secFontDip + (compact ? 0.0 : 0.5), Math.Max(7.5, innerHeightDip - 1.0));
            double profileLineDip = Math.Min(profileFontDip + 2.0, innerHeightDip);

            double dotSize = Math.Clamp((compact ? 6.5 : 8.0) + ((int)mainFontSize - 1) * 0.5, 6.0, 11.0);

            PillBorder.CornerRadius = new CornerRadius(compact ? 7 : 8);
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
            TrendText.FontSize = mainFontDip;
            TrendText.LineHeight = mainLineDip;
            TrendText.Margin = new Thickness(compact ? 3.5 : 5, -0.5, 0, 0);
            AgeText.FontSize = secClampedDip;
            AgeText.LineHeight = secLineDip;
            AgeText.Margin = compact ? new Thickness(4, 0.5, 0, 0) : new Thickness(5, 1, 0, 0);

            bool showDeltaEffective = showDelta && !isStale && !string.IsNullOrEmpty(deltaStr);

            ValueText.Text = valueStr;
            UnitText.Text = unitStr;
            DeltaText.Text = deltaStr;

            if (showUnit && showDeltaEffective)
            {
                // Case A: 2-row stack (top = delta, bottom = unit) with hard ceiling based on inner pill height
                var dualCap = WidgetLayoutPolicy.ComputeDualRowFontCap(
                    innerHeightDip,
                    secFontDip,
                    secFontDip + 0.5,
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

            TrendText.Text = trendArrow;
            AgeText.Text = compactAge;
            AgeText.Visibility = showAge ? Visibility.Visible : Visibility.Collapsed;
            MenuAckAlarm.IsEnabled = hasUnackAlarm;

            Brush statusBrush = ResolveCachedStatusBrush(statusColor, isOled);
            Brush baseValueFg = isOled ? OledValueFg : (darkTheme ? DarkValueFg : LightValueFg);
            Brush baseMutedFg = isOled ? OledMutedFg : (darkTheme ? DarkMutedFg : LightMutedFg);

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
                    TrendText.Foreground = statusBrush;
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
                TrendText.Foreground = invFg;
                AgeText.Foreground = invMuted;
                return;
            }

            if (isStale)
            {
                Brush staleGray = isOled ? OledStaleGray : (darkTheme ? StaleDarkGray : StaleLightGray);
                PillBorder.Background = transparentFrame ? OledHitTestBg : (darkTheme ? DarkPillBg : LightPillBg);
                PillBorder.BorderBrush = transparentFrame ? TransparentBrush : (darkTheme ? DarkPillBorder : LightPillBorder);
                StatusDot.Fill = staleGray;
                ProfileNameText.Foreground = staleGray;
                ValueText.Foreground = staleGray;
                DeltaText.Foreground = staleGray;
                UnitText.Foreground = staleGray;
                TrendText.Foreground = staleGray;
                AgeText.Foreground = staleGray;
                return;
            }

            if (isPredictiveAlarm && !hasUnackAlarm)
            {
                if (elementsOnlyAlarm)
                {
                    Brush predAccent = isOled
                        ? OledPredictiveAccent
                        : (darkTheme ? PredictiveElementDarkAccent : PredictiveElementLightAccent);
                    PillBorder.Background = OledHitTestBg;
                    PillBorder.BorderBrush = TransparentBrush;
                    StatusDot.Fill = predAccent;
                    ProfileNameText.Foreground = baseMutedFg;
                    ValueText.Foreground = predAccent;
                    DeltaText.Foreground = baseMutedFg;
                    UnitText.Foreground = baseMutedFg;
                    TrendText.Foreground = predAccent;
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
                    TrendText.Foreground = OledPredictiveAccent;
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
                    TrendText.Foreground = PredictiveValueFg;
                    AgeText.Foreground = PredictiveMutedFg;
                }
                return;
            }

            StatusDot.Fill = statusBrush;
            TrendText.Foreground = statusBrush;

            if (transparentFrame)
            {
                bool highlightValue = elementsOnlyAlarm && highlightValueDuringTimedSnooze;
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
