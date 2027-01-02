using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using LibreBar11.Core;
using LibreBar11.Models;
using LibreBar11.Services;
using PlacementMode = LibreBar11.Models.PlacementMode;

namespace LibreBar11.Views
{
    public sealed class ProfileUiSummary
    {
        public string ProfileId { get; init; } = string.Empty;
        public string AccountId { get; init; } = string.Empty;
        public string DisplayName { get; init; } = string.Empty;
        public string DotColorHex { get; init; } = "#94A3B8";
        public bool HasAlarm { get; init; }
        public bool IsLowAlarm { get; init; }
        public bool HasPredictive { get; init; }
        public bool IsStale { get; init; }
        public string ValueText { get; init; } = "--";
        public string AgeLong { get; init; } = string.Empty;
        public bool IsFetchError { get; init; }
    }

    public partial class FlyoutWindow : Window
    {
        public const string AppVersionLabel = "v1.5.3-beta";
        public const string ActiveAuthorMessageId = "authorinformation01";
        public static string CurrentBaseVersionString => L.NormalizeBaseVersion(AppVersionLabel);

        public static bool ShouldShowWhatsNew(string? lastSeenVersion, string? lastSeenFullVersion = null)
        {
            return L.ShouldShowWhatsNew(lastSeenVersion, lastSeenFullVersion, AppVersionLabel);
        }
        private const int WM_DISPLAYCHANGE = 0x007E;
        private const string ChangelogUrl = "https://github.com/frydrychjiri/LibreBar11/blob/main/CHANGELOG.md";
        private const string WebsiteUrl = "https://github.com/frydrychjiri/LibreBar11";
        private const string ReleasesUrl = "https://github.com/frydrychjiri/LibreBar11/releases";
        private const string CommunityFacebookUrl = "https://www.facebook.com/groups/librebar11";
        private const string ContactEmailAddress = "librebar11@jirifrydrych.cz";
        private const string SupportCzkAccount = "1504293032/3030";
        private const string SupportCzkIbanDisplay = "CZ02 3030 0000 0015 0429 3032";
        private const string SupportCzkIbanCopy = "CZ0230300000001504293032";
        private const string SupportEurAccount = "1504293104/3030";
        private const string SupportEurIbanDisplay = "CZ95 3030 0000 0015 0429 3104";
        private const string SupportEurIbanCopy = "CZ9530300000001504293104";
        private const string SupportRevolutUrl = "http://revolut.me/ji4v5ww";

        private static readonly Brush GreenAccent = Freeze(Color.FromRgb(16, 185, 129));
        private static readonly Brush AmberAccent = Freeze(Color.FromRgb(245, 158, 11));
        private static readonly Brush RoseAccent = Freeze(Color.FromRgb(244, 63, 94));
        private static readonly Brush OledGreenAccent = Freeze(Color.FromRgb(59, 165, 92));   // #3BA55C
        private static readonly Brush OledAmberAccent = Freeze(Color.FromRgb(201, 138, 46));  // #C98A2E
        private static readonly Brush OledRoseAccent = Freeze(Color.FromRgb(201, 74, 74));    // #C94A4A
        private static readonly Brush ActiveAgeBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush StaleDarkBrush = Freeze(Color.FromRgb(148, 163, 184));
        private static readonly Brush StaleLightBrush = Freeze(Color.FromRgb(100, 116, 139));
        private static readonly Brush StaleOledBrush = Freeze(Color.FromRgb(82, 82, 82));     // #525252
        private static readonly Brush ChartGridDarkBrush = Freeze(Color.FromArgb(40, 148, 163, 184));
        private static readonly Brush ChartGridLightBrush = Freeze(Color.FromArgb(46, 100, 116, 139));
        private static readonly Brush ChartGridOledBrush = Freeze(Color.FromRgb(20, 20, 20)); // #141414
        private static readonly Brush ChartAxisDarkBrush = Freeze(Color.FromRgb(148, 163, 184));
        private static readonly Brush ChartAxisLightBrush = Freeze(Color.FromRgb(100, 116, 139));
        private static readonly Brush ChartAxisOledBrush = Freeze(Color.FromRgb(133, 133, 133)); // #858585
        private static readonly Brush ChartLineDarkBrush = Freeze(Color.FromRgb(96, 165, 250));
        private static readonly Brush ChartLineLightBrush = Freeze(Color.FromRgb(30, 64, 118));
        private static readonly Brush ChartLineOledBrush = Freeze(Color.FromRgb(74, 143, 231)); // #4A8FE7
        private static readonly Brush ChartBandBrush = Freeze(Color.FromArgb(26, 16, 185, 129));
        private static readonly Brush ChartBandOledBrush = Freeze(Color.FromRgb(10, 20, 14));   // #0A140E
        private static readonly Brush ChartBandOledBorderBrush = Freeze(Color.FromRgb(31, 59, 40)); // #1F3B28
        private static readonly Brush ChartTargetHighBrush = Freeze(Color.FromArgb(165, 245, 158, 11));
        private static readonly Brush ChartTargetLowBrush = Freeze(Color.FromArgb(165, 244, 63, 94));
        private static readonly Brush ChartTargetHighOledBrush = Freeze(Color.FromRgb(201, 138, 46)); // #C98A2E
        private static readonly Brush ChartTargetLowOledBrush = Freeze(Color.FromRgb(201, 74, 74));   // #C94A4A
        private static readonly Brush AlarmLowBgBrush = Freeze(Color.FromArgb(32, 244, 63, 94));
        private static readonly Brush AlarmHighBgBrush = Freeze(Color.FromArgb(32, 245, 158, 11));
        private static readonly Brush AlarmOledBgBrush = Freeze(Color.FromRgb(0, 0, 0));
        private static readonly Brush PredictiveAccentDarkBrush = Freeze(Color.FromRgb(96, 165, 250));
        private static readonly Brush PredictiveAccentLightBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush PredictiveAccentOledBrush = Freeze(Color.FromRgb(74, 143, 231)); // #4A8FE7
        private static readonly Brush PredictiveBorderBrush = Freeze(Color.FromRgb(71, 130, 181));
        private static readonly Brush PredictiveBorderOledBrush = Freeze(Color.FromRgb(63, 120, 201)); // #3F78C9
        private static readonly Brush PredictiveBannerBgBrush = Freeze(Color.FromArgb(32, 45, 95, 139));
        private static readonly Brush ChartPredDarkBrush = Freeze(Color.FromRgb(6, 182, 212));
        private static readonly Brush ChartPredLightBrush = Freeze(Color.FromRgb(139, 92, 246));
        private static readonly Brush ChartPredOledBrush = Freeze(Color.FromRgb(62, 155, 155)); // #3E9B9B
        private static readonly DoubleCollection ChartGridDash = CreateFrozenDash(2, 3);
        private static readonly DoubleCollection ChartTargetDash = CreateFrozenDash(4, 4);
        private static readonly DoubleCollection ChartPredDash = CreateFrozenDash(3, 3);
        private static readonly Brush ActiveLangBgBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush ActiveLangHoverBrush = Freeze(Color.FromRgb(55, 112, 163));
        private static readonly Brush ActiveLangBorderBrush = Freeze(Color.FromRgb(71, 130, 181));
        private static readonly Brush ActiveLangFgBrush = Freeze(Color.FromRgb(248, 250, 252));
        private static readonly Brush ActiveLangOledBgBrush = Freeze(Color.FromRgb(43, 91, 158));     // #2B5B9E
        private static readonly Brush ActiveLangOledHoverBrush = Freeze(Color.FromRgb(53, 109, 187)); // #356DBB
        private static readonly Brush ActiveLangOledBorderBrush = Freeze(Color.FromRgb(63, 120, 201));// #3F78C9
        private static readonly Brush ActiveLangOledFgBrush = Freeze(Color.FromRgb(224, 224, 224));   // #E0E0E0
        private static readonly Brush TransparentBrush = Freeze(Colors.Transparent);
        private static readonly Brush ReadingBadgeBgBrush = Freeze(Color.FromArgb(0x1A, 0x10, 0xB9, 0x81));
        private static readonly Brush ReadingBadgeBorderBrush = Freeze(Color.FromArgb(0x4D, 0x10, 0xB9, 0x81));

        private readonly AppConfig _config;
        private readonly AppConfig _savedSnapshot;
        private readonly List<Button> _wizLanguageButtons = new();
        private readonly DispatcherTimer _saveFeedbackTimer;
        private sealed class SeasonalParticle
        {
            public FrameworkElement Element = null!;
            public RotateTransform? Rotate;
            public double X;
            public double Y;
            public double SpeedY;
            public double DriftAmp;
            public double DriftSpeed;
            public double Phase;
            public double Size;
            public double Angle;
            public double RotSpeed;
        }

        private sealed class NewYearSparkler
        {
            public FrameworkElement Element = null!;
            public double Phase;
            public double Speed;
            public double MaxOpacity;
        }

        private sealed class NewYearRocket
        {
            public Ellipse Head = null!;
            public System.Windows.Shapes.Line Tail = null!;
            public double X;
            public double StartY;
            public double TargetY;
            public double Elapsed;
            public double Duration;
            public Color Color;
        }

        private sealed class NewYearBurstSpark
        {
            public FrameworkElement Element = null!;
            public double X;
            public double Y;
            public double Vx;
            public double Vy;
            public double Elapsed;
            public double Duration;
            public double StartOpacity;
            public bool IsRay;
        }

        private readonly DispatcherTimer _copyFeedbackTimer;
        private readonly DispatcherTimer _seasonalAnimTimer;
        private readonly List<SeasonalParticle> _seasonalParticles = new();
        private readonly List<NewYearSparkler> _newYearSparklers = new();
        private readonly List<NewYearRocket> _newYearRockets = new();
        private readonly List<NewYearBurstSpark> _newYearBurstSparks = new();
        private double _nextRocketLaunchInSec = 2.0;
        private readonly Random _seasonalRng = new();
        private SeasonalThemeId _activeSeasonalTheme = SeasonalThemeId.None;
        private bool _seasonalDarkThemeRendered = true;
        private bool _seasonalCornerShowLeft;
        private int _seasonalBannerKind;
        private double _seasonalClockSec;
        private DateTime _lastSeasonalDateCheck = DateTime.MinValue;
        private Button? _copyFeedbackBtn;
        private bool _supportRevealed;
        private string? _selectedSupportMethod;
        private Button? _wizAutoLangButton;
        private bool _isInitializing = true;
        private bool _isAccountConnected;
        private bool _showingSavedFeedback;
        private bool _isDarkTheme = true;
        private ResolvedThemeKind _themeKind = ResolvedThemeKind.Dark;
        private bool _hasAppliedTheme;
        private bool _isWhatsNewPending;
        private string _whatsNewSinceVersion = string.Empty;
        private string _whatsNewSinceFullVersion = string.Empty;
        private bool _isAuthorMessageVisible;
        private bool _authorMessageHandledThisOpen;
        private bool _externalBlockingAlarmActive;
        private bool _preferAuthorMessageAfterUpdateLater;
        private bool _deferUpdateBannerUntilNextOpen;
        private bool _overlaySyncNeededOnNextOpen;
        private EventHandler? _pendingRevealHandler;
        private DispatcherTimer? _supportHighlightTimer;
        private long _supportHighlightStartTick;
        private DispatcherTimer? _alertsHighlightTimer;
        private long _alertsHighlightStartTick;
        private DispatcherTimer? _widgetStyleHighlightTimer;
        private long _widgetStyleHighlightStartTick;
        private const double SupportHighlightHoldMs = 1200.0;
        private const double SupportHighlightFadeMs = 1000.0;
        private bool _isUpdateBannerPending;
        private bool _snoozedUpdateBannerForCurrentOpen;
        private bool _isWizardActive;
        private bool _isWizardConnecting;
        private bool _isPreviewPlaying;
        private AlertSoundChannel _previewChannel = AlertSoundChannel.None;
        private readonly Dictionary<AlertSoundChannel, string> _settingsSoundKeys = new();
        private readonly Dictionary<AlertSoundChannel, string?> _settingsPendingCustomPaths = new();
        private readonly Dictionary<AlertSoundChannel, string?> _settingsPendingCustomNames = new();
        private readonly Dictionary<AlertSoundChannel, TimeSpan?> _settingsPendingCustomDurations = new();
        private readonly Dictionary<AlertSoundChannel, int> _settingsJokeIndices = new();
        private readonly Dictionary<AlertSoundChannel, bool> _settingsFallbackWarnings = new();
        private readonly Dictionary<AlertSoundChannel, string> _wizSoundKeys = new();
        private readonly Dictionary<AlertSoundChannel, string?> _wizPendingCustomPaths = new();
        private readonly Dictionary<AlertSoundChannel, string?> _wizPendingCustomNames = new();
        private readonly Dictionary<AlertSoundChannel, TimeSpan?> _wizPendingCustomDurations = new();
        private readonly Dictionary<AlertSoundChannel, int> _wizJokeIndices = new();
        private readonly Dictionary<AlertSoundChannel, bool> _wizFallbackWarnings = new();
        private static readonly Random _jokeRng = new();
        private bool _isCheckingUpdates;
        private bool _isDownloadingUpdate;
        private string _updateInstallStatusMessage = string.Empty;
        private string _updateInstallStatusErrorKey = string.Empty;
        private bool _updateInstallStatusIsError;
        private bool _updateProgressVisible;
        private bool _updateProgressIndeterminate;
        private int _updateProgressPercent;
        private string _initialDefaultMonitorHardwareId = string.Empty;
        private UpdateCheckResult? _pendingUpdateDownload;
        private UpdateCheckResult? _lastManualCheckResult;
        private int _activeTabIndex = 0; // 0=Data, 1=Settings, 2=About
        private int _wizardStep = 1;
        private GlucoseProviderType _inlineSelectedProvider = GlucoseProviderType.LibreLinkUp;
        private GlucoseProviderType _wizardSelectedProvider = GlucoseProviderType.LibreLinkUp;
        private GlucoseProviderType _addAccountSelectedProvider = GlucoseProviderType.LibreLinkUp;
        private bool _lastIsShareDataMissing;
        private AppFontSize? _appliedFontSize;
        private bool _resumeLastViewOnNextOpen;
        private GlucoseReading? _lastReading;
        private string _lastStatusNote = string.Empty;
        private bool _lastHasActiveAlarm;
        private bool _lastIsAlarmAck;
        private DateTimeOffset? _lastSnoozeUntil;
        private int _lastPredictiveDirection;
        private double _lastPredictiveMgDl;
        private int _lastPredictiveMinutesToCross;
        private List<(DateTimeOffset TimeUtc, int MgDl)>? _lastChartHistory;
        private DateTimeOffset _lastChartWindowStart;
        private DateTimeOffset _lastChartWindowEnd;
        private int _lastChartHours;
        private bool _lastChartUseMmol;
        private bool _lastChartPredAvailable;
        private List<(double Minutes, double MgDl)>? _lastChartPredCurve;
        private const int PredictiveChartProjectionMinutes = 60;
        private string _lastChartSignature = string.Empty;
        private bool _lastRenderedExpired;
        private bool _lastRenderedStale;
        private bool _lastIsFetchError;
        private bool _wizardAddAccountMode;
        private bool _wizardHasPendingNameEdit;
        private bool _isAddAccountSubmitting;
        private bool _isInlineLoginSubmitting;
        private string _pendingRemoveAccountId = string.Empty;
        private string _lastWizardPreviewText = string.Empty;
        private readonly List<ProfileUiSummary> _profileSummaries = new();
        private List<GlucoseProfile> _draftProfiles = new();
        private bool _suppressProfileUiRebuild;
        private int _showSequence;
        private Window? _anchorWidget;
        private IntPtr _anchorMonitorHandle;
        private IntPtr _anchorTaskbarHwnd;
        private TaskbarAlignment _anchorAlignment;
        private bool _anchorTrayOnly;
        private bool _hasAnchorTarget;

        private enum SettingsHelpTopic { None, Connection, WidgetProps, TrendArrowMode, PollInterval, StaleMinutes, Alarms, PredictiveAlarms, AlarmPresentation, AudioRepeat, GeneralUpdates }
        private SettingsHelpTopic _activeHelpTopic = SettingsHelpTopic.None;
        private SettingsHelpTopic _activeWizHelpTopic = SettingsHelpTopic.None;

        private bool _dismissOnExternalInteraction;
        private DateTime _shownWithoutActivationUtc = DateTime.MinValue;
        private DateTime _keepOpenOnExplorerLaunchUntilUtc = DateTime.MinValue;
        private bool _isFileDialogOpen;
        private bool _hasSuspendedDraftPreview;

        private DispatcherTimer? _autoScrollTimer;
        private ScrollViewer? _autoScrollViewer;
        private double _autoScrollFrom;
        private double _autoScrollTo;
        private long _autoScrollStartTick;
        private int _autoScrollSeq;
        private const double AutoScrollDurationMs = 200.0;
        private const double AutoScrollMarginPx = 8.0;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;

        public bool IsDataTabVisible => _activeTabIndex == 0 && !_isWizardActive;
        public bool IsWizardActive => _isWizardActive;
        public bool IsUpdateBannerPending => _isUpdateBannerPending;
        public bool IsDownloadingUpdate => _isDownloadingUpdate;
        public bool CurrentIncludeBetaPreference => IncludeBetaUpdatesCheck.IsChecked == true;
        public bool HasUnsavedSettingsChanges => !_isInitializing && !_isWizardActive && ComputeSettingsDirty();
        public Func<IntPtr, bool>? SuppressDeactivateHideCheck { get; set; }

        public event Action<bool>? ConfigSaved;
        public event Action? SettingsLivePreviewRequested;
        public event Action? SettingsPreviewSuspended;
        public event Action? LogoutRequested;
        public event Action? ClearDataAndExitRequested;
        public event Action? AcknowledgeAlarmRequested;
        public event Action? AcknowledgePredictiveRequested;
        public event Action? SnoozeAlarmMinutesRequested;
        public event Action? ExitRequested;
        public event Action? ClosedOrHidden;
        public event Action? TabChanged;
        public event Action? WizardStateChanged;
        public event Action? CheckUpdatesRequested;
        public event Action? DownloadUpdateRequested;
        public event Action<bool>? BetaChannelPreferenceChanged;
        public event Action<GlucoseProviderType, string, string, string, string>? WizardConnectRequested;
        public event Action? WizardLivePreviewRequested;
        public event Action<AlarmVisualMode>? WizardAlarmDemoRequested;
        public event Action? WizardAlarmDemoStopped;
        public event Action<AlertSoundChannel, string, string?>? SoundPreviewRequested;
        public event Action? SoundPreviewStopRequested;
        public event Action<bool>? WizardTestToastRequested;
        public event Action? WizardCancelledOrClosed;
        public event Action<string>? ActiveProfileSelected;
        public event Action<GlucoseProviderType, string, string, string, string>? AddAccountRequested;
        public event Action<string>? RemoveAccountRequested;
        public event Action? ProfileSettingsChanged;

        public FlyoutWindow(AppConfig config)
        {
            InitializeComponent();
            _config = config;
            _savedSnapshot = config.Clone();
            _saveFeedbackTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1.5) };
            _saveFeedbackTimer.Tick += (_, _) =>
            {
                _saveFeedbackTimer.Stop();
                _showingSavedFeedback = false;
                UpdateSaveButtonText();
                UpdateSaveButtonDirtyState();
            };
            _copyFeedbackTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2.0) };
            _copyFeedbackTimer.Tick += (_, _) => ClearCopyFeedback();
            _seasonalAnimTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(40) };
            _seasonalAnimTimer.Tick += OnSeasonalAnimTick;
            TryLoadWindowIcon();
            VersionLinkBtn.Content = AppVersionLabel;

            L.PopulateLanguageCombo(LanguageCombo);
            PopulateWizardLanguageButtons();
            HookSettingsDirtyTracking();

            LoadFromConfig();
            ApplyFontScale(_config.FontSize);
            RefreshTranslations();
            _isInitializing = false;
            UpdateSaveButtonDirtyState();
            ApplyTheme(ResolveThemeKind());
            ShowDataTab();

            IsVisibleChanged += (_, e) =>
            {
                if (e.NewValue is bool visible && !visible)
                    HandleWindowHideOrMinimizeCleanup();
                else
                    UpdateSeasonalThemeUi();
            };

            StateChanged += (_, _) =>
            {
                if (WindowState == WindowState.Minimized)
                    HandleWindowHideOrMinimizeCleanup();
                else
                    UpdateSeasonalThemeUi();
            };

            Activated += (_, _) =>
            {
                SetExternalDismissWatch(false);
                SyncWindowTopmost();
                Win32TaskbarHelper.RefreshForegroundLocationHook();
            };

            SourceInitialized += (_, _) => AttachFlyoutHwndHook();

            SizeChanged += OnWindowSizeChanged;

            Deactivated += (_, _) =>
            {
                SetExternalDismissWatch(false);
                if (_isWizardActive || _isDownloadingUpdate || _isFileDialogOpen || _config.CloseWindowOnlyWithX || DateTime.UtcNow < _keepOpenOnExplorerLaunchUntilUtc || IsCredentialInputFocused() || SuppressDeactivateHideCheck?.Invoke(IntPtr.Zero) == true)
                    return; // Keep wizard, update handoff, file picker, Explorer launch guard, credential inputs, toast click, or X-close-only window open on focus loss
                CollapseConfirmOverlays();
                HandleWindowHideOrMinimizeCleanup();
                LastDeactivatedUtc = DateTime.UtcNow;
                PrepareOffscreenHide();
                Hide();
                Win32TaskbarHelper.RefreshForegroundLocationHook();
                ClosedOrHidden?.Invoke();
            };
        }

        private bool IsCredentialInputFocused()
        {
            return EmailBox.IsKeyboardFocused
                || PasswordBox.IsKeyboardFocused
                || InlineCustomNameBox.IsKeyboardFocused
                || AddAccountEmailBox.IsKeyboardFocused
                || AddAccountPasswordBox.IsKeyboardFocused
                || AddAccountCustomNameBox.IsKeyboardFocused;
        }

        private void CollapseConfirmOverlays()
        {
            ExitConfirmOverlay.Visibility = Visibility.Collapsed;
            LogoutConfirmOverlay.Visibility = Visibility.Collapsed;
            ClearDataConfirmOverlay.Visibility = Visibility.Collapsed;
            RemoveAccountConfirmOverlay.Visibility = Visibility.Collapsed;
            ShareHelpOverlay.Visibility = Visibility.Collapsed;
        }

        private void SetExternalDismissWatch(bool enabled)
        {
            if (_dismissOnExternalInteraction == enabled)
                return;

            _dismissOnExternalInteraction = enabled;
            if (enabled)
            {
                _shownWithoutActivationUtc = DateTime.UtcNow;
                Win32TaskbarHelper.ExternalInteractionDetected += OnExternalInteractionDetected;
            }
            else
            {
                Win32TaskbarHelper.ExternalInteractionDetected -= OnExternalInteractionDetected;
            }
        }

        private void OnExternalInteractionDetected(IntPtr hwnd)
        {
            if (!Dispatcher.CheckAccess())
            {
                Dispatcher.BeginInvoke(() => OnExternalInteractionDetected(hwnd));
                return;
            }
            if (!_dismissOnExternalInteraction) return;
            if (!IsVisible || Opacity < 0.99 || IsActive || _isWizardActive || _isDownloadingUpdate || _isFileDialogOpen || _config.CloseWindowOnlyWithX || DateTime.UtcNow < _keepOpenOnExplorerLaunchUntilUtc || IsCredentialInputFocused() || SuppressDeactivateHideCheck?.Invoke(hwnd) == true)
                return;
            if ((DateTime.UtcNow - _shownWithoutActivationUtc).TotalMilliseconds < 300)
                return;

            LastDeactivatedUtc = DateTime.UtcNow;
            HideSafely();
        }

        private HwndSource? _flyoutHwndSource;

        private void AttachFlyoutHwndHook()
        {
            var handle = new WindowInteropHelper(this).Handle;
            if (handle == IntPtr.Zero) return;
            if (_flyoutHwndSource != null && !_flyoutHwndSource.IsDisposed) return;
            _flyoutHwndSource = HwndSource.FromHwnd(handle);
            _flyoutHwndSource?.AddHook(OnFlyoutWndProc);
        }

        private IntPtr OnFlyoutWndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            if (msg == WM_DISPLAYCHANGE && IsVisible)
            {
                Dispatcher.BeginInvoke(HideForDisplayChange);
            }
            return IntPtr.Zero;
        }

        private void SyncWindowTopmost()
        {
            Topmost = !_config.CloseWindowOnlyWithX;
        }

        public void BringToForeground()
        {
            if (!IsVisible) return;
            if (WindowState == WindowState.Minimized)
                WindowState = WindowState.Normal;
            if (_config.CloseWindowOnlyWithX)
            {
                SetExternalDismissWatch(false);
                Win32TaskbarHelper.BringWindowToNormalTopNoActivate(this);
                Topmost = true;
                Activate();
                Topmost = false;
            }
            else
            {
                Topmost = true;
                Activate();
                if (!IsActive && !_isWizardActive && !_isDownloadingUpdate)
                {
                    Topmost = false;
                    Win32TaskbarHelper.BringWindowToNormalTopNoActivate(this);
                    SetExternalDismissWatch(true);
                }
                else
                {
                    SetExternalDismissWatch(false);
                }
            }
        }

        private void DetachPendingRevealHandler()
        {
            if (_pendingRevealHandler != null)
            {
                CompositionTarget.Rendering -= _pendingRevealHandler;
                _pendingRevealHandler = null;
            }
        }

        private void PrepareOffscreenHide()
        {
            SetExternalDismissWatch(false);
            DetachPendingRevealHandler();
            _showSequence++;
            Opacity = 0;
            Left = -10000;
            Top = -10000;
        }

        public void HideSafely()
        {
            if (!IsVisible) return;
            CollapseConfirmOverlays();
            HandleWindowHideOrMinimizeCleanup();
            PrepareOffscreenHide();
            Hide();
            Win32TaskbarHelper.RefreshForegroundLocationHook();
            ClosedOrHidden?.Invoke();
        }

        private void OnWindowSizeChanged(object sender, SizeChangedEventArgs e)
        {
            if (!e.HeightChanged && !e.WidthChanged) return;
            if (!IsVisible || Opacity < 0.5 || Left <= -5000 || Top <= -5000 || !_hasAnchorTarget)
                return;
            Win32TaskbarHelper.RepositionPopupTopAboveTaskbar(this, _anchorMonitorHandle, _anchorTaskbarHwnd);
        }

        private void TryLoadWindowIcon()
        {
            try
            {
                Icon = BitmapFrame.Create(new Uri("pack://application:,,,/app.ico", UriKind.Absolute));
                return;
            }
            catch
            {
                // Fallback to sidecar app.ico file if pack resource is unavailable
            }

            try
            {
                string icoPath = System.IO.Path.Combine(AppContext.BaseDirectory, "app.ico");
                if (File.Exists(icoPath))
                {
                    Icon = BitmapFrame.Create(new Uri(icoPath, UriKind.Absolute));
                }
            }
            catch
            {
                // Ignore if optional custom icon cannot be loaded
            }
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        private static DoubleCollection CreateFrozenDash(double a, double b)
        {
            var dc = new DoubleCollection { a, b };
            dc.Freeze();
            return dc;
        }

        private ResolvedThemeKind ResolveThemeKind() => _config.Theme switch
        {
            TaskbarThemeMode.Oled => ResolvedThemeKind.Oled,
            TaskbarThemeMode.Dark => ResolvedThemeKind.Dark,
            TaskbarThemeMode.Light => ResolvedThemeKind.Light,
            _ => Win32TaskbarHelper.IsWindowsTaskbarDark() ? ResolvedThemeKind.Dark : ResolvedThemeKind.Light
        };

        private bool IsOledTheme => _themeKind == ResolvedThemeKind.Oled;

        private Brush ActiveGreenBrush => IsOledTheme ? OledGreenAccent : GreenAccent;
        private Brush ActiveAmberBrush => IsOledTheme ? OledAmberAccent : AmberAccent;
        private Brush ActiveRoseBrush => IsOledTheme ? OledRoseAccent : RoseAccent;
        private Brush ActiveStaleBrush => _themeKind switch
        {
            ResolvedThemeKind.Oled => StaleOledBrush,
            ResolvedThemeKind.Dark => StaleDarkBrush,
            _ => StaleLightBrush
        };

        public bool ApplyTheme(ResolvedThemeKind theme)
        {
            if (_hasAppliedTheme && _themeKind == theme) return false;
            _hasAppliedTheme = true;
            _themeKind = theme;
            _isDarkTheme = theme != ResolvedThemeKind.Light;

            if (ShadowLayers != null)
                ShadowLayers.Visibility = theme == ResolvedThemeKind.Oled ? Visibility.Collapsed : Visibility.Visible;

            if (theme == ResolvedThemeKind.Oled)
            {
                Brush black = Freeze(Color.FromRgb(0, 0, 0));
                Resources["WindowBgBrush"] = black;
                Resources["WindowBorderBrush"] = Freeze(Color.FromRgb(31, 31, 31));         // #1F1F1F
                Resources["HeaderBgBrush"] = black;
                Resources["CardBgBrush"] = black;
                Resources["SubPanelBgBrush"] = black;
                Resources["InputBgBrush"] = black;
                Resources["InputBorderBrush"] = Freeze(Color.FromRgb(46, 46, 46));          // #2E2E2E
                Resources["InputFocusBorderBrush"] = Freeze(Color.FromRgb(74, 74, 74));     // #4A4A4A
                Resources["TabStripBgBrush"] = black;
                Resources["TabActiveBgBrush"] = black;
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(31, 31, 31));         // #1F1F1F
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(212, 212, 212));       // #D4D4D4
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(133, 133, 133));     // #858585
                Resources["TextCheckBrush"] = Freeze(Color.FromRgb(212, 212, 212));         // #D4D4D4
                Resources["AccentTextBrush"] = Freeze(Color.FromRgb(74, 143, 231));         // #4A8FE7
                Resources["ButtonBgBrush"] = black;
                Resources["ButtonHoverBrush"] = black;
                Resources["ButtonBorderBrush"] = Freeze(Color.FromRgb(46, 46, 46));         // #2E2E2E
                Resources["ButtonHoverBorderBrush"] = Freeze(Color.FromRgb(74, 74, 74));    // #4A4A4A
                Resources["PrimaryBtnBgBrush"] = ActiveLangOledBgBrush;                     // #2B5B9E
                Resources["PrimaryBtnHoverBrush"] = ActiveLangOledHoverBrush;               // #356DBB
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(35, 74, 130));   // #234A82
                Resources["PrimaryBtnBorderBrush"] = ActiveLangOledBorderBrush;             // #3F78C9
                Resources["PrimaryBtnFgBrush"] = ActiveLangOledFgBrush;                     // #E0E0E0
                Resources["CaretBrush"] = Freeze(Color.FromRgb(212, 212, 212));             // #D4D4D4
                Resources["BadgeBgBrush"] = black;
                Resources["BadgeBorderBrush"] = Freeze(Color.FromRgb(46, 46, 46));          // #2E2E2E
                Resources["ModalBackdropBrush"] = black;
                Resources["StatusGreenBrush"] = OledGreenAccent;                            // #3BA55C
                Resources["StatusAmberBrush"] = OledAmberAccent;                            // #C98A2E
                Resources["StatusRedBrush"] = OledRoseAccent;                               // #C94A4A
                Resources["ActiveAgeFgBrush"] = Freeze(Color.FromRgb(74, 143, 231));        // #4A8FE7
                Resources["DangerBtnBgBrush"] = Freeze(Color.FromRgb(125, 36, 36));
                Resources["DangerBtnHoverBrush"] = Freeze(Color.FromRgb(150, 44, 44));
                Resources["DangerBtnPressedBrush"] = Freeze(Color.FromRgb(102, 29, 29));
                Resources["DangerBtnBorderBrush"] = OledRoseAccent;
                Resources["SupportQrBgBrush"] = Freeze(Color.FromRgb(212, 212, 212));       // #D4D4D4
                Resources["ComboItemHoverBrush"] = Freeze(Color.FromRgb(20, 20, 20));       // #141414
                Resources["ScrollThumbBrush"] = Freeze(Color.FromRgb(46, 46, 46));          // #2E2E2E
                Resources["ScrollThumbHoverBrush"] = Freeze(Color.FromRgb(74, 74, 74));     // #4A4A4A
                Resources["ReadingBadgeBgBrush"] = black;
                Resources["ReadingBadgeBorderBrush"] = OledGreenAccent;
                Resources["ProfileSwitchActiveBgBrush"] = black;
                Resources["ProfileSwitchActiveBorderBrush"] = Freeze(Color.FromRgb(74, 74, 74));   // #4A4A4A
                Resources["ProfileSwitchActiveHoverBgBrush"] = Freeze(Color.FromRgb(13, 13, 13)); // #0D0D0D
                Resources["ProfileSwitchActiveHoverBorderBrush"] = Freeze(Color.FromRgb(94, 94, 94));
                Resources["ProfileSwitchInactiveHoverBgBrush"] = Freeze(Color.FromRgb(13, 13, 13));
                Resources["ProfileSwitchInactiveHoverBorderBrush"] = Freeze(Color.FromRgb(46, 46, 46));
                Resources["ProfileSwitchInactiveHoverFgBrush"] = Freeze(Color.FromRgb(212, 212, 212)); // #D4D4D4
            }
            else if (theme == ResolvedThemeKind.Dark)
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["WindowBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["HeaderBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["SubPanelBgBrush"] = Freeze(Color.FromRgb(20, 24, 32));
                Resources["InputBgBrush"] = Freeze(Color.FromRgb(20, 24, 32));
                Resources["InputBorderBrush"] = Freeze(Color.FromRgb(51, 60, 77));
                Resources["InputFocusBorderBrush"] = ActiveLangBorderBrush;
                Resources["TabStripBgBrush"] = Freeze(Color.FromRgb(18, 22, 29));
                Resources["TabActiveBgBrush"] = Freeze(Color.FromRgb(42, 49, 61));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(45, 52, 66));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(148, 163, 184));
                Resources["TextCheckBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["AccentTextBrush"] = Freeze(Color.FromRgb(96, 165, 250));
                Resources["ButtonBgBrush"] = Freeze(Color.FromRgb(42, 49, 61));
                Resources["ButtonHoverBrush"] = Freeze(Color.FromRgb(54, 63, 78));
                Resources["ButtonBorderBrush"] = Freeze(Color.FromRgb(60, 69, 86));
                Resources["ButtonHoverBorderBrush"] = Freeze(Color.FromRgb(60, 69, 86));
                Resources["PrimaryBtnBgBrush"] = ActiveLangBgBrush;
                Resources["PrimaryBtnHoverBrush"] = ActiveLangHoverBrush;
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(36, 78, 115));
                Resources["PrimaryBtnBorderBrush"] = ActiveLangBorderBrush;
                Resources["PrimaryBtnFgBrush"] = ActiveLangFgBrush;
                Resources["CaretBrush"] = ActiveAgeBrush;
                Resources["BadgeBgBrush"] = Freeze(Color.FromArgb(0x20, 0x2D, 0x5F, 0x8B));
                Resources["BadgeBorderBrush"] = Freeze(Color.FromArgb(0x40, 0x2D, 0x5F, 0x8B));
                Resources["ModalBackdropBrush"] = Freeze(Color.FromArgb(0x8C, 0x0B, 0x0F, 0x17));
                Resources["StatusGreenBrush"] = GreenAccent;
                Resources["StatusAmberBrush"] = AmberAccent;
                Resources["StatusRedBrush"] = RoseAccent;
                Resources["ActiveAgeFgBrush"] = ActiveAgeBrush;
                Resources["DangerBtnBgBrush"] = Freeze(Color.FromRgb(220, 38, 38));
                Resources["DangerBtnHoverBrush"] = Freeze(Color.FromRgb(185, 28, 28));
                Resources["DangerBtnPressedBrush"] = Freeze(Color.FromRgb(153, 27, 27));
                Resources["DangerBtnBorderBrush"] = Freeze(Color.FromRgb(239, 68, 68));
                Resources["SupportQrBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["ComboItemHoverBrush"] = Freeze(Color.FromRgb(45, 53, 68));
                Resources["ScrollThumbBrush"] = Freeze(Color.FromRgb(59, 68, 84));
                Resources["ScrollThumbHoverBrush"] = Freeze(Color.FromRgb(85, 98, 122));
                Resources["ReadingBadgeBgBrush"] = ReadingBadgeBgBrush;
                Resources["ReadingBadgeBorderBrush"] = ReadingBadgeBorderBrush;
                Resources["ProfileSwitchActiveBgBrush"] = Freeze(Color.FromRgb(42, 49, 61));        // #2A313D
                Resources["ProfileSwitchActiveBorderBrush"] = Freeze(Color.FromRgb(60, 69, 86));    // #3C4556
                Resources["ProfileSwitchActiveHoverBgBrush"] = Freeze(Color.FromRgb(49, 57, 71));   // #313947
                Resources["ProfileSwitchActiveHoverBorderBrush"] = Freeze(Color.FromRgb(71, 82, 102));
                Resources["ProfileSwitchInactiveHoverBgBrush"] = Freeze(Color.FromRgb(30, 36, 48)); // #1E2430
                Resources["ProfileSwitchInactiveHoverBorderBrush"] = Freeze(Color.FromRgb(42, 50, 66));
                Resources["ProfileSwitchInactiveHoverFgBrush"] = Freeze(Color.FromRgb(226, 232, 240)); // #E2E8F0
            }
            else
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["WindowBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["HeaderBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["SubPanelBgBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["InputBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["InputBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["InputFocusBorderBrush"] = ActiveLangBorderBrush;
                Resources["TabStripBgBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["TabActiveBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(100, 116, 139));
                Resources["TextCheckBrush"] = Freeze(Color.FromRgb(51, 65, 85));
                Resources["AccentTextBrush"] = Freeze(Color.FromRgb(45, 95, 139));
                Resources["ButtonBgBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["ButtonHoverBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["ButtonBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["ButtonHoverBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["PrimaryBtnBgBrush"] = ActiveLangBgBrush;
                Resources["PrimaryBtnHoverBrush"] = ActiveLangHoverBrush;
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(36, 78, 115));
                Resources["PrimaryBtnBorderBrush"] = ActiveLangBorderBrush;
                Resources["PrimaryBtnFgBrush"] = ActiveLangFgBrush;
                Resources["CaretBrush"] = ActiveAgeBrush;
                Resources["BadgeBgBrush"] = Freeze(Color.FromArgb(0x20, 0x2D, 0x5F, 0x8B));
                Resources["BadgeBorderBrush"] = Freeze(Color.FromArgb(0x40, 0x2D, 0x5F, 0x8B));
                Resources["ModalBackdropBrush"] = Freeze(Color.FromArgb(0x8C, 0x0B, 0x0F, 0x17));
                Resources["StatusGreenBrush"] = GreenAccent;
                Resources["StatusAmberBrush"] = AmberAccent;
                Resources["StatusRedBrush"] = RoseAccent;
                Resources["ActiveAgeFgBrush"] = ActiveAgeBrush;
                Resources["DangerBtnBgBrush"] = Freeze(Color.FromRgb(220, 38, 38));
                Resources["DangerBtnHoverBrush"] = Freeze(Color.FromRgb(185, 28, 28));
                Resources["DangerBtnPressedBrush"] = Freeze(Color.FromRgb(153, 27, 27));
                Resources["DangerBtnBorderBrush"] = Freeze(Color.FromRgb(239, 68, 68));
                Resources["SupportQrBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["ComboItemHoverBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["ScrollThumbBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["ScrollThumbHoverBrush"] = Freeze(Color.FromRgb(148, 163, 184));
                Resources["ReadingBadgeBgBrush"] = ReadingBadgeBgBrush;
                Resources["ReadingBadgeBorderBrush"] = ReadingBadgeBorderBrush;
                Resources["ProfileSwitchActiveBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));   // #FFFFFF
                Resources["ProfileSwitchActiveBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225)); // #CBD5E1
                Resources["ProfileSwitchActiveHoverBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["ProfileSwitchActiveHoverBorderBrush"] = Freeze(Color.FromRgb(148, 163, 184));
                Resources["ProfileSwitchInactiveHoverBgBrush"] = Freeze(Color.FromRgb(226, 232, 240)); // #E2E8F0
                Resources["ProfileSwitchInactiveHoverBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["ProfileSwitchInactiveHoverFgBrush"] = Freeze(Color.FromRgb(15, 23, 42));    // #0F172A
            }
            UpdateTabButtons();
            UpdateWizardLanguageButtonsState();
            _lastChartSignature = string.Empty;
            UpdateSeasonalThemeUi();
            if (_activeHelpTopic != SettingsHelpTopic.None)
                RenderSettingsHelpContent();
            return true;
        }

        private void UpdateTabButtons()
        {
            Brush activeBg = (Brush)Resources["TabActiveBgBrush"];
            TabDataBtn.Background = _activeTabIndex == 0 ? activeBg : TransparentBrush;
            TabSettingsBtn.Background = _activeTabIndex == 1 ? activeBg : TransparentBrush;
            TabAboutBtn.Background = _activeTabIndex == 2 ? activeBg : TransparentBrush;
        }

        private void UpdateSaveButtonText()
        {
            SaveButton.Content = _showingSavedFeedback
                ? L.T("BtnSaved")
                : L.T("BtnSave");
        }

        private void SetWizardActive(bool active)
        {
            if (_isWizardActive == active) return;
            _isWizardActive = active;
            WizardStateChanged?.Invoke();
        }

        private static List<string> ParseBulletLines(string? raw)
        {
            var list = new List<string>();
            if (string.IsNullOrWhiteSpace(raw)) return list;
            foreach (string line in raw.Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries))
            {
                string trimmed = line.Trim();
                if (trimmed.StartsWith("•", StringComparison.Ordinal))
                    trimmed = trimmed[1..].Trim();
                if (!string.IsNullOrEmpty(trimmed))
                    list.Add(trimmed);
            }
            return list;
        }

        private int GetMinStaleMinutes()
        {
            int fallback = Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5);
            int pollMin = TryParseFlexibleInt(PollMinBox.Text, out int p) ? Math.Clamp(p, 1, 5) : fallback;
            int minVal = pollMin + 1;
            if (_config.HasDexcomAccounts())
                minVal = Math.Max(minVal, 11);
            return minVal;
        }

        private static void PopulateRegionComboForProvider(ComboBox combo, GlucoseProviderType provider, string? preferredTag = null)
        {
            string currentTag = preferredTag ?? GetSelectedRegionTag(combo);
            combo.Items.Clear();
            if (provider == GlucoseProviderType.DexcomShare)
            {
                combo.Items.Add(new ComboBoxItem { Tag = "ous", Content = L.T("RegionDexcomOus") });
                combo.Items.Add(new ComboBoxItem { Tag = "us", Content = L.T("RegionDexcomUs") });
                combo.SelectedIndex = string.Equals(currentTag, "us", StringComparison.OrdinalIgnoreCase) ? 1 : 0;
            }
            else
            {
                combo.Items.Add(new ComboBoxItem { Tag = "auto", Content = L.T("RegionAuto") });
                combo.Items.Add(new ComboBoxItem { Tag = "eu", Content = "eu" });
                combo.Items.Add(new ComboBoxItem { Tag = "eu2", Content = "eu2" });
                combo.Items.Add(new ComboBoxItem { Tag = "de", Content = "de" });
                combo.Items.Add(new ComboBoxItem { Tag = "us", Content = "us" });
                combo.SelectedIndex = currentTag?.ToLowerInvariant() switch
                {
                    "eu" => 1,
                    "eu2" => 2,
                    "de" => 3,
                    "us" => 4,
                    _ => 0
                };
            }
        }

        private void StyleProviderButton(Button btn, bool active)
        {
            if (active)
            {
                btn.SetResourceReference(Button.BackgroundProperty, "TabActiveBgBrush");
                btn.BorderBrush = ActiveLangBorderBrush;
                btn.FontWeight = FontWeights.SemiBold;
                btn.SetResourceReference(Button.ForegroundProperty, "TextPrimaryBrush");
            }
            else
            {
                btn.SetResourceReference(Button.BackgroundProperty, "SubPanelBgBrush");
                btn.SetResourceReference(Button.BorderBrushProperty, "BorderSubtleBrush");
                btn.FontWeight = FontWeights.Normal;
                btn.SetResourceReference(Button.ForegroundProperty, "TextSecondaryBrush");
            }
        }

        private static void UpdatePlaceholderVisibility(TextBox box, TextBlock placeholder)
        {
            placeholder.Visibility = (string.IsNullOrEmpty(box.Text) && !box.IsKeyboardFocused)
                ? Visibility.Visible
                : Visibility.Collapsed;
        }

        private void ApplyProviderUi(string scope, bool resetRegion = false)
        {
            if (scope == "inline")
            {
                bool isDex = _inlineSelectedProvider == GlucoseProviderType.DexcomShare;
                InlineProviderLluBtn.Content = L.T("ProviderLibreLinkUp");
                InlineProviderDexcomBtn.Content = L.T("ProviderDexcom");
                StyleProviderButton(InlineProviderLluBtn, !isDex);
                StyleProviderButton(InlineProviderDexcomBtn, isDex);
                InlineLoginHintText.Text = isDex ? L.T("ProviderHintDexcom") : L.T("ProviderHintLibreLinkUp");
                LblEmailText.Text = isDex ? L.T("LblDexcomUsername") : L.T("LblEmail");
                InlineLblCustomNameText.Text = L.T("LblCustomNameDexcom");
                InlineCustomNamePlaceholder.Text = L.T("NameCustomPlaceholder");
                InlineCustomNamePanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                UpdatePlaceholderVisibility(InlineCustomNameBox, InlineCustomNamePlaceholder);
                InlineDexcomDisclaimersPanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                InlineDexcomDisclaimerOneText.Text = L.T("DexcomDisclaimerOne");
                InlineDexcomDisclaimerPredText.Text = L.T("DexcomDisclaimerPrediction");
                PopulateRegionComboForProvider(RegionCombo, _inlineSelectedProvider, resetRegion ? (isDex ? "ous" : "auto") : null);
            }
            else if (scope == "wizard")
            {
                bool isDex = _wizardSelectedProvider == GlucoseProviderType.DexcomShare;
                WizProviderLluBtn.Content = L.T("ProviderLibreLinkUp");
                WizProviderDexcomBtn.Content = L.T("ProviderDexcom");
                StyleProviderButton(WizProviderLluBtn, !isDex);
                StyleProviderButton(WizProviderDexcomBtn, isDex);
                WizStep2SubText.Text = isDex ? L.T("ProviderHintDexcom") : L.T("ProviderHintLibreLinkUp");
                WizLblEmailText.Text = isDex ? L.T("LblDexcomUsername") : L.T("LblEmail");
                WizLblCustomNameText.Text = L.T("LblCustomNameDexcom");
                WizCustomNamePlaceholder.Text = L.T("NameCustomPlaceholder");
                WizCustomNamePanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                UpdatePlaceholderVisibility(WizCustomNameBox, WizCustomNamePlaceholder);
                WizRegionNoteText.Visibility = isDex ? Visibility.Collapsed : Visibility.Visible;
                WizDexcomDisclaimersPanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                WizDexcomDisclaimerOneText.Text = L.T("DexcomDisclaimerOne");
                WizDexcomDisclaimerPredText.Text = L.T("DexcomDisclaimerPrediction");
                PopulateRegionComboForProvider(WizRegionCombo, _wizardSelectedProvider, resetRegion ? (isDex ? "ous" : "auto") : null);
            }
            else if (scope == "add")
            {
                bool isDex = _addAccountSelectedProvider == GlucoseProviderType.DexcomShare;
                AddAccountProviderLluBtn.Content = L.T("ProviderLibreLinkUp");
                AddAccountProviderDexcomBtn.Content = L.T("ProviderDexcom");
                StyleProviderButton(AddAccountProviderLluBtn, !isDex);
                StyleProviderButton(AddAccountProviderDexcomBtn, isDex);
                AddAccountHintText.Text = isDex ? L.T("ProviderHintDexcom") : L.T("ProviderHintLibreLinkUp");
                AddAccountLblEmailText.Text = isDex ? L.T("LblDexcomUsername") : L.T("LblEmail");
                AddAccountLblCustomNameText.Text = L.T("LblCustomNameDexcom");
                AddAccountCustomNamePlaceholder.Text = L.T("NameCustomPlaceholder");
                AddAccountCustomNamePanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                UpdatePlaceholderVisibility(AddAccountCustomNameBox, AddAccountCustomNamePlaceholder);
                AddAccountDexcomDisclaimersPanel.Visibility = isDex ? Visibility.Visible : Visibility.Collapsed;
                AddAccountDexcomDisclaimerOneText.Text = L.T("DexcomDisclaimerOne");
                AddAccountDexcomDisclaimerPredText.Text = L.T("DexcomDisclaimerPrediction");
                PopulateRegionComboForProvider(AddAccountRegionCombo, _addAccountSelectedProvider, resetRegion ? (isDex ? "ous" : "auto") : null);
            }
        }

        private void UpdateTrendArrowModeControls()
        {
            bool hasLlu = _config.HasLibreLinkUpAccounts();
            bool hasDex = _config.HasDexcomAccounts();
            bool onlyDex = hasDex && !hasLlu;
            bool mixed = hasDex && hasLlu;

            TrendArrowModeCombo.IsEnabled = !onlyDex;
            TrendArrowModeCombo.Opacity = onlyDex ? 0.55 : 1.0;

            if (onlyDex)
            {
                TrendArrowNoteText.Text = L.T("TrendArrowDexcomOnlyNote");
                TrendArrowNoteText.Visibility = Visibility.Visible;
            }
            else if (mixed)
            {
                TrendArrowNoteText.Text = L.T("TrendArrowMixedNote");
                TrendArrowNoteText.Visibility = Visibility.Visible;
            }
            else
            {
                TrendArrowNoteText.Text = string.Empty;
                TrendArrowNoteText.Visibility = Visibility.Collapsed;
            }
        }

        protected override void OnClosing(CancelEventArgs e)
        {
            e.Cancel = true;
            CollapseConfirmOverlays();
            DeferAuthorMessageIfWhatsNewClosedViaX();
            HandleWindowHideOrMinimizeCleanup();
            if (_config.HasCompletedOnboarding)
                SetWizardActive(false);
            PrepareOffscreenHide();
            Hide();
            Win32TaskbarHelper.RefreshForegroundLocationHook();
            ClosedOrHidden?.Invoke();
        }

        public void SetConnectionState(bool connected, string? statusText = null, bool isTransientError = false)
        {
            _isAccountConnected = connected || isTransientError;
            bool hasMultipleAccounts = _config.Accounts != null && _config.Accounts.Count > 1;
            LogoutBtn.Visibility = (_isAccountConnected && !hasMultipleAccounts) ? Visibility.Visible : Visibility.Collapsed;
            AddAccountBtn.Visibility = Visibility.Visible;
            UpdateSaveButtonText();
            if (connected)
            {
                ConnectionStatusBadge.Text = L.T("BadgeConnected");
                ConnectionStatusBadge.Foreground = GreenAccent;
            }
            else if (isTransientError)
            {
                ConnectionStatusBadge.Text = string.IsNullOrWhiteSpace(statusText) ? L.T("ConnErrShort") : statusText;
                ConnectionStatusBadge.Foreground = AmberAccent;
            }
            else
            {
                ConnectionStatusBadge.Text = string.IsNullOrWhiteSpace(statusText) ? L.T("BadgeDisconnected") : statusText;
                ConnectionStatusBadge.Foreground = RoseAccent;
                bool prev = _isInitializing;
                _isInitializing = true;
                ConnectionExpander.IsExpanded = true;
                _isInitializing = prev;
            }
        }

        private void SetExpandersFromConfig()
        {
            bool prev = _isInitializing;
            _isInitializing = true;
            try
            {
                ConnectionExpander.IsExpanded = !_isAccountConnected || _config.ExpandConnectionSection;
                WidgetPropsExpander.IsExpanded = _config.ExpandWidgetSection;
                TargetsChartExpander.IsExpanded = _config.ExpandTargetChartSection;
                AlarmsExpander.IsExpanded = _config.ExpandAlarmsSection;
                PredictiveAlarmsExpander.IsExpanded = _config.ExpandPredictiveAlarmsSection;
                AlarmPresentationExpander.IsExpanded = _config.ExpandAlarmPresentationSection;
                GeneralExpander.IsExpanded = _config.ExpandGeneralSection;
                AboutCommunityExpander.IsExpanded = _config.ExpandAboutCommunitySection;
                AboutHelpExpander.IsExpanded = _config.ExpandAboutHelpSection;
                AboutContactExpander.IsExpanded = _config.ExpandAboutContactSection;
                AboutLinksExpander.IsExpanded = _config.ExpandAboutLinksSection;
            }
            finally
            {
                _isInitializing = prev;
            }
        }

        public void SyncSavedSnapshotFromConfig()
        {
            _savedSnapshot.CopyFrom(_config);
            UpdateSaveButtonDirtyState();
        }

        public void ClearSavedCredentialsSnapshot()
        {
            _savedSnapshot.Email = string.Empty;
            _savedSnapshot.SetPassword(string.Empty);
            UpdateSaveButtonDirtyState();
        }

        public void UpdateSavedAutoUpdateCheckDate(string todayKey)
        {
            _config.LastAutoUpdateCheckDate = todayKey;
            _savedSnapshot.LastAutoUpdateCheckDate = todayKey;
        }

        public void UpdateSavedDismissedUpdateVersion(string version)
        {
            _config.DismissedUpdateVersion = version;
            _savedSnapshot.DismissedUpdateVersion = version;
        }

        public void UpdateSavedSkippedUpdateVersion(string version)
        {
            _config.SkippedUpdateVersion = version;
            _savedSnapshot.SkippedUpdateVersion = version;
        }

        private void SyncDataOverlayVisibility()
        {
            bool keepOpenAuthorMessage = _isAuthorMessageVisible && !_config.IsAuthorMessageDismissed(ActiveAuthorMessageId);
            if (!keepOpenAuthorMessage && _isUpdateBannerPending && !_snoozedUpdateBannerForCurrentOpen && !_deferUpdateBannerUntilNextOpen && _pendingUpdateDownload != null)
            {
                WhatsNewPanel.Visibility = Visibility.Collapsed;
                UpdateAvailablePanel.Visibility = Visibility.Visible;
                AuthorMessagePanel.Visibility = Visibility.Collapsed;
                TrendCanvas.Visibility = Visibility.Collapsed;
            }
            else if (!keepOpenAuthorMessage && _isWhatsNewPending)
            {
                WhatsNewPanel.Visibility = Visibility.Visible;
                UpdateAvailablePanel.Visibility = Visibility.Collapsed;
                AuthorMessagePanel.Visibility = Visibility.Collapsed;
                TrendCanvas.Visibility = Visibility.Collapsed;
            }
            else if (keepOpenAuthorMessage)
            {
                WhatsNewPanel.Visibility = Visibility.Collapsed;
                UpdateAvailablePanel.Visibility = Visibility.Collapsed;
                AuthorMessagePanel.Visibility = Visibility.Visible;
                TrendCanvas.Visibility = Visibility.Collapsed;
            }
            else
            {
                if (_isAuthorMessageVisible && _config.IsAuthorMessageDismissed(ActiveAuthorMessageId))
                    _isAuthorMessageVisible = false;
                WhatsNewPanel.Visibility = Visibility.Collapsed;
                UpdateAvailablePanel.Visibility = Visibility.Collapsed;
                AuthorMessagePanel.Visibility = Visibility.Collapsed;
                TrendCanvas.Visibility = Visibility.Visible;
                if (_lastChartHistory != null)
                {
                    _lastChartSignature = string.Empty;
                    DrawChart(_lastChartHistory, _lastChartWindowStart, _lastChartWindowEnd, _lastChartHours, _lastChartUseMmol, _lastChartPredAvailable, _lastChartPredCurve);
                }
            }
            UpdateSeasonalThemeUi();
        }

        public void SetWhatsNewPending(bool pending, string? sinceVersion = null, string? sinceFullVersion = null)
        {
            _isWhatsNewPending = pending;
            if (pending)
            {
                if (!string.IsNullOrWhiteSpace(sinceVersion))
                    _whatsNewSinceVersion = sinceVersion.Trim();
                else if (!string.IsNullOrWhiteSpace(_config.LastSeenWhatsNewVersion))
                    _whatsNewSinceVersion = _config.LastSeenWhatsNewVersion.Trim();
                if (!string.IsNullOrWhiteSpace(sinceFullVersion))
                    _whatsNewSinceFullVersion = sinceFullVersion.Trim();
                else if (!string.IsNullOrWhiteSpace(_config.LastSeenChangelogVersion))
                    _whatsNewSinceFullVersion = _config.LastSeenChangelogVersion.Trim();
                else
                    _whatsNewSinceFullVersion = string.Empty;

                bool includeCurrent = L.IsBetaToStableSameBase(_whatsNewSinceFullVersion, AppVersionLabel);
                string effectiveSince = !string.IsNullOrWhiteSpace(_whatsNewSinceVersion)
                    ? _whatsNewSinceVersion
                    : _whatsNewSinceFullVersion;
                WhatsNewBodyList.ItemsSource = L.GetWhatsNewEntriesSince(effectiveSince, AppVersionLabel, includeCurrent);
            }
            else
            {
                _whatsNewSinceVersion = string.Empty;
                _whatsNewSinceFullVersion = string.Empty;
                WhatsNewBodyList.ItemsSource = null;
            }
            SyncDataOverlayVisibility();
        }

        private void PersistWhatsNewDismissed()
        {
            string baseVer = CurrentBaseVersionString;
            _config.LastSeenWhatsNewVersion = baseVer;
            _config.LastSeenChangelogVersion = AppVersionLabel;
            _savedSnapshot.LastSeenWhatsNewVersion = baseVer;
            _savedSnapshot.LastSeenChangelogVersion = AppVersionLabel;
            var diskCfg = AppConfig.Load();
            diskCfg.LastSeenWhatsNewVersion = baseVer;
            diskCfg.LastSeenChangelogVersion = AppVersionLabel;
            diskCfg.Save();
            _authorMessageHandledThisOpen = true;
            SetWhatsNewPending(false);
        }

        private void OnWhatsNewDismissClick(object sender, RoutedEventArgs e)
        {
            PersistWhatsNewDismissed();
        }

        private void OnWhatsNewBulletActionClick(object sender, RoutedEventArgs e)
        {
            string? target = (sender as FrameworkElement)?.Tag as string;
            PersistWhatsNewDismissed();
            if (string.Equals(target, "OpenAlarmsSettings", StringComparison.Ordinal))
            {
                ShowSettingsTab();
                bool prevInit = _isInitializing;
                _isInitializing = true;
                try
                {
                    AlarmPresentationExpander.IsExpanded = true;
                }
                finally
                {
                    _isInitializing = prevInit;
                }
                ScrollToAndHighlightAdvancedAlertsSection();
            }
            else if (string.Equals(target, "OpenWidgetSettings", StringComparison.Ordinal))
            {
                ShowSettingsTab();
                bool prevInit = _isInitializing;
                _isInitializing = true;
                try
                {
                    WidgetPropsExpander.IsExpanded = true;
                }
                finally
                {
                    _isInitializing = prevInit;
                }
                ScrollToAndHighlightWidgetStyleSection();
            }
        }

        private bool HasBlockingAlarmForAuthorMessage() =>
            _externalBlockingAlarmActive || _lastHasActiveAlarm || _lastPredictiveDirection != 0;

        public void SetActiveAlarmGuardState(bool isBlockingAlarmActive)
        {
            _externalBlockingAlarmActive = isBlockingAlarmActive;
            // Blocking applies only when opening the window; if the user is already reading AuthorMessagePanel, keep it open.
        }

        private void PersistAuthorMessageDismissed(string messageId)
        {
            if (string.IsNullOrWhiteSpace(messageId)) return;
            string cleanId = messageId.Trim();
            static void AddUnique(List<string> list, string id)
            {
                if (!list.Any(existing => string.Equals(existing, id, StringComparison.OrdinalIgnoreCase)))
                    list.Add(id);
            }
            AddUnique(_config.DismissedAuthorMessageIds, cleanId);
            AddUnique(_savedSnapshot.DismissedAuthorMessageIds, cleanId);
            _config.AuthorMessageSkipNextOpens = 0;
            _savedSnapshot.AuthorMessageSkipNextOpens = 0;
            try
            {
                var diskCfg = AppConfig.Load();
                AddUnique(diskCfg.DismissedAuthorMessageIds, cleanId);
                diskCfg.AuthorMessageSkipNextOpens = 0;
                diskCfg.Save();
            }
            catch
            {
                // Ignore transient disk write failures
            }
        }

        private void PersistAuthorMessageSkipNextOpens(int count)
        {
            int clamped = Math.Max(0, count);
            _config.AuthorMessageSkipNextOpens = clamped;
            _savedSnapshot.AuthorMessageSkipNextOpens = clamped;
            try
            {
                var diskCfg = AppConfig.Load();
                diskCfg.AuthorMessageSkipNextOpens = clamped;
                diskCfg.Save();
            }
            catch
            {
                // Ignore transient disk write failures
            }
        }

        private void DeferAuthorMessageIfWhatsNewClosedViaX()
        {
            if (!_isWhatsNewPending || _isWizardActive || !_config.HasCompletedOnboarding)
                return;
            if (_config.IsAuthorMessageDismissed(ActiveAuthorMessageId))
                return;
            if (_isUpdateBannerPending && !_snoozedUpdateBannerForCurrentOpen && _pendingUpdateDownload != null)
                return;
            PersistAuthorMessageSkipNextOpens(1);
        }

        private void PopulateAuthorMessageContent()
        {
            if (AuthorMsgTitleText == null) return;
            AuthorMsgTitleText.Text = L.T("AuthorMsgTitle");
            string body = L.T("AuthorMsg_01_Body");
            var paragraphs = body.Replace("\r\n", "\n")
                .Split(new[] { "\n\n" }, StringSplitOptions.RemoveEmptyEntries)
                .Select(p => p.Trim())
                .Where(p => p.Length > 0)
                .ToList();
            AuthorMsgParagraphsList.ItemsSource = paragraphs;
            AuthorMsgSupportBtn.Content = L.T("AuthorMsgBtnSupport");
            AuthorMsgCloseBtn.Content = L.T("AuthorMsgBtnClose");
        }

        private void TryEvaluateAuthorMessageForWindowOpen()
        {
            if (_authorMessageHandledThisOpen)
                return;
            if (_isWizardActive || !_config.HasCompletedOnboarding || _activeTabIndex != 0)
                return;
            if (_config.IsAuthorMessageDismissed(ActiveAuthorMessageId))
                return;
            if (_isWhatsNewPending)
                return;
            if (HasBlockingAlarmForAuthorMessage())
                return;

            bool hasPendingUpdate = _isUpdateBannerPending && !_snoozedUpdateBannerForCurrentOpen && !_deferUpdateBannerUntilNextOpen && _pendingUpdateDownload != null;
            if (hasPendingUpdate && !_preferAuthorMessageAfterUpdateLater)
                return;

            if (_config.AuthorMessageSkipNextOpens > 0)
            {
                PersistAuthorMessageSkipNextOpens(_config.AuthorMessageSkipNextOpens - 1);
                _authorMessageHandledThisOpen = true;
                return;
            }

            if (hasPendingUpdate && _preferAuthorMessageAfterUpdateLater)
            {
                _preferAuthorMessageAfterUpdateLater = false;
                _snoozedUpdateBannerForCurrentOpen = true;
            }

            _authorMessageHandledThisOpen = true;
            _isAuthorMessageVisible = true;
            PopulateAuthorMessageContent();
            AuthorMsgScrollViewer?.ScrollToHome();
            SyncDataOverlayVisibility();
        }

        private void OnAuthorMsgCloseClick(object sender, RoutedEventArgs e)
        {
            PersistAuthorMessageDismissed(ActiveAuthorMessageId);
            _isAuthorMessageVisible = false;
            _authorMessageHandledThisOpen = true;
            SyncDataOverlayVisibility();
        }

        private void OnAuthorMsgSupportClick(object sender, RoutedEventArgs e)
        {
            PersistAuthorMessageDismissed(ActiveAuthorMessageId);
            _isAuthorMessageVisible = false;
            _authorMessageHandledThisOpen = true;
            SyncDataOverlayVisibility();
            ShowAboutTab();

            bool prevInit = _isInitializing;
            _isInitializing = true;
            try
            {
                AboutLinksExpander.IsExpanded = true;
            }
            finally
            {
                _isInitializing = prevInit;
            }
            ScrollToAndHighlightAboutSupportSection();
        }

        private void CancelSupportHighlight()
        {
            _supportHighlightTimer?.Stop();
            if (AboutLinksHighlightOverlay != null)
                AboutLinksHighlightOverlay.Opacity = 0;
        }

        private void CancelAlertsHighlight()
        {
            _alertsHighlightTimer?.Stop();
            if (AdvancedAlertsHighlightOverlay != null)
                AdvancedAlertsHighlightOverlay.Opacity = 0;
        }

        private void CancelWidgetStyleHighlight()
        {
            _widgetStyleHighlightTimer?.Stop();
            if (WidgetStyleHighlightOverlay != null)
                WidgetStyleHighlightOverlay.Opacity = 0;
        }

        private void ScrollToAndHighlightAdvancedAlertsSection()
        {
            CancelAlertsHighlight();
            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() =>
            {
                if (!IsLoaded || !IsVisible || _activeTabIndex != 1 || _isWizardActive)
                    return;

                SettingsScrollViewer.UpdateLayout();
                double viewport = SettingsScrollViewer.ViewportHeight;
                if (viewport > 0 && SettingsScrollViewer.ScrollableHeight > 0)
                {
                    try
                    {
                        Point topLeft = AdvancedAlertsHighlightContainer.TransformToAncestor(SettingsScrollViewer).Transform(new Point(0, 0));
                        double top = topLeft.Y;
                        double bottom = top + AdvancedAlertsHighlightContainer.ActualHeight;
                        double targetOffset = AdvancedAlertsHighlightContainer.ActualHeight > viewport || top < 0
                            ? SettingsScrollViewer.VerticalOffset + top - AutoScrollMarginPx
                            : SettingsScrollViewer.VerticalOffset + (bottom - viewport) + AutoScrollMarginPx;
                        targetOffset = Math.Clamp(targetOffset, 0.0, SettingsScrollViewer.ScrollableHeight);
                        if (Math.Abs(targetOffset - SettingsScrollViewer.VerticalOffset) >= 1.0)
                        {
                            if (!SystemParameters.ClientAreaAnimation)
                            {
                                SettingsScrollViewer.ScrollToVerticalOffset(targetOffset);
                            }
                            else
                            {
                                _autoScrollViewer = SettingsScrollViewer;
                                _autoScrollFrom = SettingsScrollViewer.VerticalOffset;
                                _autoScrollTo = targetOffset;
                                _autoScrollStartTick = Environment.TickCount64;
                                if (_autoScrollTimer == null)
                                {
                                    _autoScrollTimer = new DispatcherTimer(DispatcherPriority.Render)
                                    {
                                        Interval = TimeSpan.FromMilliseconds(16)
                                    };
                                    _autoScrollTimer.Tick += OnAutoScrollTimerTick;
                                }
                                _autoScrollTimer.Start();
                            }
                        }
                    }
                    catch (InvalidOperationException)
                    {
                        // Visual tree not ready
                    }
                }

                AdvancedAlertsHighlightOverlay.Opacity = 1.0;
                _alertsHighlightStartTick = Environment.TickCount64;
                if (_alertsHighlightTimer == null)
                {
                    _alertsHighlightTimer = new DispatcherTimer(DispatcherPriority.Render)
                    {
                        Interval = TimeSpan.FromMilliseconds(32)
                    };
                    _alertsHighlightTimer.Tick += OnAlertsHighlightTimerTick;
                }
                _alertsHighlightTimer.Start();
            }));
        }

        private void OnAlertsHighlightTimerTick(object? sender, EventArgs e)
        {
            if (!IsVisible || _activeTabIndex != 1 || _isWizardActive)
            {
                CancelAlertsHighlight();
                return;
            }
            double elapsed = Environment.TickCount64 - _alertsHighlightStartTick;
            if (!SystemParameters.ClientAreaAnimation)
            {
                if (elapsed >= SupportHighlightHoldMs + 600.0)
                    CancelAlertsHighlight();
                return;
            }
            if (elapsed <= SupportHighlightHoldMs)
            {
                AdvancedAlertsHighlightOverlay.Opacity = 1.0;
                return;
            }
            double fadeT = Math.Clamp((elapsed - SupportHighlightHoldMs) / SupportHighlightFadeMs, 0.0, 1.0);
            AdvancedAlertsHighlightOverlay.Opacity = 1.0 - fadeT;
            if (fadeT >= 1.0)
                CancelAlertsHighlight();
        }

        private void ScrollToAndHighlightWidgetStyleSection()
        {
            CancelWidgetStyleHighlight();
            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() =>
            {
                if (!IsLoaded || !IsVisible || _activeTabIndex != 1 || _isWizardActive)
                    return;

                SettingsScrollViewer.UpdateLayout();
                double viewport = SettingsScrollViewer.ViewportHeight;
                if (viewport > 0 && SettingsScrollViewer.ScrollableHeight > 0)
                {
                    try
                    {
                        Point topLeft = WidgetStyleHighlightContainer.TransformToAncestor(SettingsScrollViewer).Transform(new Point(0, 0));
                        double top = topLeft.Y;
                        double bottom = top + WidgetStyleHighlightContainer.ActualHeight;
                        double targetOffset = WidgetStyleHighlightContainer.ActualHeight > viewport || top < 0
                            ? SettingsScrollViewer.VerticalOffset + top - AutoScrollMarginPx
                            : SettingsScrollViewer.VerticalOffset + (bottom - viewport) + AutoScrollMarginPx;
                        targetOffset = Math.Clamp(targetOffset, 0.0, SettingsScrollViewer.ScrollableHeight);
                        if (Math.Abs(targetOffset - SettingsScrollViewer.VerticalOffset) >= 1.0)
                        {
                            if (!SystemParameters.ClientAreaAnimation)
                            {
                                SettingsScrollViewer.ScrollToVerticalOffset(targetOffset);
                            }
                            else
                            {
                                _autoScrollViewer = SettingsScrollViewer;
                                _autoScrollFrom = SettingsScrollViewer.VerticalOffset;
                                _autoScrollTo = targetOffset;
                                _autoScrollStartTick = Environment.TickCount64;
                                if (_autoScrollTimer == null)
                                {
                                    _autoScrollTimer = new DispatcherTimer(DispatcherPriority.Render)
                                    {
                                        Interval = TimeSpan.FromMilliseconds(16)
                                    };
                                    _autoScrollTimer.Tick += OnAutoScrollTimerTick;
                                }
                                _autoScrollTimer.Start();
                            }
                        }
                    }
                    catch (InvalidOperationException)
                    {
                        // Visual tree not ready
                    }
                }

                WidgetStyleHighlightOverlay.Opacity = 1.0;
                _widgetStyleHighlightStartTick = Environment.TickCount64;
                if (_widgetStyleHighlightTimer == null)
                {
                    _widgetStyleHighlightTimer = new DispatcherTimer(DispatcherPriority.Render)
                    {
                        Interval = TimeSpan.FromMilliseconds(32)
                    };
                    _widgetStyleHighlightTimer.Tick += OnWidgetStyleHighlightTimerTick;
                }
                _widgetStyleHighlightTimer.Start();
            }));
        }

        private void OnWidgetStyleHighlightTimerTick(object? sender, EventArgs e)
        {
            if (!IsVisible || _activeTabIndex != 1 || _isWizardActive)
            {
                CancelWidgetStyleHighlight();
                return;
            }
            double elapsed = Environment.TickCount64 - _widgetStyleHighlightStartTick;
            if (!SystemParameters.ClientAreaAnimation)
            {
                if (elapsed >= SupportHighlightHoldMs + 600.0)
                    CancelWidgetStyleHighlight();
                return;
            }
            if (elapsed <= SupportHighlightHoldMs)
            {
                WidgetStyleHighlightOverlay.Opacity = 1.0;
                return;
            }
            double fadeT = Math.Clamp((elapsed - SupportHighlightHoldMs) / SupportHighlightFadeMs, 0.0, 1.0);
            WidgetStyleHighlightOverlay.Opacity = 1.0 - fadeT;
            if (fadeT >= 1.0)
                CancelWidgetStyleHighlight();
        }

        private void ScrollToAndHighlightAboutSupportSection()
        {
            CancelSupportHighlight();
            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() =>
            {
                if (!IsLoaded || !IsVisible || _activeTabIndex != 2 || _isWizardActive)
                    return;

                AboutPanel.UpdateLayout();
                double viewport = AboutPanel.ViewportHeight;
                if (viewport > 0 && AboutPanel.ScrollableHeight > 0)
                {
                    try
                    {
                        Point topLeft = AboutLinksExpander.TransformToAncestor(AboutPanel).Transform(new Point(0, 0));
                        double top = topLeft.Y;
                        double bottom = top + AboutLinksExpander.ActualHeight;
                        double targetOffset = AboutLinksExpander.ActualHeight > viewport || top < 0
                            ? AboutPanel.VerticalOffset + top - AutoScrollMarginPx
                            : AboutPanel.VerticalOffset + (bottom - viewport) + AutoScrollMarginPx;
                        targetOffset = Math.Clamp(targetOffset, 0.0, AboutPanel.ScrollableHeight);
                        if (Math.Abs(targetOffset - AboutPanel.VerticalOffset) >= 1.0)
                        {
                            if (!SystemParameters.ClientAreaAnimation)
                            {
                                AboutPanel.ScrollToVerticalOffset(targetOffset);
                            }
                            else
                            {
                                _autoScrollViewer = AboutPanel;
                                _autoScrollFrom = AboutPanel.VerticalOffset;
                                _autoScrollTo = targetOffset;
                                _autoScrollStartTick = Environment.TickCount64;
                                if (_autoScrollTimer == null)
                                {
                                    _autoScrollTimer = new DispatcherTimer(DispatcherPriority.Render)
                                    {
                                        Interval = TimeSpan.FromMilliseconds(16)
                                    };
                                    _autoScrollTimer.Tick += OnAutoScrollTimerTick;
                                }
                                _autoScrollTimer.Start();
                            }
                        }
                    }
                    catch (InvalidOperationException)
                    {
                        // Visual tree not ready
                    }
                }

                AboutLinksHighlightOverlay.Opacity = 1.0;
                _supportHighlightStartTick = Environment.TickCount64;
                if (_supportHighlightTimer == null)
                {
                    _supportHighlightTimer = new DispatcherTimer(DispatcherPriority.Render)
                    {
                        Interval = TimeSpan.FromMilliseconds(32)
                    };
                    _supportHighlightTimer.Tick += OnSupportHighlightTimerTick;
                }
                _supportHighlightTimer.Start();
            }));
        }

        private void OnSupportHighlightTimerTick(object? sender, EventArgs e)
        {
            if (!IsVisible || _activeTabIndex != 2 || _isWizardActive)
            {
                CancelSupportHighlight();
                return;
            }
            double elapsed = Environment.TickCount64 - _supportHighlightStartTick;
            if (!SystemParameters.ClientAreaAnimation)
            {
                if (elapsed >= SupportHighlightHoldMs + 600.0)
                    CancelSupportHighlight();
                return;
            }
            if (elapsed <= SupportHighlightHoldMs)
            {
                AboutLinksHighlightOverlay.Opacity = 1.0;
                return;
            }
            double fadeT = Math.Clamp((elapsed - SupportHighlightHoldMs) / SupportHighlightFadeMs, 0.0, 1.0);
            AboutLinksHighlightOverlay.Opacity = 1.0 - fadeT;
            if (fadeT >= 1.0)
                CancelSupportHighlight();
        }

        private static DependencyObject? GetSafeParent(DependencyObject node)
        {
            if (node is Visual || node is System.Windows.Media.Media3D.Visual3D)
            {
                DependencyObject? visualParent = VisualTreeHelper.GetParent(node);
                if (visualParent != null)
                    return visualParent;
            }
            return LogicalTreeHelper.GetParent(node);
        }

        private static T? FindVisualChild<T>(DependencyObject root) where T : DependencyObject
        {
            int count = VisualTreeHelper.GetChildrenCount(root);
            for (int i = 0; i < count; i++)
            {
                DependencyObject child = VisualTreeHelper.GetChild(root, i);
                if (child is T match)
                    return match;
                T? nested = FindVisualChild<T>(child);
                if (nested != null)
                    return nested;
            }
            return null;
        }

        private static ComboBox? FindOpenComboBoxFromElement(DependencyObject? start)
        {
            DependencyObject? current = start;
            while (current != null)
            {
                if (current is ComboBox combo && combo.IsDropDownOpen)
                    return combo;
                if (current is Popup popup && popup.PlacementTarget is ComboBox targetCombo && targetCombo.IsDropDownOpen)
                    return targetCombo;
                current = GetSafeParent(current);
            }
            return null;
        }

        private static ScrollViewer? GetComboBoxPopupScrollViewer(ComboBox combo)
        {
            if (combo.Template?.FindName("PART_DropDownScrollViewer", combo) is ScrollViewer namedSv)
                return namedSv;
            if (combo.Template?.FindName("PART_Popup", combo) is Popup popup && popup.Child != null)
                return FindVisualChild<ScrollViewer>(popup.Child);
            return null;
        }

        private static void ScrollPopupSmoothly(ComboBox combo, MouseWheelEventArgs e)
        {
            if (e.Delta != 0)
            {
                ScrollViewer? popupSv = GetComboBoxPopupScrollViewer(combo);
                if (popupSv != null && popupSv.ScrollableHeight > 0)
                {
                    double nextOffset = Math.Clamp(popupSv.VerticalOffset - (e.Delta * 0.4), 0.0, popupSv.ScrollableHeight);
                    popupSv.ScrollToVerticalOffset(nextOffset);
                }
            }
            e.Handled = true;
        }

        private void OnComboBoxPreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
            if (sender is ComboBox combo && combo.IsDropDownOpen)
            {
                ScrollPopupSmoothly(combo, e);
            }
        }

        private void OnComboBoxPopupPreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
            if (sender is not ScrollViewer sv)
                return;
            if (e.Delta != 0 && sv.ScrollableHeight > 0)
            {
                double nextOffset = Math.Clamp(sv.VerticalOffset - (e.Delta * 0.4), 0.0, sv.ScrollableHeight);
                sv.ScrollToVerticalOffset(nextOffset);
            }
            e.Handled = true;
        }

        private void OnScrollViewerManipulationBoundaryFeedback(object sender, ManipulationBoundaryFeedbackEventArgs e)
        {
            e.Handled = true;
        }

        private void OnScrollViewerPreviewTouchDown(object? sender, TouchEventArgs e)
        {
            CancelExpanderAutoScroll();
        }

        private void OnScrollViewerPreviewMouseDown(object sender, MouseButtonEventArgs e)
        {
            CancelExpanderAutoScroll();
        }

        private void OnScrollViewerManipulationStarting(object? sender, ManipulationStartingEventArgs e)
        {
            CancelExpanderAutoScroll();
        }

        private void CancelExpanderAutoScroll()
        {
            _autoScrollSeq++;
            _autoScrollTimer?.Stop();
            _autoScrollViewer = null;
        }

        private void ScheduleExpanderAutoScroll(Expander exp, ScrollViewer sv)
        {
            CancelExpanderAutoScroll();
            if (_isInitializing || !IsLoaded || !exp.IsExpanded)
                return;

            int seq = _autoScrollSeq;
            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, new Action(() =>
            {
                if (seq != _autoScrollSeq || !IsLoaded || !IsVisible || _isInitializing || !exp.IsExpanded || !sv.IsVisible || !exp.IsVisible)
                    return;

                sv.UpdateLayout();
                double viewport = sv.ViewportHeight;
                if (viewport <= 0 || sv.ScrollableHeight <= 0)
                    return;

                Point topLeft;
                try
                {
                    topLeft = exp.TransformToAncestor(sv).Transform(new Point(0, 0));
                }
                catch (InvalidOperationException)
                {
                    return;
                }

                double top = topLeft.Y;
                double bottom = top + exp.ActualHeight;
                if (top >= 0 && bottom <= viewport)
                    return;

                double targetOffset;
                if (exp.ActualHeight > viewport || top < 0)
                    targetOffset = sv.VerticalOffset + top - AutoScrollMarginPx;
                else
                    targetOffset = sv.VerticalOffset + (bottom - viewport) + AutoScrollMarginPx;

                targetOffset = Math.Clamp(targetOffset, 0.0, sv.ScrollableHeight);
                if (Math.Abs(targetOffset - sv.VerticalOffset) < 1.0)
                    return;

                if (!SystemParameters.ClientAreaAnimation)
                {
                    sv.ScrollToVerticalOffset(targetOffset);
                    return;
                }

                _autoScrollViewer = sv;
                _autoScrollFrom = sv.VerticalOffset;
                _autoScrollTo = targetOffset;
                _autoScrollStartTick = Environment.TickCount64;
                if (_autoScrollTimer == null)
                {
                    _autoScrollTimer = new DispatcherTimer(DispatcherPriority.Render)
                    {
                        Interval = TimeSpan.FromMilliseconds(16)
                    };
                    _autoScrollTimer.Tick += OnAutoScrollTimerTick;
                }
                _autoScrollTimer.Start();
            }));
        }

        private void OnAutoScrollTimerTick(object? sender, EventArgs e)
        {
            if (_autoScrollViewer == null || !IsVisible)
            {
                CancelExpanderAutoScroll();
                return;
            }

            double elapsed = Environment.TickCount64 - _autoScrollStartTick;
            double t = Math.Clamp(elapsed / AutoScrollDurationMs, 0.0, 1.0);
            double eased = 1.0 - Math.Pow(1.0 - t, 3.0);
            double current = Math.Clamp(_autoScrollFrom + ((_autoScrollTo - _autoScrollFrom) * eased), 0.0, _autoScrollViewer.ScrollableHeight);
            _autoScrollViewer.ScrollToVerticalOffset(current);
            if (t >= 1.0)
                CancelExpanderAutoScroll();
        }

        private void OnScrollViewerPreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
            ComboBox? openCombo = FindOpenComboBoxFromElement(Mouse.Captured as DependencyObject)
                                  ?? FindOpenComboBoxFromElement(e.OriginalSource as DependencyObject);
            if (openCombo != null)
            {
                ScrollPopupSmoothly(openCombo, e);
                return;
            }

            CancelExpanderAutoScroll();
            if (sender is not ScrollViewer sv || sv.ScrollableHeight <= 0 || e.Delta == 0)
                return;

            double nextOffset = Math.Clamp(sv.VerticalOffset - (e.Delta * 0.4), 0.0, sv.ScrollableHeight);
            sv.ScrollToVerticalOffset(nextOffset);
            e.Handled = true;
        }

        private void OnSettingsExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandConnectionSection = ConnectionExpander.IsExpanded;
            _config.ExpandWidgetSection = WidgetPropsExpander.IsExpanded;
            _config.ExpandTargetChartSection = TargetsChartExpander.IsExpanded;
            _config.ExpandAlarmsSection = AlarmsExpander.IsExpanded;
            _config.ExpandPredictiveAlarmsSection = PredictiveAlarmsExpander.IsExpanded;
            _config.ExpandAlarmPresentationSection = AlarmPresentationExpander.IsExpanded;
            _config.ExpandGeneralSection = GeneralExpander.IsExpanded;
            _savedSnapshot.ExpandConnectionSection = _config.ExpandConnectionSection;
            _savedSnapshot.ExpandWidgetSection = _config.ExpandWidgetSection;
            _savedSnapshot.ExpandTargetChartSection = _config.ExpandTargetChartSection;
            _savedSnapshot.ExpandAlarmsSection = _config.ExpandAlarmsSection;
            _savedSnapshot.ExpandPredictiveAlarmsSection = _config.ExpandPredictiveAlarmsSection;
            _savedSnapshot.ExpandAlarmPresentationSection = _config.ExpandAlarmPresentationSection;
            _savedSnapshot.ExpandGeneralSection = _config.ExpandGeneralSection;
            _savedSnapshot.Save();
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, SettingsScrollViewer);
            else
                CancelExpanderAutoScroll();
        }

        private void OnAboutCommunityExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutCommunitySection = AboutCommunityExpander.IsExpanded;
            _savedSnapshot.ExpandAboutCommunitySection = _config.ExpandAboutCommunitySection;
            _savedSnapshot.Save();
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, AboutPanel);
            else
                CancelExpanderAutoScroll();
        }

        private void OnAboutHelpExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutHelpSection = AboutHelpExpander.IsExpanded;
            _savedSnapshot.ExpandAboutHelpSection = _config.ExpandAboutHelpSection;
            _savedSnapshot.Save();
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, AboutPanel);
            else
                CancelExpanderAutoScroll();
        }

        private void OnAboutContactExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutContactSection = AboutContactExpander.IsExpanded;
            _savedSnapshot.ExpandAboutContactSection = _config.ExpandAboutContactSection;
            _savedSnapshot.Save();
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, AboutPanel);
            else
                CancelExpanderAutoScroll();
        }

        private void OnAboutLinksExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutLinksSection = AboutLinksExpander.IsExpanded;
            _savedSnapshot.ExpandAboutLinksSection = _config.ExpandAboutLinksSection;
            _savedSnapshot.Save();
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, AboutPanel);
            else
                CancelExpanderAutoScroll();
        }

        private void OnWizMoreLanguagesExpanded(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            if (IsLoaded && sender is Expander exp && exp.IsExpanded)
                ScheduleExpanderAutoScroll(exp, WizardPanel);
        }

        private void OnWizMoreLanguagesCollapsed(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            CancelExpanderAutoScroll();
        }

        private void HookSettingsDirtyTracking()
        {
            TextChangedEventHandler onVisualText = (_, _) => OnSettingsInputEdited(affectsVisuals: true);
            TextChangedEventHandler onNonVisualText = (_, _) => OnSettingsInputEdited(affectsVisuals: false);
            SelectionChangedEventHandler onVisualCombo = (_, _) => OnSettingsInputEdited(affectsVisuals: true);
            SelectionChangedEventHandler onNonVisualCombo = (_, _) => OnSettingsInputEdited(affectsVisuals: false);
            RoutedEventHandler onVisualCheck = (_, _) => OnSettingsInputEdited(affectsVisuals: true);
            RoutedEventHandler onNonVisualCheck = (_, _) => OnSettingsInputEdited(affectsVisuals: false);

            // EmailBox, PasswordBox, and RegionCombo belong to the standalone inline login form (submitted via InlineLoginSubmitBtn).
            PollMinBox.TextChanged += (_, _) =>
            {
                if (_isInitializing) return;
                int minStale = GetMinStaleMinutes();
                if (TryParseFlexibleInt(StaleMinutesBox.Text, out int curStale) && curStale < minStale)
                {
                    bool prevInit = _isInitializing;
                    _isInitializing = true;
                    StaleMinutesBox.Text = minStale.ToString(CultureInfo.InvariantCulture);
                    _isInitializing = prevInit;
                }
                OnSettingsInputEdited(affectsVisuals: false);
            };

            OffsetBox.TextChanged += onVisualText;
            RightOffsetBox.TextChanged += onVisualText;
            StaleMinutesBox.TextChanged += onNonVisualText;
            TargetLowBox.TextChanged += onNonVisualText;
            TargetHighBox.TextChanged += onNonVisualText;
            ChartHoursBox.TextChanged += onVisualText;
            LowAlarmBox.TextChanged += onNonVisualText;
            HighAlarmBox.TextChanged += onNonVisualText;
            SnoozeMinutesBox.TextChanged += onNonVisualText;

            TargetLowBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(TargetLowBox, UnitCombo.SelectedIndex == 0, false, null, TargetHighBox, _config.TargetLowMgDl);
            TargetHighBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(TargetHighBox, UnitCombo.SelectedIndex == 0, true, TargetLowBox, null, _config.TargetHighMgDl);
            LowAlarmBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(LowAlarmBox, UnitCombo.SelectedIndex == 0, false, null, HighAlarmBox, _config.LowThresholdMgDl);
            HighAlarmBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(HighAlarmBox, UnitCombo.SelectedIndex == 0, true, LowAlarmBox, null, _config.HighThresholdMgDl);

            WizTargetLowBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(WizTargetLowBox, _config.Unit == GlucoseUnit.MmolL, false, null, WizTargetHighBox, _config.TargetLowMgDl);
            WizTargetHighBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(WizTargetHighBox, _config.Unit == GlucoseUnit.MmolL, true, WizTargetLowBox, null, _config.TargetHighMgDl);
            WizLowAlarmBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(WizLowAlarmBox, _config.Unit == GlucoseUnit.MmolL, false, null, WizHighAlarmBox, _config.LowThresholdMgDl);
            WizHighAlarmBox.LostFocus += (_, _) => SyncThresholdBoxesOnLostFocus(WizHighAlarmBox, _config.Unit == GlucoseUnit.MmolL, true, WizLowAlarmBox, null, _config.HighThresholdMgDl);

            WidgetSizeCombo.SelectionChanged += onVisualCombo;
            WidgetBorderWidthCombo.SelectionChanged += onVisualCombo;
            WidgetFrameModeCombo.SelectionChanged += (_, _) =>
            {
                UpdateWidgetFrameControlsEnabled();
                OnSettingsInputEdited(affectsVisuals: true);
            };
            FramelessAlarmStyleCombo.SelectionChanged += (_, _) =>
            {
                UpdateWidgetFrameControlsEnabled();
                OnSettingsInputEdited(affectsVisuals: true);
            };
            WidgetMainFontSizeCombo.SelectionChanged += onVisualCombo;
            WidgetSecondaryFontSizeCombo.SelectionChanged += onVisualCombo;
            PlacementCombo.SelectionChanged += (_, _) =>
            {
                UpdatePlacementDependentControls();
                OnSettingsInputEdited(affectsVisuals: true);
            };
            MonitorCombo.SelectionChanged += onVisualCombo;
            TaskbarAlignmentCombo.SelectionChanged += (_, _) =>
            {
                UpdatePlacementDependentControls();
                OnSettingsInputEdited(affectsVisuals: true);
            };
            AgeFormatCombo.SelectionChanged += onVisualCombo;
            TrendArrowModeCombo.SelectionChanged += onVisualCombo;
            ThemeCombo.SelectionChanged += onVisualCombo;
            FontSizeCombo.SelectionChanged += onVisualCombo;
            SensorDurationCombo.SelectionChanged += onNonVisualCombo;

            ShowNameHeaderCheck.Checked += onVisualCheck;
            ShowNameHeaderCheck.Unchecked += onVisualCheck;
            ShowUnitCheck.Checked += onVisualCheck;
            ShowUnitCheck.Unchecked += onVisualCheck;
            ShowDeltaCheck.Checked += onVisualCheck;
            ShowDeltaCheck.Unchecked += onVisualCheck;
            RoutedEventHandler onShowAgeCheck = (_, _) =>
            {
                UpdateAgeFormatPanelEnabled();
                OnSettingsInputEdited(affectsVisuals: true);
            };
            ShowAgeCheck.Checked += onShowAgeCheck;
            ShowAgeCheck.Unchecked += onShowAgeCheck;
            EnableStaleGrayCheck.Checked += onNonVisualCheck;
            EnableStaleGrayCheck.Unchecked += onNonVisualCheck;
            RoutedEventHandler onBlinkAlarmCheck = (_, _) =>
            {
                UpdateAlarmThresholdControlsEnabled();
                OnSettingsInputEdited(affectsVisuals: false);
            };
            BlinkAlarmCheck.Checked += onBlinkAlarmCheck;
            BlinkAlarmCheck.Unchecked += onBlinkAlarmCheck;
            CriticalLowRealertCheck.Checked += onBlinkAlarmCheck;
            CriticalLowRealertCheck.Unchecked += onBlinkAlarmCheck;
            VisualAlarmCheck.Checked += onBlinkAlarmCheck;
            VisualAlarmCheck.Unchecked += onBlinkAlarmCheck;
            AdvancedAlertsCheck.Checked += onBlinkAlarmCheck;
            AdvancedAlertsCheck.Unchecked += onBlinkAlarmCheck;
            AdvModeSoundOnlyRadio.Checked += onBlinkAlarmCheck;
            AdvModeSoundAndToastRadio.Checked += onBlinkAlarmCheck;
            ShowNameInToastCheck.Checked += onNonVisualCheck;
            ShowNameInToastCheck.Unchecked += onNonVisualCheck;
            NotifyOnUpdateToastCheck.Checked += onNonVisualCheck;
            NotifyOnUpdateToastCheck.Unchecked += onNonVisualCheck;
            LowRepeatCombo.SelectionChanged += (_, _) => OnSettingsInputEdited(affectsVisuals: false);
            HighRepeatCombo.SelectionChanged += (_, _) => OnSettingsInputEdited(affectsVisuals: false);
            RoutedEventHandler onAlarmVisualModeRadio = (_, _) =>
            {
                UpdateAlarmThresholdControlsEnabled();
                OnSettingsInputEdited(affectsVisuals: false);
            };
            AlarmModeBlinkRadio.Checked += onAlarmVisualModeRadio;
            AlarmModeSolidRadio.Checked += onAlarmVisualModeRadio;
            RoutedEventHandler onPredictiveCheck = (_, _) =>
            {
                UpdateAlarmThresholdControlsEnabled();
                OnSettingsInputEdited(affectsVisuals: false);
            };
            PredictiveAlarmsCheck.Checked += onPredictiveCheck;
            PredictiveAlarmsCheck.Unchecked += onPredictiveCheck;
            PredictiveThresholdSourceCombo.SelectionChanged += (_, _) =>
            {
                UpdateAlarmThresholdControlsEnabled();
                SyncPredictiveLeadLabels();
                OnSettingsInputEdited(affectsVisuals: false);
            };
            PredictiveLeadCombo.SelectionChanged += (_, _) =>
            {
                SyncPredictiveLeadLabels();
                OnSettingsInputEdited(affectsVisuals: false);
            };
            ShowOverFullscreenOnAlarmCheck.Checked += onNonVisualCheck;
            ShowOverFullscreenOnAlarmCheck.Unchecked += onNonVisualCheck;
            KeepBorderOnTimedSnoozeCheck.Checked += onVisualCheck;
            KeepBorderOnTimedSnoozeCheck.Unchecked += onVisualCheck;

            AutoStartCheck.Checked += onNonVisualCheck;
            AutoStartCheck.Unchecked += onNonVisualCheck;
            RoutedEventHandler onBetaCheck = (_, _) =>
            {
                if (_isInitializing) return;
                OnSettingsInputEdited(affectsVisuals: false);
                BetaChannelPreferenceChanged?.Invoke(IncludeBetaUpdatesCheck.IsChecked == true);
            };
            IncludeBetaUpdatesCheck.Checked += onBetaCheck;
            IncludeBetaUpdatesCheck.Unchecked += onBetaCheck;
            ShowWhatsNewCheck.Checked += onNonVisualCheck;
            ShowWhatsNewCheck.Unchecked += onNonVisualCheck;
            CloseWindowOnlyWithXCheck.Checked += onNonVisualCheck;
            CloseWindowOnlyWithXCheck.Unchecked += onNonVisualCheck;
            RoutedEventHandler onSeasonalCheck = (_, _) =>
            {
                OnSettingsInputEdited(affectsVisuals: true);
                UpdateSeasonalThemeUi();
            };
            EnableSeasonalThemesCheck.Checked += onSeasonalCheck;
            EnableSeasonalThemesCheck.Unchecked += onSeasonalCheck;
            OledPixelShiftCheck.Checked += onVisualCheck;
            OledPixelShiftCheck.Unchecked += onVisualCheck;
        }

        private void ApplySettingsPreviewToConfig()
        {
            if (_isInitializing || _isWizardActive) return;

            bool useMmol = UnitCombo.SelectedIndex == 0;
            _config.Unit = useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl;

            if (TryParseFlexibleInt(ChartHoursBox.Text, out int chartHrs))
                _config.ChartHours = Math.Clamp(chartHrs, 1, 24);
            if (TryParseFlexibleInt(OffsetBox.Text, out int offset))
                _config.LeftOffsetPx = Math.Clamp(offset, 0, 7680);
            if (TryParseFlexibleInt(RightOffsetBox.Text, out int rightOffset))
                _config.RightOffsetPx = Math.Clamp(rightOffset, 0, 7680);

            _config.AgeFormat = AgeFormatCombo.SelectedIndex == 1 ? AgeDisplayMode.Seconds : AgeDisplayMode.Minutes;
            _config.TrendArrowMode = TrendArrowModeCombo.SelectedIndex == 1 ? TrendArrowMode.Extended : TrendArrowMode.Official;
            _config.WidgetSize = WidgetSizeCombo.SelectedIndex == 1 ? WidgetSizeMode.Compact : WidgetSizeMode.Standard;
            _config.WidgetBorderWidth = WidgetBorderWidthCombo.SelectedIndex == 1 ? WidgetBorderWidthMode.Standard : WidgetBorderWidthMode.Thin;
            _config.WidgetFrameMode = WidgetFrameModeCombo.SelectedIndex == 1 ? WidgetFrameMode.Frameless : WidgetFrameMode.Classic;
            _config.FramelessAlarmStyle = FramelessAlarmStyleCombo.SelectedIndex == 1 ? FramelessAlarmStyle.ElementsOnly : FramelessAlarmStyle.BorderAndTint;
            _config.WidgetMainFontSize = (WidgetMainFontSize)Math.Clamp(WidgetMainFontSizeCombo.SelectedIndex, 0, 4);
            _config.WidgetSecondaryFontSize = (WidgetSecondaryFontSize)Math.Clamp(WidgetSecondaryFontSizeCombo.SelectedIndex, 0, 4);

            _config.Placement = PlacementCombo.SelectedIndex switch
            {
                0 => PlacementMode.Both,
                1 => PlacementMode.TaskbarLeftOnly,
                _ => PlacementMode.TrayOnly
            };
            ResolveSettingsMonitorSelection(
                GetSelectedMonitorChoice(MonitorCombo),
                out string previewPrefId,
                out string previewPrefLabel,
                out bool previewTempFallback);
            _config.PreferredDisplayId = previewPrefId;
            _config.PreferredDisplayLabel = previewPrefLabel;
            _config.TemporaryFallbackToPrimary = previewTempFallback;
            _config.TaskbarAlignment = TaskbarAlignmentCombo.SelectedIndex == 1
                ? TaskbarAlignment.Right
                : TaskbarAlignment.Left;
            _config.Theme = ThemeCombo.SelectedIndex switch
            {
                0 => TaskbarThemeMode.Auto,
                1 => TaskbarThemeMode.Dark,
                3 => TaskbarThemeMode.Oled,
                _ => TaskbarThemeMode.Light
            };
            _config.FontSize = FontSizeCombo.SelectedIndex switch
            {
                1 => AppFontSize.Larger,
                2 => AppFontSize.Largest,
                _ => AppFontSize.Minimalist
            };
            _config.Language = L.GetSelectedLanguage(LanguageCombo);

            _config.ShowPatientNameInHeader = ShowNameHeaderCheck.IsChecked == true;
            _config.ShowUnitInTaskbar = ShowUnitCheck.IsChecked == true;
            _config.ShowDeltaInTaskbar = ShowDeltaCheck.IsChecked == true;
            _config.ShowAgeInTaskbar = ShowAgeCheck.IsChecked == true;
            _config.EnableSeasonalThemes = EnableSeasonalThemesCheck.IsChecked == true;
            _config.OledPixelShift = OledPixelShiftCheck.IsChecked == true;
            _config.KeepBorderOnTimedSnooze = KeepBorderOnTimedSnoozeCheck.IsChecked == true;
            if (_draftProfiles.Count > 0)
            {
                _config.Profiles = _draftProfiles.Select(p => p.Clone()).ToList();
            }

            UpdateHeaderPatientVisibility();
            ApplyTheme(ResolveThemeKind());
            ApplyFontScale(_config.FontSize);
            UpdateSeasonalThemeUi();
        }

        private void OnSettingsInputEdited(bool affectsVisuals)
        {
            if (_isInitializing) return;
            UpdateSaveButtonDirtyState();
            if (affectsVisuals && !_isWizardActive)
            {
                ApplySettingsPreviewToConfig();
                SettingsLivePreviewRequested?.Invoke();
            }
        }

        private static bool ThresholdBoxDiffers(TextBox box, int savedMg, bool useMmol)
        {
            string expected = FormatThreshold(savedMg, useMmol);
            if (TryParseFlexibleDouble(box.Text, out double actualDisp) &&
                TryParseFlexibleDouble(expected, out double expectedDisp))
            {
                return Math.Abs(Math.Round(actualDisp, useMmol ? 1 : 0) - Math.Round(expectedDisp, useMmol ? 1 : 0)) > 0.01;
            }
            return !string.Equals(box.Text.Trim(), expected, StringComparison.Ordinal);
        }

        private static string GetSelectedRegionTag(ComboBox combo)
        {
            if (combo.SelectedItem is ComboBoxItem regItem)
                return (regItem.Tag?.ToString() ?? regItem.Content?.ToString() ?? "auto").Trim().ToLowerInvariant();
            return "auto";
        }

        private bool ComputeSettingsDirty()
        {
            if ((ShowNameHeaderCheck.IsChecked == true) != _savedSnapshot.ShowPatientNameInHeader) return true;
            var savedProfs = _savedSnapshot.Profiles ?? new List<GlucoseProfile>();
            if (_draftProfiles.Count != savedProfs.Count) return true;
            for (int i = 0; i < _draftProfiles.Count; i++)
            {
                var d = _draftProfiles[i];
                var s = savedProfs[i];
                if (!string.Equals(d.ProfileId, s.ProfileId, StringComparison.OrdinalIgnoreCase)) return true;
                if (d.NameMode != s.NameMode) return true;
                if (!string.Equals((d.CustomName ?? string.Empty).Trim(), (s.CustomName ?? string.Empty).Trim(), StringComparison.Ordinal)) return true;
                if (d.ShowOnTaskbar != s.ShowOnTaskbar) return true;
                if (d.ResolveShowNameInWidget(_draftProfiles.Count) != s.ResolveShowNameInWidget(savedProfs.Count)) return true;
            }
            if ((WidgetSizeCombo.SelectedIndex == 1 ? WidgetSizeMode.Compact : WidgetSizeMode.Standard) != _savedSnapshot.WidgetSize) return true;
            if ((WidgetBorderWidthCombo.SelectedIndex == 1 ? WidgetBorderWidthMode.Standard : WidgetBorderWidthMode.Thin) != _savedSnapshot.WidgetBorderWidth) return true;
            if ((WidgetFrameModeCombo.SelectedIndex == 1 ? WidgetFrameMode.Frameless : WidgetFrameMode.Classic) != _savedSnapshot.WidgetFrameMode) return true;
            if ((FramelessAlarmStyleCombo.SelectedIndex == 1 ? FramelessAlarmStyle.ElementsOnly : FramelessAlarmStyle.BorderAndTint) != _savedSnapshot.FramelessAlarmStyle) return true;
            if ((WidgetMainFontSize)Math.Clamp(WidgetMainFontSizeCombo.SelectedIndex, 0, 4) != _savedSnapshot.WidgetMainFontSize) return true;
            if ((WidgetSecondaryFontSize)Math.Clamp(WidgetSecondaryFontSizeCombo.SelectedIndex, 0, 4) != _savedSnapshot.WidgetSecondaryFontSize) return true;
            var selPlacement = PlacementCombo.SelectedIndex switch
            {
                0 => PlacementMode.Both,
                1 => PlacementMode.TaskbarLeftOnly,
                _ => PlacementMode.TrayOnly
            };
            if (selPlacement != _savedSnapshot.Placement) return true;
            ResolveSettingsMonitorSelection(
                GetSelectedMonitorChoice(MonitorCombo),
                out string selPrefId,
                out string selPrefLabel,
                out bool selTempFallback);
            if (!string.Equals(selPrefId, (_savedSnapshot.PreferredDisplayId ?? string.Empty).Trim(), StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(selPrefLabel, (_savedSnapshot.PreferredDisplayLabel ?? string.Empty).Trim(), StringComparison.Ordinal) ||
                selTempFallback != _savedSnapshot.TemporaryFallbackToPrimary)
            {
                return true;
            }
            var selAlignment = TaskbarAlignmentCombo.SelectedIndex == 1 ? TaskbarAlignment.Right : TaskbarAlignment.Left;
            if (selAlignment != _savedSnapshot.TaskbarAlignment) return true;
            if (!TryParseFlexibleInt(OffsetBox.Text, out int off) || Math.Clamp(off, 0, 7680) != _savedSnapshot.LeftOffsetPx) return true;
            if (!TryParseFlexibleInt(RightOffsetBox.Text, out int roff) || Math.Clamp(roff, 0, 7680) != _savedSnapshot.RightOffsetPx) return true;
            if ((ShowUnitCheck.IsChecked == true) != _savedSnapshot.ShowUnitInTaskbar) return true;
            if ((ShowDeltaCheck.IsChecked == true) != _savedSnapshot.ShowDeltaInTaskbar) return true;
            if ((ShowAgeCheck.IsChecked == true) != _savedSnapshot.ShowAgeInTaskbar) return true;
            if ((EnableStaleGrayCheck.IsChecked == true) != _savedSnapshot.EnableStaleGrayout) return true;
            if ((AgeFormatCombo.SelectedIndex == 1 ? AgeDisplayMode.Seconds : AgeDisplayMode.Minutes) != _savedSnapshot.AgeFormat) return true;
            if (!TryParseFlexibleInt(StaleMinutesBox.Text, out int staleM) || Math.Clamp(staleM, GetMinStaleMinutes(), 180) != _savedSnapshot.StaleMinutes) return true;

            bool useMmol = UnitCombo.SelectedIndex == 0;
            if ((useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl) != _savedSnapshot.Unit) return true;
            int savedPollMin = Math.Clamp((int)Math.Round(_savedSnapshot.PollIntervalSeconds / 60.0), 1, 5);
            if (!TryParseFlexibleInt(PollMinBox.Text, out int pollMin) || Math.Clamp(pollMin, 1, 5) != savedPollMin) return true;
            if (ThresholdBoxDiffers(TargetLowBox, ClampThresholdLowMg(_savedSnapshot.TargetLowMgDl), useMmol)) return true;
            if (ThresholdBoxDiffers(TargetHighBox, ClampThresholdHighMg(_savedSnapshot.TargetHighMgDl, _savedSnapshot.TargetLowMgDl), useMmol)) return true;
            if (!TryParseFlexibleInt(ChartHoursBox.Text, out int ch) || Math.Clamp(ch, 1, 24) != _savedSnapshot.ChartHours) return true;

            var selTrendMode = TrendArrowModeCombo.SelectedIndex == 1 ? TrendArrowMode.Extended : TrendArrowMode.Official;
            if (selTrendMode != _savedSnapshot.TrendArrowMode) return true;

            if (ThresholdBoxDiffers(LowAlarmBox, ClampThresholdLowMg(_savedSnapshot.LowThresholdMgDl), useMmol)) return true;
            if (ThresholdBoxDiffers(HighAlarmBox, ClampThresholdHighMg(_savedSnapshot.HighThresholdMgDl, _savedSnapshot.LowThresholdMgDl), useMmol)) return true;
            if (!TryParseFlexibleInt(SnoozeMinutesBox.Text, out int sn) || Math.Clamp(sn, 1, 240) != _savedSnapshot.SnoozeMinutes) return true;
            if ((BlinkAlarmCheck.IsChecked == true) != _savedSnapshot.EnableAlarms) return true;
            if ((CriticalLowRealertCheck.IsChecked == true) != _savedSnapshot.CriticalLowRealert) return true;
            if ((VisualAlarmCheck.IsChecked == true) != _savedSnapshot.EnableVisualAlarm) return true;
            var selAlarmVisualMode = AlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;
            if (selAlarmVisualMode != _savedSnapshot.AlarmVisualMode) return true;
            if ((AdvancedAlertsCheck.IsChecked == true) != _savedSnapshot.EnableAdvancedAlerts) return true;
            var selAdvMode = AdvModeSoundOnlyRadio.IsChecked == true ? AdvancedAlertMode.SoundOnly : AdvancedAlertMode.SoundAndToast;
            if (selAdvMode != _savedSnapshot.AdvancedAlertMode) return true;
            bool savedShowNameInToast = _savedSnapshot.ResolveShowNameInToast(_savedSnapshot.Profiles?.Count ?? 0);
            if ((ShowNameInToastCheck.IsChecked == true) != savedShowNameInToast) return true;
            if (GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.Low, _savedSnapshot.LowAlarmSound) != ToastProtocolSecurity.NormalizeSoundKey(_savedSnapshot.LowAlarmSound, AlertSoundChannel.Low)) return true;
            if (GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.High, _savedSnapshot.HighAlarmSound) != ToastProtocolSecurity.NormalizeSoundKey(_savedSnapshot.HighAlarmSound, AlertSoundChannel.High)) return true;
            if (GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.Predictive, _savedSnapshot.PredictiveAlarmSound) != ToastProtocolSecurity.NormalizeSoundKey(_savedSnapshot.PredictiveAlarmSound, AlertSoundChannel.Predictive)) return true;
            if (!string.IsNullOrEmpty(GetDictOrNull(_settingsPendingCustomPaths, AlertSoundChannel.Low))) return true;
            if (!string.IsNullOrEmpty(GetDictOrNull(_settingsPendingCustomPaths, AlertSoundChannel.High))) return true;
            if (!string.IsNullOrEmpty(GetDictOrNull(_settingsPendingCustomPaths, AlertSoundChannel.Predictive))) return true;
            if (LowRepeatIndexToMinutes(LowRepeatCombo.SelectedIndex) != AlertPolicy.ClampLowRepeatMinutes(_savedSnapshot.LowAlarmRepeatMinutes)) return true;
            if (HighRepeatIndexToMinutes(HighRepeatCombo.SelectedIndex) != AlertPolicy.ClampHighRepeatMinutes(_savedSnapshot.HighAlarmRepeatMinutes)) return true;
            if ((PredictiveAlarmsCheck.IsChecked == true) != _savedSnapshot.EnablePredictiveAlarms) return true;
            var selPredSource = PredictiveThresholdSourceCombo.SelectedIndex == 1
                ? PredictiveThresholdSource.TargetRange
                : PredictiveThresholdSource.AlarmThresholds;
            if (selPredSource != _savedSnapshot.PredictiveThresholdSource) return true;
            if (LeadIndexToMinutes(PredictiveLeadCombo.SelectedIndex) != AppConfig.ClampPredictiveLeadMinutes(_savedSnapshot.PredictiveLeadMinutes)) return true;
            if ((ShowOverFullscreenOnAlarmCheck.IsChecked == true) != _savedSnapshot.ShowOverFullscreenOnAlarm) return true;
            if ((KeepBorderOnTimedSnoozeCheck.IsChecked == true) != _savedSnapshot.KeepBorderOnTimedSnooze) return true;

            if (L.GetSelectedLanguage(LanguageCombo) != _savedSnapshot.Language) return true;
            var selTheme = ThemeCombo.SelectedIndex switch
            {
                0 => TaskbarThemeMode.Auto,
                1 => TaskbarThemeMode.Dark,
                3 => TaskbarThemeMode.Oled,
                _ => TaskbarThemeMode.Light
            };
            if (selTheme != _savedSnapshot.Theme) return true;
            var selFontSize = FontSizeCombo.SelectedIndex switch
            {
                1 => AppFontSize.Larger,
                2 => AppFontSize.Largest,
                _ => AppFontSize.Minimalist
            };
            if (selFontSize != _savedSnapshot.FontSize) return true;
            int selSensorDays = SensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
            if (selSensorDays != (_savedSnapshot.SensorDurationDays == 14 ? 14 : 15)) return true;
            if ((AutoStartCheck.IsChecked == true) != _savedSnapshot.StartWithWindows) return true;
            if ((IncludeBetaUpdatesCheck.IsChecked == true) != _savedSnapshot.IncludeBetaUpdates) return true;
            if ((NotifyOnUpdateToastCheck.IsChecked == true) != _savedSnapshot.NotifyOnUpdateToast) return true;
            if ((ShowWhatsNewCheck.IsChecked == true) != _savedSnapshot.ShowWhatsNewAfterUpdate) return true;
            if ((CloseWindowOnlyWithXCheck.IsChecked == true) != _savedSnapshot.CloseWindowOnlyWithX) return true;
            if ((EnableSeasonalThemesCheck.IsChecked == true) != _savedSnapshot.EnableSeasonalThemes) return true;
            if ((OledPixelShiftCheck.IsChecked == true) != _savedSnapshot.OledPixelShift) return true;

            return false;
        }

        private void UpdateSaveButtonDirtyState()
        {
            if (_isInitializing) return;
            bool dirty = ComputeSettingsDirty();
            DiscardButton.IsEnabled = dirty;
            if (dirty && _showingSavedFeedback)
            {
                _showingSavedFeedback = false;
                _saveFeedbackTimer.Stop();
                UpdateSaveButtonText();
            }
            SaveButton.IsEnabled = dirty || _showingSavedFeedback;
        }

        private static string FormatPatientHeader(string? name)
        {
            string trimmed = (name ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(trimmed)) return string.Empty;
            return trimmed.Length > 20 ? $"{trimmed[..20]}..." : trimmed;
        }

        private void UpdateHeaderPatientVisibility()
        {
            var activeProfile = _config.GetActiveProfile();
            var activeAccount = _config.GetAccountForProfile(activeProfile);
            string profileDisplay = activeProfile != null
                ? activeProfile.GetDisplayName(activeAccount?.Username)
                : (_lastReading != null ? _lastReading.PatientName : string.Empty);
            string formatted = FormatPatientHeader(profileDisplay);
            bool hasReadingOrProfile = _lastReading != null || (_config.Profiles != null && _config.Profiles.Count > 1 && !string.IsNullOrEmpty(formatted));
            bool showName = _isWizardActive
                ? (hasReadingOrProfile && WizShowNameHeaderCheck.IsChecked == true && !string.IsNullOrEmpty(formatted))
                : (hasReadingOrProfile && _config.ShowPatientNameInHeader && !string.IsNullOrEmpty(formatted));
            HeaderSourceText.Text = showName ? $"· {formatted}" : string.Empty;
            HeaderSourceText.Visibility = showName ? Visibility.Visible : Visibility.Collapsed;
        }

        public void RefreshTranslations()
        {
            bool prevInit = _isInitializing;
            _isInitializing = true;

            try
            {
                TabDataBtn.Content = L.T("TabData");
                TabSettingsBtn.Content = L.T("TabSettings");
                TabAboutBtn.Content = L.T("TabAbout");
                WizardHeaderBadge.Text = L.T("WizHeader");

                // Data Tab
                KpiCurrentTitleText.Text = L.T("KpiCurrentLabel");
                KpiTrendDeltaTitleText.Text = L.T("KpiTrendDeltaTitle");
                KpiAgeTitleText.Text = L.T("KpiAgeTitle");
                SnoozeMinBtn.Content = L.F("BtnSnoozeMinutesShort", _config.SnoozeMinutes);
                AckAlarmBtnText.Text = L.T("MenuSnoozeAlarm");
                AckPredictiveBtn.Content = L.T("MenuSnoozeAlarm");
                if (_lastReading == null)
                {
                    KpiStatusText.Text = L.T("KpiWaiting");
                    DataSensorFooter.Text = string.Empty;
                    DataSensorFooter.Visibility = Visibility.Collapsed;
                    if (string.IsNullOrEmpty(_lastStatusNote))
                        DataStatusFooter.Text = L.T("DataFooterReady");
                }

                // Settings Sections
                SecConnectionTitleText.Text = L.T("SecConnection");
                LblEmailText.Text = L.T("LblEmail");
                LblPasswordText.Text = L.T("LblPassword");
                LblRegionText.Text = L.T("LblRegion");
                ShowNameHeaderCheck.Content = L.T("ChkShowNameHeader");
                InlineLoginSubmitBtn.Content = _isInlineLoginSubmitting ? L.T("WizConnecting") : L.T("BtnSignIn");
                LaunchWizardBtn.Content = L.T("BtnLaunchWizard");
                AddAccountBtn.Content = (_config.Accounts != null && _config.Accounts.Count > 0)
                    ? L.T("SettingsAddAccountBtn")
                    : L.T("SettingsAddAccountShortBtn");
                LogoutBtn.Content = L.T("BtnLogout");
                ClearDataBtn.Content = L.T("BtnClearData");
                AddAccountModalTitleText.Text = L.T("AddAccountModalTitle");
                AddAccountLblProviderText.Text = L.T("LblProvider");
                AddAccountLblPasswordText.Text = L.T("LblPassword");
                AddAccountLblRegionText.Text = L.T("LblRegion");
                AddAccountCancelBtn.Content = L.T("LogoutConfirmCancel");
                AddAccountSubmitBtn.Content = _isAddAccountSubmitting ? L.T("WizConnecting") : L.T("AddAccountModalBtn");
                RemoveAccountConfirmTitleText.Text = L.T("RemoveAccountConfirmTitle");
                RemoveAccountConfirmCancelBtn.Content = L.T("LogoutConfirmCancel");
                RemoveAccountConfirmYesBtn.Content = L.T("RemoveAccountConfirmYes");
                ShareHelpTitleText.Text = L.T("ShareHelpTitle");
                ShareHelpBodyText.Text = L.T("ShareHelpBody");
                ShareHelpCloseBtn.Content = L.T("ShareHelpCloseBtn");
                ApplyProviderUi("inline");
                ApplyProviderUi("add");
                UpdateTrendArrowModeControls();
                UpdateSharedThresholdsNotes();
                RebuildSettingsAccountsAndProfiles();
                RebuildProfileSwitcher();
                UpdateSaveButtonText();
                ConnectionStatusBadge.Text = _isAccountConnected ? L.T("BadgeConnected") : L.T("BadgeDisconnected");

                SecWidgetPropsText.Text = L.T("SecWidgetProps");
                LblWidgetSizeText.Text = L.T("LblWidgetSize");
                SetComboItemText(WidgetSizeCombo, 0, L.T("SizeStandard"));
                SetComboItemText(WidgetSizeCombo, 1, L.T("SizeCompact"));
                LblBorderWidthText.Text = L.T("LblBorderWidth");
                SetComboItemText(WidgetBorderWidthCombo, 0, L.T("BorderThin"));
                SetComboItemText(WidgetBorderWidthCombo, 1, L.T("BorderStandard"));
                LblWidgetFrameModeText.Text = L.T("LblWidgetFrameMode");
                SetComboItemText(WidgetFrameModeCombo, 0, L.T("FrameModeClassic"));
                SetComboItemText(WidgetFrameModeCombo, 1, L.T("FrameModeFrameless"));
                LblFramelessAlarmStyleText.Text = L.T("LblFramelessAlarmStyle");
                SetComboItemText(FramelessAlarmStyleCombo, 0, L.T("FramelessAlarmBorderAndTint"));
                SetComboItemText(FramelessAlarmStyleCombo, 1, L.T("FramelessAlarmElementsOnly"));
                LblWidgetMainFontSizeText.Text = L.T("LblWidgetMainFontSize");
                SetComboItemText(WidgetMainFontSizeCombo, 0, L.T("MainFontCompact"));
                SetComboItemText(WidgetMainFontSizeCombo, 1, L.T("MainFontStandard"));
                SetComboItemText(WidgetMainFontSizeCombo, 2, L.T("MainFontLarger"));
                SetComboItemText(WidgetMainFontSizeCombo, 3, L.T("MainFontLarge"));
                SetComboItemText(WidgetMainFontSizeCombo, 4, L.T("MainFontMax"));
                LblWidgetSecondaryFontSizeText.Text = L.T("LblWidgetSecondaryFontSize");
                SetComboItemText(WidgetSecondaryFontSizeCombo, 0, L.T("SecFontSmall"));
                SetComboItemText(WidgetSecondaryFontSizeCombo, 1, L.T("SecFontStandard"));
                SetComboItemText(WidgetSecondaryFontSizeCombo, 2, L.T("SecFontLarger"));
                SetComboItemText(WidgetSecondaryFontSizeCombo, 3, L.T("SecFontLarge"));
                SetComboItemText(WidgetSecondaryFontSizeCombo, 4, L.T("SecFontMax"));
                LblPlacementText.Text = L.T("LblPlacement");
                SetComboItemText(PlacementCombo, 0, L.T("PlaceBoth"));
                SetComboItemText(PlacementCombo, 1, L.T("PlaceLeft"));
                SetComboItemText(PlacementCombo, 2, L.T("PlaceTray"));
                LblMonitorText.Text = L.T("LblMonitorTarget");
                {
                    var curSetChoice = MonitorCombo.Items.Count > 0 ? GetSelectedMonitorChoice(MonitorCombo) : null;
                    if (curSetChoice != null)
                    {
                        ResolveSettingsMonitorSelection(curSetChoice, out string setId, out string setLbl, out bool setFb);
                        PopulateMonitorCombo(MonitorCombo, setId, setLbl, setFb);
                    }
                    else
                    {
                        PopulateMonitorCombo(MonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                    }
                }
                LblAlignmentText.Text = L.T("LblTaskbarAlignment");
                SetComboItemText(TaskbarAlignmentCombo, 0, L.T("AlignLeft"));
                SetComboItemText(TaskbarAlignmentCombo, 1, L.T("AlignRight"));
                LblOffsetPxText.Text = L.T("LblOffsetPx");
                LblRightOffsetPxText.Text = L.T("LblRightOffsetPx");
                ShowDeltaCheck.Content = L.T("ChkShowDelta");
                ShowAgeCheck.Content = L.T("ChkShowAge");
                EnableStaleGrayCheck.Content = L.T("ChkEnableStaleGray");
                LblAgeFormatText.Text = L.T("LblAgeFormat");
                SetComboItemText(AgeFormatCombo, 0, L.T("AgeOptMin"));
                SetComboItemText(AgeFormatCombo, 1, L.T("AgeOptSec"));
                LblStaleMinText.Text = L.T("LblStaleMin");

                SecTargetsChartText.Text = L.T("SecTargetsChart");
                LblUnitsText.Text = L.T("LblUnits");
                LblPollMinText.Text = L.T("LblPollMin");
                LblChartHoursText.Text = L.T("LblChartHours");
                LblTrendArrowModeText.Text = L.T("LblTrendArrowMode");
                SetComboItemText(TrendArrowModeCombo, 0, L.T("TrendModeOfficial"));
                SetComboItemText(TrendArrowModeCombo, 1, L.T("TrendModeExtended"));

                string helpTip = L.T("HelpTopicTooltip");
                HelpConnectionBtn.ToolTip = helpTip;
                HelpWidgetPropsBtn.ToolTip = helpTip;
                HelpPollIntervalBtn.ToolTip = helpTip;
                HelpTrendArrowModeBtn.ToolTip = helpTip;
                HelpStaleMinBtn.ToolTip = helpTip;
                HelpAlarmsBtn.ToolTip = helpTip;
                HelpPredictiveAlarmsBtn.ToolTip = helpTip;
                HelpAlarmPresentationBtn.ToolTip = helpTip;
                HelpAudioRepeatBtn.ToolTip = helpTip;
                HelpGeneralUpdatesBtn.ToolTip = helpTip;
                WizHelpPredictiveAlarmsBtn.ToolTip = helpTip;
                WizHelpAlarmPresentationBtn.ToolTip = helpTip;
                WizHelpAudioRepeatBtn.ToolTip = helpTip;
                SettingsHelpBackBtn.Content = L.T("BtnBackToSettings");
                WizHelpBackBtn.Content = "← " + L.T("WizBack");

                SecAlarmsText.Text = L.T("SecAlarms");
                SecPredictiveAlarmsText.Text = L.T("SecPredictiveAlarms");
                SecAlarmPresentationText.Text = L.T("SecAlarmPresentation");
                LblSnoozeMinText.Text = L.T("LblSnoozeMin");
                BlinkAlarmCheck.Content = L.T("ChkEnableAlarms");
                CriticalLowRealertCheck.Content = L.T("ChkCriticalLowRealert");
                VisualAlarmCheck.Content = L.T("ChkVisualAlarm");
                AlarmModeBlinkRadio.Content = L.T("RadAlarmModeBlink");
                AlarmModeSolidRadio.Content = L.T("RadAlarmModeSolid");
                AdvancedAlertsCheck.Content = L.T("ChkAdvancedAlerts");
                AdvModeSoundOnlyRadio.Content = L.T("RadAdvModeSoundOnly");
                AdvModeSoundAndToastRadio.Content = L.T("RadAdvModeSoundAndToast");
                ShowNameInToastCheck.Content = L.T("ChkShowNameInToast");
                LblLowSoundText.Text = L.T("LblLowSound");
                LblHighSoundText.Text = L.T("LblHighSound");
                LblPredSoundText.Text = L.T("LblPredSound");
                LblLowRepeatText.Text = L.T("LblLowRepeat");
                LblHighRepeatText.Text = L.T("LblHighRepeat");
                PopulateSoundCombo(LowSoundCombo, AlertSoundChannel.Low, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateSoundCombo(HighSoundCombo, AlertSoundChannel.High, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateSoundCombo(PredSoundCombo, AlertSoundChannel.Predictive, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateRepeatCombo(LowRepeatCombo, AlertSoundChannel.Low, LowRepeatIndexToMinutes(LowRepeatCombo.SelectedIndex));
                PopulateRepeatCombo(HighRepeatCombo, AlertSoundChannel.High, HighRepeatIndexToMinutes(HighRepeatCombo.SelectedIndex));
                RefreshSoundHintLabels(isWizard: false);
                UpdatePreviewButtonTexts();
                PredictiveAlarmsCheck.Content = L.T("ChkPredictiveAlarms");
                LblPredictiveThresholdSourceText.Text = L.T("LblPredictiveThresholdSource");
                SetComboItemText(PredictiveThresholdSourceCombo, 0, L.T("PredSourceAlarms"));
                SetComboItemText(PredictiveThresholdSourceCombo, 1, L.T("PredSourceTarget"));
                SetComboItemText(PredictiveLeadCombo, 0, L.F("PredictiveLeadOptionFmt", 10));
                SetComboItemText(PredictiveLeadCombo, 1, L.F("PredictiveLeadOptionFmt", 15));
                SetComboItemText(PredictiveLeadCombo, 2, L.F("PredictiveLeadOptionFmt", 20));
                SetComboItemText(PredictiveLeadCombo, 3, L.F("PredictiveLeadOptionFmt", 30));
                ShowOverFullscreenOnAlarmCheck.Content = L.T(AlarmModeSolidRadio.IsChecked == true ? "ChkShowOverFullscreenOnAlarmSolid" : "ChkShowOverFullscreenOnAlarm");
                UpdateKeepBorderOnTimedSnoozeLabel();

                SecGeneralText.Text = L.T("SecGeneral");
                LblLanguageText.Text = L.T("LblLanguage");
                LblThemeText.Text = L.T("LblTheme");
                SetComboItemText(ThemeCombo, 0, L.T("ThemeAuto"));
                SetComboItemText(ThemeCombo, 1, L.T("ThemeDark"));
                SetComboItemText(ThemeCombo, 2, L.T("ThemeLight"));
                SetComboItemText(ThemeCombo, 3, L.T("ThemeOled"));
                LblFontSizeText.Text = L.T("LblFontSize");
                SetComboItemText(FontSizeCombo, 0, L.T("FontSizeMinimalist"));
                SetComboItemText(FontSizeCombo, 1, L.T("FontSizeLarger"));
                SetComboItemText(FontSizeCombo, 2, L.T("FontSizeLargest"));
                LblSensorDurationText.Text = L.T("LblSensorDuration");
                SetComboItemText(SensorDurationCombo, 0, L.T("SensorDuration15"));
                SetComboItemText(SensorDurationCombo, 1, L.T("SensorDuration14"));
                AutoStartCheck.Content = L.T("ChkAutoStart");
                IncludeBetaUpdatesCheck.Content = L.T("ChkIncludeBeta");
                NotifyOnUpdateToastCheck.Content = L.T("ChkNotifyOnUpdateToast");
                ShowWhatsNewCheck.Content = L.T("ChkShowWhatsNew");
                CloseWindowOnlyWithXCheck.Content = L.T("ChkCloseWindowOnlyWithX");
                CloseWindowOnlyWithXCheck.ToolTip = L.T("ChkCloseWindowOnlyWithXTip");
                EnableSeasonalThemesCheck.Content = L.T("ChkEnableSeasonalThemes");
                EnableSeasonalThemesCheck.ToolTip = L.T("ChkEnableSeasonalThemesTip");
                OledPixelShiftCheck.Content = L.T("ChkOledPixelShift");
                OledPixelShiftCheck.ToolTip = L.T("ChkOledPixelShiftTip");
                DiscardButton.Content = L.T("BtnDiscardChanges");
                ExitBtn.Content = L.T("BtnExit");

                // What's New, Available Update & Exit Confirmation Modal
                WhatsNewBadgeText.Text = L.F("WhatsNewBadge", AppVersionLabel);
                WhatsNewTitleText.Text = L.T("WhatsNewTitle");
                if (_isWhatsNewPending)
                {
                    string sinceVer = !string.IsNullOrWhiteSpace(_whatsNewSinceVersion)
                        ? _whatsNewSinceVersion
                        : _config.LastSeenWhatsNewVersion;
                    string sinceFullVer = !string.IsNullOrWhiteSpace(_whatsNewSinceFullVersion)
                        ? _whatsNewSinceFullVersion
                        : _config.LastSeenChangelogVersion;
                    bool includeCurrent = L.IsBetaToStableSameBase(sinceFullVer, AppVersionLabel);
                    string effectiveSince = !string.IsNullOrWhiteSpace(sinceVer) ? sinceVer : sinceFullVer;
                    WhatsNewBodyList.ItemsSource = L.GetWhatsNewEntriesSince(effectiveSince, AppVersionLabel, includeCurrent);
                }
                WhatsNewDismissBtn.Content = L.T("WhatsNewDismissBtn");
                PopulateAuthorMessageContent();
                if (_updateInstallStatusIsError)
                    _updateInstallStatusMessage = L.T(!string.IsNullOrEmpty(_updateInstallStatusErrorKey) ? _updateInstallStatusErrorKey : "UpdateInstallError");
                RenderUpdatePanelTexts();
                ExitConfirmTitleText.Text = L.T("ExitConfirmTitle");
                ExitConfirmBodyText.Text = L.T("ExitConfirmBody");
                ExitConfirmYesBtn.Content = L.T("ExitConfirmYes");
                ExitConfirmNoBtn.Content = L.T("ExitConfirmNo");

                LogoutConfirmTitleText.Text = L.T("LogoutConfirmTitle");
                LogoutConfirmBody1Text.Text = L.T("LogoutConfirmBody1");
                LogoutConfirmBody2Text.Text = L.T("LogoutConfirmBody2");
                LogoutConfirmYesBtn.Content = L.T("LogoutConfirmYes");
                LogoutConfirmCancelBtn.Content = L.T("LogoutConfirmCancel");

                ClearDataConfirmTitleText.Text = L.T("ClearDataConfirmTitle");
                ClearDataConfirmBody1Text.Text = L.T("ClearDataConfirmBody1");
                ClearDataConfirmBody2Text.Text = L.T("ClearDataConfirmBody2");
                ClearDataConfirmYesBtn.Content = L.T("ClearDataConfirmYes");
                ClearDataOpenFolderBtn.Content = L.T("ClearDataOpenFolderBtn");
                ClearDataConfirmCancelBtn.Content = L.T("ClearDataConfirmCancel");

                // About Tab
                AboutDescText.Text = L.T("AboutDesc");
                AboutContactTitleText.Text = L.T("AboutContactTitle");
                AboutContactBody1PreRun.Text = L.T("AboutContactBody1Pre");
                AboutContactEmailRun.Text = L.T("AboutContactEmail");
                AboutContactBody1PostRun.Text = L.T("AboutContactBody1Post");
                AboutContactBody2Text.Text = L.T("AboutContactBody2");
                AboutContactBody3Text.Text = L.T("AboutContactBody3");
                AboutContactMailBtn.Content = L.T("AboutContactMailBtn");
                AboutLinksTitleText.Text = L.T("AboutLinksTitle");
                AboutLinksIntroText.Text = L.T("AboutLinksIntro");
                AboutLinksSupportNote1Text.Text = L.T("AboutLinksSupportNote1");
                AboutLinksSupportNote2Text.Text = L.T("AboutLinksSupportNote2");
                AboutLinksThanksText.Text = L.T("AboutLinksThanks");
                SupportRevealBtn.Content = L.T("SupportRevealBtn");
                SupportCzkBtn.Content = L.T("SupportCzkBtn");
                SupportEurBtn.Content = L.T("SupportEurBtn");
                SupportRevolutBtn.Content = L.T("SupportRevolutBtn");
                SupportOperatorInfoText.Text = L.T("SupportOperatorInfo");
                AboutWebBtn.Content = L.T("AboutWebBtn");
                AboutSupportBtn.Content = L.T("AboutSupportBtn");
                ResetCopyButtonLabels();
                RenderSupportSection();

                AboutCommunityTitleText.Text = L.T("AboutCommunityTitle");
                AboutCommunityBodyText.Text = L.T("AboutCommunityBody");
                AboutCommunityBtn.Content = L.T("AboutCommunityBtn");
                AboutHelpTitleText.Text = L.T("AboutHelpTitle");
                HelpFeaturesTitleText.Text = L.T("HelpFeaturesTitle");
                HelpFeaturesList.ItemsSource = ParseBulletLines(L.T("HelpFeaturesBody"));

                AboutNoticeTitleText.Text = L.T("AboutNoticeTitle");
                LegalMedicalLeadRun.Text = L.T("LegalMedicalLead");
                LegalMedicalBodyRun.Text = L.T("LegalMedicalBody");
                LegalPrivacyLeadRun.Text = L.T("LegalPrivacyLead");
                LegalPrivacyBodyRun.Text = L.T("LegalPrivacyBody");
                LegalTrademarksLeadRun.Text = L.T("LegalTrademarksLead");
                LegalTrademarksBodyRun.Text = L.T("LegalTrademarksBody");
                LegalAiLeadRun.Text = L.T("LegalAiLead");
                LegalAiBodyRun.Text = L.T("LegalAiBody");
                RenderUpdateStatus();

                // Wizard Controls
                WizStep1TitleText.Text = L.T("WizStep1Title");
                WizStep1SubText.Text = L.T("WizStep1Sub");
                WizLblLanguageText.Text = L.T("LblLanguage");
                WizMoreLanguagesText.Text = L.T("WizMoreLanguages");
                WizAiLangDisclaimerText.Text = L.T("WizAiLangDisclaimer");
                WizLblThemeText.Text = L.T("LblTheme");
                WizLblUnitsText.Text = L.T("LblUnits");
                WizLblSensorDurationText.Text = L.T("LblSensorDuration");
                SetComboItemText(WizSensorDurationCombo, 0, L.T("SensorDuration15"));
                SetComboItemText(WizSensorDurationCombo, 1, L.T("SensorDuration14"));
                SetComboItemText(WizSensorDurationCombo, 2, L.T("SensorDuration10Dexcom"));
                SetComboItemText(WizThemeCombo, 0, L.T("ThemeAuto"));
                SetComboItemText(WizThemeCombo, 1, L.T("ThemeDark"));
                SetComboItemText(WizThemeCombo, 2, L.T("ThemeLight"));
                SetComboItemText(WizThemeCombo, 3, L.T("ThemeOled"));
                WizAutoStartCheck.Content = L.T("ChkAutoStart");
                WizStep1Btn.Content = L.T("WizStep1Btn");

                WizStep2TitleText.Text = L.T("WizStep2Title");
                WizLblProviderText.Text = L.T("LblProvider");
                WizLblPasswordText.Text = L.T("LblPassword");
                WizLblRegionText.Text = L.T("LblRegion");
                WizRegionNoteText.Text = L.T("WizRegionNote");
                WizAddAnotherAccountBtn.Content = L.T("WizAddAnotherAccountBtn");
                WizContinue2Btn.Content = _wizardHasPendingNameEdit ? L.T("WizUpdateDetailsBtn") : L.T("WizContinueBtn");
                WizBack2Btn.Content = L.T("WizBack");
                WizConnectBtn.Content = _isWizardConnecting ? L.T("WizConnecting") : L.T("WizStep2Btn");
                ApplyProviderUi("wizard");
                RebuildWizardDiscoveredProfiles();
                UpdateWizardStep2Buttons();
                UpdateWizardDisclaimers();

                WizStep3TitleText.Text = L.T("WizStep3Title");
                WizStep3SubText.Text = L.T("WizStep3Sub");
                WizStep3TourBtn.Content = L.T("WizStep3TourBtn");
                WizStep3DoneBtn.Content = L.T("WizStep3DoneBtn");

                WizStep4TitleText.Text = L.T("WizStep4Title");
                WizStep4SubText.Text = L.T("WizStep4Sub");
                WizLblWidgetSizeText.Text = L.T("LblWidgetSize");
                SetComboItemText(WizWidgetSizeCombo, 0, L.T("SizeStandard"));
                SetComboItemText(WizWidgetSizeCombo, 1, L.T("SizeCompact"));
                WizLblWidgetMainFontSizeText.Text = L.T("LblWidgetMainFontSize");
                SetComboItemText(WizWidgetMainFontSizeCombo, 0, L.T("MainFontCompact"));
                SetComboItemText(WizWidgetMainFontSizeCombo, 1, L.T("MainFontStandard"));
                SetComboItemText(WizWidgetMainFontSizeCombo, 2, L.T("MainFontLarger"));
                SetComboItemText(WizWidgetMainFontSizeCombo, 3, L.T("MainFontLarge"));
                SetComboItemText(WizWidgetMainFontSizeCombo, 4, L.T("MainFontMax"));
                WizLblWidgetSecondaryFontSizeText.Text = L.T("LblWidgetSecondaryFontSize");
                SetComboItemText(WizWidgetSecondaryFontSizeCombo, 0, L.T("SecFontSmall"));
                SetComboItemText(WizWidgetSecondaryFontSizeCombo, 1, L.T("SecFontStandard"));
                SetComboItemText(WizWidgetSecondaryFontSizeCombo, 2, L.T("SecFontLarger"));
                SetComboItemText(WizWidgetSecondaryFontSizeCombo, 3, L.T("SecFontLarge"));
                SetComboItemText(WizWidgetSecondaryFontSizeCombo, 4, L.T("SecFontMax"));
                WizLblPlacementText.Text = L.T("LblPlacement");
                SetComboItemText(WizPlacementCombo, 0, L.T("PlaceBoth"));
                SetComboItemText(WizPlacementCombo, 1, L.T("PlaceLeft"));
                SetComboItemText(WizPlacementCombo, 2, L.T("PlaceTray"));
                WizLblMonitorText.Text = L.T("LblMonitorTarget");
                {
                    var curWizChoice = WizMonitorCombo.Items.Count > 0 ? GetSelectedMonitorChoice(WizMonitorCombo) : null;
                    if (curWizChoice != null)
                    {
                        ResolveMonitorSelection(curWizChoice, _config.PreferredDisplayId, _config.PreferredDisplayLabel, out string wizId, out string wizLbl, out bool wizFb);
                        PopulateMonitorCombo(WizMonitorCombo, wizId, wizLbl, wizFb);
                    }
                    else
                    {
                        PopulateMonitorCombo(WizMonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                    }
                }
                UpdateWizardMonitorVisibility();
                WizLblAlignmentText.Text = L.T("LblTaskbarAlignment");
                SetComboItemText(WizTaskbarAlignmentCombo, 0, L.T("AlignLeft"));
                SetComboItemText(WizTaskbarAlignmentCombo, 1, L.T("AlignRight"));
                WizLblOffsetPxText.Text = L.T("LblOffsetPx");
                WizLblRightOffsetPxText.Text = L.T("LblRightOffsetPx");
                WizShowAgeCheck.Content = L.T("ChkShowAge");
                WizEnableStaleGrayCheck.Content = L.T("ChkEnableStaleGray");
                WizLblStaleMinText.Text = L.T("LblStaleMin");
                WizStaleGrayNoteText.Text = L.T("WizStaleGrayNote");
                WizTaskbarAlignNoteText.Text = L.T("WizTaskbarAlignNote");
                WizOpenTaskbarSettingsBtn.Content = L.T("WizOpenTaskbarSettingsBtn");
                WizBack4Btn.Content = L.T("WizBack");
                WizNext4Btn.Content = L.T("WizNext");

                WizStep5TitleText.Text = L.T("WizStep5Title");
                WizStep5SubText.Text = L.T("WizStep5Sub");
                WizBlinkAlarmCheck.Content = L.T("ChkEnableAlarms");
                WizCriticalLowRealertCheck.Content = L.T("ChkCriticalLowRealert");
                WizCriticalLowRealertNoteText.Text = L.T(_config.Unit == GlucoseUnit.MmolL ? "WizCriticalLowRealertNoteMmol" : "WizCriticalLowRealertNoteMgdl");
                WizBack5Btn.Content = L.T("WizBack");
                WizNext5Btn.Content = L.T("WizNext");

                WizStepPresentationTitleText.Text = L.T("WizStepPresentationTitle");
                WizStepPresentationSubText.Text = L.T("WizStepPresentationSub");
                WizVisualAlarmCheck.Content = L.T("ChkVisualAlarm");
                WizAlarmModeBlinkRadio.Content = L.T("RadAlarmModeBlink");
                WizAlarmModeSolidRadio.Content = L.T("RadAlarmModeSolid");
                WizAdvancedAlertsCheck.Content = L.T("ChkAdvancedAlerts");
                WizAdvModeSoundOnlyRadio.Content = L.T("RadAdvModeSoundOnly");
                WizAdvModeSoundAndToastRadio.Content = L.T("RadAdvModeSoundAndToast");
                WizShowNameInToastCheck.Content = L.T("ChkShowNameInToast");
                WizLblLowSoundText.Text = L.T("LblLowSound");
                WizLblHighSoundText.Text = L.T("LblHighSound");
                WizLblPredSoundText.Text = L.T("LblPredSound");
                WizLblLowRepeatText.Text = L.T("LblLowRepeat");
                WizLblHighRepeatText.Text = L.T("LblHighRepeat");
                PopulateSoundCombo(WizLowSoundCombo, AlertSoundChannel.Low, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateSoundCombo(WizHighSoundCombo, AlertSoundChannel.High, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateSoundCombo(WizPredSoundCombo, AlertSoundChannel.Predictive, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateRepeatCombo(WizLowRepeatCombo, AlertSoundChannel.Low, LowRepeatIndexToMinutes(WizLowRepeatCombo.SelectedIndex));
                PopulateRepeatCombo(WizHighRepeatCombo, AlertSoundChannel.High, HighRepeatIndexToMinutes(WizHighRepeatCombo.SelectedIndex));
                RefreshSoundHintLabels(isWizard: true);
                WizAudioStopNoteText.Text = L.T("HelpAudioStopBody");
                UpdatePreviewButtonTexts();
                WizBackPresBtn.Content = L.T("WizBack");
                WizNextPresBtn.Content = L.T("WizNext");

                WizStep6TitleText.Text = L.T("WizStep6Title");
                WizStep6SubText.Text = L.T("WizStep6Sub");
                WizPredictiveAlarmsCheck.Content = L.T("ChkPredictiveAlarms");
                WizLblPredictiveThresholdSourceText.Text = L.T("LblPredictiveThresholdSource");
                SetComboItemText(WizPredictiveThresholdSourceCombo, 0, L.T("PredSourceAlarms"));
                SetComboItemText(WizPredictiveThresholdSourceCombo, 1, L.T("PredSourceTarget"));
                SetComboItemText(WizPredictiveLeadCombo, 0, L.F("PredictiveLeadOptionFmt", 10));
                SetComboItemText(WizPredictiveLeadCombo, 1, L.F("PredictiveLeadOptionFmt", 15));
                SetComboItemText(WizPredictiveLeadCombo, 2, L.F("PredictiveLeadOptionFmt", 20));
                SetComboItemText(WizPredictiveLeadCombo, 3, L.F("PredictiveLeadOptionFmt", 30));
                WizBack6Btn.Content = L.T("WizBack");
                WizNext6Btn.Content = L.T("WizNext");

                WizStep7TitleText.Text = L.T("WizStep7Title");
                WizStep7SubText.Text = L.T("WizStep7Sub");
                WizLblChartHoursText.Text = L.T("LblChartHours");
                WizLblPollMinText.Text = L.T("LblPollMin");
                WizPollIntervalNoteText.Text = L.T("WizPollIntervalNote");
                WizShowNameHeaderCheck.Content = L.T("ChkShowNameHeader");
                WizShowWhatsNewCheck.Content = L.T("ChkShowWhatsNew");
                WizBack7Btn.Content = L.T("WizBack");
                WizNext7Btn.Content = L.T("WizNext");

                WizStep8TitleText.Text = L.T("WizStep8Title");
                WizStep8SubText.Text = L.T("WizStep8Sub");
                WizFinalSettingsNoteText.Text = L.T("WizFinalSettingsNote");
                WizBack8Btn.Content = L.T("WizBack");
                WizFinishBtn.Content = L.T("WizStep8FinishBtn");

                SyncPredictiveLeadLabels();

                // Update dynamic unit labels
                bool settingsMmol = UnitCombo.SelectedIndex == 0;
                RefreshDynamicUnitLabels(settingsMmol);

                // Repopulate language auto item label while preserving selection
                string autoText = L.F("LangAutoOption", L.GetDetectedNativeName(L.ResolveLanguageCode(AppLanguage.Auto)));
                int langIdx = LanguageCombo.SelectedIndex;
                if (LanguageCombo.Items.Count > 0 && LanguageCombo.Items[0] is L.LanguageComboOption autoOpt)
                    autoOpt.Label = autoText;
                if (_wizAutoLangButton?.Content is StackPanel wsp && wsp.Children.Count > 1 && wsp.Children[1] is TextBlock wtb)
                    wtb.Text = autoText;
                if (langIdx >= 0) LanguageCombo.SelectedIndex = langIdx;
                UpdateWizardLanguageButtonsState();
                RefreshDynamicButtonWidths();
            }
            finally
            {
                _isInitializing = prevInit;
            }

            if (_activeHelpTopic != SettingsHelpTopic.None)
                RenderSettingsHelpContent();
            if (_activeWizHelpTopic != SettingsHelpTopic.None)
                RenderWizHelpContent();

            if (_lastReading != null)
            {
                RenderReading(_lastReading, _lastStatusNote, _lastHasActiveAlarm, _lastIsAlarmAck, _lastSnoozeUntil, _lastPredictiveDirection, _lastPredictiveMgDl, _lastPredictiveMinutesToCross);
            }
            else
            {
                UpdateHeaderPatientVisibility();
            }
        }

        private static void SetComboItemText(ComboBox combo, int index, string text)
        {
            if (index >= 0 && index < combo.Items.Count && combo.Items[index] is ComboBoxItem item)
                item.Content = text;
        }

        private sealed record MonitorComboChoice(string HardwareId, string ModelLabel, bool IsInternal, bool IsConnected);

        private static string TruncateDisplayLabel(string? text, int maxLen = 28)
        {
            string trimmed = (text ?? string.Empty).Trim();
            if (trimmed.Length <= maxLen) return trimmed;
            return trimmed[..Math.Max(1, maxLen - 1)].TrimEnd() + "…";
        }

        private void PopulateMonitorCombo(ComboBox combo, string? preferredId, string? preferredLabel, bool temporaryFallbackToPrimary)
        {
            string normPrefId = (preferredId ?? string.Empty).Trim();
            string normPrefLabel = (preferredLabel ?? string.Empty).Trim();
            var displays = Win32TaskbarHelper.GetConnectedDisplays();

            combo.Items.Clear();

            var connectedChoices = new List<(MonitorDisplayInfo Display, MonitorComboChoice Choice)>();
            bool foundPreferredConnected = false;
            foreach (var d in displays)
            {
                var choice = new MonitorComboChoice(d.HardwareId, d.ModelLabel, d.IsInternal, true);
                connectedChoices.Add((d, choice));
                if (!string.IsNullOrEmpty(normPrefId) &&
                    string.Equals(d.HardwareId, normPrefId, StringComparison.OrdinalIgnoreCase))
                {
                    foundPreferredConnected = true;
                }
                combo.Items.Add(new ComboBoxItem
                {
                    Content = L.F("MonitorModelWithNumberFmt", d.DisplayNumber, TruncateDisplayLabel(d.ModelLabel)),
                    Tag = choice
                });
            }

            if (!string.IsNullOrEmpty(normPrefId) && !foundPreferredConnected)
            {
                string discLabel = !string.IsNullOrEmpty(normPrefLabel)
                    ? normPrefLabel
                    : L.T("MonitorGenericDefaultName");
                string discDisplayText = !string.IsNullOrEmpty(normPrefLabel) &&
                                         !string.Equals(normPrefLabel, L.T("MonitorGenericDefaultName"), StringComparison.OrdinalIgnoreCase)
                    ? $"{L.T("MonitorGenericDefaultName")} {L.F("MonitorDisconnectedSuffixFmt", TruncateDisplayLabel(normPrefLabel, 24))}"
                    : L.F("MonitorModelDisconnectedFmt", L.T("MonitorGenericDefaultName"));
                combo.Items.Add(new ComboBoxItem
                {
                    Content = discDisplayText,
                    Tag = new MonitorComboChoice(normPrefId, discLabel, false, false)
                });
            }

            int selectedIdx = 0;
            if (temporaryFallbackToPrimary && !foundPreferredConnected)
            {
                int internalIdx = -1;
                int primaryIdx = -1;
                for (int i = 0; i < connectedChoices.Count; i++)
                {
                    if (internalIdx < 0 && connectedChoices[i].Display.IsInternal) internalIdx = i;
                    if (primaryIdx < 0 && connectedChoices[i].Display.IsPrimary) primaryIdx = i;
                }
                selectedIdx = internalIdx >= 0 ? internalIdx : (primaryIdx >= 0 ? primaryIdx : 0);
            }
            else if (!string.IsNullOrEmpty(normPrefId))
            {
                for (int i = 0; i < combo.Items.Count; i++)
                {
                    if (combo.Items[i] is ComboBoxItem item &&
                        item.Tag is MonitorComboChoice c &&
                        string.Equals(c.HardwareId, normPrefId, StringComparison.OrdinalIgnoreCase))
                    {
                        selectedIdx = i;
                        break;
                    }
                }
            }
            else
            {
                for (int i = 0; i < connectedChoices.Count; i++)
                {
                    if (connectedChoices[i].Display.IsPrimary)
                    {
                        selectedIdx = i;
                        break;
                    }
                }
            }

            if (ReferenceEquals(combo, MonitorCombo))
            {
                _initialDefaultMonitorHardwareId =
                    string.IsNullOrEmpty(normPrefId) && connectedChoices.Count > 0 && selectedIdx >= 0 && selectedIdx < connectedChoices.Count
                        ? connectedChoices[selectedIdx].Display.HardwareId
                        : string.Empty;
            }

            if (combo.Items.Count > 0)
                combo.SelectedIndex = selectedIdx;
        }

        private void ResolveSettingsMonitorSelection(
            MonitorComboChoice? choice,
            out string outPreferredId,
            out string outPreferredLabel,
            out bool outTemporaryFallback)
        {
            if (string.IsNullOrWhiteSpace(_savedSnapshot.PreferredDisplayId) &&
                choice != null &&
                !string.IsNullOrEmpty(_initialDefaultMonitorHardwareId) &&
                string.Equals(choice.HardwareId, _initialDefaultMonitorHardwareId, StringComparison.OrdinalIgnoreCase))
            {
                outPreferredId = string.Empty;
                outPreferredLabel = string.Empty;
                outTemporaryFallback = false;
                return;
            }

            ResolveMonitorSelection(
                choice,
                _savedSnapshot.PreferredDisplayId,
                _savedSnapshot.PreferredDisplayLabel,
                out outPreferredId,
                out outPreferredLabel,
                out outTemporaryFallback);
        }

        private static MonitorComboChoice? GetSelectedMonitorChoice(ComboBox combo)
        {
            if (combo.SelectedItem is ComboBoxItem item && item.Tag is MonitorComboChoice choice)
                return choice;
            return null;
        }

        private static void ResolveMonitorSelection(
            MonitorComboChoice? choice,
            string? basePreferredId,
            string? basePreferredLabel,
            out string outPreferredId,
            out string outPreferredLabel,
            out bool outTemporaryFallback)
        {
            string baseId = (basePreferredId ?? string.Empty).Trim();
            string baseLabel = (basePreferredLabel ?? string.Empty).Trim();

            if (choice == null)
            {
                outPreferredId = baseId;
                outPreferredLabel = baseLabel;
                outTemporaryFallback = false;
                return;
            }

            if (!choice.IsConnected)
            {
                outPreferredId = choice.HardwareId;
                outPreferredLabel = choice.ModelLabel;
                outTemporaryFallback = false;
                return;
            }

            if (choice.IsInternal &&
                !string.IsNullOrEmpty(baseId) &&
                !string.Equals(baseId, choice.HardwareId, StringComparison.OrdinalIgnoreCase) &&
                !Win32TaskbarHelper.IsDisplayConnected(baseId))
            {
                outPreferredId = baseId;
                outPreferredLabel = baseLabel;
                outTemporaryFallback = true;
                return;
            }

            outPreferredId = choice.HardwareId;
            outPreferredLabel = choice.ModelLabel;
            outTemporaryFallback = false;
        }

        private void UpdateWizardMonitorVisibility()
        {
            bool multiMonitor = Win32TaskbarHelper.GetConnectedDisplays().Count > 1;
            WizMonitorPanel.Visibility = multiMonitor ? Visibility.Visible : Visibility.Collapsed;
            Grid.SetColumnSpan(WizPlacementPanel, multiMonitor ? 1 : 3);
        }

        public void SyncDisplaySelectionFromConfig()
        {
            _savedSnapshot.PreferredDisplayId = _config.PreferredDisplayId;
            _savedSnapshot.PreferredDisplayLabel = _config.PreferredDisplayLabel;
            _savedSnapshot.TemporaryFallbackToPrimary = _config.TemporaryFallbackToPrimary;
            RefreshMonitorCombos();
        }

        public void RefreshMonitorCombos()
        {
            bool prevInit = _isInitializing;
            _isInitializing = true;
            try
            {
                var setChoice = MonitorCombo.Items.Count > 0 ? GetSelectedMonitorChoice(MonitorCombo) : null;
                if (setChoice != null)
                {
                    ResolveSettingsMonitorSelection(setChoice, out string setId, out string setLbl, out bool setFb);
                    PopulateMonitorCombo(MonitorCombo, setId, setLbl, setFb);
                }
                else
                {
                    PopulateMonitorCombo(MonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                }

                var wizChoice = WizMonitorCombo.Items.Count > 0 ? GetSelectedMonitorChoice(WizMonitorCombo) : null;
                if (wizChoice != null)
                {
                    ResolveMonitorSelection(wizChoice, _config.PreferredDisplayId, _config.PreferredDisplayLabel, out string wizId, out string wizLbl, out bool wizFb);
                    PopulateMonitorCombo(WizMonitorCombo, wizId, wizLbl, wizFb);
                }
                else
                {
                    PopulateMonitorCombo(WizMonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                }
                UpdateWizardMonitorVisibility();
            }
            finally
            {
                _isInitializing = prevInit;
            }
            UpdateSaveButtonDirtyState();
        }

        private void RefreshDynamicUnitLabels(bool useMmol)
        {
            string unitStr = useMmol ? "mmol/l" : "mg/dl";
            TargetLowLabel.Text = L.F("LblTargetLow", unitStr);
            TargetHighLabel.Text = L.F("LblTargetHigh", unitStr);
            LowAlarmLabel.Text = L.F("LblAlarmLow", unitStr);
            HighAlarmLabel.Text = L.F("LblAlarmHigh", unitStr);
            ShowUnitCheck.Content = L.F("ChkShowUnit", unitStr);

            bool wizMmol = WizUnitCombo.SelectedIndex == 0;
            string wizUnitStr = wizMmol ? "mmol/l" : "mg/dl";
            WizShowUnitCheck.Content = L.F("ChkShowUnit", wizUnitStr);
            WizTargetLowLabel.Text = L.F("LblTargetLow", wizUnitStr);
            WizTargetHighLabel.Text = L.F("LblTargetHigh", wizUnitStr);
            WizLowAlarmLabel.Text = L.F("LblAlarmLow", wizUnitStr);
            WizHighAlarmLabel.Text = L.F("LblAlarmHigh", wizUnitStr);
        }

        public void ApplyFontScale(AppFontSize mode)
        {
            if (_appliedFontSize == mode) return;
            _appliedFontSize = mode;

            double deltaAxis = mode == AppFontSize.Largest ? 2.0 : mode == AppFontSize.Larger ? 1.0 : 0.0;
            double deltaBody = mode == AppFontSize.Largest ? 3.0 : mode == AppFontSize.Larger ? 1.5 : 0.0;
            double deltaBig = mode == AppFontSize.Largest ? 4.0 : mode == AppFontSize.Larger ? 2.0 : 0.0;
            double deltaLine = mode == AppFontSize.Largest ? 4.5 : mode == AppFontSize.Larger ? 2.5 : 0.0;

            Resources["FsChartAxis"] = 9.5 + deltaAxis;
            Resources["FsCaption"] = 10.5 + deltaBody;
            Resources["FsLabel"] = 11.0 + deltaBody;
            Resources["FsBody"] = 11.5 + deltaBody;
            Resources["FsControl"] = 12.0 + deltaBody;
            Resources["FsInput"] = 12.5 + deltaBody;
            Resources["FsSection"] = 13.5 + deltaBody;
            Resources["FsHeaderBrand"] = 14.0 + deltaBody;
            Resources["FsModalTitle"] = 14.5 + deltaBody;
            Resources["FsWizStepTitle"] = 16.0 + deltaBig;
            Resources["FsWizWelcomeTitle"] = 17.0 + deltaBig;
            Resources["FsAboutTitle"] = 18.0 + deltaBig;
            Resources["FsKpiAge"] = 18.0 + deltaBig;
            Resources["FsKpiTir"] = 20.0 + deltaBig;
            Resources["FsKpiValue"] = 26.0 + deltaBig;
            Resources["LhBody"] = 17.0 + deltaLine;
            Resources["LhControl"] = 18.0 + deltaLine;

            double wizBtnFs = 11.5 + deltaBody;
            foreach (var btn in _wizLanguageButtons)
                btn.FontSize = wizBtnFs;

            _lastChartSignature = string.Empty;
            if (!_isWhatsNewPending && _lastChartHistory != null)
                DrawChart(_lastChartHistory, _lastChartWindowStart, _lastChartWindowEnd, _lastChartHours, _lastChartUseMmol, _lastChartPredAvailable, _lastChartPredCurve);
            RefreshDynamicButtonWidths();
        }

        private void StabilizeButtonWidth(Button? btn, params string[] possibleTexts)
        {
            if (btn == null || possibleTexts == null || possibleTexts.Length == 0) return;
            double dpi = 1.0;
            try { dpi = VisualTreeHelper.GetDpi(this).PixelsPerDip; } catch { dpi = 1.0; }
            var typeface = new Typeface(btn.FontFamily, btn.FontStyle, btn.FontWeight, btn.FontStretch);
            double fontSize = btn.FontSize > 0 ? btn.FontSize : 12.0;
            double maxTextWidth = 0.0;
            foreach (var txt in possibleTexts)
            {
                if (string.IsNullOrEmpty(txt)) continue;
                var ft = new FormattedText(
                    txt,
                    CultureInfo.CurrentUICulture,
                    FlowDirection.LeftToRight,
                    typeface,
                    fontSize,
                    Brushes.Black,
                    dpi);
                if (ft.WidthIncludingTrailingWhitespace > maxTextWidth)
                    maxTextWidth = ft.WidthIncludingTrailingWhitespace;
            }
            double extra = btn.Padding.Left + btn.Padding.Right + btn.BorderThickness.Left + btn.BorderThickness.Right + 8.0;
            btn.MinWidth = Math.Ceiling(maxTextWidth + extra);
        }

        private void RefreshDynamicButtonWidths()
        {
            try
            {
                StabilizeButtonWidth(CheckUpdatesBtn, L.T("BtnCheckUpdates"), L.T("BtnCheckingUpdates"));
                StabilizeButtonWidth(SaveButton, L.T("BtnSave"), L.T("BtnSaved"));
                StabilizeButtonWidth(AddAccountBtn, L.T("SettingsAddAccountBtn"), L.T("SettingsAddAccountShortBtn"));
                StabilizeButtonWidth(AboutContactCopyBtn, L.T("AboutContactCopyBtn"), L.T("SupportCopied"));
                StabilizeButtonWidth(SupportCopyRow1Btn, L.T("SupportCopyBtn"), L.T("SupportCopied"));
                StabilizeButtonWidth(SupportCopyRow2Btn, L.T("SupportCopyBtn"), L.T("SupportCopied"));
                StabilizeButtonWidth(
                    SnoozeMinBtn,
                    L.F("BtnSnoozeMinutesShort", _config.SnoozeMinutes),
                    L.F("BtnSnoozeMinutesShort", 120));
                StabilizeButtonWidth(InlineLoginSubmitBtn, L.T("BtnSignIn"), L.T("WizConnecting"));
                StabilizeButtonWidth(AddAccountSubmitBtn, L.T("AddAccountModalBtn"), L.T("WizConnecting"));
                StabilizeButtonWidth(WizConnectBtn, L.T("WizStep2Btn"), L.T("WizConnecting"));
                StabilizeButtonWidth(WizContinue2Btn, L.T("WizContinueBtn"), L.T("WizUpdateDetailsBtn"));
            }
            catch { }
        }

        public void ShowPositioned(
            bool anchorToTray,
            string? targetTab = null,
            Window? sourceWidget = null,
            IntPtr targetMonitorHandle = default,
            IntPtr targetTaskbarHwnd = default,
            TaskbarAlignment alignment = TaskbarAlignment.Left)
        {
            _anchorWidget = sourceWidget;
            _anchorMonitorHandle = targetMonitorHandle;
            _anchorTaskbarHwnd = targetTaskbarHwnd;
            _anchorAlignment = alignment;
            _anchorTrayOnly = anchorToTray;
            _hasAnchorTarget = true;

            int prevTabIndex = _activeTabIndex;
            if (!_isWizardActive)
            {
                RestoreSuspendedDraftPreviewIfNeeded();
                if (HasUnsavedSettingsChanges)
                {
                    targetTab = "settings";
                }
                if (!string.IsNullOrEmpty(targetTab))
                {
                    switch (targetTab)
                    {
                        case "data":
                            ShowDataTab();
                            break;
                        case "settings":
                            ShowSettingsTab();
                            break;
                        case "about":
                            ShowAboutTab();
                            break;
                        default:
                            ShowDefaultOrResumedTab();
                            break;
                    }
                }
                else
                {
                    ShowDefaultOrResumedTab();
                }
            }
            bool visualStateChanged = prevTabIndex != _activeTabIndex;

            if (IsVisible && Opacity >= 0.99 && Left > -5000 && Top > -5000)
            {
                SyncWindowTopmost();
                if (!_config.CloseWindowOnlyWithX)
                {
                    UpdateLayout();
                    Win32TaskbarHelper.ApplyPopupPositionAboveSource(
                        this,
                        _anchorWidget,
                        _anchorMonitorHandle,
                        _anchorTaskbarHwnd,
                        _anchorAlignment,
                        _anchorTrayOnly);
                }
                else
                {
                    UpdateLayout();
                    Win32TaskbarHelper.RepositionPopupTopAboveTaskbar(this, _anchorMonitorHandle, _anchorTaskbarHwnd);
                }
                BringToForeground();
                return;
            }

            if (!_isWizardActive && _activeTabIndex == 0 && _overlaySyncNeededOnNextOpen)
            {
                _overlaySyncNeededOnNextOpen = false;
                SyncDataOverlayVisibility();
                visualStateChanged = true;
            }
            bool authorShown = _isAuthorMessageVisible;
            TryEvaluateAuthorMessageForWindowOpen();
            if (_isAuthorMessageVisible != authorShown)
                visualStateChanged = true;

            DetachPendingRevealHandler();
            int seq = ++_showSequence;
            SyncWindowTopmost();
            Opacity = 0;
            Left = -10000;
            Top = -10000;
            if (!IsVisible)
                Show();
            UpdateLayout();

            void RevealAtomically()
            {
                if (seq != _showSequence || !IsVisible)
                    return;

                UpdateLayout();
                Win32TaskbarHelper.ApplyPopupPositionAboveSource(
                    this,
                    _anchorWidget,
                    _anchorMonitorHandle,
                    _anchorTaskbarHwnd,
                    _anchorAlignment,
                    _anchorTrayOnly);

                if (seq != _showSequence || !IsVisible)
                    return;

                Opacity = 1;
                BringToForeground();
            }

            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
            {
                if (seq != _showSequence || !IsVisible)
                    return;

                if (!visualStateChanged)
                {
                    RevealAtomically();
                    return;
                }

                // Keep the window off-screen at Opacity=0 while MediaContext commits the newly switched tab's
                // layered bitmap, then move on-screen, show, and focus atomically in one turn.
                int remainingFrames = 2;
                EventHandler? handler = null;
                handler = (_, _) =>
                {
                    if (seq != _showSequence || !IsVisible)
                    {
                        if (handler != null)
                        {
                            CompositionTarget.Rendering -= handler;
                            if (_pendingRevealHandler == handler) _pendingRevealHandler = null;
                        }
                        return;
                    }
                    remainingFrames--;
                    if (remainingFrames <= 0)
                    {
                        if (handler != null)
                        {
                            CompositionTarget.Rendering -= handler;
                            if (_pendingRevealHandler == handler) _pendingRevealHandler = null;
                        }
                        RevealAtomically();
                    }
                };
                _pendingRevealHandler = handler;
                CompositionTarget.Rendering += handler;
            });
        }

        public void ShowDefaultOrResumedTab()
        {
            if (_resumeLastViewOnNextOpen)
            {
                _resumeLastViewOnNextOpen = false;
                switch (_activeTabIndex)
                {
                    case 1:
                        ShowSettingsTab();
                        return;
                    case 2:
                        ShowAboutTab();
                        return;
                    default:
                        ShowDataTab();
                        return;
                }
            }
            ShowDataTab();
        }

        public void ShowDataTab()
        {
            CancelExpanderAutoScroll();
            CancelSupportHighlight();
            CancelAlertsHighlight();
            CancelWidgetStyleHighlight();
            CloseSettingsHelp();
            CloseWizHelp();
            _resumeLastViewOnNextOpen = false;
            SetWizardActive(false);
            _activeTabIndex = 0;
            HeaderTabsBorder.Visibility = Visibility.Visible;
            WizardHeaderBadge.Visibility = Visibility.Collapsed;
            DataPanel.Visibility = Visibility.Visible;
            SettingsPanel.Visibility = Visibility.Collapsed;
            AboutPanel.Visibility = Visibility.Collapsed;
            WizardPanel.Visibility = Visibility.Collapsed;
            ConnectionActionNotice.Visibility = Visibility.Collapsed;
            UpdateTabButtons();
            UpdateHeaderPatientVisibility();
            if (_lastReading != null)
                UpdateAgeOnly(_lastReading);
            UpdateSeasonalThemeUi();
            TabChanged?.Invoke();
        }

        public void ShowSettingsTab()
        {
            RestoreSuspendedDraftPreviewIfNeeded();
            CancelExpanderAutoScroll();
            CancelSupportHighlight();
            CloseWizHelp();
            _resumeLastViewOnNextOpen = false;
            SetWizardActive(false);
            _activeTabIndex = 1;
            HeaderTabsBorder.Visibility = Visibility.Visible;
            WizardHeaderBadge.Visibility = Visibility.Collapsed;
            DataPanel.Visibility = Visibility.Collapsed;
            SettingsPanel.Visibility = Visibility.Visible;
            AboutPanel.Visibility = Visibility.Collapsed;
            WizardPanel.Visibility = Visibility.Collapsed;
            UpdateTabButtons();
            SetExpandersFromConfig();
            UpdateHeaderPatientVisibility();
            UpdateSaveButtonDirtyState();
            UpdateSeasonalThemeUi();
            TabChanged?.Invoke();
        }

        public void ShowAboutTab()
        {
            CancelExpanderAutoScroll();
            CancelAlertsHighlight();
            CancelWidgetStyleHighlight();
            CloseSettingsHelp();
            CloseWizHelp();
            _resumeLastViewOnNextOpen = false;
            SetWizardActive(false);
            _activeTabIndex = 2;
            HeaderTabsBorder.Visibility = Visibility.Visible;
            WizardHeaderBadge.Visibility = Visibility.Collapsed;
            DataPanel.Visibility = Visibility.Collapsed;
            SettingsPanel.Visibility = Visibility.Collapsed;
            AboutPanel.Visibility = Visibility.Visible;
            WizardPanel.Visibility = Visibility.Collapsed;
            ConnectionActionNotice.Visibility = Visibility.Collapsed;
            UpdateTabButtons();
            SetExpandersFromConfig();
            UpdateHeaderPatientVisibility();
            UpdateSeasonalThemeUi();
            TabChanged?.Invoke();
        }

        public void StartWizard(
            int startStep = 1,
            GlucoseProviderType? prefillProvider = null,
            string? prefillUsername = null,
            string? prefillPassword = null,
            string? prefillRegion = null,
            string? prefillCustomName = null)
        {
            CancelExpanderAutoScroll();
            CancelSupportHighlight();
            CancelAlertsHighlight();
            CancelWidgetStyleHighlight();
            CloseSettingsHelp();
            CloseWizHelp();
            SetWizardActive(true);
            UpdateSeasonalThemeUi();
            _isWizardConnecting = false;
            _wizardAddAccountMode = false;
            _wizardHasPendingNameEdit = false;
            _isAuthorMessageVisible = false;
            SetWhatsNewPending(false);
            HeaderTabsBorder.Visibility = Visibility.Collapsed;
            WizardHeaderBadge.Visibility = Visibility.Visible;
            DataPanel.Visibility = Visibility.Collapsed;
            SettingsPanel.Visibility = Visibility.Collapsed;
            AboutPanel.Visibility = Visibility.Collapsed;
            WizardPanel.Visibility = Visibility.Visible;
            ConnectionActionNotice.Visibility = Visibility.Collapsed;

            SyncWizardInputsFromConfig();
            if (prefillProvider.HasValue)
            {
                _wizardSelectedProvider = prefillProvider.Value;
                ApplyProviderUi("wizard", resetRegion: true);
            }
            if (prefillUsername != null)
                WizEmailBox.Text = prefillUsername;
            if (prefillPassword != null)
                WizPasswordBox.Password = prefillPassword;
            if (!string.IsNullOrWhiteSpace(prefillRegion))
            {
                for (int i = 0; i < WizRegionCombo.Items.Count; i++)
                {
                    if (WizRegionCombo.Items[i] is ComboBoxItem cbi &&
                        string.Equals(cbi.Tag?.ToString(), prefillRegion, StringComparison.OrdinalIgnoreCase))
                    {
                        WizRegionCombo.SelectedIndex = i;
                        break;
                    }
                }
            }
            if (prefillCustomName != null)
            {
                WizCustomNameBox.Text = prefillCustomName;
                UpdatePlaceholderVisibility(WizCustomNameBox, WizCustomNamePlaceholder);
            }
            UpdateHeaderPatientVisibility();
            SetWizardStep(startStep);
            TabChanged?.Invoke();
        }

        private void SetWizardStep(int step)
        {
            CloseWizHelp();
            _wizardStep = Math.Clamp(step, 1, 9);
            WizStep1Panel.Visibility = _wizardStep == 1 ? Visibility.Visible : Visibility.Collapsed;
            WizStep2Panel.Visibility = _wizardStep == 2 ? Visibility.Visible : Visibility.Collapsed;
            WizStep3Panel.Visibility = _wizardStep == 3 ? Visibility.Visible : Visibility.Collapsed;
            WizStep4Panel.Visibility = _wizardStep == 4 ? Visibility.Visible : Visibility.Collapsed;
            WizStep5Panel.Visibility = _wizardStep == 5 ? Visibility.Visible : Visibility.Collapsed;
            WizStep6Panel.Visibility = _wizardStep == 6 ? Visibility.Visible : Visibility.Collapsed;
            WizStepPresentationPanel.Visibility = _wizardStep == 9 ? Visibility.Visible : Visibility.Collapsed;
            WizStep7Panel.Visibility = _wizardStep == 7 ? Visibility.Visible : Visibility.Collapsed;
            WizStep8Panel.Visibility = _wizardStep == 8 ? Visibility.Visible : Visibility.Collapsed;
            if (_wizardStep == 2)
            {
                RebuildWizardDiscoveredProfiles();
                UpdateWizardStep2Buttons();
            }
            if (_wizardStep == 3)
                PopulateWizardStep3Readings();
            if (_wizardStep == 4)
            {
                int minStale = GetWizMinStaleMinutes();
                if (TryParseFlexibleInt(WizStaleMinutesBox.Text, out int curWizStale) && curWizStale < minStale)
                {
                    bool prevInit = _isInitializing;
                    _isInitializing = true;
                    WizStaleMinutesBox.Text = minStale.ToString(CultureInfo.InvariantCulture);
                    _isInitializing = prevInit;
                }
                SyncWizardStaleControls();
            }
            if (_wizardStep == 5 || _wizardStep == 6)
                UpdateWizardDisclaimers();
            if (_wizardStep == 9)
                SyncWizardAlarmControls();
            WizardPanel.ScrollToTop();
            if (_wizardStep == 9 && WizBlinkAlarmCheck.IsChecked == true && WizVisualAlarmCheck.IsChecked == true)
                WizardAlarmDemoRequested?.Invoke(GetSelectedWizAlarmVisualMode());
            else
                WizardAlarmDemoStopped?.Invoke();
            if (_wizardStep != 9)
                SoundPreviewStopRequested?.Invoke();
        }

        private void PopulateWizardStep3Readings()
        {
            WizStep3ReadingsPanel.Children.Clear();
            var profiles = _config.Profiles ?? new List<GlucoseProfile>();
            if (profiles.Count == 0)
            {
                string fallback = !string.IsNullOrEmpty(_lastWizardPreviewText) ? $"✓ {_lastWizardPreviewText}" : L.T("BadgeConnected");
                WizStep3ReadingsPanel.Children.Add(BuildWizardReadingBadge(fallback));
                return;
            }

            bool showNames = profiles.Count >= 2;
            bool addedAny = false;
            foreach (var prof in profiles)
            {
                var acc = _config.GetAccountForProfile(prof);
                var sum = _profileSummaries.FirstOrDefault(s => string.Equals(s.ProfileId, prof.ProfileId, StringComparison.OrdinalIgnoreCase));
                string valText = (sum != null && !string.IsNullOrWhiteSpace(sum.ValueText) && sum.ValueText != "--")
                    ? sum.ValueText
                    : (profiles.Count == 1 && !string.IsNullOrEmpty(_lastWizardPreviewText) ? _lastWizardPreviewText : L.T("BadgeConnected"));
                string badgeText = showNames
                    ? $"✓ {prof.GetDisplayName(acc?.Username)}: {valText}"
                    : $"✓ {valText}";
                WizStep3ReadingsPanel.Children.Add(BuildWizardReadingBadge(badgeText));
                addedAny = true;
            }
            if (!addedAny)
                WizStep3ReadingsPanel.Children.Add(BuildWizardReadingBadge(L.T("BadgeConnected")));
        }

        private static Border BuildWizardReadingBadge(string text)
        {
            var tb = new TextBlock
            {
                Text = text,
                FontWeight = FontWeights.Bold,
                TextWrapping = TextWrapping.Wrap
            };
            tb.SetResourceReference(TextBlock.ForegroundProperty, "StatusGreenBrush");
            tb.SetResourceReference(TextBlock.FontSizeProperty, "FsSection");
            var bd = new Border
            {
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Padding = new Thickness(12, 8, 12, 8),
                Margin = new Thickness(0, 0, 8, 6),
                Child = tb
            };
            bd.SetResourceReference(Border.BackgroundProperty, "ReadingBadgeBgBrush");
            bd.SetResourceReference(Border.BorderBrushProperty, "ReadingBadgeBorderBrush");
            return bd;
        }

        private void UpdateWizardStep2Buttons()
        {
            bool hasProfiles = _config.Profiles != null && _config.Profiles.Count > 0;
            bool showForm = !hasProfiles || _wizardAddAccountMode;
            WizNewAccountDivider.Visibility = (hasProfiles && _wizardAddAccountMode) ? Visibility.Visible : Visibility.Collapsed;
            WizNewAccountFormPanel.Visibility = showForm ? Visibility.Visible : Visibility.Collapsed;
            WizAddAnotherAccountBtn.Visibility = (hasProfiles && !_wizardAddAccountMode) ? Visibility.Visible : Visibility.Collapsed;
            WizConnectBtn.Visibility = showForm ? Visibility.Visible : Visibility.Collapsed;
            WizContinue2Btn.Visibility = hasProfiles ? Visibility.Visible : Visibility.Collapsed;
            WizContinue2Btn.Content = _wizardHasPendingNameEdit ? L.T("WizUpdateDetailsBtn") : L.T("WizContinueBtn");

            if (_isWizardConnecting)
            {
                WizConnectBtn.IsEnabled = false;
                WizBack2Btn.IsEnabled = false;
                WizProviderLluBtn.IsEnabled = false;
                WizProviderDexcomBtn.IsEnabled = false;
                WizConnectBtn.Content = L.T("WizConnecting");
            }
            else if (_wizardAddAccountMode)
            {
                bool ready = !string.IsNullOrWhiteSpace(WizEmailBox.Text) && !string.IsNullOrEmpty(WizPasswordBox.Password);
                WizConnectBtn.IsEnabled = ready;
                WizBack2Btn.IsEnabled = true;
                WizProviderLluBtn.IsEnabled = true;
                WizProviderDexcomBtn.IsEnabled = true;
                WizConnectBtn.Content = L.T("WizStep2Btn");
            }
            else
            {
                WizConnectBtn.IsEnabled = true;
                WizBack2Btn.IsEnabled = true;
                WizProviderLluBtn.IsEnabled = true;
                WizProviderDexcomBtn.IsEnabled = true;
                WizConnectBtn.Content = L.T("WizStep2Btn");
            }
        }

        public void NotifyWizardConnectResult(bool success, string? errorMessage, string? previewReadingText)
        {
            _isWizardConnecting = false;

            if (success)
            {
                _wizardAddAccountMode = false;
                WizErrorText.Visibility = Visibility.Collapsed;
                if (!string.IsNullOrEmpty(previewReadingText))
                    _lastWizardPreviewText = previewReadingText;
                _savedSnapshot.CopyFrom(_config);
                LoadFromConfig();
                RebuildWizardDiscoveredProfiles();
                PopulateWizardStep3Readings();
                UpdateWizardStep2Buttons();
                UpdateWizardDisclaimers();
            }
            else
            {
                WizErrorText.Text = string.IsNullOrWhiteSpace(errorMessage) ? L.T("ConnErrShort") : errorMessage;
                WizErrorText.Visibility = Visibility.Visible;
                UpdateWizardStep2Buttons();
            }
        }

        public void NotifyAddAccountResult(bool success, string? errorMessage)
        {
            bool wasInline = _isInlineLoginSubmitting;
            _isAddAccountSubmitting = false;
            _isInlineLoginSubmitting = false;
            AddAccountSubmitBtn.IsEnabled = true;
            AddAccountCancelBtn.IsEnabled = true;
            AddAccountProviderLluBtn.IsEnabled = true;
            AddAccountProviderDexcomBtn.IsEnabled = true;
            AddAccountSubmitBtn.Content = L.T("AddAccountModalBtn");
            InlineLoginSubmitBtn.IsEnabled = true;
            InlineProviderLluBtn.IsEnabled = true;
            InlineProviderDexcomBtn.IsEnabled = true;
            LaunchWizardBtn.IsEnabled = true;
            InlineLoginSubmitBtn.Content = L.T("BtnSignIn");
            if (success)
            {
                AddAccountErrorText.Visibility = Visibility.Collapsed;
                AddAccountOverlay.Visibility = Visibility.Collapsed;
                AddAccountEmailBox.Text = string.Empty;
                AddAccountPasswordBox.Password = string.Empty;
                AddAccountCustomNameBox.Text = string.Empty;
                InlineLoginErrorText.Visibility = Visibility.Collapsed;
                EmailBox.Text = string.Empty;
                PasswordBox.Password = string.Empty;
                InlineCustomNameBox.Text = string.Empty;
                Keyboard.ClearFocus();
                _savedSnapshot.CopyFrom(_config);
                LoadFromConfig();
                UpdateTrendArrowModeControls();
                RebuildSettingsAccountsAndProfiles();
                RebuildProfileSwitcher();
                UpdateSharedThresholdsNotes();
                UpdateWizardDisclaimers();
                if (wasInline)
                    ShowDataTab();
            }
            else
            {
                string err = string.IsNullOrWhiteSpace(errorMessage) ? L.T("ConnErrShort") : errorMessage;
                if (wasInline)
                {
                    InlineLoginErrorText.Text = err;
                    InlineLoginErrorText.Visibility = Visibility.Visible;
                }
                else
                {
                    AddAccountErrorText.Text = err;
                    AddAccountErrorText.Visibility = Visibility.Visible;
                }
            }
        }

        public void PrepareLoggedOutSettingsView()
        {
            bool prev = _isInitializing;
            _isInitializing = true;
            try
            {
                ConnectionExpander.IsExpanded = true;
                InlineLoginErrorText.Visibility = Visibility.Collapsed;
                ConnectionActionNotice.Visibility = Visibility.Collapsed;
            }
            finally
            {
                _isInitializing = prev;
            }
            RebuildSettingsAccountsAndProfiles();
            Keyboard.ClearFocus();
            ShowSettingsTab();
        }

        public void RefreshAfterAccountsChanged()
        {
            _savedSnapshot.CopyFrom(_config);
            LoadFromConfig();
            UpdateTrendArrowModeControls();
            RebuildSettingsAccountsAndProfiles();
            RebuildProfileSwitcher();
            UpdateSharedThresholdsNotes();
            UpdateWizardDisclaimers();
            if (_isWizardActive)
            {
                RebuildWizardDiscoveredProfiles();
                UpdateWizardStep2Buttons();
                if (_wizardStep == 3)
                    PopulateWizardStep3Readings();
            }
        }

        public void SyncProfileServerMetadata(IReadOnlyList<GlucoseProfile> profiles, bool forceFullRefresh = false)
        {
            if (profiles == null) return;
            if ((forceFullRefresh || _draftProfiles.Count != profiles.Count) && !ComputeSettingsDirty())
            {
                RefreshAfterAccountsChanged();
                return;
            }

            if (_savedSnapshot.Profiles != null)
            {
                foreach (var src in profiles)
                {
                    var snap = _savedSnapshot.Profiles.FirstOrDefault(p =>
                        string.Equals(p.ProfileId, src.ProfileId, StringComparison.OrdinalIgnoreCase));
                    if (snap != null)
                    {
                        snap.ExternalPatientId = src.ExternalPatientId;
                        snap.RemoteName = src.RemoteName;
                    }
                }
            }

            foreach (var src in profiles)
            {
                var draft = _draftProfiles.FirstOrDefault(p =>
                    string.Equals(p.ProfileId, src.ProfileId, StringComparison.OrdinalIgnoreCase));
                if (draft != null)
                {
                    draft.ExternalPatientId = src.ExternalPatientId;
                    draft.RemoteName = src.RemoteName;
                }
            }

            UpdateHeaderPatientVisibility();
            RebuildProfileSwitcher();
            if (!_suppressProfileUiRebuild)
                RebuildSettingsAccountsAndProfiles();
            if (_isWizardActive)
            {
                RebuildWizardDiscoveredProfiles();
                UpdateWizardStep2Buttons();
                if (_wizardStep == 3)
                    PopulateWizardStep3Readings();
            }
        }

        public void UpdateProfilesUi(IReadOnlyList<ProfileUiSummary> summaries)
        {
            _profileSummaries.Clear();
            if (summaries != null)
                _profileSummaries.AddRange(summaries);
            RebuildProfileSwitcher();
            UpdateSharedThresholdsNotes();
            UpdateWizardDisclaimers();
            if (_isWizardActive && _wizardStep == 3)
                PopulateWizardStep3Readings();
            if (!_suppressProfileUiRebuild)
                RebuildSettingsAccountsAndProfiles();
        }

        private void UpdateSharedThresholdsNotes()
        {
            bool multi = _config.Profiles != null && _config.Profiles.Count >= 2;
            string note = L.T("SettingsSharedThresholdsNote");
            SettingsAlarmsSharedNote.Text = note;
            SettingsAlarmsSharedNote.Visibility = multi ? Visibility.Visible : Visibility.Collapsed;
            SettingsPredSharedNote.Text = note;
            SettingsPredSharedNote.Visibility = multi ? Visibility.Visible : Visibility.Collapsed;
        }

        private void UpdateWizardDisclaimers()
        {
            bool multi = _config.Profiles != null && _config.Profiles.Count >= 2;
            bool hasLlu = _config.HasLibreLinkUpAccounts();
            bool hasDex = _config.HasDexcomAccounts();
            if (!hasLlu && !hasDex)
                hasLlu = true;

            string providerNotice = (hasLlu && hasDex)
                ? L.T("DisclaimerProviderMixed")
                : hasDex
                    ? L.T("DisclaimerProviderOnlyDexcom")
                    : L.T("DisclaimerProviderOnlyLlu");

            WizStep5ProviderNoticeText.Text = providerNotice;
            WizStep5ProviderNoticeBorder.Visibility = Visibility.Visible;

            string multiText = L.T("DisclaimerSharedAlarmsMulti");
            WizStep5MultiNoticeText.Text = multiText;
            WizStep5MultiNoticeBorder.Visibility = multi ? Visibility.Visible : Visibility.Collapsed;
            WizStep6MultiNoticeText.Text = multiText;
            WizStep6MultiNoticeBorder.Visibility = multi ? Visibility.Visible : Visibility.Collapsed;
        }

        private void RebuildProfileSwitcher()
        {
            bool showMulti = _config.Profiles != null && _config.Profiles.Count >= 2;
            KpiAgePanel.Visibility = showMulti ? Visibility.Collapsed : Visibility.Visible;
            ProfileSwitcherPanel.Visibility = showMulti ? Visibility.Visible : Visibility.Collapsed;
            if (!showMulti) return;

            ProfileSwitcherGrid.Children.Clear();
            ProfileSwitcherGrid.RowDefinitions.Clear();
            ProfileSwitcherGrid.ColumnDefinitions.Clear();
            int count = _config.Profiles!.Count;
            if (count == 2)
            {
                ProfileSwitcherGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
                ProfileSwitcherGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
                ProfileSwitcherGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            }
            else
            {
                ProfileSwitcherGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
                ProfileSwitcherGrid.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
                int rows = (int)Math.Ceiling(count / 2.0);
                for (int r = 0; r < rows; r++)
                    ProfileSwitcherGrid.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            }
            string activeId = _config.ActiveProfileId;

            for (int idx = 0; idx < count; idx++)
            {
                var profile = _config.Profiles[idx];
                var acc = _config.GetAccountForProfile(profile);
                var sum = _profileSummaries.FirstOrDefault(s => string.Equals(s.ProfileId, profile.ProfileId, StringComparison.OrdinalIgnoreCase));
                string label = profile.GetDisplayName(acc?.Username);
                string dotHex = sum?.DotColorHex ?? "#94A3B8";
                bool isActive = string.Equals(profile.ProfileId, activeId, StringComparison.OrdinalIgnoreCase);

                var btn = new Button
                {
                    Style = (Style)FindResource(isActive ? "Win11ProfileSwitchActiveButton" : "Win11ProfileSwitchButton"),
                    Margin = new Thickness(1.5),
                    Padding = count <= 2 ? new Thickness(8, 5, 8, 5) : new Thickness(6, 4, 6, 4),
                    ToolTip = sum != null && !string.IsNullOrEmpty(sum.ValueText) ? $"{label} · {sum.ValueText}" : label
                };

                var row = new Grid();
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

                Color dotColor = Colors.SlateGray;
                try { dotColor = (Color)ColorConverter.ConvertFromString(dotHex); } catch { }
                var dot = new Ellipse
                {
                    Width = count <= 2 ? 7 : 6,
                    Height = count <= 2 ? 7 : 6,
                    Fill = Freeze(dotColor),
                    VerticalAlignment = VerticalAlignment.Center,
                    Margin = new Thickness(0, 0, count <= 2 ? 6 : 5, 0)
                };
                Grid.SetColumn(dot, 0);
                row.Children.Add(dot);

                var txt = new TextBlock
                {
                    Text = label,
                    FontSize = count <= 2 ? 12 : 11,
                    FontWeight = isActive ? FontWeights.SemiBold : FontWeights.Normal,
                    TextTrimming = TextTrimming.CharacterEllipsis,
                    VerticalAlignment = VerticalAlignment.Center
                };
                Grid.SetColumn(txt, 1);
                row.Children.Add(txt);

                btn.Content = row;
                string capturedId = profile.ProfileId;
                btn.Click += (_, _) =>
                {
                    if (string.Equals(_config.ActiveProfileId, capturedId, StringComparison.OrdinalIgnoreCase))
                        return;
                    ActiveProfileSelected?.Invoke(capturedId);
                };

                if (count == 2)
                {
                    Grid.SetRow(btn, idx);
                    Grid.SetColumn(btn, 0);
                }
                else if (count >= 3 && count % 2 == 1 && idx == count - 1)
                {
                    Grid.SetRow(btn, idx / 2);
                    Grid.SetColumn(btn, 0);
                    Grid.SetColumnSpan(btn, 2);
                }
                else
                {
                    Grid.SetRow(btn, idx / 2);
                    Grid.SetColumn(btn, idx % 2);
                }
                ProfileSwitcherGrid.Children.Add(btn);
            }
        }

        private void RebuildSettingsAccountsAndProfiles()
        {
            AccountsListPanel.Children.Clear();
            ProfilesListPanel.Children.Clear();
            SettingsProfilesErrorText.Visibility = Visibility.Collapsed;

            int accountCount = _config.Accounts?.Count ?? 0;
            int profileCount = _draftProfiles.Count;
            ShowNameHeaderCheck.Visibility = accountCount > 0 ? Visibility.Visible : Visibility.Collapsed;
            InlineLoginPanel.Visibility = accountCount == 0 ? Visibility.Visible : Visibility.Collapsed;
            AddAccountBtn.Visibility = accountCount > 0 ? Visibility.Visible : Visibility.Collapsed;
            LogoutBtn.Visibility = (_isAccountConnected && accountCount == 1) ? Visibility.Visible : Visibility.Collapsed;
            AddAccountBtn.Content = accountCount > 0 ? L.T("SettingsAddAccountBtn") : L.T("SettingsAddAccountShortBtn");

            if (accountCount == 0)
            {
                return;
            }

            var accHeader = new TextBlock
            {
                Text = L.T("SettingsAccountsTitle"),
                FontWeight = FontWeights.SemiBold,
                Margin = new Thickness(0, 0, 0, 6)
            };
            accHeader.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
            accHeader.SetResourceReference(TextBlock.FontSizeProperty, "FsLabel");
            AccountsListPanel.Children.Add(accHeader);

            foreach (var acc in _config.Accounts!)
            {
                var sectionCard = new Border
                {
                    BorderThickness = new Thickness(1),
                    CornerRadius = new CornerRadius(8),
                    Padding = new Thickness(10, 8, 10, 8),
                    Margin = new Thickness(0, 0, 0, 8)
                };
                sectionCard.SetResourceReference(Border.BackgroundProperty, "SubPanelBgBrush");
                sectionCard.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");

                var sectionStack = new StackPanel();
                var row = new Grid();
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

                var info = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
                string providerLabel = acc.ProviderType == GlucoseProviderType.DexcomShare
                    ? L.T("ProviderDexcom")
                    : L.T("ProviderLibreLinkUp");
                var titleTb = new TextBlock
                {
                    Text = string.IsNullOrWhiteSpace(acc.Username) ? providerLabel : acc.Username,
                    FontWeight = FontWeights.SemiBold,
                    TextTrimming = TextTrimming.CharacterEllipsis
                };
                titleTb.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
                titleTb.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                info.Children.Add(titleTb);

                var subTb = new TextBlock
                {
                    Text = L.F("AccountConnectedSummaryFmt", providerLabel, string.IsNullOrWhiteSpace(acc.Region) ? "auto" : acc.Region),
                    Margin = new Thickness(0, 2, 0, 0)
                };
                subTb.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
                subTb.SetResourceReference(TextBlock.FontSizeProperty, "FsCaption");
                info.Children.Add(subTb);
                Grid.SetColumn(info, 0);
                row.Children.Add(info);

                if (accountCount >= 2)
                {
                    var removeBtn = new Button
                    {
                        Content = L.T("SettingsRemoveAccountBtn"),
                        Padding = new Thickness(10, 5, 10, 5),
                        Margin = new Thickness(8, 0, 0, 0),
                        VerticalAlignment = VerticalAlignment.Center
                    };
                    removeBtn.SetResourceReference(Button.StyleProperty, "Win11PrimaryButton");
                    string capturedAccId = acc.AccountId;
                    string capturedUser = acc.Username;
                    removeBtn.Click += (_, _) =>
                    {
                        _pendingRemoveAccountId = capturedAccId;
                        int linkedCount = _draftProfiles.Count(p => string.Equals(p.AccountId, capturedAccId, StringComparison.OrdinalIgnoreCase));
                        RemoveAccountConfirmTitleText.Text = L.T("RemoveAccountConfirmTitle");
                        RemoveAccountConfirmBodyText.Text = L.F("RemoveAccountConfirmBody", capturedUser, linkedCount);
                        RemoveAccountConfirmOverlay.Visibility = Visibility.Visible;
                    };
                    Grid.SetColumn(removeBtn, 1);
                    row.Children.Add(removeBtn);
                }

                sectionStack.Children.Add(row);

                // Render this account's profiles directly underneath it (in global taskbar order)
                bool isDexcom = acc.ProviderType == GlucoseProviderType.DexcomShare;
                var accProfiles = _draftProfiles
                    .Where(p => string.Equals(p.AccountId, acc.AccountId, StringComparison.OrdinalIgnoreCase))
                    .ToList();
                if (accProfiles.Count > 0)
                {
                    var div = new Border
                    {
                        Height = 1,
                        Margin = new Thickness(0, 8, 0, 8),
                        Opacity = 0.6
                    };
                    div.SetResourceReference(Border.BackgroundProperty, "BorderSubtleBrush");
                    sectionStack.Children.Add(div);

                    for (int pIdx = 0; pIdx < accProfiles.Count; pIdx++)
                    {
                        var prof = accProfiles[pIdx];
                        int globalIdx = _draftProfiles.IndexOf(prof);
                        sectionStack.Children.Add(BuildProfileEditorCard(prof, acc, isDexcom, isWizard: false, globalIndex: globalIdx, totalCount: profileCount));
                    }
                }

                sectionCard.Child = sectionStack;
                AccountsListPanel.Children.Add(sectionCard);
            }
        }

        private void RebuildWizardDiscoveredProfiles()
        {
            if (_config.Profiles == null || _config.Profiles.Count == 0)
            {
                WizDiscoveredHost.Visibility = Visibility.Collapsed;
                UpdateWizardStep2Buttons();
                return;
            }

            WizDiscoveredHost.Visibility = Visibility.Visible;
            WizDiscoveredTitleText.Text = L.F("WizDiscoveredProfilesFmt", _config.Profiles.Count);
            WizDiscoveredProfilesPanel.Children.Clear();

            var accounts = _config.Accounts ?? new List<GlucoseAccount>();
            int totalCount = _config.Profiles.Count;
            foreach (var acc in accounts)
            {
                string providerLabel = acc.ProviderType == GlucoseProviderType.DexcomShare
                    ? L.T("ProviderDexcom")
                    : L.T("ProviderLibreLinkUp");
                var accInfo = new TextBlock
                {
                    Text = $"{(string.IsNullOrWhiteSpace(acc.Username) ? providerLabel : acc.Username)} · {L.F("AccountConnectedSummaryFmt", providerLabel, string.IsNullOrWhiteSpace(acc.Region) ? "auto" : acc.Region)}",
                    FontWeight = FontWeights.SemiBold,
                    Margin = new Thickness(0, 2, 0, 4),
                    TextWrapping = TextWrapping.Wrap
                };
                accInfo.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
                accInfo.SetResourceReference(TextBlock.FontSizeProperty, "FsCaption");
                WizDiscoveredProfilesPanel.Children.Add(accInfo);

                bool isDexcom = acc.ProviderType == GlucoseProviderType.DexcomShare;
                foreach (var prof in _config.Profiles.Where(p => string.Equals(p.AccountId, acc.AccountId, StringComparison.OrdinalIgnoreCase)))
                {
                    int globalIdx = _config.Profiles.IndexOf(prof);
                    WizDiscoveredProfilesPanel.Children.Add(BuildProfileEditorCard(prof, acc, isDexcom, isWizard: true, globalIndex: globalIdx, totalCount: totalCount));
                }
            }
            UpdateWizardStep2Buttons();
        }

        private void MoveDraftProfile(int fromIndex, int delta)
        {
            int toIndex = fromIndex + delta;
            if (fromIndex < 0 || fromIndex >= _draftProfiles.Count || toIndex < 0 || toIndex >= _draftProfiles.Count)
                return;
            var item = _draftProfiles[fromIndex];
            _draftProfiles.RemoveAt(fromIndex);
            _draftProfiles.Insert(toIndex, item);
            _suppressProfileUiRebuild = true;
            try
            {
                ApplySettingsPreviewToConfig();
                RebuildProfileSwitcher();
                RebuildSettingsAccountsAndProfiles();
                UpdateSaveButtonDirtyState();
                SettingsLivePreviewRequested?.Invoke();
            }
            finally { _suppressProfileUiRebuild = false; }
        }

        private Border BuildProfileEditorCard(GlucoseProfile prof, GlucoseAccount? ownerAcc, bool isDexcom, bool isWizard, int globalIndex, int totalCount)
        {
            var card = new Border
            {
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(7),
                Padding = new Thickness(9, 7, 9, 7),
                Margin = new Thickness(0, 0, 0, 6)
            };
            card.SetResourceReference(Border.BackgroundProperty, "CardBgBrush");
            card.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");

            var stack = new StackPanel();
            var headerRow = new Grid();
            headerRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            headerRow.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            headerRow.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            if (totalCount >= 2)
            {
                var orderBadge = new Border
                {
                    CornerRadius = new CornerRadius(4),
                    Padding = new Thickness(5, 1, 5, 1),
                    Margin = new Thickness(0, 0, 6, 0),
                    VerticalAlignment = VerticalAlignment.Center
                };
                orderBadge.SetResourceReference(Border.BackgroundProperty, "SubPanelBgBrush");
                orderBadge.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");
                orderBadge.BorderThickness = new Thickness(1);
                var orderTxt = new TextBlock
                {
                    Text = L.F("ProfileOrderBadgeFmt", globalIndex + 1),
                    FontWeight = FontWeights.SemiBold
                };
                orderTxt.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
                orderTxt.SetResourceReference(TextBlock.FontSizeProperty, "FsCaption");
                orderBadge.Child = orderTxt;
                Grid.SetColumn(orderBadge, 0);
                headerRow.Children.Add(orderBadge);
            }

            // LibreLinkUp profile card header always displays the server name (never CustomName)
            string ResolveCardHeaderName() => !isDexcom
                ? (!string.IsNullOrWhiteSpace(prof.RemoteName)
                    ? prof.RemoteName.Trim()
                    : (!string.IsNullOrWhiteSpace(ownerAcc?.Username) ? ownerAcc.Username.Trim() : L.T("ProfileDefaultLabel")))
                : prof.GetDisplayName(ownerAcc?.Username);

            var nameHeader = new TextBlock
            {
                Text = ResolveCardHeaderName(),
                FontWeight = FontWeights.SemiBold,
                TextTrimming = TextTrimming.CharacterEllipsis,
                VerticalAlignment = VerticalAlignment.Center
            };
            nameHeader.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
            nameHeader.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
            Grid.SetColumn(nameHeader, 1);
            headerRow.Children.Add(nameHeader);

            if (!isWizard && totalCount >= 2)
            {
                var orderBtns = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
                var upBtn = new Button
                {
                    Content = "▲",
                    Width = 24,
                    Height = 22,
                    Padding = new Thickness(0),
                    Margin = new Thickness(4, 0, 2, 0),
                    IsEnabled = globalIndex > 0,
                    ToolTip = L.T("BtnMoveProfileUpTip")
                };
                upBtn.SetResourceReference(Button.StyleProperty, "Win11Button");
                int capturedIdx = globalIndex;
                upBtn.Click += (_, _) => MoveDraftProfile(capturedIdx, -1);

                var downBtn = new Button
                {
                    Content = "▼",
                    Width = 24,
                    Height = 22,
                    Padding = new Thickness(0),
                    IsEnabled = globalIndex < totalCount - 1,
                    ToolTip = L.T("BtnMoveProfileDownTip")
                };
                downBtn.SetResourceReference(Button.StyleProperty, "Win11Button");
                downBtn.Click += (_, _) => MoveDraftProfile(capturedIdx, 1);

                orderBtns.Children.Add(upBtn);
                orderBtns.Children.Add(downBtn);
                Grid.SetColumn(orderBtns, 2);
                headerRow.Children.Add(orderBtns);
            }
            stack.Children.Add(headerRow);

            var nameLbl = new TextBlock
            {
                Text = isDexcom ? L.T("LblCustomNameDexcom") : L.T("LblDisplayName"),
                Margin = new Thickness(0, 6, 0, 3)
            };
            nameLbl.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
            nameLbl.SetResourceReference(TextBlock.FontSizeProperty, "FsCaption");
            stack.Children.Add(nameLbl);

            var customBox = new TextBox
            {
                Text = prof.CustomName ?? string.Empty,
                ToolTip = L.T("NameCustomPlaceholder")
            };
            customBox.SetResourceReference(TextBox.StyleProperty, "Win11TextBox");

            var customPlaceholder = new TextBlock
            {
                Text = L.T("NameCustomPlaceholder"),
                IsHitTestVisible = false,
                VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(11, 0, 10, 0),
                Opacity = 0.65,
                Visibility = string.IsNullOrEmpty(customBox.Text) ? Visibility.Visible : Visibility.Collapsed
            };
            customPlaceholder.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
            customPlaceholder.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");

            var customHost = new Grid
            {
                Margin = new Thickness(0, 0, 0, 6),
                Visibility = (isDexcom || prof.NameMode == ProfileNameMode.Custom) ? Visibility.Visible : Visibility.Collapsed
            };
            customHost.Children.Add(customBox);
            customHost.Children.Add(customPlaceholder);

            Action applyProfilePreview = () =>
            {
                nameHeader.Text = ResolveCardHeaderName();
                if (isWizard)
                {
                    _suppressProfileUiRebuild = true;
                    try
                    {
                        _config.Save();
                        _savedSnapshot.CopyFrom(_config);
                        UpdateHeaderPatientVisibility();
                        RebuildProfileSwitcher();
                        ProfileSettingsChanged?.Invoke();
                    }
                    finally { _suppressProfileUiRebuild = false; }
                }
                else
                {
                    _suppressProfileUiRebuild = true;
                    try
                    {
                        ApplySettingsPreviewToConfig();
                        UpdateHeaderPatientVisibility();
                        RebuildProfileSwitcher();
                        UpdateSaveButtonDirtyState();
                        SettingsLivePreviewRequested?.Invoke();
                    }
                    finally { _suppressProfileUiRebuild = false; }
                }
            };

            customBox.TextChanged += (_, _) =>
            {
                UpdatePlaceholderVisibility(customBox, customPlaceholder);
                prof.CustomName = customBox.Text;
                nameHeader.Text = ResolveCardHeaderName();
                if (isWizard)
                {
                    _wizardHasPendingNameEdit = true;
                    UpdateWizardStep2Buttons();
                }
                else
                {
                    _suppressProfileUiRebuild = true;
                    try
                    {
                        ApplySettingsPreviewToConfig();
                        RebuildProfileSwitcher();
                        UpdateSaveButtonDirtyState();
                        SettingsLivePreviewRequested?.Invoke();
                    }
                    finally { _suppressProfileUiRebuild = false; }
                }
            };
            customBox.GotFocus += (_, _) => UpdatePlaceholderVisibility(customBox, customPlaceholder);

            if (!isDexcom)
            {
                var modeCombo = new ComboBox { Margin = new Thickness(0, 0, 0, 6) };
                modeCombo.SetResourceReference(ComboBox.StyleProperty, "Win11ComboBox");
                string remoteLabel = string.IsNullOrWhiteSpace(prof.RemoteName)
                    ? L.T("ProfileDefaultLabel")
                    : prof.RemoteName.Trim();
                modeCombo.Items.Add(new ComboBoxItem { Content = L.F("NameModeFromServerFmt", remoteLabel), Tag = "server" });
                modeCombo.Items.Add(new ComboBoxItem { Content = L.T("NameModeCustom"), Tag = "custom" });
                modeCombo.SelectedIndex = prof.NameMode == ProfileNameMode.Custom ? 1 : 0;

                modeCombo.SelectionChanged += (_, _) =>
                {
                    bool useCustom = modeCombo.SelectedIndex == 1;
                    prof.NameMode = useCustom ? ProfileNameMode.Custom : ProfileNameMode.FromServer;
                    customHost.Visibility = useCustom ? Visibility.Visible : Visibility.Collapsed;
                    applyProfilePreview();
                };
                stack.Children.Add(modeCombo);
            }

            customBox.LostFocus += (_, _) =>
            {
                UpdatePlaceholderVisibility(customBox, customPlaceholder);
                prof.CustomName = customBox.Text.Trim();
                applyProfilePreview();
                if (isWizard)
                {
                    _wizardHasPendingNameEdit = false;
                    UpdateWizardStep2Buttons();
                }
            };
            stack.Children.Add(customHost);

            var checkboxesPanel = new StackPanel { Margin = new Thickness(0, 2, 0, 0) };
            var activeList = isWizard ? (_config.Profiles ?? new List<GlucoseProfile>()) : _draftProfiles;

            if (activeList.Count >= 2)
            {
                var showChk = new CheckBox
                {
                    Content = L.T("ChkShowOnTaskbar"),
                    IsChecked = prof.ShowOnTaskbar,
                    Margin = new Thickness(0, 0, 0, 4)
                };
                showChk.SetResourceReference(CheckBox.ForegroundProperty, "TextCheckBrush");
                RoutedEventHandler onShowChanged = (_, _) =>
                {
                    bool want = showChk.IsChecked == true;
                    if (!want)
                    {
                        int otherVisible = activeList.Count(p => !string.Equals(p.ProfileId, prof.ProfileId, StringComparison.OrdinalIgnoreCase) && p.ShowOnTaskbar);
                        if (otherVisible == 0)
                        {
                            showChk.IsChecked = true;
                            SettingsProfilesErrorText.Text = L.T("ErrLastVisibleProfile");
                            SettingsProfilesErrorText.Visibility = Visibility.Visible;
                            return;
                        }
                    }
                    SettingsProfilesErrorText.Visibility = Visibility.Collapsed;
                    prof.ShowOnTaskbar = want;
                    applyProfilePreview();
                };
                showChk.Checked += onShowChanged;
                showChk.Unchecked += onShowChanged;
                checkboxesPanel.Children.Add(showChk);
            }

            var showNameChk = new CheckBox
            {
                Content = L.T("ChkShowProfileNameInWidget"),
                IsChecked = prof.ResolveShowNameInWidget(activeList.Count),
                Margin = new Thickness(0, 0, 0, 0)
            };
            showNameChk.SetResourceReference(CheckBox.ForegroundProperty, "TextCheckBrush");
            RoutedEventHandler onShowNameChanged = (_, _) =>
            {
                prof.ShowNameInWidget = showNameChk.IsChecked == true;
                applyProfilePreview();
            };
            showNameChk.Checked += onShowNameChanged;
            showNameChk.Unchecked += onShowNameChanged;
            checkboxesPanel.Children.Add(showNameChk);

            stack.Children.Add(checkboxesPanel);

            card.Child = stack;
            return card;
        }

        private void LoadFromConfig()
        {
            bool prevInit = _isInitializing;
            _isInitializing = true;
            try
            {
                EmailBox.Text = _config.Email;
                PasswordBox.Password = _config.GetPassword();
                RegionCombo.SelectedIndex = _config.Region.ToLowerInvariant() switch
                {
                    "eu" => 1,
                    "eu2" => 2,
                    "de" => 3,
                    "us" => 4,
                    _ => 0
                };
                UnitCombo.SelectedIndex = _config.Unit == GlucoseUnit.MmolL ? 0 : 1;
                int loadedPollMin = Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5);
                PollMinBox.Text = loadedPollMin.ToString(CultureInfo.InvariantCulture);
                ChartHoursBox.Text = Math.Clamp(_config.ChartHours, 1, 24).ToString(CultureInfo.InvariantCulture);
                TrendArrowModeCombo.SelectedIndex = _config.TrendArrowMode == TrendArrowMode.Extended ? 1 : 0;
                UpdateTrendArrowModeControls();
                EnableStaleGrayCheck.IsChecked = _config.EnableStaleGrayout;
                int loadMinStale = Math.Max(loadedPollMin + 1, _config.HasDexcomAccounts() ? 11 : 2);
                StaleMinutesBox.Text = Math.Clamp(_config.StaleMinutes, loadMinStale, 180).ToString(CultureInfo.InvariantCulture);
                StaleMinutesBox.IsEnabled = _config.EnableStaleGrayout;
                StaleDecBtn.IsEnabled = _config.EnableStaleGrayout;
                StaleIncBtn.IsEnabled = _config.EnableStaleGrayout;
                AgeFormatCombo.SelectedIndex = _config.AgeFormat == AgeDisplayMode.Seconds ? 1 : 0;
                SnoozeMinutesBox.Text = Math.Clamp(_config.SnoozeMinutes, 1, 240).ToString(CultureInfo.InvariantCulture);
                WidgetSizeCombo.SelectedIndex = _config.WidgetSize == WidgetSizeMode.Compact ? 1 : 0;
                WidgetBorderWidthCombo.SelectedIndex = _config.WidgetBorderWidth == WidgetBorderWidthMode.Standard ? 1 : 0;
                WidgetFrameModeCombo.SelectedIndex = _config.WidgetFrameMode == WidgetFrameMode.Frameless ? 1 : 0;
                FramelessAlarmStyleCombo.SelectedIndex = _config.FramelessAlarmStyle == FramelessAlarmStyle.ElementsOnly ? 1 : 0;
                WidgetMainFontSizeCombo.SelectedIndex = Math.Clamp((int)_config.WidgetMainFontSize, 0, 4);
                WidgetSecondaryFontSizeCombo.SelectedIndex = Math.Clamp((int)_config.WidgetSecondaryFontSize, 0, 4);
                UpdateWidgetFrameControlsEnabled();
                PlacementCombo.SelectedIndex = _config.Placement switch
                {
                    PlacementMode.Both => 0,
                    PlacementMode.TaskbarLeftOnly => 1,
                    _ => 2
                };
                PopulateMonitorCombo(MonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                UpdateWizardMonitorVisibility();
                TaskbarAlignmentCombo.SelectedIndex = _config.TaskbarAlignment == TaskbarAlignment.Right ? 1 : 0;
                ThemeCombo.SelectedIndex = _config.Theme switch
                {
                    TaskbarThemeMode.Auto => 0,
                    TaskbarThemeMode.Dark => 1,
                    TaskbarThemeMode.Oled => 3,
                    _ => 2
                };
                FontSizeCombo.SelectedIndex = _config.FontSize switch
                {
                    AppFontSize.Larger => 1,
                    AppFontSize.Largest => 2,
                    _ => 0
                };
                SensorDurationCombo.SelectedIndex = _config.SensorDurationDays == 14 ? 1 : 0;
                L.SelectLanguage(LanguageCombo, _config.Language);
                OffsetBox.Text = Math.Clamp(_config.LeftOffsetPx, 0, 7680).ToString(CultureInfo.InvariantCulture);
                RightOffsetBox.Text = Math.Clamp(_config.RightOffsetPx, 0, 7680).ToString(CultureInfo.InvariantCulture);
                BlinkAlarmCheck.IsChecked = _config.EnableAlarms;
                CriticalLowRealertCheck.IsChecked = _config.CriticalLowRealert;
                VisualAlarmCheck.IsChecked = _config.EnableVisualAlarm;
                AlarmModeBlinkRadio.IsChecked = _config.AlarmVisualMode != AlarmVisualMode.Solid;
                AlarmModeSolidRadio.IsChecked = _config.AlarmVisualMode == AlarmVisualMode.Solid;
                AdvancedAlertsCheck.IsChecked = _config.EnableAdvancedAlerts;
                AdvModeSoundOnlyRadio.IsChecked = _config.AdvancedAlertMode == AdvancedAlertMode.SoundOnly;
                AdvModeSoundAndToastRadio.IsChecked = _config.AdvancedAlertMode != AdvancedAlertMode.SoundOnly;
                ShowNameInToastCheck.IsChecked = _config.ResolveShowNameInToast(_config.Profiles?.Count ?? 0);
                _settingsSoundKeys[AlertSoundChannel.Low] = ToastProtocolSecurity.NormalizeSoundKey(_config.LowAlarmSound, AlertSoundChannel.Low);
                _settingsSoundKeys[AlertSoundChannel.High] = ToastProtocolSecurity.NormalizeSoundKey(_config.HighAlarmSound, AlertSoundChannel.High);
                _settingsSoundKeys[AlertSoundChannel.Predictive] = ToastProtocolSecurity.NormalizeSoundKey(_config.PredictiveAlarmSound, AlertSoundChannel.Predictive);
                _settingsPendingCustomPaths.Clear();
                _settingsPendingCustomNames.Clear();
                _settingsPendingCustomDurations.Clear();
                PopulateSoundCombo(LowSoundCombo, AlertSoundChannel.Low, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateSoundCombo(HighSoundCombo, AlertSoundChannel.High, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateSoundCombo(PredSoundCombo, AlertSoundChannel.Predictive, _settingsSoundKeys, _settingsPendingCustomNames, isWizard: false);
                PopulateRepeatCombo(LowRepeatCombo, AlertSoundChannel.Low, _config.LowAlarmRepeatMinutes);
                PopulateRepeatCombo(HighRepeatCombo, AlertSoundChannel.High, _config.HighAlarmRepeatMinutes);
                CustomSoundCopyErrorText.Visibility = Visibility.Collapsed;
                RefreshSoundHintLabels(isWizard: false);
                UpdatePreviewButtonTexts();
                PredictiveAlarmsCheck.IsChecked = _config.EnablePredictiveAlarms;
                PredictiveThresholdSourceCombo.SelectedIndex = _config.PredictiveThresholdSource == PredictiveThresholdSource.TargetRange ? 1 : 0;
                PredictiveLeadCombo.SelectedIndex = LeadMinutesToIndex(_config.PredictiveLeadMinutes);
                ShowOverFullscreenOnAlarmCheck.IsChecked = _config.ShowOverFullscreenOnAlarm;
                KeepBorderOnTimedSnoozeCheck.IsChecked = _config.KeepBorderOnTimedSnooze;
                ShowNameHeaderCheck.IsChecked = _config.ShowPatientNameInHeader;
                _draftProfiles = (_config.Profiles ?? new List<GlucoseProfile>()).Select(p => p.Clone()).ToList();
                ShowUnitCheck.IsChecked = _config.ShowUnitInTaskbar;
                ShowDeltaCheck.IsChecked = _config.ShowDeltaInTaskbar;
                ShowAgeCheck.IsChecked = _config.ShowAgeInTaskbar;
                AutoStartCheck.IsChecked = _config.StartWithWindows;
                IncludeBetaUpdatesCheck.IsChecked = _config.IncludeBetaUpdates;
                NotifyOnUpdateToastCheck.IsChecked = _config.NotifyOnUpdateToast;
                ShowWhatsNewCheck.IsChecked = _config.ShowWhatsNewAfterUpdate;
                CloseWindowOnlyWithXCheck.IsChecked = _config.CloseWindowOnlyWithX;
                EnableSeasonalThemesCheck.IsChecked = _config.EnableSeasonalThemes;
                OledPixelShiftCheck.IsChecked = _config.OledPixelShift;
                SyncWindowTopmost();
                UpdateSeasonalThemeUi();
                UpdatePlacementDependentControls();
                UpdateAgeFormatPanelEnabled();
                UpdateAlarmThresholdControlsEnabled();
                SyncPredictiveLeadLabels();
                RefreshThresholdInputs(_config.Unit == GlucoseUnit.MmolL);
                UpdateSharedThresholdsNotes();
                RebuildSettingsAccountsAndProfiles();
                RebuildProfileSwitcher();
                SetExpandersFromConfig();
                ApplyFontScale(_config.FontSize);
            }
            finally
            {
                _isInitializing = prevInit;
            }
            UpdateSaveButtonDirtyState();
        }

        private void SyncWizardInputsFromConfig()
        {
            bool prevInit = _isInitializing;
            _isInitializing = true;
            try
            {
                UpdateWizardLanguageButtonsState();
                WizMoreLanguagesExpander.IsExpanded = _config.Language is AppLanguage.De or AppLanguage.Es or AppLanguage.Pl or AppLanguage.Uk;
                WizThemeCombo.SelectedIndex = _config.Theme switch
                {
                    TaskbarThemeMode.Auto => 0,
                    TaskbarThemeMode.Dark => 1,
                    TaskbarThemeMode.Oled => 3,
                    _ => 2
                };
                WizUnitCombo.SelectedIndex = _config.Unit == GlucoseUnit.MmolL ? 0 : 1;
                WizSensorDurationCombo.SelectedIndex = _config.SensorDurationDays == 14 ? 1 : 0;
                WizAutoStartCheck.IsChecked = _config.StartWithWindows;

                WizEmailBox.Text = _config.Email;
                WizPasswordBox.Password = _config.GetPassword();
                WizRegionCombo.SelectedIndex = _config.Region.ToLowerInvariant() switch
                {
                    "eu" => 1,
                    "eu2" => 2,
                    "de" => 3,
                    "us" => 4,
                    _ => 0
                };
                WizErrorText.Visibility = Visibility.Collapsed;

                WizWidgetSizeCombo.SelectedIndex = _config.WidgetSize == WidgetSizeMode.Compact ? 1 : 0;
                WizWidgetMainFontSizeCombo.SelectedIndex = Math.Clamp((int)_config.WidgetMainFontSize, 0, 4);
                WizWidgetSecondaryFontSizeCombo.SelectedIndex = Math.Clamp((int)_config.WidgetSecondaryFontSize, 0, 4);
                WizPlacementCombo.SelectedIndex = _config.Placement switch
                {
                    PlacementMode.Both => 0,
                    PlacementMode.TaskbarLeftOnly => 1,
                    _ => 2
                };
                PopulateMonitorCombo(WizMonitorCombo, _config.PreferredDisplayId, _config.PreferredDisplayLabel, _config.TemporaryFallbackToPrimary);
                UpdateWizardMonitorVisibility();
                WizTaskbarAlignmentCombo.SelectedIndex = _config.TaskbarAlignment == TaskbarAlignment.Right ? 1 : 0;
                WizOffsetBox.Text = Math.Clamp(_config.LeftOffsetPx, 0, 7680).ToString(CultureInfo.InvariantCulture);
                WizRightOffsetBox.Text = Math.Clamp(_config.RightOffsetPx, 0, 7680).ToString(CultureInfo.InvariantCulture);
                WizShowUnitCheck.IsChecked = _config.ShowUnitInTaskbar;
                WizShowAgeCheck.IsChecked = _config.ShowAgeInTaskbar;
                WizEnableStaleGrayCheck.IsChecked = _config.EnableStaleGrayout;
                int wizMinStale = GetWizMinStaleMinutes();
                WizStaleMinutesBox.Text = Math.Clamp(_config.StaleMinutes, wizMinStale, 180).ToString(CultureInfo.InvariantCulture);
                SyncWizardStaleControls();

                bool useMmol = _config.Unit == GlucoseUnit.MmolL;
                RefreshWizardThresholdInputs(useMmol);
                WizBlinkAlarmCheck.IsChecked = _config.EnableAlarms;
                WizCriticalLowRealertCheck.IsChecked = _config.CriticalLowRealert;
                WizCriticalLowRealertNoteText.Text = L.T(useMmol ? "WizCriticalLowRealertNoteMmol" : "WizCriticalLowRealertNoteMgdl");
                WizVisualAlarmCheck.IsChecked = _config.EnableVisualAlarm;
                WizAlarmModeBlinkRadio.IsChecked = _config.AlarmVisualMode != AlarmVisualMode.Solid;
                WizAlarmModeSolidRadio.IsChecked = _config.AlarmVisualMode == AlarmVisualMode.Solid;
                WizAdvancedAlertsCheck.IsChecked = _config.EnableAdvancedAlerts;
                WizAdvModeSoundOnlyRadio.IsChecked = _config.AdvancedAlertMode == AdvancedAlertMode.SoundOnly;
                WizAdvModeSoundAndToastRadio.IsChecked = _config.AdvancedAlertMode != AdvancedAlertMode.SoundOnly;
                WizShowNameInToastCheck.IsChecked = _config.ResolveShowNameInToast(_config.Profiles?.Count ?? 0);
                _wizSoundKeys[AlertSoundChannel.Low] = ToastProtocolSecurity.NormalizeSoundKey(_config.LowAlarmSound, AlertSoundChannel.Low);
                _wizSoundKeys[AlertSoundChannel.High] = ToastProtocolSecurity.NormalizeSoundKey(_config.HighAlarmSound, AlertSoundChannel.High);
                _wizSoundKeys[AlertSoundChannel.Predictive] = ToastProtocolSecurity.NormalizeSoundKey(_config.PredictiveAlarmSound, AlertSoundChannel.Predictive);
                _wizPendingCustomPaths.Clear();
                _wizPendingCustomNames.Clear();
                _wizPendingCustomDurations.Clear();
                _wizFallbackWarnings.Clear();
                PopulateSoundCombo(WizLowSoundCombo, AlertSoundChannel.Low, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateSoundCombo(WizHighSoundCombo, AlertSoundChannel.High, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateSoundCombo(WizPredSoundCombo, AlertSoundChannel.Predictive, _wizSoundKeys, _wizPendingCustomNames, isWizard: true);
                PopulateRepeatCombo(WizLowRepeatCombo, AlertSoundChannel.Low, _config.LowAlarmRepeatMinutes);
                PopulateRepeatCombo(WizHighRepeatCombo, AlertSoundChannel.High, _config.HighAlarmRepeatMinutes);
                RefreshSoundHintLabels(isWizard: true);
                WizAudioStopNoteText.Text = L.T("HelpAudioStopBody");
                UpdatePreviewButtonTexts();
                SyncWizardAlarmControls();

                WizPredictiveAlarmsCheck.IsChecked = _config.EnablePredictiveAlarms;
                WizPredictiveThresholdSourceCombo.SelectedIndex = _config.PredictiveThresholdSource == PredictiveThresholdSource.TargetRange ? 1 : 0;
                WizPredictiveLeadCombo.SelectedIndex = LeadMinutesToIndex(_config.PredictiveLeadMinutes);
                SyncWizardPredictiveControls();

                WizChartHoursBox.Text = Math.Clamp(_config.ChartHours, 1, 24).ToString(CultureInfo.InvariantCulture);
                WizPollMinBox.Text = Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5).ToString(CultureInfo.InvariantCulture);
                WizShowNameHeaderCheck.IsChecked = _config.ShowPatientNameInHeader;
                WizShowWhatsNewCheck.IsChecked = _config.ShowWhatsNewAfterUpdate;
                UpdatePlacementDependentControls();
            }
            finally
            {
                _isInitializing = prevInit;
            }
        }

        private static bool TryParseFlexibleDouble(string? raw, out double value)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                value = 0;
                return false;
            }
            return double.TryParse(raw.Trim().Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out value);
        }

        private static bool TryParseFlexibleInt(string? raw, out int value)
        {
            if (TryParseFlexibleDouble(raw, out double d) && !double.IsNaN(d) && !double.IsInfinity(d))
            {
                value = (int)Math.Round(d);
                return true;
            }
            value = 0;
            return false;
        }

        private static int ClampThresholdLowMg(int mg) => Math.Clamp(mg, 18, 261);
        private static int ClampThresholdHighMg(int mg, int lowMg) => Math.Clamp(mg, Math.Max(ClampThresholdLowMg(lowMg) + 9, 18), 270);

        private static string FormatThreshold(int mgDl, bool useMmol)
        {
            if (!useMmol) return mgDl.ToString(CultureInfo.InvariantCulture);
            return Math.Clamp(mgDl / 18.0182, 1.0, 15.0).ToString("0.0", CultureInfo.InvariantCulture);
        }

        private string FormatHelpLowThresholdValue(bool useMmol)
        {
            int fallbackMg = ClampThresholdLowMg(_savedSnapshot.LowThresholdMgDl);
            double displayMmol = Math.Clamp(fallbackMg / 18.0182, 1.0, 14.5);
            int displayMg = fallbackMg;

            if (TryParseFlexibleDouble(LowAlarmBox.Text, out double parsed) &&
                !double.IsNaN(parsed) &&
                !double.IsInfinity(parsed))
            {
                if (useMmol)
                {
                    if (parsed >= 1.0 && parsed <= 15.0)
                        displayMmol = Math.Clamp(parsed, 1.0, 14.5);
                }
                else
                {
                    if (parsed >= 18.0 && parsed <= 270.0)
                        displayMg = ClampThresholdLowMg((int)Math.Round(parsed));
                }
            }

            if (!useMmol)
                return displayMg.ToString(CultureInfo.InvariantCulture);

            string raw = displayMmol.ToString("0.0", CultureInfo.InvariantCulture);
            return string.Equals(L.CurrentCode, "en", StringComparison.OrdinalIgnoreCase)
                ? raw
                : raw.Replace('.', ',');
        }

        private static void StepIntTextBox(TextBox box, int delta, int min, int max, int fallback)
        {
            int cur = TryParseFlexibleInt(box.Text, out int v) ? v : fallback;
            box.Text = Math.Clamp(cur + delta, min, max).ToString(CultureInfo.InvariantCulture);
        }

        private static void StepThresholdTextBox(TextBox targetBox, bool useMmol, int direction, bool isHigh, TextBox? companionLowBox, TextBox? companionHighBox, int fallbackMg)
        {
            double step = useMmol ? 0.1 : 1.0;
            double curDisplay = TryParseFlexibleDouble(targetBox.Text, out double d)
                ? d
                : (useMmol ? Math.Round(fallbackMg / 18.0182, 1) : fallbackMg);
            double nextDisplay = Math.Round(curDisplay + direction * step, useMmol ? 1 : 0);
            int nextMg = useMmol ? (int)Math.Round(nextDisplay * 18.0182) : (int)Math.Round(nextDisplay);

            if (isHigh)
            {
                int lowMg = fallbackMg;
                if (companionLowBox != null && TryParseFlexibleDouble(companionLowBox.Text, out double lowDisp))
                    lowMg = useMmol ? (int)Math.Round(lowDisp * 18.0182) : (int)Math.Round(lowDisp);
                nextMg = ClampThresholdHighMg(nextMg, lowMg);
            }
            else
            {
                nextMg = ClampThresholdLowMg(nextMg);
                if (companionHighBox != null && TryParseFlexibleDouble(companionHighBox.Text, out double highDisp))
                {
                    int highMg = useMmol ? (int)Math.Round(highDisp * 18.0182) : (int)Math.Round(highDisp);
                    if (highMg < nextMg + 9)
                    {
                        companionHighBox.Text = FormatThreshold(ClampThresholdHighMg(nextMg + 9, nextMg), useMmol);
                    }
                }
            }

            targetBox.Text = FormatThreshold(nextMg, useMmol);
        }

        private void SyncThresholdBoxesOnLostFocus(TextBox editedBox, bool useMmol, bool isHigh, TextBox? companionLowBox, TextBox? companionHighBox, int fallbackMg)
        {
            if (_isInitializing) return;
            if (!TryParseFlexibleDouble(editedBox.Text, out double dispVal))
                return;

            int nextMg = useMmol ? (int)Math.Round(dispVal * 18.0182) : (int)Math.Round(dispVal);
            if (isHigh)
            {
                int lowMg = fallbackMg;
                if (companionLowBox != null && TryParseFlexibleDouble(companionLowBox.Text, out double lowDisp))
                    lowMg = useMmol ? (int)Math.Round(lowDisp * 18.0182) : (int)Math.Round(lowDisp);
                nextMg = ClampThresholdHighMg(nextMg, lowMg);
            }
            else
            {
                nextMg = ClampThresholdLowMg(nextMg);
                if (companionHighBox != null && TryParseFlexibleDouble(companionHighBox.Text, out double highDisp))
                {
                    int highMg = useMmol ? (int)Math.Round(highDisp * 18.0182) : (int)Math.Round(highDisp);
                    if (highMg < nextMg + 9)
                        companionHighBox.Text = FormatThreshold(ClampThresholdHighMg(nextMg + 9, nextMg), useMmol);
                }
            }

            string formatted = FormatThreshold(nextMg, useMmol);
            if (!string.Equals(editedBox.Text.Trim(), formatted, StringComparison.Ordinal))
                editedBox.Text = formatted;
        }

        private void RefreshThresholdInputs(bool useMmol)
        {
            RefreshDynamicUnitLabels(useMmol);
            TargetLowBox.Text = FormatThreshold(ClampThresholdLowMg(_config.TargetLowMgDl), useMmol);
            TargetHighBox.Text = FormatThreshold(ClampThresholdHighMg(_config.TargetHighMgDl, _config.TargetLowMgDl), useMmol);
            LowAlarmBox.Text = FormatThreshold(ClampThresholdLowMg(_config.LowThresholdMgDl), useMmol);
            HighAlarmBox.Text = FormatThreshold(ClampThresholdHighMg(_config.HighThresholdMgDl, _config.LowThresholdMgDl), useMmol);
        }

        private void RefreshWizardThresholdInputs(bool useMmol)
        {
            RefreshDynamicUnitLabels(useMmol);
            WizTargetLowBox.Text = FormatThreshold(ClampThresholdLowMg(_config.TargetLowMgDl), useMmol);
            WizTargetHighBox.Text = FormatThreshold(ClampThresholdHighMg(_config.TargetHighMgDl, _config.TargetLowMgDl), useMmol);
            WizLowAlarmBox.Text = FormatThreshold(ClampThresholdLowMg(_config.LowThresholdMgDl), useMmol);
            WizHighAlarmBox.Text = FormatThreshold(ClampThresholdHighMg(_config.HighThresholdMgDl, _config.LowThresholdMgDl), useMmol);
        }

        private void OnUnitSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            bool prevInit = _isInitializing;
            _isInitializing = true;
            try
            {
                bool useMmol = UnitCombo.SelectedIndex == 0;
                _config.Unit = useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl;
                RefreshThresholdInputs(useMmol);
            }
            finally
            {
                _isInitializing = prevInit;
            }
            OnSettingsInputEdited(affectsVisuals: true);
        }

        private void OnEnableStaleGrayChanged(object sender, RoutedEventArgs e)
        {
            bool enabled = EnableStaleGrayCheck.IsChecked == true;
            StaleMinutesBox.IsEnabled = enabled;
            StaleDecBtn.IsEnabled = enabled;
            StaleIncBtn.IsEnabled = enabled;
        }

        private static int LeadMinutesToIndex(int minutes) => AppConfig.ClampPredictiveLeadMinutes(minutes) switch
        {
            10 => 0,
            15 => 1,
            30 => 3,
            _ => 2
        };

        private static int LeadIndexToMinutes(int index) => index switch
        {
            0 => 10,
            1 => 15,
            3 => 30,
            _ => 20
        };

        private void SyncPredictiveLeadLabels()
        {
            string leadText = L.T("LblPredictiveLead");
            LblPredictiveLeadText.Text = leadText;
            WizLblPredictiveLeadText.Text = leadText;
        }

        private void SyncWizardAlarmControls()
        {
            bool alarmsEnabled = WizBlinkAlarmCheck.IsChecked == true;
            bool predEnabled = WizPredictiveAlarmsCheck.IsChecked == true;
            bool anyAlarmEnabled = alarmsEnabled || predEnabled;
            bool visualEnabled = alarmsEnabled && WizVisualAlarmCheck.IsChecked == true;
            bool advEnabled = anyAlarmEnabled && WizAdvancedAlertsCheck.IsChecked == true;
            bool toastEnabled = advEnabled && WizAdvModeSoundAndToastRadio.IsChecked == true;
            bool regularSoundEnabled = advEnabled && alarmsEnabled;
            bool predSoundEnabled = advEnabled && predEnabled;

            WizAlarmSectionControlsPanel.IsEnabled = alarmsEnabled;
            WizAlarmSectionControlsPanel.Opacity = alarmsEnabled ? 1.0 : 0.45;
            WizCriticalLowRealertCheck.IsEnabled = alarmsEnabled;
            WizCriticalLowRealertCheck.Opacity = alarmsEnabled ? 1.0 : 0.45;
            WizCriticalLowRealertNoteText.Opacity = alarmsEnabled ? 1.0 : 0.45;
            WizVisualAlarmCheck.IsEnabled = alarmsEnabled;
            WizVisualAlarmCheck.Opacity = alarmsEnabled ? 1.0 : 0.45;
            WizAlarmModePanel.IsEnabled = visualEnabled;
            WizAlarmModePanel.Opacity = visualEnabled ? 1.0 : 0.45;
            WizAdvancedAlertsCheck.IsEnabled = anyAlarmEnabled;
            WizAdvancedAlertsCheck.Opacity = anyAlarmEnabled ? 1.0 : 0.45;
            // Keep parent panel enabled so WizHelpAudioRepeatBtn always remains clickable
            WizAdvancedAlertsPanel.IsEnabled = true;
            WizAdvancedAlertsPanel.Opacity = 1.0;
            WizAdvancedAlertsModePanel.IsEnabled = advEnabled;
            WizAdvancedAlertsModePanel.Opacity = advEnabled ? 1.0 : 0.45;
            WizShowNameInToastCheck.IsEnabled = toastEnabled;
            WizShowNameInToastCheck.Opacity = toastEnabled ? 1.0 : 0.45;
            WizRegularAlarmSoundsPanel.IsEnabled = regularSoundEnabled;
            WizRegularAlarmSoundsPanel.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            WizPredAlarmSoundPanel.IsEnabled = predSoundEnabled;
            WizPredAlarmSoundPanel.Opacity = predSoundEnabled ? 1.0 : 0.45;
            WizLblLowRepeatText.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            WizLowRepeatCombo.IsEnabled = regularSoundEnabled;
            WizLowRepeatCombo.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            WizLblHighRepeatText.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            WizHighRepeatCombo.IsEnabled = regularSoundEnabled;
            WizHighRepeatCombo.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            WizHelpAudioRepeatBtn.IsEnabled = true;
            WizHelpAudioRepeatBtn.Opacity = 1.0;
        }

        private void SyncWizardPredictiveControls()
        {
            bool predEnabled = WizPredictiveAlarmsCheck.IsChecked == true;
            WizPredictiveOptionsPanel.IsEnabled = predEnabled;
            WizPredictiveOptionsPanel.Opacity = predEnabled ? 1.0 : 0.45;
            SyncPredictiveLeadLabels();
        }

        private void UpdateAgeFormatPanelEnabled()
        {
            bool showAge = ShowAgeCheck.IsChecked == true;
            AgeFormatPanel.IsEnabled = showAge;
            AgeFormatPanel.Opacity = showAge ? 1.0 : 0.45;
        }

        private void UpdateAlarmThresholdControlsEnabled()
        {
            bool alarmsEnabled = BlinkAlarmCheck.IsChecked == true;
            bool predEnabled = PredictiveAlarmsCheck.IsChecked == true;
            bool anyAlarmEnabled = alarmsEnabled || predEnabled;
            bool visualEnabled = alarmsEnabled && VisualAlarmCheck.IsChecked == true;
            bool solidMode = AlarmModeSolidRadio.IsChecked == true;
            bool advEnabled = anyAlarmEnabled && AdvancedAlertsCheck.IsChecked == true;
            bool toastEnabled = advEnabled && AdvModeSoundAndToastRadio.IsChecked == true;
            bool regularSoundEnabled = advEnabled && alarmsEnabled;
            bool predSoundEnabled = advEnabled && predEnabled;

            AlarmSectionControlsPanel.IsEnabled = alarmsEnabled;
            AlarmSectionControlsPanel.Opacity = alarmsEnabled ? 1.0 : 0.45;
            CriticalLowRealertCheck.IsEnabled = alarmsEnabled;
            CriticalLowRealertCheck.Opacity = alarmsEnabled ? 1.0 : 0.45;
            VisualAlarmCheck.IsEnabled = alarmsEnabled;
            VisualAlarmCheck.Opacity = alarmsEnabled ? 1.0 : 0.45;
            BlinkAlarmOptionsPanel.IsEnabled = visualEnabled;
            BlinkAlarmOptionsPanel.Opacity = visualEnabled ? 1.0 : 0.45;
            AdvancedAlertsCheck.IsEnabled = anyAlarmEnabled;
            AdvancedAlertsCheck.Opacity = anyAlarmEnabled ? 1.0 : 0.45;
            // Keep parent panel enabled so HelpAudioRepeatBtn always remains clickable
            AdvancedAlertsOptionsPanel.IsEnabled = true;
            AdvancedAlertsOptionsPanel.Opacity = 1.0;
            AdvancedAlertsModePanel.IsEnabled = advEnabled;
            AdvancedAlertsModePanel.Opacity = advEnabled ? 1.0 : 0.45;
            ShowNameInToastCheck.IsEnabled = toastEnabled;
            ShowNameInToastCheck.Opacity = toastEnabled ? 1.0 : 0.45;
            RegularAlarmSoundsPanel.IsEnabled = regularSoundEnabled;
            RegularAlarmSoundsPanel.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            PredAlarmSoundPanel.IsEnabled = predSoundEnabled;
            PredAlarmSoundPanel.Opacity = predSoundEnabled ? 1.0 : 0.45;
            LblLowRepeatText.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            LowRepeatCombo.IsEnabled = regularSoundEnabled;
            LowRepeatCombo.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            LblHighRepeatText.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            HighRepeatCombo.IsEnabled = regularSoundEnabled;
            HighRepeatCombo.Opacity = regularSoundEnabled ? 1.0 : 0.45;
            HelpAudioRepeatBtn.IsEnabled = true;
            HelpAudioRepeatBtn.Opacity = 1.0;
            ShowOverFullscreenOnAlarmCheck.Content = L.T(solidMode ? "ChkShowOverFullscreenOnAlarmSolid" : "ChkShowOverFullscreenOnAlarm");

            PredictiveOptionsPanel.IsEnabled = predEnabled;
            PredictiveOptionsPanel.Opacity = predEnabled ? 1.0 : 0.45;
        }

        private void UpdatePlacementDependentControls()
        {
            bool hasWidget = PlacementCombo.SelectedIndex != 2;
            bool isRight = TaskbarAlignmentCombo.SelectedIndex == 1;
            MonitorPanel.IsEnabled = hasWidget;
            MonitorPanel.Opacity = hasWidget ? 1.0 : 0.45;
            AlignmentPanel.IsEnabled = hasWidget;
            AlignmentPanel.Opacity = hasWidget ? 1.0 : 0.45;
            LeftOffsetPanel.IsEnabled = hasWidget && !isRight;
            LeftOffsetPanel.Opacity = (hasWidget && !isRight) ? 1.0 : 0.45;
            RightOffsetPanel.IsEnabled = hasWidget && isRight;
            RightOffsetPanel.Opacity = (hasWidget && isRight) ? 1.0 : 0.45;

            bool wizHasWidget = WizPlacementCombo.SelectedIndex != 2;
            bool wizIsRight = WizTaskbarAlignmentCombo.SelectedIndex == 1;
            WizMonitorPanel.IsEnabled = wizHasWidget;
            WizMonitorPanel.Opacity = wizHasWidget ? 1.0 : 0.45;
            WizAlignmentPanel.IsEnabled = wizHasWidget;
            WizAlignmentPanel.Opacity = wizHasWidget ? 1.0 : 0.45;
            WizLeftOffsetPanel.IsEnabled = wizHasWidget && !wizIsRight;
            WizLeftOffsetPanel.Opacity = (wizHasWidget && !wizIsRight) ? 1.0 : 0.45;
            WizRightOffsetPanel.IsEnabled = wizHasWidget && wizIsRight;
            WizRightOffsetPanel.Opacity = (wizHasWidget && wizIsRight) ? 1.0 : 0.45;
            UpdateWidgetFrameControlsEnabled();
        }

        private void UpdateWidgetFrameControlsEnabled()
        {
            bool isFrameless = WidgetFrameModeCombo.SelectedIndex == 1;
            bool isElementsOnly = isFrameless && FramelessAlarmStyleCombo.SelectedIndex == 1;
            FramelessAlarmStylePanel.IsEnabled = isFrameless;
            FramelessAlarmStylePanel.Opacity = isFrameless ? 1.0 : 0.45;
            WidgetSizePanel.IsEnabled = !isFrameless;
            WidgetSizePanel.Opacity = isFrameless ? 0.45 : 1.0;
            WidgetBorderWidthPanel.IsEnabled = !isElementsOnly;
            WidgetBorderWidthPanel.Opacity = isElementsOnly ? 0.45 : 1.0;
            bool wizIsFrameless = _config.WidgetFrameMode == WidgetFrameMode.Frameless;
            WizWidgetSizePanel.IsEnabled = !wizIsFrameless;
            WizWidgetSizePanel.Opacity = wizIsFrameless ? 0.45 : 1.0;
            UpdateKeepBorderOnTimedSnoozeLabel();
        }

        private void UpdateKeepBorderOnTimedSnoozeLabel()
        {
            bool isFrameless = WidgetFrameModeCombo.SelectedIndex == 1;
            KeepBorderOnTimedSnoozeCheck.Content = L.T(isFrameless ? "ChkKeepValueColorOnTimedSnooze" : "ChkKeepBorderOnTimedSnooze");
        }

        private void OnSettingsLanguageSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            _config.Language = L.GetSelectedLanguage(LanguageCombo);
            L.SetLanguage(_config.Language);
            RefreshTranslations();
            UpdateSaveButtonDirtyState();
            SettingsLivePreviewRequested?.Invoke();
        }

        private void OnWizShowNameHeaderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ShowPatientNameInHeader = WizShowNameHeaderCheck.IsChecked == true;
            UpdateHeaderPatientVisibility();
        }

        private void PopulateWizardLanguageButtons()
        {
            WizPrimaryLanguagesPanel.Children.Clear();
            WizMoreLanguagesPanel.Children.Clear();
            _wizLanguageButtons.Clear();
            _wizAutoLangButton = null;

            string detectedCode = L.ResolveLanguageCode(AppLanguage.Auto);
            string autoLabel = L.F("LangAutoOption", L.GetDetectedNativeName(detectedCode));

            var primaryItems = new (string Code, string FlagCode, string Label)[]
            {
                ("auto", detectedCode, autoLabel),
                ("cs", "cs", "Čeština"),
                ("sk", "sk", "Slovenčina"),
                ("en", "en", "English")
            };

            var moreItems = new (string Code, string FlagCode, string Label)[]
            {
                ("de", "de", "Deutsch"),
                ("es", "es", "Español"),
                ("pl", "pl", "Polski"),
                ("uk", "uk", "Українська")
            };

            var btnStyle = (Style)Resources["Win11Button"];

            Button CreateLangBtn(string code, string flagCode, string label)
            {
                double wizLangFs = Resources["FsBody"] is double fsb ? fsb : 11.5;
                var btn = new Button
                {
                    Style = btnStyle,
                    Tag = code,
                    Content = L.CreateLanguageChipContent(flagCode, label),
                    Padding = new Thickness(10, 6, 10, 6),
                    Margin = new Thickness(0, 0, 6, 6),
                    FontSize = wizLangFs
                };
                btn.Click += OnWizLanguageButtonClick;
                _wizLanguageButtons.Add(btn);
                return btn;
            }

            foreach (var (code, flagCode, label) in primaryItems)
            {
                var btn = CreateLangBtn(code, flagCode, label);
                if (code == "auto") _wizAutoLangButton = btn;
                WizPrimaryLanguagesPanel.Children.Add(btn);
            }

            foreach (var (code, flagCode, label) in moreItems)
            {
                WizMoreLanguagesPanel.Children.Add(CreateLangBtn(code, flagCode, label));
            }
        }

        private void UpdateWizardLanguageButtonsState()
        {
            string activeCode = _config.Language switch
            {
                AppLanguage.Cs => "cs",
                AppLanguage.De => "de",
                AppLanguage.En => "en",
                AppLanguage.Es => "es",
                AppLanguage.Pl => "pl",
                AppLanguage.Sk => "sk",
                AppLanguage.Uk => "uk",
                _ => "auto"
            };

            foreach (var btn in _wizLanguageButtons)
            {
                bool isActive = string.Equals(btn.Tag as string, activeCode, StringComparison.Ordinal);
                if (isActive)
                {
                    btn.Background = IsOledTheme ? ActiveLangOledBgBrush : ActiveLangBgBrush;
                    btn.BorderBrush = IsOledTheme ? ActiveLangOledBorderBrush : ActiveLangBorderBrush;
                    btn.Foreground = IsOledTheme ? ActiveLangOledFgBrush : ActiveLangFgBrush;
                    btn.Resources["ButtonHoverBrush"] = IsOledTheme ? ActiveLangOledHoverBrush : ActiveLangHoverBrush;
                }
                else
                {
                    btn.ClearValue(BackgroundProperty);
                    btn.ClearValue(BorderBrushProperty);
                    btn.ClearValue(ForegroundProperty);
                    btn.Resources.Remove("ButtonHoverBrush");
                }
            }
        }

        private void OnWizLanguageButtonClick(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            if (sender is Button btn && btn.Tag is string code)
            {
                _config.Language = L.ParseLanguageCode(code);
                L.SetLanguage(_config.Language);
                _isInitializing = true;
                L.SelectLanguage(LanguageCombo, _config.Language);
                _isInitializing = false;
                RefreshTranslations();
                WizardLivePreviewRequested?.Invoke();
            }
        }

        private void OnWizThemeSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            _config.Theme = WizThemeCombo.SelectedIndex switch
            {
                0 => TaskbarThemeMode.Auto,
                1 => TaskbarThemeMode.Dark,
                3 => TaskbarThemeMode.Oled,
                _ => TaskbarThemeMode.Light
            };
            ApplyTheme(ResolveThemeKind());
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizUnitSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            bool useMmol = WizUnitCombo.SelectedIndex == 0;
            _config.Unit = useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl;
            RefreshWizardThresholdInputs(useMmol);
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizSensorDurationSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            if (WizSensorDurationCombo.SelectedIndex == 0)
                _config.SensorDurationDays = 15;
            else if (WizSensorDurationCombo.SelectedIndex == 1)
                _config.SensorDurationDays = 14;
            else
                return;
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizStep1NextClick(object sender, RoutedEventArgs e)
        {
            if (WizSensorDurationCombo.SelectedIndex == 0)
                _config.SensorDurationDays = 15;
            else if (WizSensorDurationCombo.SelectedIndex == 1)
                _config.SensorDurationDays = 14;
            _config.StartWithWindows = WizAutoStartCheck.IsChecked == true;
            Win32TaskbarHelper.SetAutoStart(_config.StartWithWindows);
            SetWizardStep(2);
        }

        private void OnWizBack2Click(object sender, RoutedEventArgs e)
        {
            if (_isWizardConnecting) return;
            SetWizardStep(1);
        }

        private void OnWizConnectClick(object sender, RoutedEventArgs e)
        {
            if (_isWizardConnecting) return;
            string email = WizEmailBox.Text.Trim();
            string password = WizPasswordBox.Password;
            string region = GetSelectedRegionTag(WizRegionCombo);
            string customName = _wizardSelectedProvider == GlucoseProviderType.DexcomShare ? WizCustomNameBox.Text.Trim() : string.Empty;

            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                bool isDex = _wizardSelectedProvider == GlucoseProviderType.DexcomShare;
                WizErrorText.Text = isDex ? L.T("ErrMissingCredsDexcom") : L.T("ErrMissingCredsLlu");
                WizErrorText.Visibility = Visibility.Visible;
                return;
            }

            if (!_wizardAddAccountMode && _wizardSelectedProvider == GlucoseProviderType.LibreLinkUp && (_config.Accounts == null || _config.Accounts.Count == 0))
            {
                _config.Email = email;
                _config.SetPassword(password);
                _config.Region = region;
            }

            WizErrorText.Visibility = Visibility.Collapsed;
            _isWizardConnecting = true;
            WizConnectBtn.IsEnabled = false;
            WizBack2Btn.IsEnabled = false;
            WizProviderLluBtn.IsEnabled = false;
            WizProviderDexcomBtn.IsEnabled = false;
            WizConnectBtn.Content = L.T("WizConnecting");

            WizardConnectRequested?.Invoke(_wizardSelectedProvider, email, password, region, customName);
        }

        private void OnWizCredsChanged(object sender, RoutedEventArgs e)
        {
            if (_wizardAddAccountMode)
                UpdateWizardStep2Buttons();
        }

        private void OnWizAddAnotherAccountClick(object sender, RoutedEventArgs e)
        {
            _wizardAddAccountMode = true;
            WizEmailBox.Text = string.Empty;
            WizPasswordBox.Password = string.Empty;
            WizCustomNameBox.Text = string.Empty;
            ApplyProviderUi("wizard", resetRegion: true);
            WizErrorText.Visibility = Visibility.Collapsed;
            UpdateWizardStep2Buttons();
            WizEmailBox.Focus();
        }

        private void OnWizContinue2Click(object sender, RoutedEventArgs e)
        {
            if (_config.Profiles == null || _config.Profiles.Count == 0)
                return;
            if (_wizardHasPendingNameEdit)
            {
                _config.Save();
                _savedSnapshot.CopyFrom(_config);
                _wizardHasPendingNameEdit = false;
                UpdateHeaderPatientVisibility();
                RebuildProfileSwitcher();
                ProfileSettingsChanged?.Invoke();
                UpdateWizardStep2Buttons();
            }
            SyncWizardInputsFromConfig();
            PopulateWizardStep3Readings();
            SetWizardStep(3);
        }

        private void OnWizStartTourClick(object sender, RoutedEventArgs e)
        {
            SyncWizardInputsFromConfig();
            SetWizardStep(4);
        }

        private void OnWizFinishImmediateClick(object sender, RoutedEventArgs e)
        {
            if (WizSensorDurationCombo.SelectedIndex == 0)
                _config.SensorDurationDays = 15;
            else if (WizSensorDurationCombo.SelectedIndex == 1)
                _config.SensorDurationDays = 14;
            _config.StartWithWindows = WizAutoStartCheck.IsChecked == true;
            Win32TaskbarHelper.SetAutoStart(_config.StartWithWindows);
            _config.HasCompletedOnboarding = true;
            _config.LastSeenWhatsNewVersion = CurrentBaseVersionString;
            _config.LastSeenChangelogVersion = AppVersionLabel;
            _config.Save();
            _savedSnapshot.CopyFrom(_config);
            LoadFromConfig();
            SetWizardActive(false);
            ShowDataTab();
            ConfigSaved?.Invoke(false);
        }

        private void ApplyWizStep4ToConfig()
        {
            _config.WidgetSize = WizWidgetSizeCombo.SelectedIndex == 1 ? WidgetSizeMode.Compact : WidgetSizeMode.Standard;
            _config.WidgetMainFontSize = (WidgetMainFontSize)Math.Clamp(WizWidgetMainFontSizeCombo.SelectedIndex, 0, 4);
            _config.WidgetSecondaryFontSize = (WidgetSecondaryFontSize)Math.Clamp(WizWidgetSecondaryFontSizeCombo.SelectedIndex, 0, 4);
            _config.Placement = WizPlacementCombo.SelectedIndex switch
            {
                0 => PlacementMode.Both,
                1 => PlacementMode.TaskbarLeftOnly,
                _ => PlacementMode.TrayOnly
            };
            if (WizMonitorPanel.Visibility == Visibility.Visible && WizMonitorCombo.Items.Count > 0)
            {
                ResolveMonitorSelection(
                    GetSelectedMonitorChoice(WizMonitorCombo),
                    _config.PreferredDisplayId,
                    _config.PreferredDisplayLabel,
                    out string wizPrefId,
                    out string wizPrefLabel,
                    out bool wizTempFallback);
                _config.PreferredDisplayId = wizPrefId;
                _config.PreferredDisplayLabel = wizPrefLabel;
                _config.TemporaryFallbackToPrimary = wizTempFallback;
            }
            _config.TaskbarAlignment = WizTaskbarAlignmentCombo.SelectedIndex == 1
                ? TaskbarAlignment.Right
                : TaskbarAlignment.Left;
            if (TryParseFlexibleInt(WizOffsetBox.Text, out int offset))
                _config.LeftOffsetPx = Math.Clamp(offset, 0, 7680);
            if (TryParseFlexibleInt(WizRightOffsetBox.Text, out int rightOffset))
                _config.RightOffsetPx = Math.Clamp(rightOffset, 0, 7680);
            _config.ShowUnitInTaskbar = WizShowUnitCheck.IsChecked == true;
            _config.ShowAgeInTaskbar = WizShowAgeCheck.IsChecked == true;
            _config.EnableStaleGrayout = WizEnableStaleGrayCheck.IsChecked == true;
            int wizMinStale = GetWizMinStaleMinutes();
            if (TryParseFlexibleInt(WizStaleMinutesBox.Text, out int wizStaleMin))
                _config.StaleMinutes = Math.Clamp(wizStaleMin, wizMinStale, 180);
            SyncWizardStaleControls();
        }

        private int GetWizMinStaleMinutes()
        {
            int fallback = Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5);
            int pollMin = TryParseFlexibleInt(WizPollMinBox.Text, out int p) ? Math.Clamp(p, 1, 5) : fallback;
            int minVal = pollMin + 1;
            if (_config.HasDexcomAccounts())
                minVal = Math.Max(minVal, 11);
            return minVal;
        }

        private void SyncWizardStaleControls()
        {
            bool enabled = WizEnableStaleGrayCheck.IsChecked == true;
            WizStaleMinutesPanel.IsEnabled = enabled;
            WizStaleMinutesPanel.Opacity = enabled ? 1.0 : 0.55;
            WizStaleDecBtn.IsEnabled = enabled;
            WizStaleMinutesBox.IsEnabled = enabled;
            WizStaleIncBtn.IsEnabled = enabled;
        }

        private void OnWizStaleMinDecClick(object sender, RoutedEventArgs e)
        {
            int minStale = GetWizMinStaleMinutes();
            StepIntTextBox(WizStaleMinutesBox, -1, minStale, 180, Math.Max(minStale, _config.StaleMinutes));
        }

        private void OnWizStaleMinIncClick(object sender, RoutedEventArgs e)
        {
            int minStale = GetWizMinStaleMinutes();
            StepIntTextBox(WizStaleMinutesBox, 1, minStale, 180, Math.Max(minStale, _config.StaleMinutes));
        }

        private void OnWizLiveStaleMinutesChanged(object sender, TextChangedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 4) return;
            ApplyWizStep4ToConfig();
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizLiveWidgetChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 4) return;
            ApplyWizStep4ToConfig();
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizLiveWidgetChanged(object sender, SelectionChangedEventArgs e)
        {
            UpdatePlacementDependentControls();
            if (_isInitializing || _wizardStep != 4) return;
            ApplyWizStep4ToConfig();
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizLiveOffsetTextChanged(object sender, TextChangedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 4) return;
            ApplyWizStep4ToConfig();
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizOffsetDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizOffsetBox, -4, 0, 7680, _config.LeftOffsetPx);
        private void OnWizOffsetIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizOffsetBox, 4, 0, 7680, _config.LeftOffsetPx);
        private void OnWizRightOffsetDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizRightOffsetBox, -2, 0, 7680, _config.RightOffsetPx);
        private void OnWizRightOffsetIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizRightOffsetBox, 2, 0, 7680, _config.RightOffsetPx);

        private void OnWizOpenTaskbarSettingsClick(object sender, RoutedEventArgs e) => Win32TaskbarHelper.OpenWindowsTaskbarSettings();

        private void OnWizBack4Click(object sender, RoutedEventArgs e) => SetWizardStep(3);
        private void OnWizNext4Click(object sender, RoutedEventArgs e)
        {
            ApplyWizStep4ToConfig();
            SetWizardStep(5);
        }

        private void ApplyWizStep5ToConfig()
        {
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            if (TryParseFlexibleDouble(WizTargetLowBox.Text, out double tLow))
            {
                int tLowMg = useMmol ? (int)Math.Round(tLow * 18.0182) : (int)Math.Round(tLow);
                _config.TargetLowMgDl = ClampThresholdLowMg(tLowMg);
            }
            if (TryParseFlexibleDouble(WizTargetHighBox.Text, out double tHigh))
            {
                int tHighMg = useMmol ? (int)Math.Round(tHigh * 18.0182) : (int)Math.Round(tHigh);
                _config.TargetHighMgDl = ClampThresholdHighMg(tHighMg, _config.TargetLowMgDl);
            }
            if (TryParseFlexibleDouble(WizLowAlarmBox.Text, out double lowVal))
            {
                int lowMg = useMmol ? (int)Math.Round(lowVal * 18.0182) : (int)Math.Round(lowVal);
                _config.LowThresholdMgDl = ClampThresholdLowMg(lowMg);
            }
            if (TryParseFlexibleDouble(WizHighAlarmBox.Text, out double highVal))
            {
                int highMg = useMmol ? (int)Math.Round(highVal * 18.0182) : (int)Math.Round(highVal);
                _config.HighThresholdMgDl = ClampThresholdHighMg(highMg, _config.LowThresholdMgDl);
            }
            _config.EnableAlarms = WizBlinkAlarmCheck.IsChecked == true;
            _config.CriticalLowRealert = WizCriticalLowRealertCheck.IsChecked == true;
            _config.EnableVisualAlarm = WizVisualAlarmCheck.IsChecked == true;
            _config.BlinkOnAlarm = _config.EnableAlarms && _config.EnableVisualAlarm;
            _config.AlarmVisualMode = GetSelectedWizAlarmVisualMode();
            _config.EnableAdvancedAlerts = WizAdvancedAlertsCheck.IsChecked == true;
            _config.AdvancedAlertMode = WizAdvModeSoundOnlyRadio.IsChecked == true
                ? AdvancedAlertMode.SoundOnly
                : AdvancedAlertMode.SoundAndToast;
            _config.ShowNameInToast = WizShowNameInToastCheck.IsChecked == true;
            _config.LowAlarmSound = GetSoundKeyFromDict(_wizSoundKeys, AlertSoundChannel.Low, _config.LowAlarmSound);
            _config.HighAlarmSound = GetSoundKeyFromDict(_wizSoundKeys, AlertSoundChannel.High, _config.HighAlarmSound);
            _config.PredictiveAlarmSound = GetSoundKeyFromDict(_wizSoundKeys, AlertSoundChannel.Predictive, _config.PredictiveAlarmSound);
            _config.LowAlarmRepeatMinutes = LowRepeatIndexToMinutes(WizLowRepeatCombo.SelectedIndex);
            _config.HighAlarmRepeatMinutes = HighRepeatIndexToMinutes(WizHighRepeatCombo.SelectedIndex);
        }

        private AlarmVisualMode GetSelectedWizAlarmVisualMode() =>
            WizAlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;

        private void OnWizBlinkAlarmCheckChanged(object sender, RoutedEventArgs e)
        {
            SyncWizardAlarmControls();
            if (_isInitializing || _wizardStep != 5) return;
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizVisualAlarmCheckChanged(object sender, RoutedEventArgs e)
        {
            SyncWizardAlarmControls();
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
            if (WizBlinkAlarmCheck.IsChecked == true && WizVisualAlarmCheck.IsChecked == true)
                WizardAlarmDemoRequested?.Invoke(GetSelectedWizAlarmVisualMode());
            else
                WizardAlarmDemoStopped?.Invoke();
        }

        private void OnWizAdvancedAlertsCheckChanged(object sender, RoutedEventArgs e)
        {
            SyncWizardAlarmControls();
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
            if (WizAdvancedAlertsCheck.IsChecked != true)
                SoundPreviewStopRequested?.Invoke();
        }

        private void OnWizAdvModeRadioChanged(object sender, RoutedEventArgs e)
        {
            SyncWizardAlarmControls();
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
        }

        private void OnWizShowNameInToastChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
            if ((WizBlinkAlarmCheck.IsChecked == true || WizPredictiveAlarmsCheck.IsChecked == true) &&
                WizAdvancedAlertsCheck.IsChecked == true &&
                WizAdvModeSoundAndToastRadio.IsChecked == true)
            {
                WizardTestToastRequested?.Invoke(WizShowNameInToastCheck.IsChecked == true);
            }
        }

        private void OnWizRepeatComboSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
        }

        private void OnWizAlarmModeRadioChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 9) return;
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
            if (WizBlinkAlarmCheck.IsChecked == true && WizVisualAlarmCheck.IsChecked == true)
                WizardAlarmDemoRequested?.Invoke(GetSelectedWizAlarmVisualMode());
        }

        private void OnWizTargetLowDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizTargetLowBox, _config.Unit == GlucoseUnit.MmolL, -1, false, null, WizTargetHighBox, _config.TargetLowMgDl);
        private void OnWizTargetLowIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizTargetLowBox, _config.Unit == GlucoseUnit.MmolL, 1, false, null, WizTargetHighBox, _config.TargetLowMgDl);
        private void OnWizTargetHighDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizTargetHighBox, _config.Unit == GlucoseUnit.MmolL, -1, true, WizTargetLowBox, null, _config.TargetHighMgDl);
        private void OnWizTargetHighIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizTargetHighBox, _config.Unit == GlucoseUnit.MmolL, 1, true, WizTargetLowBox, null, _config.TargetHighMgDl);
        private void OnWizLowAlarmDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizLowAlarmBox, _config.Unit == GlucoseUnit.MmolL, -1, false, null, WizHighAlarmBox, _config.LowThresholdMgDl);
        private void OnWizLowAlarmIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizLowAlarmBox, _config.Unit == GlucoseUnit.MmolL, 1, false, null, WizHighAlarmBox, _config.LowThresholdMgDl);
        private void OnWizHighAlarmDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizHighAlarmBox, _config.Unit == GlucoseUnit.MmolL, -1, true, WizLowAlarmBox, null, _config.HighThresholdMgDl);
        private void OnWizHighAlarmIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(WizHighAlarmBox, _config.Unit == GlucoseUnit.MmolL, 1, true, WizLowAlarmBox, null, _config.HighThresholdMgDl);

        private void OnWizBack5Click(object sender, RoutedEventArgs e) => SetWizardStep(4);
        private void OnWizNext5Click(object sender, RoutedEventArgs e)
        {
            ApplyWizStep5ToConfig();
            RefreshWizardThresholdInputs(_config.Unit == GlucoseUnit.MmolL);
            WizardLivePreviewRequested?.Invoke();
            SetWizardStep(6);
        }

        private void ApplyWizStep6ToConfig()
        {
            _config.EnablePredictiveAlarms = WizPredictiveAlarmsCheck.IsChecked == true;
            _config.PredictiveThresholdSource = WizPredictiveThresholdSourceCombo.SelectedIndex == 1
                ? PredictiveThresholdSource.TargetRange
                : PredictiveThresholdSource.AlarmThresholds;
            _config.PredictiveLeadMinutes = LeadIndexToMinutes(WizPredictiveLeadCombo.SelectedIndex);
        }

        private void OnWizPredictiveChanged(object sender, RoutedEventArgs e) => HandleWizPredictiveUiChanged();
        private void OnWizPredictiveChanged(object sender, SelectionChangedEventArgs e) => HandleWizPredictiveUiChanged();

        private void HandleWizPredictiveUiChanged()
        {
            if (_isInitializing) return;
            SyncWizardPredictiveControls();
            SyncWizardAlarmControls();
            if (_wizardStep == 6)
            {
                ApplyWizStep6ToConfig();
                WizardLivePreviewRequested?.Invoke();
            }
        }

        private void OnWizBack6Click(object sender, RoutedEventArgs e) => SetWizardStep(5);
        private void OnWizNext6Click(object sender, RoutedEventArgs e)
        {
            ApplyWizStep6ToConfig();
            WizardLivePreviewRequested?.Invoke();
            SetWizardStep(9);
        }

        private void OnWizBackPresClick(object sender, RoutedEventArgs e) => SetWizardStep(6);
        private void OnWizNextPresClick(object sender, RoutedEventArgs e)
        {
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
            SetWizardStep(7);
        }

        private void OnWizBack7Click(object sender, RoutedEventArgs e) => SetWizardStep(9);
        private void OnWizNext7Click(object sender, RoutedEventArgs e) => SetWizardStep(8);
        private void OnWizBack8Click(object sender, RoutedEventArgs e) => SetWizardStep(7);

        private void OnWizChartHoursDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizChartHoursBox, -1, 1, 24, _config.ChartHours);
        private void OnWizChartHoursIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizChartHoursBox, 1, 1, 24, _config.ChartHours);
        private void OnWizPollMinDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizPollMinBox, -1, 1, 5, Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5));
        private void OnWizPollMinIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(WizPollMinBox, 1, 1, 5, Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5));

        private void OnWizFinishTourClick(object sender, RoutedEventArgs e)
        {
            ApplyWizStep4ToConfig();
            ApplyWizStep5ToConfig();
            ApplyWizStep6ToConfig();
            if (TryParseFlexibleInt(WizChartHoursBox.Text, out int chartHrs))
                _config.ChartHours = Math.Clamp(chartHrs, 1, 24);
            if (TryParseFlexibleInt(WizPollMinBox.Text, out int pollMin))
                _config.PollIntervalSeconds = Math.Clamp(pollMin, 1, 5) * 60;
            int finishMinStale = GetWizMinStaleMinutes();
            _config.StaleMinutes = Math.Clamp(_config.StaleMinutes, finishMinStale, 180);
            if (WizSensorDurationCombo.SelectedIndex == 0)
                _config.SensorDurationDays = 15;
            else if (WizSensorDurationCombo.SelectedIndex == 1)
                _config.SensorDurationDays = 14;
            _config.ShowPatientNameInHeader = WizShowNameHeaderCheck.IsChecked == true;
            _config.ShowWhatsNewAfterUpdate = WizShowWhatsNewCheck.IsChecked == true;
            _config.StartWithWindows = WizAutoStartCheck.IsChecked == true;
            _config.HasCompletedOnboarding = true;
            _config.LastSeenWhatsNewVersion = CurrentBaseVersionString;
            _config.LastSeenChangelogVersion = AppVersionLabel;

            CommitPendingCustomSounds(_wizPendingCustomPaths, _wizSoundKeys);
            _wizPendingCustomPaths.Clear();
            _wizPendingCustomNames.Clear();
            _wizPendingCustomDurations.Clear();
            SoundPreviewStopRequested?.Invoke();

            Win32TaskbarHelper.SetAutoStart(_config.StartWithWindows);
            _config.Save();
            _savedSnapshot.CopyFrom(_config);
            LoadFromConfig();
            SetWizardActive(false);
            ShowDataTab();
            ConfigSaved?.Invoke(false);
        }

        public void RenderReading(
            GlucoseReading? reading,
            string statusNote,
            bool hasActiveAlarm,
            bool isAlarmAcknowledged,
            DateTimeOffset? snoozeUntilUtc,
            int predictiveAlarmDirection = 0,
            double predictiveAlarmMgDl = 0,
            int predictiveMinutesToCross = 0,
            bool isFetchError = false,
            bool isAuthError = false,
            bool isShareDataMissing = false)
        {
            _lastReading = reading;
            _lastStatusNote = statusNote;
            _lastHasActiveAlarm = hasActiveAlarm;
            _lastIsAlarmAck = isAlarmAcknowledged;
            _lastSnoozeUntil = snoozeUntilUtc;
            _lastPredictiveDirection = predictiveAlarmDirection;
            _lastPredictiveMgDl = predictiveAlarmMgDl;
            _lastPredictiveMinutesToCross = predictiveMinutesToCross;
            _lastIsFetchError = isFetchError;
            _lastIsShareDataMissing = isShareDataMissing;

            if (_isAuthorMessageVisible && HasBlockingAlarmForAuthorMessage())
            {
                _isAuthorMessageVisible = false;
                _authorMessageHandledThisOpen = true;
                SyncDataOverlayVisibility();
            }

            ApplyTheme(ResolveThemeKind());
            bool multiProfile = _config.Profiles != null && _config.Profiles.Count >= 2;
            if (isShareDataMissing)
            {
                DataStatusFooter.Text = L.T("ShareMissingFooter");
                FooterShareHelpBtn.Visibility = Visibility.Visible;
                DataStatusFooter.Foreground = ActiveAmberBrush;
            }
            else
            {
                FooterShareHelpBtn.Visibility = Visibility.Collapsed;
                if (multiProfile && reading != null && !isFetchError)
                {
                    var localTs = reading.TimestampUtc.ToLocalTime();
                    string tsStr = localTs.Date == DateTime.Now.Date
                        ? localTs.ToString("HH:mm", CultureInfo.InvariantCulture)
                        : localTs.ToString("dd.MM.yyyy HH:mm", CultureInfo.InvariantCulture);
                    var footerAge = reading.FormatAge(_config.AgeFormat);
                    DataStatusFooter.Text = L.F("DataFooterUpdatedWithAge", tsStr, footerAge.Long);
                }
                else
                {
                    DataStatusFooter.Text = string.IsNullOrEmpty(statusNote) ? L.T("DataFooterReady") : statusNote;
                }
                if (isFetchError)
                    DataStatusFooter.Foreground = isAuthError ? ActiveRoseBrush : ActiveAmberBrush;
                else
                    DataStatusFooter.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
            }
            UpdateHeaderPatientVisibility();
            RebuildProfileSwitcher();

            if (reading == null)
            {
                _lastRenderedExpired = false;
                _lastRenderedStale = false;
                _lastChartHistory = null;
                _lastChartPredAvailable = false;
                _lastChartPredCurve = null;
                _lastChartSignature = string.Empty;
                TrendCanvas.Children.Clear();
                AlarmBanner.Visibility = Visibility.Collapsed;
                _seasonalBannerKind = 0;
                SeasonalBannerCanvas.Children.Clear();
                DataSensorFooter.Text = string.Empty;
                DataSensorFooter.Visibility = Visibility.Collapsed;
                KpiValueText.Text = string.Empty;
                KpiUnitText.Text = string.Empty;
                KpiTrendArrowText.Text = string.Empty;
                KpiStatusText.Text = string.Empty;
                KpiTrendLabelText.Text = string.Empty;
                KpiDeltaText.Text = string.Empty;
                KpiTirText.Text = string.Empty;
                KpiTirLowPctRun.Text = string.Empty;
                KpiTirHighPctRun.Text = string.Empty;
                KpiTirSubText.Visibility = Visibility.Collapsed;
                KpiAgeText.Text = string.Empty;
                KpiStaleNoteText.Visibility = Visibility.Collapsed;
                return;
            }

            KpiTirSubText.Visibility = Visibility.Visible;
            bool isDexcomReading = reading.ProviderType == GlucoseProviderType.DexcomShare;
            bool isExpired = !isDexcomReading && reading.IsSensorExpired(_config.SensorDurationDays);
            bool isStale = reading.AgeMinutes >= _config.StaleMinutes;
            bool suppressVisual = LibreBar11.Core.AlarmEngine.IsVisualSuppressed(isStale, isExpired, _config.EnableStaleGrayout);
            _lastRenderedExpired = isExpired;
            _lastRenderedStale = isStale;

            if (isDexcomReading)
            {
                DataSensorFooter.Text = string.Empty;
                DataSensorFooter.Visibility = Visibility.Collapsed;
            }
            else
            {
                DataSensorFooter.Text = L.FormatSensorStatus(reading.ActivationTimeUtc, reading.SensorDay, _config.SensorDurationDays, reading.SensorSerial);
                DataSensorFooter.Visibility = Visibility.Visible;
            }

            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";
            string valStr = reading.FormatValue(useMmol);

            bool isLow = reading.ValueMgDl < _config.TargetLowMgDl;
            bool isHigh = reading.ValueMgDl > _config.TargetHighMgDl;
            bool isAlarmLow = hasActiveAlarm && !suppressVisual && (reading.ValueMgDl < 54 || reading.ValueMgDl <= _config.LowThresholdMgDl);
            bool isAlarmHigh = hasActiveAlarm && !suppressVisual && !isAlarmLow && reading.ValueMgDl >= _config.HighThresholdMgDl;
            bool showLowColor = isAlarmLow || (!isAlarmHigh && isLow);
            bool showHighColor = !isAlarmLow && (isAlarmHigh || isHigh);
            Brush statusBrush = suppressVisual
                ? ActiveStaleBrush
                : showLowColor
                    ? ActiveRoseBrush
                    : showHighColor
                        ? ActiveAmberBrush
                        : ActiveGreenBrush;

            bool isExtendedTrend = _config.TrendArrowMode == TrendArrowMode.Extended;
            int effectiveTrendCode = reading.EffectiveTrendCode;

            KpiValueText.Text = valStr;
            KpiValueText.Foreground = statusBrush;
            KpiUnitText.Text = unitStr;
            KpiTrendArrowText.Text = reading.FormatTrendSymbol();
            KpiTrendArrowText.Foreground = statusBrush;
            KpiStatusText.Text = showLowColor ? L.T("StatusLow") : showHighColor ? L.T("StatusHigh") : L.T("StatusInRange");
            KpiStatusText.Foreground = statusBrush;

            KpiTrendLabelText.Text = L.TrendLabel(effectiveTrendCode, isExtendedTrend || isDexcomReading);
            KpiDeltaText.Text = L.F("KpiDeltaPrefix", reading.FormatDelta(useMmol));

            int chartHours = Math.Clamp(_config.ChartHours, 1, 24);
            DateTimeOffset nowUtc = DateTimeOffset.UtcNow;
            DateTimeOffset windowEnd = reading.TimestampUtc > nowUtc ? reading.TimestampUtc : nowUtc;
            DateTimeOffset windowStart = windowEnd.AddHours(-chartHours);
            var filteredRaw = new List<(DateTimeOffset TimeUtc, int MgDl)>();
            foreach (var pt in reading.History)
            {
                if (pt.MgDl > 0 && pt.TimeUtc >= windowStart && pt.TimeUtc <= windowEnd)
                    filteredRaw.Add(pt);
            }
            if (reading.ValueMgDl > 0 && reading.TimestampUtc >= windowStart && reading.TimestampUtc <= windowEnd)
            {
                filteredRaw.Add((reading.TimestampUtc, reading.ValueMgDl));
            }
            filteredRaw.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));
            var filtered = new List<(DateTimeOffset TimeUtc, int MgDl)>(filteredRaw.Count);
            for (int i = 0; i < filteredRaw.Count; i++)
            {
                var pt = filteredRaw[i];
                if (filtered.Count > 0 && pt.TimeUtc.ToUnixTimeSeconds() == filtered[^1].TimeUtc.ToUnixTimeSeconds())
                    filtered[^1] = pt;
                else
                    filtered.Add(pt);
            }
            if (filtered.Count == 0 && reading.History.Count > 0)
            {
                var fallbackLast = reading.History[^1];
                if (fallbackLast.MgDl > 0 && fallbackLast.TimeUtc <= windowEnd)
                    filtered.Add(fallbackLast);
            }

            KpiTirTitleText.Text = L.F("KpiTirTitle", chartHours);
            var tir = ComputeTimeWeightedTir(reading.History, windowStart, reading.TimestampUtc, _config.TargetLowMgDl, _config.TargetHighMgDl);
            if (tir.HasData)
            {
                KpiTirText.Text = $"{tir.OkPct} %";
                KpiTirLowPctRun.Text = $"{tir.LowPct} %";
                KpiTirHighPctRun.Text = $"{tir.HighPct} %";
            }
            else
            {
                KpiTirText.Text = "--";
                KpiTirLowPctRun.Text = "--";
                KpiTirHighPctRun.Text = "--";
            }

            UpdateAgeOnly(reading);

            if (hasActiveAlarm && !suppressVisual)
            {
                AlarmBanner.Visibility = Visibility.Visible;
                _seasonalBannerKind = isAlarmLow ? 1 : 2;
                AlarmBanner.BorderBrush = isAlarmLow ? ActiveRoseBrush : ActiveAmberBrush;
                AlarmBanner.Background = IsOledTheme ? AlarmOledBgBrush : (isAlarmLow ? AlarmLowBgBrush : AlarmHighBgBrush);
                RenderSeasonalBannerDecoration(_seasonalBannerKind);
                AlarmBannerTitle.Foreground = isAlarmLow ? ActiveRoseBrush : ActiveAmberBrush;
                bool isCriticalLowTimedOnly = _config.CriticalLowRealert && isAlarmLow && reading.ValueMgDl < AlarmEngine.CriticalLowThresholdMgDl;
                int bannerSnoozeMinutes = AlarmEngine.ResolveSnoozeMinutes(
                    isCriticalLowTimedOnly ? AlarmKind.CriticalLow : (isAlarmLow ? AlarmKind.Low : AlarmKind.High),
                    _config.SnoozeMinutes,
                    _config.CriticalLowRealert);
                AlarmBannerTitle.Text = isCriticalLowTimedOnly
                    ? L.F("AlarmBannerCriticalLow", valStr, unitStr)
                    : (isAlarmLow ? L.F("AlarmBannerLow", valStr, unitStr) : L.F("AlarmBannerHigh", valStr, unitStr));
                AlarmBannerSub.Visibility = Visibility.Visible;

                if (isAlarmAcknowledged)
                {
                    Grid.SetColumnSpan(AlarmBannerTextPanel, 2);
                    AlarmBannerSub.Text = L.T("AlarmBannerAckSub");
                    AlarmBannerActions.Visibility = Visibility.Collapsed;
                }
                else if (snoozeUntilUtc.HasValue && snoozeUntilUtc.Value > DateTimeOffset.UtcNow)
                {
                    Grid.SetColumnSpan(AlarmBannerTextPanel, 2);
                    int remMin = Math.Max(1, (int)Math.Ceiling((snoozeUntilUtc.Value - DateTimeOffset.UtcNow).TotalMinutes));
                    string untilStr = snoozeUntilUtc.Value.ToLocalTime().ToString("HH:mm");
                    AlarmBannerSub.Text = L.F("AlarmBannerSnoozedSub", untilStr, remMin);
                    AlarmBannerActions.Visibility = Visibility.Collapsed;
                }
                else
                {
                    Grid.SetColumnSpan(AlarmBannerTextPanel, 2);
                    if (isCriticalLowTimedOnly)
                    {
                        AlarmBannerSub.Text = !_config.EnableVisualAlarm
                            ? L.F("AlarmBannerCriticalLowNoVisualSub", bannerSnoozeMinutes)
                            : L.F(_config.AlarmVisualMode == AlarmVisualMode.Solid ? "AlarmBannerCriticalLowSolidSub" : "AlarmBannerCriticalLowBlinkingSub", bannerSnoozeMinutes);
                    }
                    else
                    {
                        AlarmBannerSub.Text = !_config.EnableVisualAlarm
                            ? L.T("AlarmBannerNoVisualSub")
                            : L.T(_config.AlarmVisualMode == AlarmVisualMode.Solid ? "AlarmBannerSolidSub" : "AlarmBannerBlinkingSub");
                    }
                    SnoozeMinBtn.Content = L.F("BtnSnoozeMinutesShort", bannerSnoozeMinutes);
                    SnoozeMinBtn.Visibility = Visibility.Visible;
                    AckAlarmBtn.Visibility = isCriticalLowTimedOnly ? Visibility.Collapsed : Visibility.Visible;
                    AckPredictiveBtn.Visibility = Visibility.Collapsed;
                    Grid.SetRow(AlarmBannerActions, 1);
                    Grid.SetColumn(AlarmBannerActions, 0);
                    Grid.SetColumnSpan(AlarmBannerActions, 2);
                    AlarmBannerActions.Margin = new Thickness(0, 8, 0, 0);
                    AlarmBannerActions.HorizontalAlignment = HorizontalAlignment.Left;
                    AlarmBannerActions.VerticalAlignment = VerticalAlignment.Center;
                    AlarmBannerActions.Visibility = Visibility.Visible;
                }
            }
            else if (predictiveAlarmDirection != 0 && !suppressVisual)
            {
                int etaMin = predictiveMinutesToCross > 0
                    ? predictiveMinutesToCross
                    : AppConfig.ClampPredictiveLeadMinutes(_config.PredictiveLeadMinutes);
                double displayPredMg = Math.Max(18.0, predictiveAlarmMgDl);
                string predValStr = useMmol
                    ? (displayPredMg / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)
                    : ((int)Math.Round(displayPredMg)).ToString(CultureInfo.InvariantCulture);

                AlarmBanner.Visibility = Visibility.Visible;
                _seasonalBannerKind = 3;
                AlarmBanner.BorderBrush = _themeKind switch
                {
                    ResolvedThemeKind.Oled => PredictiveBorderOledBrush,
                    ResolvedThemeKind.Dark => PredictiveAccentDarkBrush,
                    _ => PredictiveBorderBrush
                };
                AlarmBanner.Background = IsOledTheme ? AlarmOledBgBrush : PredictiveBannerBgBrush;
                RenderSeasonalBannerDecoration(_seasonalBannerKind);
                AlarmBannerTitle.Foreground = _themeKind switch
                {
                    ResolvedThemeKind.Oled => PredictiveAccentOledBrush,
                    ResolvedThemeKind.Dark => PredictiveAccentDarkBrush,
                    _ => PredictiveAccentLightBrush
                };
                AlarmBannerTitle.Text = predictiveAlarmDirection < 0
                    ? L.F(useMmol ? "PredictiveBannerLowMmol" : "PredictiveBannerLowMgdl", predValStr, etaMin)
                    : L.F(useMmol ? "PredictiveBannerHighMmol" : "PredictiveBannerHighMgdl", predValStr, etaMin);
                AlarmBannerSub.Text = L.T("PredictiveBannerSub");
                AlarmBannerSub.Visibility = Visibility.Visible;
                Grid.SetColumnSpan(AlarmBannerTextPanel, 1);
                SnoozeMinBtn.Visibility = Visibility.Collapsed;
                AckAlarmBtn.Visibility = Visibility.Collapsed;
                AckPredictiveBtn.Content = L.T("MenuSnoozeAlarm");
                AckPredictiveBtn.Visibility = Visibility.Visible;
                Grid.SetRow(AlarmBannerActions, 0);
                Grid.SetColumn(AlarmBannerActions, 1);
                Grid.SetColumnSpan(AlarmBannerActions, 1);
                AlarmBannerActions.Margin = new Thickness(12, 0, 0, 0);
                AlarmBannerActions.HorizontalAlignment = HorizontalAlignment.Right;
                AlarmBannerActions.VerticalAlignment = VerticalAlignment.Center;
                AlarmBannerActions.Visibility = Visibility.Visible;
            }
            else
            {
                AlarmBanner.Visibility = Visibility.Collapsed;
                _seasonalBannerKind = 0;
                SeasonalBannerCanvas.Children.Clear();
            }

            List<(double Minutes, double MgDl)>? predCurve = null;
            bool hasFreshContiguousLast = filtered.Count >= 3 &&
                (windowEnd - filtered[^1].TimeUtc).TotalMinutes <= 20.0 &&
                Math.Abs((reading.TimestampUtc - filtered[^1].TimeUtc).TotalMinutes) <= 5.0 &&
                Math.Abs(filtered[^1].MgDl - reading.ValueMgDl) <= 36;
            bool predAvailable = _config.EnablePredictiveAlarms &&
                                 !suppressVisual &&
                                 hasFreshContiguousLast &&
                                 reading.TryComputePredictiveCurve(PredictiveChartProjectionMinutes, out _, out predCurve);
            if (!predAvailable)
                predCurve = null;

            _lastChartHistory = filtered;
            _lastChartWindowStart = windowStart;
            _lastChartWindowEnd = windowEnd;
            _lastChartHours = chartHours;
            _lastChartUseMmol = useMmol;
            _lastChartPredAvailable = predAvailable;
            _lastChartPredCurve = predCurve;
            DrawChart(filtered, windowStart, windowEnd, chartHours, useMmol, predAvailable, predCurve);
        }

        private static (bool HasData, int OkPct, int LowPct, int HighPct) ComputeTimeWeightedTir(
            IReadOnlyList<(DateTimeOffset TimeUtc, int MgDl)> history,
            DateTimeOffset windowStart,
            DateTimeOffset lastMeasuredUtc,
            int targetLowMgDl,
            int targetHighMgDl)
        {
            if (history == null || history.Count == 0)
                return (false, 0, 0, 0);

            const double maxGapMs = 20.0 * 60_000.0;
            var validRaw = new List<(DateTimeOffset TimeUtc, int MgDl)>(history.Count);
            DateTimeOffset maxDataTs = DateTimeOffset.MinValue;
            for (int i = 0; i < history.Count; i++)
            {
                var pt = history[i];
                if (pt.MgDl <= 0) continue;
                validRaw.Add(pt);
                if (pt.TimeUtc > maxDataTs) maxDataTs = pt.TimeUtc;
            }
            if (validRaw.Count == 0)
                return (false, 0, 0, 0);

            DateTimeOffset effectiveEnd = lastMeasuredUtc < maxDataTs ? lastMeasuredUtc : maxDataTs;
            var sortedRaw = new List<(DateTimeOffset TimeUtc, int MgDl)>(validRaw.Count);
            for (int i = 0; i < validRaw.Count; i++)
            {
                if (validRaw[i].TimeUtc <= effectiveEnd)
                    sortedRaw.Add(validRaw[i]);
            }
            if (sortedRaw.Count < 2)
                return (false, 0, 0, 0);

            sortedRaw.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));
            var sorted = new List<(DateTimeOffset TimeUtc, int MgDl)>(sortedRaw.Count);
            for (int i = 0; i < sortedRaw.Count; i++)
            {
                var pt = sortedRaw[i];
                if (sorted.Count > 0 && pt.TimeUtc == sorted[sorted.Count - 1].TimeUtc)
                    sorted[sorted.Count - 1] = pt;
                else
                    sorted.Add(pt);
            }
            if (sorted.Count < 2)
                return (false, 0, 0, 0);

            (DateTimeOffset TimeUtc, int MgDl)? prevBeforeStart = null;
            var inWindow = new List<(DateTimeOffset TimeUtc, double MgDl)>(sorted.Count);
            for (int i = 0; i < sorted.Count; i++)
            {
                var pt = sorted[i];
                if (pt.TimeUtc < windowStart)
                    prevBeforeStart = pt;
                else
                    inWindow.Add((pt.TimeUtc, pt.MgDl));
            }
            if (inWindow.Count == 0)
                return (false, 0, 0, 0);

            var evalSeries = new List<(DateTimeOffset TimeUtc, double MgDl)>(inWindow.Count + 1);
            if (prevBeforeStart.HasValue)
            {
                double gapMs = (inWindow[0].TimeUtc - prevBeforeStart.Value.TimeUtc).TotalMilliseconds;
                if (gapMs > 0.0 && gapMs <= maxGapMs)
                {
                    double frac = (windowStart - prevBeforeStart.Value.TimeUtc).TotalMilliseconds / gapMs;
                    double vStart = prevBeforeStart.Value.MgDl + frac * (inWindow[0].MgDl - prevBeforeStart.Value.MgDl);
                    evalSeries.Add((windowStart, vStart));
                }
            }
            for (int i = 0; i < inWindow.Count; i++)
            {
                if (evalSeries.Count == 0 || inWindow[i].TimeUtc > evalSeries[evalSeries.Count - 1].TimeUtc)
                    evalSeries.Add(inWindow[i]);
            }
            if (evalSeries.Count < 2)
                return (false, 0, 0, 0);

            double lowTime = 0.0;
            double inRangeTime = 0.0;
            double highTime = 0.0;

            for (int i = 1; i < evalSeries.Count; i++)
            {
                var a = evalSeries[i - 1];
                var b = evalSeries[i];
                double dt = (b.TimeUtc - a.TimeUtc).TotalMilliseconds;
                if (dt <= 0.0 || dt > maxGapMs) continue;

                double dv = b.MgDl - a.MgDl;
                if (Math.Abs(dv) < 1e-9)
                {
                    if (a.MgDl < targetLowMgDl) lowTime += dt;
                    else if (a.MgDl > targetHighMgDl) highTime += dt;
                    else inRangeTime += dt;
                    continue;
                }

                var cuts = new List<double>(4) { 0.0, 1.0 };
                double sLow = (targetLowMgDl - a.MgDl) / dv;
                double sHigh = (targetHighMgDl - a.MgDl) / dv;
                if (sLow > 1e-9 && sLow < 1.0 - 1e-9) cuts.Add(sLow);
                if (sHigh > 1e-9 && sHigh < 1.0 - 1e-9) cuts.Add(sHigh);
                cuts.Sort();

                for (int k = 1; k < cuts.Count; k++)
                {
                    double sa = cuts[k - 1];
                    double sb = cuts[k];
                    double segDt = (sb - sa) * dt;
                    if (segDt <= 0.0) continue;
                    double vMid = a.MgDl + ((sa + sb) * 0.5) * dv;
                    if (vMid < targetLowMgDl) lowTime += segDt;
                    else if (vMid > targetHighMgDl) highTime += segDt;
                    else inRangeTime += segDt;
                }
            }

            double totalTime = lowTime + inRangeTime + highTime;
            if (totalTime <= 0.0)
                return (false, 0, 0, 0);

            double okExact = inRangeTime * 100.0 / totalTime;
            double lowExact = lowTime * 100.0 / totalTime;
            double highExact = highTime * 100.0 / totalTime;
            int okPct = (int)Math.Floor(okExact);
            int lowPct = (int)Math.Floor(lowExact);
            int highPct = (int)Math.Floor(highExact);
            int remainder = 100 - (okPct + lowPct + highPct);
            double okFrac = okExact - okPct;
            double lowFrac = lowExact - lowPct;
            double highFrac = highExact - highPct;
            for (int step = 0; step < remainder; step++)
            {
                if (okFrac >= lowFrac && okFrac >= highFrac)
                {
                    okPct++;
                    okFrac = -1;
                }
                else if (lowFrac >= highFrac)
                {
                    lowPct++;
                    lowFrac = -1;
                }
                else
                {
                    highPct++;
                    highFrac = -1;
                }
            }
            return (true, okPct, lowPct, highPct);
        }

        private void OnTrendCanvasSizeChanged(object sender, SizeChangedEventArgs e)
        {
            if (!_isWhatsNewPending && _lastChartHistory != null)
            {
                DrawChart(_lastChartHistory, _lastChartWindowStart, _lastChartWindowEnd, _lastChartHours, _lastChartUseMmol, _lastChartPredAvailable, _lastChartPredCurve);
            }
        }

        public void UpdateAgeOnly(GlucoseReading? reading)
        {
            if (reading == null || !IsDataTabVisible) return;
            bool isExpired = reading.ProviderType != GlucoseProviderType.DexcomShare && reading.IsSensorExpired(_config.SensorDurationDays);
            bool isStale = reading.AgeMinutes >= _config.StaleMinutes;
            if (isExpired != _lastRenderedExpired || isStale != _lastRenderedStale)
            {
                RenderReading(reading, _lastStatusNote, _lastHasActiveAlarm, _lastIsAlarmAck, _lastSnoozeUntil, _lastPredictiveDirection, _lastPredictiveMgDl, _lastPredictiveMinutesToCross);
                return;
            }

            if (reading.ProviderType == GlucoseProviderType.DexcomShare)
            {
                if (!string.IsNullOrEmpty(DataSensorFooter.Text))
                    DataSensorFooter.Text = string.Empty;
                if (DataSensorFooter.Visibility != Visibility.Collapsed)
                    DataSensorFooter.Visibility = Visibility.Collapsed;
            }
            else
            {
                string sensorText = L.FormatSensorStatus(reading.ActivationTimeUtc, reading.SensorDay, _config.SensorDurationDays, reading.SensorSerial);
                if (!string.Equals(DataSensorFooter.Text, sensorText, StringComparison.Ordinal))
                    DataSensorFooter.Text = sensorText;
            }

            var age = reading.FormatAge(_config.AgeFormat);
            bool suppressVisual = LibreBar11.Core.AlarmEngine.IsVisualSuppressed(isStale, isExpired, _config.EnableStaleGrayout);
            bool multiProfile = _config.Profiles != null && _config.Profiles.Count >= 2;
            if (multiProfile && !_lastIsFetchError && !_lastIsShareDataMissing)
            {
                var localTs = reading.TimestampUtc.ToLocalTime();
                string tsStr = localTs.Date == DateTime.Now.Date
                    ? localTs.ToString("HH:mm", CultureInfo.InvariantCulture)
                    : localTs.ToString("dd.MM.yyyy HH:mm", CultureInfo.InvariantCulture);
                string footerText = L.F("DataFooterUpdatedWithAge", tsStr, age.Long);
                if (!string.Equals(DataStatusFooter.Text, footerText, StringComparison.Ordinal))
                    DataStatusFooter.Text = footerText;
            }
            string ageText = age.NoPrefix;
            if (!string.Equals(KpiAgeText.Text, ageText, StringComparison.Ordinal))
                KpiAgeText.Text = ageText;

            Brush targetAgeBrush = suppressVisual
                ? ActiveStaleBrush
                : (Brush)Resources["ActiveAgeFgBrush"];
            if (!ReferenceEquals(KpiAgeText.Foreground, targetAgeBrush))
                KpiAgeText.Foreground = targetAgeBrush;

            if (suppressVisual)
            {
                string staleNote = L.F("OlderThanMin", _config.StaleMinutes);
                if (!string.Equals(KpiStaleNoteText.Text, staleNote, StringComparison.Ordinal))
                    KpiStaleNoteText.Text = staleNote;
                if (KpiStaleNoteText.Visibility != Visibility.Visible)
                    KpiStaleNoteText.Visibility = Visibility.Visible;
            }
            else if (KpiStaleNoteText.Visibility != Visibility.Collapsed)
            {
                KpiStaleNoteText.Visibility = Visibility.Collapsed;
            }
        }

        private void DrawChart(
            List<(DateTimeOffset TimeUtc, int MgDl)> history,
            DateTimeOffset windowStart,
            DateTimeOffset windowEnd,
            int chartHours,
            bool useMmol,
            bool predAvailable = false,
            List<(double Minutes, double MgDl)>? predCurve = null)
        {
            if (_isWhatsNewPending) return;
            double w = TrendCanvas.ActualWidth > 20 ? TrendCanvas.ActualWidth : 548;
            double h = TrendCanvas.ActualHeight > 20 ? TrendCanvas.ActualHeight : 272;

            bool showFutureZone = _config.EnablePredictiveAlarms;
            long ptsHash = 17;
            for (int i = 0; i < history.Count; i++)
            {
                unchecked
                {
                    ptsHash = ptsHash * 31 + history[i].TimeUtc.ToUnixTimeSeconds();
                    ptsHash = ptsHash * 31 + history[i].MgDl;
                }
            }
            long predHash = 19;
            if (predAvailable && predCurve != null)
            {
                for (int i = 0; i < predCurve.Count; i++)
                {
                    unchecked
                    {
                        predHash = predHash * 31 + (long)Math.Round(predCurve[i].Minutes);
                        predHash = predHash * 31 + (long)Math.Round(predCurve[i].MgDl * 10.0);
                    }
                }
            }
            double axisFs = Resources["FsChartAxis"] is double ax ? ax : 9.5;
            string nowLbl = showFutureZone ? L.T("ChartNowLabel") : string.Empty;
            string chartSig = $"{(int)Math.Round(w)}x{(int)Math.Round(h)}|{_themeKind}|{useMmol}|{chartHours}|{_config.TargetLowMgDl}|{_config.TargetHighMgDl}|{_config.LowThresholdMgDl}|{_config.HighThresholdMgDl}|{windowStart.ToUnixTimeSeconds() / 60}|{windowEnd.ToUnixTimeSeconds() / 60}|{history.Count}|{ptsHash}|{axisFs:0.0}|{showFutureZone}|{nowLbl}|{predAvailable}|{predHash}";
            if (chartSig == _lastChartSignature && TrendCanvas.Children.Count > 0)
                return;
            _lastChartSignature = chartSig;

            TrendCanvas.Children.Clear();
            if (history.Count == 0) return;

            double padLeft = Math.Max(36, Math.Ceiling(axisFs * 3.8));
            const double padRight = 10;
            const double padTop = 8;
            double padBottom = Math.Max(22, Math.Ceiling(axisFs + 12.5));
            double plotW = Math.Max(40, w - padLeft - padRight);
            double plotH = Math.Max(40, h - padTop - padBottom);
            double histPlotW = showFutureZone ? plotW * 0.85 : plotW;
            double futurePlotW = showFutureZone ? (plotW - histPlotW) : 0.0;
            double dividerX = padLeft + histPlotW;

            double minDataMg = double.MaxValue;
            double maxDataMg = double.MinValue;
            foreach (var pt in history)
            {
                if (pt.MgDl <= 0) continue;
                if (pt.MgDl < minDataMg) minDataMg = pt.MgDl;
                if (pt.MgDl > maxDataMg) maxDataMg = pt.MgDl;
            }
            if (minDataMg == double.MaxValue) minDataMg = _config.TargetLowMgDl;
            if (maxDataMg == double.MinValue) maxDataMg = _config.TargetHighMgDl;

            double rawMinAll = Math.Min(minDataMg, Math.Min(_config.TargetLowMgDl, _config.LowThresholdMgDl));
            double rawMaxAll = Math.Max(maxDataMg, Math.Max(_config.TargetHighMgDl, _config.HighThresholdMgDl));
            if (predAvailable && predCurve != null)
            {
                foreach (var pPt in predCurve)
                {
                    if (pPt.MgDl <= 0) continue;
                    if (pPt.MgDl < rawMinAll) rawMinAll = pPt.MgDl;
                    if (pPt.MgDl > rawMaxAll) rawMaxAll = pPt.MgDl;
                }
            }

            double minVal;
            double maxVal;
            var yTicks = new List<(double Mg, string Label)>();

            if (useMmol)
            {
                double minDataMmol = minDataMg / 18.0182;
                bool isHypo = minDataMmol <= 3.5;
                double yMinMmol = isHypo
                    ? Math.Max(0.0, Math.Min(2.0, minDataMmol - 0.5))
                    : Math.Max(0.0, rawMinAll / 18.0182 - 0.5);
                double yMaxMmol = Math.Max(yMinMmol + 1.0, rawMaxAll / 18.0182 + 0.6);

                minVal = yMinMmol * 18.0182;
                maxVal = yMaxMmol * 18.0182;

                const double step = 2.0;
                const double edgeGuard = 0.3;
                double firstTick = Math.Max(0.0, Math.Ceiling((yMinMmol - 1e-6) / step) * step);
                for (double v = firstTick; v <= yMaxMmol + 1e-6; v += step)
                {
                    bool isHypoAnchor = isHypo && Math.Abs(v - 2.0) < 0.01;
                    bool farFromBottom = v >= yMinMmol + edgeGuard - 1e-6 || isHypoAnchor;
                    bool farFromTop = v <= yMaxMmol - edgeGuard + 1e-6;
                    if (farFromBottom && farFromTop)
                        yTicks.Add((v * 18.0182, v.ToString("0.0", CultureInfo.InvariantCulture)));
                }
            }
            else
            {
                bool isHypoMg = minDataMg <= 63.0;
                double yMinMg = isHypoMg
                    ? Math.Max(0.0, Math.Min(40.0, minDataMg - 10.0))
                    : Math.Max(0.0, rawMinAll - 10.0);
                double yMaxMg = Math.Max(yMinMg + 20.0, rawMaxAll + 11.0);

                minVal = yMinMg;
                maxVal = yMaxMg;

                const double stepMg = 40.0;
                const double edgeGuardMg = 5.0;
                double firstTickMg = Math.Max(0.0, Math.Ceiling((yMinMg - 1e-6) / stepMg) * stepMg);
                for (double v = firstTickMg; v <= yMaxMg + 1e-6; v += stepMg)
                {
                    bool isHypoAnchor = isHypoMg && Math.Abs(v - 40.0) < 0.01;
                    bool farFromBottom = v >= yMinMg + edgeGuardMg - 1e-6 || isHypoAnchor;
                    bool farFromTop = v <= yMaxMg - edgeGuardMg + 1e-6;
                    if (farFromBottom && farFromTop)
                        yTicks.Add((v, ((int)Math.Round(v)).ToString(CultureInfo.InvariantCulture)));
                }
            }

            double UnclampedYForMg(double mg)
            {
                return padTop + plotH - ((mg - minVal) / Math.Max(1.0, maxVal - minVal) * plotH);
            }

            double YForMg(double mg)
            {
                double clamped = Math.Clamp(mg, minVal, maxVal);
                return padTop + plotH - ((clamped - minVal) / Math.Max(1.0, maxVal - minVal) * plotH);
            }

            double histSpanSec = Math.Max(60.0, (windowEnd - windowStart).TotalSeconds);
            double XForTime(DateTimeOffset ts)
            {
                double ratio = Math.Clamp((ts - windowStart).TotalSeconds / histSpanSec, 0.0, 1.0);
                return padLeft + ratio * histPlotW;
            }
            double XForFutureMinutes(double mins)
            {
                double ratio = Math.Clamp(mins / PredictiveChartProjectionMinutes, 0.0, 1.0);
                return dividerX + ratio * futurePlotW;
            }

            Brush gridBrush = _themeKind switch
            {
                ResolvedThemeKind.Oled => ChartGridOledBrush,
                ResolvedThemeKind.Dark => ChartGridDarkBrush,
                _ => ChartGridLightBrush
            };
            Brush axisTextBrush = _themeKind switch
            {
                ResolvedThemeKind.Oled => ChartAxisOledBrush,
                ResolvedThemeKind.Dark => ChartAxisDarkBrush,
                _ => ChartAxisLightBrush
            };
            Brush polyStroke = _themeKind switch
            {
                ResolvedThemeKind.Oled => ChartLineOledBrush,
                ResolvedThemeKind.Dark => ChartLineDarkBrush,
                _ => ChartLineLightBrush
            };

            if (showFutureZone && futurePlotW > 4.0 && !IsOledTheme)
            {
                var futureBg = new Rectangle
                {
                    Width = futurePlotW,
                    Height = plotH,
                    Fill = _isDarkTheme ? Freeze(Color.FromArgb(14, 59, 130, 246)) : Freeze(Color.FromArgb(12, 45, 95, 139))
                };
                Canvas.SetLeft(futureBg, dividerX);
                Canvas.SetTop(futureBg, padTop);
                TrendCanvas.Children.Add(futureBg);
            }

            double targetLowY = YForMg(_config.TargetLowMgDl);
            double targetHighY = YForMg(_config.TargetHighMgDl);

            var band = new Rectangle
            {
                Width = plotW,
                Height = Math.Max(2, targetLowY - targetHighY),
                Fill = IsOledTheme ? ChartBandOledBrush : ChartBandBrush
            };
            Canvas.SetLeft(band, padLeft);
            Canvas.SetTop(band, targetHighY);
            TrendCanvas.Children.Add(band);

            if (IsOledTheme)
            {
                TrendCanvas.Children.Add(new Line
                {
                    X1 = padLeft, Y1 = targetHighY, X2 = w - padRight, Y2 = targetHighY,
                    Stroke = ChartBandOledBorderBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartPredDash
                });
                TrendCanvas.Children.Add(new Line
                {
                    X1 = padLeft, Y1 = targetLowY, X2 = w - padRight, Y2 = targetLowY,
                    Stroke = ChartBandOledBorderBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartPredDash
                });
            }

            // Subtle top/bottom canvas boundary lines visually weaker than main even-step grid lines
            TrendCanvas.Children.Add(new Line
            {
                X1 = padLeft, Y1 = padTop, X2 = w - padRight, Y2 = padTop,
                Stroke = gridBrush,
                StrokeThickness = 0.75,
                Opacity = 0.35
            });
            TrendCanvas.Children.Add(new Line
            {
                X1 = padLeft, Y1 = padTop + plotH, X2 = w - padRight, Y2 = padTop + plotH,
                Stroke = gridBrush,
                StrokeThickness = 0.75,
                Opacity = 0.35
            });

            foreach (var tick in yTicks)
            {
                double y = YForMg(tick.Mg);
                TrendCanvas.Children.Add(new Line
                {
                    X1 = padLeft, Y1 = y, X2 = w - padRight, Y2 = y,
                    Stroke = gridBrush,
                    StrokeThickness = 1
                });

                var lbl = new TextBlock
                {
                    Text = tick.Label,
                    FontSize = axisFs,
                    Foreground = axisTextBrush
                };
                Canvas.SetLeft(lbl, 2);
                Canvas.SetTop(lbl, Math.Max(0, Math.Min(h - padBottom - axisFs - 2, y - axisFs * 0.7)));
                TrendCanvas.Children.Add(lbl);
            }

            DateTimeOffset localStart = windowStart.ToLocalTime();
            DateTimeOffset hourCursor = new DateTimeOffset(localStart.Year, localStart.Month, localStart.Day, localStart.Hour, 0, 0, localStart.Offset);
            if (hourCursor < localStart) hourCursor = hourCursor.AddHours(1);
            int labelStepHours = chartHours <= 7 ? 1 : chartHours <= 14 ? 2 : 3;
            int hourIdx = 0;
            double nowGuardPx = Math.Max(28.0, axisFs * 2.8);

            double nowLeft = dividerX;
            double nowRight = dividerX;
            TextBlock? nowText = null;
            if (showFutureZone && futurePlotW > 4.0)
            {
                nowText = new TextBlock
                {
                    Text = nowLbl,
                    FontSize = axisFs,
                    FontWeight = FontWeights.SemiBold,
                    Foreground = axisTextBrush
                };
                nowText.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                nowLeft = Math.Max(padLeft, Math.Min(w - padRight - nowText.DesiredSize.Width, dividerX - nowText.DesiredSize.Width * 0.5));
                nowRight = nowLeft + nowText.DesiredSize.Width;
            }

            while (hourCursor <= windowEnd.ToLocalTime())
            {
                double hx = XForTime(hourCursor.ToUniversalTime());
                TrendCanvas.Children.Add(new Line
                {
                    X1 = hx, Y1 = padTop, X2 = hx, Y2 = h - padBottom,
                    Stroke = gridBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartGridDash
                });

                bool tooCloseToNow = showFutureZone && Math.Abs(hx - dividerX) < nowGuardPx;
                if (hourIdx % labelStepHours == 0 && !tooCloseToNow)
                {
                    var timeLbl = new TextBlock
                    {
                        Text = hourCursor.ToString("HH:mm"),
                        FontSize = axisFs,
                        Foreground = axisTextBrush
                    };
                    timeLbl.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                    double maxRight = showFutureZone ? (nowLeft - 4.0) : (w - padRight);
                    double lblWidth = timeLbl.DesiredSize.Width;
                    double lblLeft = Math.Max(padLeft, Math.Min(Math.Max(padLeft, maxRight - lblWidth), hx - lblWidth * 0.5));
                    if (lblLeft + lblWidth <= maxRight + 0.5)
                    {
                        Canvas.SetLeft(timeLbl, lblLeft);
                        Canvas.SetTop(timeLbl, h - padBottom + 4);
                        TrendCanvas.Children.Add(timeLbl);
                    }
                }

                hourCursor = hourCursor.AddHours(1);
                hourIdx++;
            }

            if (showFutureZone && futurePlotW > 4.0 && nowText != null)
            {
                TrendCanvas.Children.Add(new Line
                {
                    X1 = dividerX, Y1 = padTop, X2 = dividerX, Y2 = h - padBottom,
                    Stroke = axisTextBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartTargetDash,
                    Opacity = 0.65
                });

                Canvas.SetLeft(nowText, nowLeft);
                Canvas.SetTop(nowText, h - padBottom + 4);
                TrendCanvas.Children.Add(nowText);

                double x30 = XForFutureMinutes(30.0);
                TrendCanvas.Children.Add(new Line
                {
                    X1 = x30, Y1 = padTop, X2 = x30, Y2 = h - padBottom,
                    Stroke = gridBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartGridDash
                });

                double x60 = XForFutureMinutes(60.0);
                TrendCanvas.Children.Add(new Line
                {
                    X1 = x60, Y1 = padTop, X2 = x60, Y2 = h - padBottom,
                    Stroke = gridBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartGridDash
                });

                double rightEdge = w - padRight;
                var lbl60 = new TextBlock
                {
                    Text = "+1 h",
                    FontSize = axisFs,
                    Foreground = axisTextBrush,
                    Opacity = 0.6,
                    HorizontalAlignment = HorizontalAlignment.Right
                };
                lbl60.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                double lbl60Left = Math.Max(dividerX + 8.0, rightEdge - lbl60.DesiredSize.Width);

                var lbl30 = new TextBlock
                {
                    Text = "+30 m",
                    FontSize = axisFs,
                    Foreground = axisTextBrush,
                    Opacity = 0.6
                };
                lbl30.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));

                const double minGap = 4.0;
                if (nowRight + minGap + lbl30.DesiredSize.Width + minGap > lbl60Left)
                {
                    lbl60.Text = "+1h";
                    lbl60.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                    lbl60Left = Math.Max(dividerX + 8.0, rightEdge - lbl60.DesiredSize.Width);

                    lbl30.Text = "+30m";
                    lbl30.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                }

                Canvas.SetLeft(lbl60, lbl60Left);
                Canvas.SetTop(lbl60, h - padBottom + 4);
                TrendCanvas.Children.Add(lbl60);

                if (lbl60Left - (nowRight + minGap) >= lbl30.DesiredSize.Width + minGap)
                {
                    double preferred30Left = x30 - (lbl30.DesiredSize.Width * 0.5) - 5.0;
                    double min30Left = nowRight + minGap;
                    double max30Left = lbl60Left - minGap - lbl30.DesiredSize.Width;
                    double lbl30Left = Math.Clamp(preferred30Left, min30Left, Math.Max(min30Left, max30Left));
                    Canvas.SetLeft(lbl30, lbl30Left);
                    Canvas.SetTop(lbl30, h - padBottom + 4);
                    TrendCanvas.Children.Add(lbl30);
                }
            }

            double highAlarmY = UnclampedYForMg(_config.HighThresholdMgDl);
            if (_config.HighThresholdMgDl >= minVal && _config.HighThresholdMgDl <= maxVal)
            {
                double clampedHighY = Math.Clamp(highAlarmY, padTop, padTop + plotH);
                TrendCanvas.Children.Add(new Line
                {
                    X1 = padLeft, Y1 = clampedHighY, X2 = w - padRight, Y2 = clampedHighY,
                    Stroke = IsOledTheme ? ChartTargetHighOledBrush : ChartTargetHighBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartTargetDash
                });
            }

            double lowAlarmY = UnclampedYForMg(_config.LowThresholdMgDl);
            if (_config.LowThresholdMgDl >= minVal && _config.LowThresholdMgDl <= maxVal)
            {
                double clampedLowY = Math.Clamp(lowAlarmY, padTop, padTop + plotH);
                TrendCanvas.Children.Add(new Line
                {
                    X1 = padLeft, Y1 = clampedLowY, X2 = w - padRight, Y2 = clampedLowY,
                    Stroke = IsOledTheme ? ChartTargetLowOledBrush : ChartTargetLowBrush,
                    StrokeThickness = 1,
                    StrokeDashArray = ChartTargetDash
                });
            }

            if (history.Count >= 2)
            {
                var sortedHistRaw = new List<(DateTimeOffset TimeUtc, int MgDl)>(history.Count);
                for (int i = 0; i < history.Count; i++)
                {
                    var pt = history[i];
                    if (pt.MgDl > 0 && pt.TimeUtc <= windowEnd)
                        sortedHistRaw.Add(pt);
                }
                sortedHistRaw.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));

                var sortedHist = new List<(DateTimeOffset TimeUtc, int MgDl)>(sortedHistRaw.Count);
                for (int i = 0; i < sortedHistRaw.Count; i++)
                {
                    var pt = sortedHistRaw[i];
                    if (sortedHist.Count > 0 && pt.TimeUtc.ToUnixTimeSeconds() == sortedHist[^1].TimeUtc.ToUnixTimeSeconds())
                        sortedHist[^1] = pt;
                    else
                        sortedHist.Add(pt);
                }

                if (sortedHist.Count < 2)
                    return;

                var rawPts = new List<(double X, double Y, double UnixSec)>(sortedHist.Count);
                for (int i = 0; i < sortedHist.Count; i++)
                {
                    rawPts.Add((XForTime(sortedHist[i].TimeUtc), YForMg(sortedHist[i].MgDl), (double)sortedHist[i].TimeUtc.ToUnixTimeSeconds()));
                }

                double ClampChartY(double y) => Math.Clamp(y, padTop, padTop + plotH);

                // Split into contiguous segments whenever sensor outage gap exceeds 20 minutes (matching TIR threshold)
                var segments = new List<List<(double X, double Y, double UnixSec)>>();
                var currentSeg = new List<(double X, double Y, double UnixSec)> { rawPts[0] };
                for (int i = 1; i < rawPts.Count; i++)
                {
                    if ((rawPts[i].UnixSec - rawPts[i - 1].UnixSec) > 20.0 * 60.0)
                    {
                        segments.Add(currentSeg);
                        currentSeg = new List<(double X, double Y, double UnixSec)>();
                    }
                    currentSeg.Add(rawPts[i]);
                }
                if (currentSeg.Count > 0)
                    segments.Add(currentSeg);

                var geom = new PathGeometry();
                bool hasAnySegment = false;
                double minStepPx = Math.Max(6.0, plotW / 90.0);
                double lastRenderedX = double.NaN;
                double lastRenderedY = double.NaN;
                bool hasLastRenderedLinePoint = false;

                foreach (var segPts in segments)
                {
                    if (segPts.Count == 1)
                    {
                        var iso = segPts[0];
                        var isoDot = new Ellipse
                        {
                            Width = 4.5,
                            Height = 4.5,
                            Fill = polyStroke,
                            IsHitTestVisible = false
                        };
                        Canvas.SetLeft(isoDot, iso.X - 2.25);
                        Canvas.SetTop(isoDot, ClampChartY(iso.Y) - 2.25);
                        TrendCanvas.Children.Add(isoDot);
                        continue;
                    }

                    // 1. Horizontal density clustering so 1-min live points don't compress into sub-pixel sawtooths
                    var firstPt = segPts[0];
                    var lastPt = segPts[segPts.Count - 1];
                    List<(double X, double Y, double UnixSec)> clustered;

                    if (segPts.Count > 2 && lastPt.X - firstPt.X > minStepPx * 1.1)
                    {
                        double startInteriorX = firstPt.X + minStepPx * 0.55;
                        double endInteriorX = lastPt.X - minStepPx * 0.55;
                        var buckets = new SortedDictionary<int, (double SumX, double SumY, double SumSec, int Count)>();

                        for (int i = 1; i < segPts.Count - 1; i++)
                        {
                            var pt = segPts[i];
                            if (pt.X < startInteriorX || pt.X > endInteriorX) continue;
                            int bucketIdx = (int)Math.Floor((pt.X - startInteriorX) / minStepPx);
                            if (buckets.TryGetValue(bucketIdx, out var acc))
                            {
                                buckets[bucketIdx] = (acc.SumX + pt.X, acc.SumY + pt.Y, acc.SumSec + pt.UnixSec, acc.Count + 1);
                            }
                            else
                            {
                                buckets[bucketIdx] = (pt.X, pt.Y, pt.UnixSec, 1);
                            }
                        }

                        clustered = new List<(double X, double Y, double UnixSec)>(buckets.Count + 2) { firstPt };
                        foreach (var kv in buckets)
                        {
                            var b = kv.Value;
                            clustered.Add((b.SumX / b.Count, b.SumY / b.Count, b.SumSec / b.Count));
                        }
                        clustered.Add(lastPt);
                    }
                    else
                    {
                        clustered = new List<(double X, double Y, double UnixSec)>(segPts);
                    }

                    // 2. Soften ±1-3 mg/dl integer quantization jitter strictly on dense (< 210s) 1-min live segments
                    var softened = new List<(double X, double Y, double UnixSec)>(clustered);
                    if (clustered.Count >= 3)
                    {
                        for (int i = 1; i < clustered.Count - 1; i++)
                        {
                            double dtPrev = clustered[i].UnixSec - clustered[i - 1].UnixSec;
                            double dtNext = clustered[i + 1].UnixSec - clustered[i].UnixSec;
                            if (dtPrev > 0.0 && dtNext > 0.0 && dtPrev < 210.0 && dtNext < 210.0)
                            {
                                double smoothY = ClampChartY(
                                    0.2 * clustered[i - 1].Y + 0.6 * clustered[i].Y + 0.2 * clustered[i + 1].Y);
                                softened[i] = (clustered[i].X, smoothY, clustered[i].UnixSec);
                            }
                        }
                    }

                    // 3. Enforce strictly increasing X (>= 0.5 px) while keeping the final anchor point
                    var clean = new List<(double X, double Y)>(softened.Count) { (softened[0].X, softened[0].Y) };
                    for (int i = 1; i < softened.Count; i++)
                    {
                        var pt = softened[i];
                        var prev = clean[clean.Count - 1];
                        if (pt.X - prev.X >= 0.5)
                        {
                            clean.Add((pt.X, pt.Y));
                        }
                        else if (i == softened.Count - 1)
                        {
                            if (clean.Count >= 2 && pt.X - clean[clean.Count - 2].X >= 0.5)
                                clean[clean.Count - 1] = (pt.X, pt.Y);
                            else if (pt.X > clean[0].X + 1e-4)
                                clean.Add((pt.X, pt.Y));
                        }
                    }

                    if (clean.Count >= 2)
                    {
                        hasAnySegment = true;
                        var figure = new PathFigure
                        {
                            StartPoint = new Point(clean[0].X, clean[0].Y),
                            IsClosed = false,
                            IsFilled = false
                        };

                        if (clean.Count == 2)
                        {
                            figure.Segments.Add(new LineSegment(new Point(clean[1].X, clean[1].Y), true));
                        }
                        else
                        {
                            // 4. Steffen monotone cubic Hermite spline -> cubic Bézier segments (C1 smooth, zero overshoot)
                            int segPtCount = clean.Count;
                            var dxSteps = new double[segPtCount - 1];
                            var secantSlopes = new double[segPtCount - 1];
                            for (int k = 0; k < segPtCount - 1; k++)
                            {
                                dxSteps[k] = Math.Max(1e-4, clean[k + 1].X - clean[k].X);
                                secantSlopes[k] = (clean[k + 1].Y - clean[k].Y) / dxSteps[k];
                            }

                            var tangents = new double[segPtCount];
                            tangents[0] = secantSlopes[0];
                            tangents[segPtCount - 1] = secantSlopes[segPtCount - 2];
                            for (int k = 1; k < segPtCount - 1; k++)
                            {
                                if (secantSlopes[k - 1] * secantSlopes[k] <= 0.0)
                                {
                                    tangents[k] = 0.0;
                                }
                                else
                                {
                                    double blendSlope = (secantSlopes[k - 1] * dxSteps[k] + secantSlopes[k] * dxSteps[k - 1]) / (dxSteps[k - 1] + dxSteps[k]);
                                    double maxSlope = 2.0 * Math.Min(Math.Abs(secantSlopes[k - 1]), Math.Abs(secantSlopes[k]));
                                    tangents[k] = Math.Sign(secantSlopes[k]) * Math.Min(Math.Abs(blendSlope), maxSlope);
                                }
                            }

                            for (int k = 0; k < segPtCount - 1; k++)
                            {
                                double segThird = dxSteps[k] / 3.0;
                                double c1x = clean[k].X + segThird;
                                double c1y = ClampChartY(clean[k].Y + segThird * tangents[k]);
                                double c2x = clean[k + 1].X - segThird;
                                double c2y = ClampChartY(clean[k + 1].Y - segThird * tangents[k + 1]);
                                figure.Segments.Add(new BezierSegment(
                                    new Point(c1x, c1y),
                                    new Point(c2x, c2y),
                                    new Point(clean[k + 1].X, clean[k + 1].Y),
                                    true));
                            }
                        }

                        geom.Figures.Add(figure);
                        lastRenderedX = clean[clean.Count - 1].X;
                        lastRenderedY = clean[clean.Count - 1].Y;
                        hasLastRenderedLinePoint = true;
                    }
                }

                if (hasAnySegment)
                {
                    geom.Freeze();

                    var curvePath = new System.Windows.Shapes.Path
                    {
                        Stroke = polyStroke,
                        StrokeThickness = 2.2,
                        StrokeLineJoin = PenLineJoin.Round,
                        StrokeStartLineCap = PenLineCap.Round,
                        StrokeEndLineCap = PenLineCap.Round,
                        SnapsToDevicePixels = false,
                        UseLayoutRounding = false,
                        Data = geom
                    };
                    RenderOptions.SetEdgeMode(curvePath, EdgeMode.Unspecified);
                    TrendCanvas.Children.Add(curvePath);
                }

                var lastHistPt = sortedHist[sortedHist.Count - 1];
                bool predAnchorValid = hasLastRenderedLinePoint &&
                                       predAvailable &&
                                       showFutureZone &&
                                       predCurve != null &&
                                       predCurve.Count >= 2 &&
                                       (windowEnd - lastHistPt.TimeUtc).TotalMinutes <= 20.0 &&
                                       Math.Abs(predCurve[0].MgDl - lastHistPt.MgDl) <= 36.0;

                if (predAnchorValid && predCurve != null)
                {
                    double yMinPlot = padTop;
                    double yMaxPlot = padTop + plotH;
                    Brush predStrokeBrush = _themeKind switch
                    {
                        ResolvedThemeKind.Oled => ChartPredOledBrush,
                        ResolvedThemeKind.Dark => ChartPredDarkBrush,
                        _ => ChartPredLightBrush
                    };

                    var predGeom = new PathGeometry();
                    PathFigure? activeFigure = null;

                    for (int idx = 0; idx < predCurve.Count - 1; idx++)
                    {
                        var pt0 = predCurve[idx];
                        var pt1 = predCurve[idx + 1];
                        double predX1 = idx == 0 ? lastRenderedX : XForFutureMinutes(pt0.Minutes);
                        double predY1 = idx == 0 ? lastRenderedY : UnclampedYForMg(pt0.MgDl);
                        double predX2 = XForFutureMinutes(pt1.Minutes);
                        double predY2 = UnclampedYForMg(pt1.MgDl);

                        double dx = predX2 - predX1;
                        if (dx <= 0.1)
                            continue;

                        double t0 = 0.0;
                        double t1 = 1.0;
                        double dy = predY2 - predY1;

                        if (Math.Abs(dy) < 1e-6)
                        {
                            if (predY1 < yMinPlot || predY1 > yMaxPlot)
                                t1 = -1.0;
                        }
                        else
                        {
                            double ta = (yMinPlot - predY1) / dy;
                            double tb = (yMaxPlot - predY1) / dy;
                            t0 = Math.Max(t0, Math.Min(ta, tb));
                            t1 = Math.Min(t1, Math.Max(ta, tb));
                        }

                        if (t1 > t0)
                        {
                            double cx1 = predX1 + t0 * dx;
                            double cy1 = predY1 + t0 * dy;
                            double cx2 = predX1 + t1 * dx;
                            double cy2 = predY1 + t1 * dy;

                            if (activeFigure == null || t0 > 1e-4)
                            {
                                activeFigure = new PathFigure
                                {
                                    StartPoint = new Point(cx1, cy1),
                                    IsClosed = false,
                                    IsFilled = false
                                };
                                predGeom.Figures.Add(activeFigure);
                            }

                            activeFigure.Segments.Add(new LineSegment(new Point(cx2, cy2), true));

                            if (t1 < 1.0 - 1e-4)
                                activeFigure = null;
                        }
                        else
                        {
                            activeFigure = null;
                        }
                    }

                    if (predGeom.Figures.Count > 0)
                    {
                        predGeom.Freeze();
                        var predPath = new System.Windows.Shapes.Path
                        {
                            Stroke = predStrokeBrush,
                            StrokeThickness = 1.8,
                            StrokeDashArray = ChartPredDash,
                            StrokeLineJoin = PenLineJoin.Round,
                            StrokeStartLineCap = PenLineCap.Round,
                            StrokeEndLineCap = PenLineCap.Round,
                            SnapsToDevicePixels = false,
                            UseLayoutRounding = false,
                            Data = predGeom
                        };
                        RenderOptions.SetEdgeMode(predPath, EdgeMode.Unspecified);
                        TrendCanvas.Children.Add(predPath);
                    }
                }
            }
        }

        private void OnOffsetDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(OffsetBox, -4, 0, 7680, _config.LeftOffsetPx);
        private void OnOffsetIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(OffsetBox, 4, 0, 7680, _config.LeftOffsetPx);
        private void OnRightOffsetDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(RightOffsetBox, -2, 0, 7680, _config.RightOffsetPx);
        private void OnRightOffsetIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(RightOffsetBox, 2, 0, 7680, _config.RightOffsetPx);
        private void OnStaleMinDecClick(object sender, RoutedEventArgs e)
        {
            int minStale = GetMinStaleMinutes();
            StepIntTextBox(StaleMinutesBox, -1, minStale, 180, Math.Max(minStale, _config.StaleMinutes));
        }
        private void OnStaleMinIncClick(object sender, RoutedEventArgs e)
        {
            int minStale = GetMinStaleMinutes();
            StepIntTextBox(StaleMinutesBox, 1, minStale, 180, Math.Max(minStale, _config.StaleMinutes));
        }
        private void OnPollMinDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(PollMinBox, -1, 1, 5, Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5));
        private void OnPollMinIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(PollMinBox, 1, 1, 5, Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5));
        private void OnTargetLowDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(TargetLowBox, UnitCombo.SelectedIndex == 0, -1, false, null, TargetHighBox, _config.TargetLowMgDl);
        private void OnTargetLowIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(TargetLowBox, UnitCombo.SelectedIndex == 0, 1, false, null, TargetHighBox, _config.TargetLowMgDl);
        private void OnTargetHighDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(TargetHighBox, UnitCombo.SelectedIndex == 0, -1, true, TargetLowBox, null, _config.TargetHighMgDl);
        private void OnTargetHighIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(TargetHighBox, UnitCombo.SelectedIndex == 0, 1, true, TargetLowBox, null, _config.TargetHighMgDl);
        private void OnChartHoursDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(ChartHoursBox, -1, 1, 24, _config.ChartHours);
        private void OnChartHoursIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(ChartHoursBox, 1, 1, 24, _config.ChartHours);
        private void OnLowAlarmDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(LowAlarmBox, UnitCombo.SelectedIndex == 0, -1, false, null, HighAlarmBox, _config.LowThresholdMgDl);
        private void OnLowAlarmIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(LowAlarmBox, UnitCombo.SelectedIndex == 0, 1, false, null, HighAlarmBox, _config.LowThresholdMgDl);
        private void OnHighAlarmDecClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(HighAlarmBox, UnitCombo.SelectedIndex == 0, -1, true, LowAlarmBox, null, _config.HighThresholdMgDl);
        private void OnHighAlarmIncClick(object sender, RoutedEventArgs e) => StepThresholdTextBox(HighAlarmBox, UnitCombo.SelectedIndex == 0, 1, true, LowAlarmBox, null, _config.HighThresholdMgDl);
        private void OnSnoozeMinDecClick(object sender, RoutedEventArgs e) => StepIntTextBox(SnoozeMinutesBox, -1, 1, 240, _config.SnoozeMinutes);
        private void OnSnoozeMinIncClick(object sender, RoutedEventArgs e) => StepIntTextBox(SnoozeMinutesBox, 1, 1, 240, _config.SnoozeMinutes);

        private void DiscardUnsavedSettings(bool onlyIfDirty)
        {
            if (onlyIfDirty && (_isInitializing || _isWizardActive || !ComputeSettingsDirty()))
                return;

            _hasSuspendedDraftPreview = false;
            bool prevUiBeta = IncludeBetaUpdatesCheck.IsChecked == true;
            SoundPreviewStopRequested?.Invoke();
            _settingsPendingCustomPaths.Clear();
            _settingsPendingCustomNames.Clear();
            _settingsPendingCustomDurations.Clear();
            _settingsFallbackWarnings.Clear();
            CustomSoundCopyErrorText.Visibility = Visibility.Collapsed;
            _config.CopyFrom(_savedSnapshot);
            L.SetLanguage(_config.Language);
            _saveFeedbackTimer.Stop();
            _showingSavedFeedback = false;
            ConnectionActionNotice.Visibility = Visibility.Collapsed;
            LoadFromConfig();
            ApplyTheme(ResolveThemeKind());
            RefreshTranslations();
            UpdateSaveButtonDirtyState();
            SettingsLivePreviewRequested?.Invoke();
            if (prevUiBeta != _config.IncludeBetaUpdates)
            {
                BetaChannelPreferenceChanged?.Invoke(_config.IncludeBetaUpdates);
            }
        }

        private void OnHelpConnectionClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.Connection);
        }
        private void OnHelpWidgetPropsClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.WidgetProps);
        }
        private void OnHelpTrendArrowModeClick(object sender, RoutedEventArgs e) => OpenSettingsHelp(SettingsHelpTopic.TrendArrowMode);
        private void OnHelpPollIntervalClick(object sender, RoutedEventArgs e) => OpenSettingsHelp(SettingsHelpTopic.PollInterval);
        private void OnHelpStaleMinClick(object sender, RoutedEventArgs e) => OpenSettingsHelp(SettingsHelpTopic.StaleMinutes);
        private void OnHelpAlarmsClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.Alarms);
        }
        private void OnHelpPredictiveAlarmsClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.PredictiveAlarms);
        }
        private void OnHelpAlarmPresentationClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.AlarmPresentation);
        }
        private void OnHelpAudioRepeatClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.AudioRepeat);
        }
        private void OnHelpGeneralUpdatesClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenSettingsHelp(SettingsHelpTopic.GeneralUpdates);
        }
        private void OnCloseSettingsHelpClick(object sender, RoutedEventArgs e) => CloseSettingsHelp();

        private void OnWizHelpPredictiveAlarmsClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenWizHelp(SettingsHelpTopic.PredictiveAlarms);
        }
        private void OnWizHelpAlarmPresentationClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenWizHelp(SettingsHelpTopic.AlarmPresentation);
        }
        private void OnWizHelpAudioRepeatClick(object sender, RoutedEventArgs e)
        {
            e.Handled = true;
            OpenWizHelp(SettingsHelpTopic.AudioRepeat);
        }
        private void OnCloseWizHelpClick(object sender, RoutedEventArgs e) => CloseWizHelp();

        private void OpenSettingsHelp(SettingsHelpTopic topic)
        {
            if (topic == SettingsHelpTopic.None)
            {
                CloseSettingsHelp();
                return;
            }
            _activeHelpTopic = topic;
            RenderSettingsHelpContent();
            SettingsHelpOverlay.Visibility = Visibility.Visible;
            SettingsHelpScrollViewer.ScrollToTop();
        }

        private void CloseSettingsHelp()
        {
            _activeHelpTopic = SettingsHelpTopic.None;
            if (SettingsHelpOverlay != null)
                SettingsHelpOverlay.Visibility = Visibility.Collapsed;
        }

        private void OpenWizHelp(SettingsHelpTopic topic)
        {
            if (topic == SettingsHelpTopic.None)
            {
                CloseWizHelp();
                return;
            }
            _activeWizHelpTopic = topic;
            RenderWizHelpContent();
            WizHelpOverlay.Visibility = Visibility.Visible;
            WizHelpScrollViewer.ScrollToTop();
        }

        private void CloseWizHelp()
        {
            _activeWizHelpTopic = SettingsHelpTopic.None;
            if (WizHelpOverlay != null)
                WizHelpOverlay.Visibility = Visibility.Collapsed;
        }

        private void RenderSettingsHelpContent()
        {
            if (_activeHelpTopic == SettingsHelpTopic.None || SettingsHelpBodyHost == null)
                return;
            SettingsHelpBackBtn.Content = L.T("BtnBackToSettings");
            RenderHelpTopic(_activeHelpTopic, SettingsHelpTitleText, SettingsHelpBodyHost);
        }

        private void RenderWizHelpContent()
        {
            if (_activeWizHelpTopic == SettingsHelpTopic.None || WizHelpBodyHost == null)
                return;
            WizHelpBackBtn.Content = "← " + L.T("WizBack");
            RenderHelpTopic(_activeWizHelpTopic, WizHelpTitleText, WizHelpBodyHost);
        }

        private void RenderHelpTopic(SettingsHelpTopic topic, TextBlock titleBlock, StackPanel bodyHost)
        {
            bodyHost.Children.Clear();

            Border MakeInfoCard(string lead, string body)
            {
                var card = new Border
                {
                    BorderThickness = new Thickness(1),
                    CornerRadius = new CornerRadius(8),
                    Padding = new Thickness(12, 10, 12, 10),
                    Margin = new Thickness(0, 0, 0, 8)
                };
                card.SetResourceReference(Border.BackgroundProperty, "CardBgBrush");
                card.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");

                var sp = new StackPanel();
                var leadTb = new TextBlock
                {
                    Text = lead,
                    FontWeight = FontWeights.SemiBold,
                    TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(0, 0, 0, 4)
                };
                leadTb.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                leadTb.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
                sp.Children.Add(leadTb);

                var bodyTb = new TextBlock
                {
                    Text = body,
                    TextWrapping = TextWrapping.Wrap
                };
                bodyTb.SetResourceReference(TextBlock.FontSizeProperty, "FsBody");
                bodyTb.SetResourceReference(TextBlock.ForegroundProperty, "TextCheckBrush");
                bodyTb.SetResourceReference(TextBlock.LineHeightProperty, "LhBody");
                sp.Children.Add(bodyTb);

                card.Child = sp;
                return card;
            }

            Border MakeBulletCard(string lead, params string[] bullets)
            {
                var card = new Border
                {
                    BorderThickness = new Thickness(1),
                    CornerRadius = new CornerRadius(8),
                    Padding = new Thickness(12, 10, 12, 10),
                    Margin = new Thickness(0, 0, 0, 8)
                };
                card.SetResourceReference(Border.BackgroundProperty, "CardBgBrush");
                card.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");

                var sp = new StackPanel();
                var leadTb = new TextBlock
                {
                    Text = lead,
                    FontWeight = FontWeights.SemiBold,
                    TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(0, 0, 0, 6)
                };
                leadTb.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                leadTb.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
                sp.Children.Add(leadTb);

                for (int i = 0; i < bullets.Length; i++)
                {
                    var row = new Grid
                    {
                        Margin = new Thickness(0, 0, 0, i == bullets.Length - 1 ? 0 : 5)
                    };
                    row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
                    row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

                    var dotTb = new TextBlock
                    {
                        Text = "•",
                        VerticalAlignment = VerticalAlignment.Top,
                        Margin = new Thickness(0, 0, 6, 0)
                    };
                    dotTb.SetResourceReference(TextBlock.FontSizeProperty, "FsBody");
                    dotTb.SetResourceReference(TextBlock.ForegroundProperty, "TextCheckBrush");
                    dotTb.SetResourceReference(TextBlock.LineHeightProperty, "LhBody");

                    var txtTb = new TextBlock
                    {
                        Text = bullets[i],
                        TextWrapping = TextWrapping.Wrap
                    };
                    txtTb.SetResourceReference(TextBlock.FontSizeProperty, "FsBody");
                    txtTb.SetResourceReference(TextBlock.ForegroundProperty, "TextCheckBrush");
                    txtTb.SetResourceReference(TextBlock.LineHeightProperty, "LhBody");
                    Grid.SetColumn(txtTb, 1);

                    row.Children.Add(dotTb);
                    row.Children.Add(txtTb);
                    sp.Children.Add(row);
                }

                card.Child = sp;
                return card;
            }

            if (topic == SettingsHelpTopic.TrendArrowMode)
            {
                bool hasLlu = _config.HasLibreLinkUpAccounts();
                bool hasDex = _config.HasDexcomAccounts();
                if (!hasLlu && !hasDex)
                    hasLlu = true;

                titleBlock.Text = L.T("HelpTrendTitle");
                if (hasLlu)
                {
                    if (hasDex)
                    {
                        var secLbl = new TextBlock
                        {
                            Text = L.T("HelpTrendLibreSection"),
                            FontWeight = FontWeights.Bold,
                            Margin = new Thickness(2, 2, 2, 6)
                        };
                        secLbl.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                        secLbl.SetResourceReference(TextBlock.ForegroundProperty, "AccentTextBrush");
                        bodyHost.Children.Add(secLbl);
                    }
                    bodyHost.Children.Add(MakeInfoCard(L.T("HelpTrendOfficialLead"), L.T("HelpTrendOfficialBody")));
                    bodyHost.Children.Add(MakeInfoCard(L.T("HelpTrendExtendedLead"), L.T("HelpTrendExtendedBody")));
                }
                if (hasDex)
                {
                    if (hasLlu)
                    {
                        var secLbl = new TextBlock
                        {
                            Text = L.T("HelpTrendDexcomSection"),
                            FontWeight = FontWeights.Bold,
                            Margin = new Thickness(2, 6, 2, 6)
                        };
                        secLbl.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                        secLbl.SetResourceReference(TextBlock.ForegroundProperty, "AccentTextBrush");
                        bodyHost.Children.Add(secLbl);
                    }
                    bodyHost.Children.Add(MakeInfoCard(L.T("HelpTrendDexcomLead"), L.T("HelpTrendDexcomBody")));
                }

                bool useMmol = UnitCombo.SelectedIndex == 0;
                var tableCard = new Border
                {
                    BorderThickness = new Thickness(1),
                    CornerRadius = new CornerRadius(8),
                    Padding = new Thickness(12, 10, 12, 10),
                    Margin = new Thickness(0, 0, 0, 8)
                };
                tableCard.SetResourceReference(Border.BackgroundProperty, "CardBgBrush");
                tableCard.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");

                var tableStack = new StackPanel();
                var tableTitle = new TextBlock
                {
                    Text = L.T("HelpTrendTableTitle"),
                    FontWeight = FontWeights.SemiBold,
                    TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(0, 0, 0, 8)
                };
                tableTitle.SetResourceReference(TextBlock.FontSizeProperty, "FsControl");
                tableTitle.SetResourceReference(TextBlock.ForegroundProperty, "TextPrimaryBrush");
                tableStack.Children.Add(tableTitle);

                Grid BuildRow(string c1, string c2, string c3, string c4, bool isHeader, bool highlightFast)
                {
                    var g = new Grid { Margin = new Thickness(0, 2, 0, 2) };
                    g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(36) });
                    g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.1, GridUnitType.Star) });
                    g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.25, GridUnitType.Star) });
                    g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1.15, GridUnitType.Star) });

                    TextBlock MakeCell(string txt, int col, bool center = false, bool bold = false)
                    {
                        var tb = new TextBlock
                        {
                            Text = txt,
                            FontWeight = bold ? FontWeights.Bold : (isHeader ? FontWeights.SemiBold : FontWeights.Normal),
                            TextWrapping = TextWrapping.Wrap,
                            HorizontalAlignment = center ? HorizontalAlignment.Center : HorizontalAlignment.Left,
                            VerticalAlignment = VerticalAlignment.Center,
                            Margin = new Thickness(col == 0 ? 0 : 6, 3, 2, 3)
                        };
                        tb.SetResourceReference(TextBlock.FontSizeProperty, isHeader ? "FsCaption" : "FsBody");
                        if (highlightFast && !isHeader)
                            tb.Foreground = _themeKind switch
                            {
                                ResolvedThemeKind.Oled => ChartLineOledBrush,
                                ResolvedThemeKind.Dark => ChartLineDarkBrush,
                                _ => ActiveAgeBrush
                            };
                        else
                            tb.SetResourceReference(TextBlock.ForegroundProperty, isHeader ? "TextSecondaryBrush" : (col == 0 ? "TextPrimaryBrush" : "TextCheckBrush"));
                        Grid.SetColumn(tb, col);
                        return tb;
                    }

                    g.Children.Add(MakeCell(c1, 0, center: true, bold: !isHeader));
                    g.Children.Add(MakeCell(c2, 1, bold: highlightFast && !isHeader));
                    g.Children.Add(MakeCell(c3, 2));
                    g.Children.Add(MakeCell(c4, 3));
                    return g;
                }

                var headerGrid = BuildRow(L.T("HelpTrendColArrow"), L.T("HelpTrendColMeaning"), L.T("HelpTrendCol15Min"), L.T("HelpTrendColPerMin"), true, false);
                var headerBorder = new Border
                {
                    BorderThickness = new Thickness(0, 0, 0, 1),
                    Padding = new Thickness(0, 0, 0, 4),
                    Margin = new Thickness(0, 0, 0, 4),
                    Child = headerGrid
                };
                headerBorder.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");
                tableStack.Children.Add(headerBorder);

                string upFastSym = (hasDex && !hasLlu) ? "⇈" : (hasDex && hasLlu) ? "↑↑ / ⇈" : "↑↑";
                string downFastSym = (hasDex && !hasLlu) ? "⇊" : (hasDex && hasLlu) ? "↓↓ / ⇊" : "↓↓";

                var rows = useMmol
                    ? new (string Arrow, string Label, string Change15, string PerMin, bool Fast)[]
                    {
                        (upFastSym, L.T("TrendExtUpFast"), "> +2.5 mmol/l", "> +0.17 mmol/l", true),
                        ("↑", L.T("TrendExtUp"), $"{L.F("HelpTrendRangeFmt", "+1.7", "+2.5")} mmol/l", $"{L.F("HelpTrendRangeFmt", "+0.11", "+0.17")} mmol/l", false),
                        ("↗", L.T("Trend4"), $"{L.F("HelpTrendRangeFmt", "+0.8", "+1.7")} mmol/l", $"{L.F("HelpTrendRangeFmt", "+0.06", "+0.11")} mmol/l", false),
                        ("→", L.T("Trend3"), "±0.8 mmol/l", "±0.06 mmol/l", false),
                        ("↘", L.T("Trend2"), $"{L.F("HelpTrendRangeFmt", "−0.8", "−1.7")} mmol/l", $"{L.F("HelpTrendRangeFmt", "−0.06", "−0.11")} mmol/l", false),
                        ("↓", L.T("TrendExtDown"), $"{L.F("HelpTrendRangeFmt", "−1.7", "−2.5")} mmol/l", $"{L.F("HelpTrendRangeFmt", "−0.11", "−0.17")} mmol/l", false),
                        (downFastSym, L.T("TrendExtDownFast"), "< −2.5 mmol/l", "< −0.17 mmol/l", true),
                    }
                    : new (string Arrow, string Label, string Change15, string PerMin, bool Fast)[]
                    {
                        (upFastSym, L.T("TrendExtUpFast"), "> +45 mg/dl", "> +3.1 mg/dl", true),
                        ("↑", L.T("TrendExtUp"), $"{L.F("HelpTrendRangeFmt", "+30", "+45")} mg/dl", $"{L.F("HelpTrendRangeFmt", "+2.0", "+3.1")} mg/dl", false),
                        ("↗", L.T("Trend4"), $"{L.F("HelpTrendRangeFmt", "+15", "+30")} mg/dl", $"{L.F("HelpTrendRangeFmt", "+1.0", "+2.0")} mg/dl", false),
                        ("→", L.T("Trend3"), "±15 mg/dl", "±1.0 mg/dl", false),
                        ("↘", L.T("Trend2"), $"{L.F("HelpTrendRangeFmt", "−15", "−30")} mg/dl", $"{L.F("HelpTrendRangeFmt", "−1.0", "−2.0")} mg/dl", false),
                        ("↓", L.T("TrendExtDown"), $"{L.F("HelpTrendRangeFmt", "−30", "−45")} mg/dl", $"{L.F("HelpTrendRangeFmt", "−2.0", "−3.1")} mg/dl", false),
                        (downFastSym, L.T("TrendExtDownFast"), "< −45 mg/dl", "< −3.1 mg/dl", true),
                    };

                for (int r = 0; r < rows.Length; r++)
                {
                    var row = rows[r];
                    var rowGrid = BuildRow(row.Arrow, row.Label, row.Change15, row.PerMin, false, row.Fast);
                    var rowBorder = new Border
                    {
                        BorderThickness = new Thickness(0, 0, 0, r == rows.Length - 1 ? 0 : 1),
                        Padding = new Thickness(0, 2, 0, 2),
                        Child = rowGrid
                    };
                    rowBorder.SetResourceReference(Border.BorderBrushProperty, "BorderSubtleBrush");
                    tableStack.Children.Add(rowBorder);
                }

                tableCard.Child = tableStack;
                bodyHost.Children.Add(tableCard);

                string noteTxt = L.T("HelpTrendNote");
                if (!string.IsNullOrWhiteSpace(noteTxt))
                {
                    var noteTb = new TextBlock
                    {
                        Text = noteTxt,
                        TextWrapping = TextWrapping.Wrap,
                        Margin = new Thickness(2, 2, 2, 0)
                    };
                    noteTb.SetResourceReference(TextBlock.FontSizeProperty, "FsLabel");
                    noteTb.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
                    noteTb.SetResourceReference(TextBlock.LineHeightProperty, "LhBody");
                    bodyHost.Children.Add(noteTb);
                }
            }
            else if (topic == SettingsHelpTopic.PollInterval)
            {
                titleBlock.Text = L.T("HelpPollTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPollRecLead"), L.T("HelpPollRecBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPollWhenLead"), L.T("HelpPollWhenBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPollMaxLead"), L.T("HelpPollMaxBody")));
            }
            else if (topic == SettingsHelpTopic.StaleMinutes)
            {
                titleBlock.Text = L.T("HelpStaleTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpStaleRuleLead"), L.T("HelpStaleRuleBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpStaleEffectLead"), L.T("HelpStaleEffectBody")));
            }
            else if (topic == SettingsHelpTopic.Connection)
            {
                titleBlock.Text = L.T("HelpConnectionTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpConnectionLead"), L.T("HelpConnectionBody")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpConnectionOptionsLead"),
                    L.T("HelpConnectionB1"),
                    L.T("HelpConnectionB2"),
                    L.T("HelpConnectionB3"),
                    L.T("HelpConnectionB4"),
                    L.T("HelpConnectionB5"),
                    L.T("HelpConnectionB6"),
                    L.T("HelpConnectionB7")));
            }
            else if (topic == SettingsHelpTopic.WidgetProps)
            {
                titleBlock.Text = L.T("HelpWidgetTitle");
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpWidgetDisplayLead"),
                    L.T("HelpWidgetB1"),
                    L.T("HelpWidgetB2"),
                    L.T("HelpWidgetB3")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpWidgetContentLead"),
                    L.T("HelpWidgetB4"),
                    L.T("HelpWidgetB5"),
                    L.T("HelpWidgetB6"),
                    L.T("HelpWidgetB7")));
            }
            else if (topic == SettingsHelpTopic.Alarms)
            {
                titleBlock.Text = L.T("HelpAlarmsTitle");
                bool useMmol = UnitCombo.SelectedIndex == 0;
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpAlarmsTargetLead"),
                    L.T("HelpAlarmsTargetB1"),
                    L.T("HelpAlarmsTargetB2")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpAlarmsSnoozeLead"),
                    L.T("HelpAlarmsSnoozeB1"),
                    L.T(useMmol ? "HelpAlarmsSnoozeB2Mmol" : "HelpAlarmsSnoozeB2Mgdl"),
                    L.T("HelpAlarmsSnoozeB3")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpAlarmsChecksLead"),
                    L.T("HelpAlarmsChecksB1"),
                    L.T("HelpAlarmsChecksB2"),
                    L.T("HelpAlarmsChecksB3")));
                string lowThreshFormatted = FormatHelpLowThresholdValue(useMmol);
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpAlarmsCriticalLead"),
                    L.T(useMmol ? "HelpAlarmsCriticalB1Mmol" : "HelpAlarmsCriticalB1Mgdl"),
                    L.T("HelpAlarmsCriticalB2"),
                    L.T("HelpAlarmsCriticalB3"),
                    L.F(useMmol ? "HelpAlarmsCriticalB4Mmol" : "HelpAlarmsCriticalB4Mgdl", lowThreshFormatted)));
            }
            else if (topic == SettingsHelpTopic.PredictiveAlarms)
            {
                titleBlock.Text = L.T("HelpPredictiveTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveMainLead"), L.T("HelpPredictiveMainBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveSourceLead"), L.T("HelpPredictiveSourceBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveLeadLead"), L.T("HelpPredictiveLeadBody")));
            }
            else if (topic == SettingsHelpTopic.AlarmPresentation)
            {
                titleBlock.Text = L.T("HelpAlarmPresentationTitle");
                bodyHost.Children.Add(MakeInfoCard(
                    L.T("HelpAudioEnableRulesTitle"),
                    L.T("HelpAudioEnableRulesBody")));
                bodyHost.Children.Add(MakeInfoCard(
                    L.T("HelpAudioRepeatTitle"),
                    L.T("HelpAudioRepeatBody")));
                bodyHost.Children.Add(MakeInfoCard(
                    L.T("HelpAudioStopTitle"),
                    L.T("HelpAudioStopBody")));
            }
            else if (topic == SettingsHelpTopic.AudioRepeat)
            {
                titleBlock.Text = L.T("HelpAudioRepeatQuickTitle");
                bodyHost.Children.Add(MakeInfoCard(
                    L.T("HelpAudioRepeatTitle"),
                    L.T("HelpAudioRepeatQuickBody")));
                bodyHost.Children.Add(MakeInfoCard(
                    L.T("HelpAudioEnableRulesTitle"),
                    L.T("HelpAudioEnableRulesBody")));
            }
            else if (topic == SettingsHelpTopic.GeneralUpdates)
            {
                titleBlock.Text = L.T("HelpGeneralUpdatesTitle");
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpGenAppearanceLead"),
                    L.T("HelpGenThemeAutoDarkLight"),
                    L.T("HelpGenThemeOled"),
                    L.T("HelpGenFontSize"),
                    L.T("HelpGenSeasonal")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpGenAppLead"),
                    L.T("HelpGenLanguage"),
                    L.T("HelpGenSensorDuration"),
                    L.T("HelpGenAutoStart"),
                    L.T("HelpGenCloseOnlyX"),
                    L.T("HelpGenOledShift")));
                bodyHost.Children.Add(MakeBulletCard(
                    L.T("HelpGenUpdatesLead"),
                    L.T("HelpBetaLead").TrimEnd(':', ' ') + ": " + L.T("HelpBetaBody"),
                    L.T("HelpUpdatesLead").TrimEnd(':', ' ') + ": " + L.T("HelpUpdatesBody"),
                    L.T("HelpGenWhatsNew")));
            }
        }

        private void HandleWindowHideOrMinimizeCleanup()
        {
            if (_isFileDialogOpen) return;
            CancelExpanderAutoScroll();
            CancelSupportHighlight();
            CancelAlertsHighlight();
            CancelWidgetStyleHighlight();
            DetachPendingRevealHandler();
            _seasonalAnimTimer.Stop();
            ClearTransientNewYearEffects();
            WizardAlarmDemoStopped?.Invoke();
            SoundPreviewStopRequested?.Invoke();
            CloseSettingsHelp();
            CloseWizHelp();
            ResetSupportSectionState();
            ResetAboutUpdateStatusState();
            _authorMessageHandledThisOpen = false;
            bool needOverlaySync = false;
            if (_deferUpdateBannerUntilNextOpen)
            {
                _deferUpdateBannerUntilNextOpen = false;
                needOverlaySync = true;
            }
            if (_isAuthorMessageVisible)
            {
                _isAuthorMessageVisible = false;
                AuthorMessagePanel.Visibility = Visibility.Collapsed;
                needOverlaySync = true;
            }
            if (_snoozedUpdateBannerForCurrentOpen)
            {
                _snoozedUpdateBannerForCurrentOpen = false;
                needOverlaySync = true;
            }
            if (needOverlaySync)
                _overlaySyncNeededOnNextOpen = true;
            if (HasUnsavedSettingsChanges && !_hasSuspendedDraftPreview)
            {
                _hasSuspendedDraftPreview = true;
                _resumeLastViewOnNextOpen = true;
                _config.CopyFrom(_savedSnapshot);
                L.SetLanguage(_config.Language);
                SettingsPreviewSuspended?.Invoke();
            }
        }

        public void RestoreSuspendedDraftPreviewIfNeeded()
        {
            if (!_hasSuspendedDraftPreview || _isInitializing || _isWizardActive)
                return;
            _hasSuspendedDraftPreview = false;
            ApplySettingsPreviewToConfig();
            L.SetLanguage(_config.Language);
            RefreshTranslations();
            UpdateWidgetFrameControlsEnabled();
            UpdateSaveButtonDirtyState();
            SettingsLivePreviewRequested?.Invoke();
        }

        private void OnSeasonalOverlaySizeChanged(object sender, SizeChangedEventArgs e)
        {
            if (e.NewSize.Width < 20 || e.NewSize.Height < 20) return;
            if (_activeSeasonalTheme == SeasonalThemeId.None || !_config.EnableSeasonalThemes) return;
            BuildSeasonalParticles(_activeSeasonalTheme, e.NewSize.Width, e.NewSize.Height);
            RenderSeasonalCornerDecoration(_activeSeasonalTheme);
        }

        private void OnSeasonalBannerSizeChanged(object sender, SizeChangedEventArgs e)
        {
            if (e.NewSize.Width < 20 || e.NewSize.Height < 10) return;
            RenderSeasonalBannerDecoration(_seasonalBannerKind);
        }

        private void UpdateSeasonalThemeUi()
        {
            var now = DateTime.Now;
            var resolved = _config.EnableSeasonalThemes
                ? SeasonalThemeService.GetActiveTheme(now)
                : SeasonalThemeId.None;

            bool showLeftCorner = TrendCanvas.Visibility == Visibility.Visible;
            bool shouldAnimate = resolved != SeasonalThemeId.None && IsVisible && _activeTabIndex == 0 && !_isWizardActive;
            bool themeChanged = resolved != _activeSeasonalTheme || _seasonalDarkThemeRendered != _isDarkTheme;
            bool cornerChanged = themeChanged || showLeftCorner != _seasonalCornerShowLeft;

            _activeSeasonalTheme = resolved;
            _seasonalDarkThemeRendered = _isDarkTheme;
            _seasonalCornerShowLeft = showLeftCorner;
            _lastSeasonalDateCheck = now;

            if (resolved == SeasonalThemeId.None)
            {
                _seasonalAnimTimer.Stop();
                ClearTransientNewYearEffects();
                _newYearSparklers.Clear();
                _seasonalParticles.Clear();
                SeasonalParticleCanvas.Children.Clear();
                SeasonalCornerCanvas.Children.Clear();
                SeasonalBannerCanvas.Children.Clear();
                return;
            }

            if (!shouldAnimate)
            {
                _seasonalAnimTimer.Stop();
                ClearTransientNewYearEffects();
                if (cornerChanged)
                    RenderSeasonalCornerDecoration(resolved);
                RenderSeasonalBannerDecoration(_seasonalBannerKind);
                return;
            }

            double w = SeasonalParticleCanvas.ActualWidth;
            double h = SeasonalParticleCanvas.ActualHeight;
            if (w >= 20 && h >= 20 && (themeChanged || _seasonalParticles.Count == 0))
            {
                BuildSeasonalParticles(resolved, w, h);
            }
            if (cornerChanged || SeasonalCornerCanvas.Children.Count == 0)
                RenderSeasonalCornerDecoration(resolved);
            RenderSeasonalBannerDecoration(_seasonalBannerKind);

            if (!_seasonalAnimTimer.IsEnabled)
                _seasonalAnimTimer.Start();
        }

        private void ClearTransientNewYearEffects()
        {
            for (int i = 0; i < _newYearRockets.Count; i++)
            {
                SeasonalParticleCanvas.Children.Remove(_newYearRockets[i].Head);
                SeasonalParticleCanvas.Children.Remove(_newYearRockets[i].Tail);
            }
            _newYearRockets.Clear();

            for (int i = 0; i < _newYearBurstSparks.Count; i++)
                SeasonalParticleCanvas.Children.Remove(_newYearBurstSparks[i].Element);
            _newYearBurstSparks.Clear();
        }

        private SeasonalGlycemicTone ResolveSeasonalGlycemicTone()
        {
            bool suppressVisual = _lastReading == null ||
                                  _lastIsFetchError ||
                                  LibreBar11.Core.AlarmEngine.IsVisualSuppressed(_lastRenderedStale, _lastRenderedExpired, _config.EnableStaleGrayout);
            if (suppressVisual || _lastReading == null)
                return SeasonalGlycemicTone.Neutral;

            int mgdl = _lastReading.ValueMgDl;
            bool isAlarmLow = _lastHasActiveAlarm && (mgdl < LibreBar11.Core.AlarmEngine.CriticalLowThresholdMgDl || mgdl <= _config.LowThresholdMgDl);
            bool isAlarmHigh = _lastHasActiveAlarm && !isAlarmLow && mgdl >= _config.HighThresholdMgDl;
            bool showLow = isAlarmLow || (!isAlarmHigh && mgdl < _config.TargetLowMgDl);
            bool showHigh = !isAlarmLow && (isAlarmHigh || mgdl > _config.TargetHighMgDl);
            if (showLow) return SeasonalGlycemicTone.Low;
            if (showHigh) return SeasonalGlycemicTone.High;
            return SeasonalGlycemicTone.InRange;
        }

        private Color ResolveNewYearBurstColor(SeasonalGlycemicTone tone)
        {
            return tone switch
            {
                SeasonalGlycemicTone.Low => _themeKind switch
                {
                    ResolvedThemeKind.Oled => Color.FromRgb(201, 74, 74),
                    ResolvedThemeKind.Light => Color.FromRgb(220, 38, 38),
                    _ => Color.FromRgb(244, 63, 94)
                },
                SeasonalGlycemicTone.High => _themeKind switch
                {
                    ResolvedThemeKind.Oled => Color.FromRgb(201, 138, 46),
                    ResolvedThemeKind.Light => Color.FromRgb(217, 119, 6),
                    _ => Color.FromRgb(245, 158, 11)
                },
                SeasonalGlycemicTone.InRange => _themeKind switch
                {
                    ResolvedThemeKind.Oled => Color.FromRgb(59, 165, 92),
                    ResolvedThemeKind.Light => Color.FromRgb(16, 145, 90),
                    _ => Color.FromRgb(52, 211, 153)
                },
                _ => _isDarkTheme
                    ? Color.FromRgb(203, 213, 225)
                    : Color.FromRgb(100, 116, 139)
            };
        }

        private FrameworkElement CreateSparklerStarElement(double radius, Color color)
        {
            double size = radius * 2.0;
            double c = radius;
            double inner = radius * 0.24;
            var geom = new StreamGeometry();
            using (var ctx = geom.Open())
            {
                ctx.BeginFigure(new Point(c, c - radius), true, true);
                ctx.LineTo(new Point(c + inner, c - inner), true, false);
                ctx.LineTo(new Point(c + radius, c), true, false);
                ctx.LineTo(new Point(c + inner, c + inner), true, false);
                ctx.LineTo(new Point(c, c + radius), true, false);
                ctx.LineTo(new Point(c - inner, c + inner), true, false);
                ctx.LineTo(new Point(c - radius, c), true, false);
                ctx.LineTo(new Point(c - inner, c - inner), true, false);
            }
            geom.Freeze();
            return new System.Windows.Shapes.Path
            {
                Width = size,
                Height = size,
                Data = geom,
                Fill = Freeze(color),
                Opacity = 0.0,
                IsHitTestVisible = false
            };
        }

        private void SpawnNewYearRocket(double w, double h)
        {
            bool leftSide = _seasonalRng.NextDouble() < 0.5;
            double x = leftSide
                ? w * (0.08 + _seasonalRng.NextDouble() * 0.16)
                : w * (0.76 + _seasonalRng.NextDouble() * 0.16);
            double startY = h * (0.84 + _seasonalRng.NextDouble() * 0.10);
            double targetY = h * (0.14 + _seasonalRng.NextDouble() * 0.20);
            Color col = ResolveNewYearBurstColor(ResolveSeasonalGlycemicTone());

            var head = new Ellipse
            {
                Width = 3.2,
                Height = 3.2,
                Fill = Freeze(Color.FromArgb(_isDarkTheme ? (byte)150 : (byte)120, col.R, col.G, col.B)),
                IsHitTestVisible = false
            };
            var tail = new System.Windows.Shapes.Line
            {
                X1 = x,
                X2 = x,
                Y1 = startY,
                Y2 = startY + 14.0,
                Stroke = Freeze(Color.FromArgb(_isDarkTheme ? (byte)95 : (byte)75, col.R, col.G, col.B)),
                StrokeThickness = 1.0,
                StrokeStartLineCap = PenLineCap.Round,
                StrokeEndLineCap = PenLineCap.Round,
                IsHitTestVisible = false
            };
            Canvas.SetLeft(head, x - 1.6);
            Canvas.SetTop(head, startY - 1.6);
            SeasonalParticleCanvas.Children.Add(tail);
            SeasonalParticleCanvas.Children.Add(head);

            _newYearRockets.Add(new NewYearRocket
            {
                Head = head,
                Tail = tail,
                X = x,
                StartY = startY,
                TargetY = targetY,
                Elapsed = 0.0,
                Duration = 0.55 + _seasonalRng.NextDouble() * 0.20,
                Color = col
            });
        }

        private void SpawnNewYearBurst(double x, double y, Color col)
        {
            double peakOpacity = _themeKind switch
            {
                ResolvedThemeKind.Oled => 0.42,
                ResolvedThemeKind.Light => 0.36,
                _ => 0.50
            };

            const int sparkCount = 10;
            for (int i = 0; i < sparkCount; i++)
            {
                double ang = (i * (Math.PI * 2.0 / sparkCount)) + (_seasonalRng.NextDouble() - 0.5) * 0.35;
                double speed = 22.0 + _seasonalRng.NextDouble() * 24.0;
                double sz = 2.0 + _seasonalRng.NextDouble() * 1.6;
                var dot = new Ellipse
                {
                    Width = sz,
                    Height = sz,
                    Fill = Freeze(col),
                    Opacity = peakOpacity,
                    IsHitTestVisible = false
                };
                Canvas.SetLeft(dot, x - sz * 0.5);
                Canvas.SetTop(dot, y - sz * 0.5);
                SeasonalParticleCanvas.Children.Add(dot);

                _newYearBurstSparks.Add(new NewYearBurstSpark
                {
                    Element = dot,
                    X = x,
                    Y = y,
                    Vx = Math.Cos(ang) * speed,
                    Vy = Math.Sin(ang) * speed,
                    Elapsed = 0.0,
                    Duration = 0.85 + _seasonalRng.NextDouble() * 0.35,
                    StartOpacity = peakOpacity,
                    IsRay = false
                });
            }

            const int rayCount = 4;
            double baseAngle = _seasonalRng.NextDouble() * Math.PI * 0.5;
            for (int i = 0; i < rayCount; i++)
            {
                double ang = baseAngle + i * (Math.PI * 0.5);
                double len = 7.0 + _seasonalRng.NextDouble() * 4.0;
                var ray = new System.Windows.Shapes.Line
                {
                    X1 = x,
                    Y1 = y,
                    X2 = x + Math.Cos(ang) * len,
                    Y2 = y + Math.Sin(ang) * len,
                    Stroke = Freeze(col),
                    StrokeThickness = 1.0,
                    StrokeStartLineCap = PenLineCap.Round,
                    StrokeEndLineCap = PenLineCap.Round,
                    Opacity = peakOpacity * 0.78,
                    IsHitTestVisible = false
                };
                SeasonalParticleCanvas.Children.Add(ray);
                _newYearBurstSparks.Add(new NewYearBurstSpark
                {
                    Element = ray,
                    X = x,
                    Y = y,
                    Vx = Math.Cos(ang) * 16.0,
                    Vy = Math.Sin(ang) * 16.0,
                    Elapsed = 0.0,
                    Duration = 0.52 + _seasonalRng.NextDouble() * 0.16,
                    StartOpacity = peakOpacity * 0.78,
                    IsRay = true
                });
            }
        }

        private void OnSeasonalAnimTick(object? sender, EventArgs e)
        {
            if (!_config.EnableSeasonalThemes || !IsVisible || _activeTabIndex != 0 || _isWizardActive)
            {
                _seasonalAnimTimer.Stop();
                ClearTransientNewYearEffects();
                return;
            }

            var now = DateTime.Now;
            if ((now - _lastSeasonalDateCheck).TotalSeconds >= 10.0)
            {
                _lastSeasonalDateCheck = now;
                var refreshed = SeasonalThemeService.GetActiveTheme(now);
                if (refreshed != _activeSeasonalTheme)
                {
                    UpdateSeasonalThemeUi();
                    return;
                }
            }

            double w = SeasonalParticleCanvas.ActualWidth;
            double h = SeasonalParticleCanvas.ActualHeight;
            if (w < 20 || h < 20 || _seasonalParticles.Count == 0)
                return;

            double dt = 0.04;
            _seasonalClockSec += dt;
            bool isRising = _activeSeasonalTheme == SeasonalThemeId.NewYear;

            for (int i = 0; i < _seasonalParticles.Count; i++)
            {
                var p = _seasonalParticles[i];
                if (isRising)
                {
                    p.Y -= p.SpeedY * dt;
                    if (p.Y < -p.Size - 4)
                    {
                        p.Y = h + p.Size + _seasonalRng.NextDouble() * 14.0;
                        p.X = _seasonalRng.NextDouble() * w;
                    }
                }
                else
                {
                    p.Y += p.SpeedY * dt;
                    if (p.Y > h + p.Size + 4)
                    {
                        p.Y = -p.Size - _seasonalRng.NextDouble() * 14.0;
                        p.X = _seasonalRng.NextDouble() * w;
                    }
                }

                double drawX = p.X + Math.Sin(_seasonalClockSec * p.DriftSpeed + p.Phase) * p.DriftAmp;
                Canvas.SetLeft(p.Element, drawX);
                Canvas.SetTop(p.Element, p.Y);
                if (p.Rotate != null)
                {
                    p.Angle = (p.Angle + p.RotSpeed * dt) % 360.0;
                    p.Rotate.Angle = p.Angle;
                }
            }

            if (!isRising)
                return;

            for (int i = 0; i < _newYearSparklers.Count; i++)
            {
                var s = _newYearSparklers[i];
                double wave = 0.5 + 0.5 * Math.Sin(_seasonalClockSec * s.Speed + s.Phase);
                double twinkle = Math.Pow(wave, 2.8);
                s.Element.Opacity = s.MaxOpacity * twinkle;
            }

            _nextRocketLaunchInSec -= dt;
            if (_nextRocketLaunchInSec <= 0.0 && _newYearRockets.Count < 2)
            {
                SpawnNewYearRocket(w, h);
                _nextRocketLaunchInSec = 3.2 + _seasonalRng.NextDouble() * 2.8;
            }

            for (int i = _newYearRockets.Count - 1; i >= 0; i--)
            {
                var r = _newYearRockets[i];
                r.Elapsed += dt;
                double t = Math.Clamp(r.Elapsed / r.Duration, 0.0, 1.0);
                double eased = 1.0 - Math.Pow(1.0 - t, 2.0);
                double y = r.StartY + (r.TargetY - r.StartY) * eased;
                Canvas.SetTop(r.Head, y - 1.6);
                r.Tail.Y1 = y;
                r.Tail.Y2 = y + 16.0 * (1.0 - t * 0.45);
                if (t >= 1.0)
                {
                    SeasonalParticleCanvas.Children.Remove(r.Head);
                    SeasonalParticleCanvas.Children.Remove(r.Tail);
                    _newYearRockets.RemoveAt(i);
                    SpawnNewYearBurst(r.X, r.TargetY, r.Color);
                }
            }

            for (int i = _newYearBurstSparks.Count - 1; i >= 0; i--)
            {
                var sp = _newYearBurstSparks[i];
                sp.Elapsed += dt;
                double t = sp.Elapsed / sp.Duration;
                if (t >= 1.0)
                {
                    SeasonalParticleCanvas.Children.Remove(sp.Element);
                    _newYearBurstSparks.RemoveAt(i);
                    continue;
                }
                double drag = Math.Max(0.0, 1.0 - t * 0.72);
                sp.X += sp.Vx * drag * dt;
                sp.Y += (sp.Vy * drag + (sp.IsRay ? 6.0 : 22.0) * t) * dt;
                if (sp.IsRay && sp.Element is System.Windows.Shapes.Line line)
                {
                    double shiftX = sp.Vx * drag * dt;
                    double shiftY = (sp.Vy * drag + 6.0 * t) * dt;
                    line.X1 += shiftX;
                    line.Y1 += shiftY;
                    line.X2 += shiftX;
                    line.Y2 += shiftY;
                }
                else
                {
                    Canvas.SetLeft(sp.Element, sp.X - sp.Element.Width * 0.5);
                    Canvas.SetTop(sp.Element, sp.Y - sp.Element.Height * 0.5);
                }
                sp.Element.Opacity = sp.StartOpacity * Math.Pow(1.0 - t, 1.55);
            }
        }

        private FrameworkElement CreateSnowflakeElement(double size, Brush strokeBrush, bool detailed)
        {
            double c = size * 0.5;
            double r = c * 0.92;
            var geom = new StreamGeometry();
            using (var ctx = geom.Open())
            {
                for (int k = 0; k < 6; k++)
                {
                    double ang = k * Math.PI / 3.0;
                    double cos = Math.Cos(ang);
                    double sin = Math.Sin(ang);
                    ctx.BeginFigure(new Point(c, c), false, false);
                    ctx.LineTo(new Point(c + cos * r, c + sin * r), true, false);

                    if (detailed)
                    {
                        double bPos = r * 0.60;
                        double bLen = r * 0.34;
                        double bx = c + cos * bPos;
                        double by = c + sin * bPos;
                        double a1 = ang + 0.72;
                        double a2 = ang - 0.72;
                        ctx.BeginFigure(new Point(bx, by), false, false);
                        ctx.LineTo(new Point(bx + Math.Cos(a1) * bLen, by + Math.Sin(a1) * bLen), true, false);
                        ctx.BeginFigure(new Point(bx, by), false, false);
                        ctx.LineTo(new Point(bx + Math.Cos(a2) * bLen, by + Math.Sin(a2) * bLen), true, false);
                    }
                    else
                    {
                        double bPos = r * 0.62;
                        double bLen = r * 0.26;
                        double bx = c + cos * bPos;
                        double by = c + sin * bPos;
                        double a1 = ang + 0.78;
                        double a2 = ang - 0.78;
                        ctx.BeginFigure(new Point(bx, by), false, false);
                        ctx.LineTo(new Point(bx + Math.Cos(a1) * bLen, by + Math.Sin(a1) * bLen), true, false);
                        ctx.BeginFigure(new Point(bx, by), false, false);
                        ctx.LineTo(new Point(bx + Math.Cos(a2) * bLen, by + Math.Sin(a2) * bLen), true, false);
                    }
                }
            }
            geom.Freeze();

            return new System.Windows.Shapes.Path
            {
                Width = size,
                Height = size,
                Data = geom,
                Stroke = strokeBrush,
                StrokeThickness = detailed ? 1.0 : 0.85,
                StrokeStartLineCap = PenLineCap.Round,
                StrokeEndLineCap = PenLineCap.Round,
                IsHitTestVisible = false
            };
        }

        private void BuildSeasonalParticles(SeasonalThemeId theme, double w, double h)
        {
            ClearTransientNewYearEffects();
            _newYearSparklers.Clear();
            _seasonalParticles.Clear();
            SeasonalParticleCanvas.Children.Clear();
            if (theme == SeasonalThemeId.None || w < 20 || h < 20) return;

            bool isNewYear = theme == SeasonalThemeId.NewYear;
            int count = isNewYear ? 16 : 22;
            for (int i = 0; i < count; i++)
            {
                double size = isNewYear
                    ? 2.2 + _seasonalRng.NextDouble() * 3.0
                    : 7.5 + _seasonalRng.NextDouble() * 6.5;
                double alpha = isNewYear
                    ? 0.13 + _seasonalRng.NextDouble() * 0.13
                    : 0.24 + _seasonalRng.NextDouble() * 0.20;
                byte a = (byte)Math.Round(Math.Clamp(alpha, 0.12, 0.45) * 255.0);

                FrameworkElement elem;
                RotateTransform? rot = null;
                double startAngle = 0.0;
                double rotSpeed = 0.0;
                if (isNewYear)
                {
                    bool isGold = (i % 3) != 0;
                    Color baseCol = _isDarkTheme
                        ? (isGold ? Color.FromArgb(a, 234, 179, 8) : Color.FromArgb(a, 226, 232, 240))
                        : (isGold ? Color.FromArgb(a, 180, 130, 10) : Color.FromArgb(a, 100, 116, 139));
                    byte strokeA = (byte)Math.Min(255, a + 20);
                    Color strokeCol = _isDarkTheme
                        ? (isGold ? Color.FromArgb(strokeA, 250, 204, 21) : Color.FromArgb(strokeA, 241, 245, 249))
                        : (isGold ? Color.FromArgb(strokeA, 161, 98, 7) : Color.FromArgb(strokeA, 100, 116, 139));
                    elem = new Ellipse
                    {
                        Width = size,
                        Height = size,
                        Fill = Freeze(baseCol),
                        Stroke = Freeze(strokeCol),
                        StrokeThickness = 0.6,
                        IsHitTestVisible = false
                    };
                }
                else
                {
                    Color snowCol = _isDarkTheme
                        ? ((i % 2 == 0) ? Color.FromArgb(a, 248, 250, 252) : Color.FromArgb(a, 203, 213, 225))
                        : ((i % 2 == 0) ? Color.FromArgb(a, 59, 130, 246) : Color.FromArgb(a, 100, 116, 139));
                    bool detailed = (i % 2) == 0;
                    elem = CreateSnowflakeElement(size, Freeze(snowCol), detailed);
                    startAngle = _seasonalRng.NextDouble() * 360.0;
                    rotSpeed = (_seasonalRng.NextDouble() < 0.5 ? -1.0 : 1.0) * (14.0 + _seasonalRng.NextDouble() * 24.0);
                    rot = new RotateTransform(startAngle);
                    elem.RenderTransformOrigin = new Point(0.5, 0.5);
                    elem.RenderTransform = rot;
                }

                double x = _seasonalRng.NextDouble() * w;
                double y = _seasonalRng.NextDouble() * h;
                Canvas.SetLeft(elem, x);
                Canvas.SetTop(elem, y);
                SeasonalParticleCanvas.Children.Add(elem);

                _seasonalParticles.Add(new SeasonalParticle
                {
                    Element = elem,
                    Rotate = rot,
                    X = x,
                    Y = y,
                    SpeedY = isNewYear ? (10.0 + _seasonalRng.NextDouble() * 14.0) : (9.0 + _seasonalRng.NextDouble() * 13.0),
                    DriftAmp = 4.0 + _seasonalRng.NextDouble() * 7.5,
                    DriftSpeed = 0.6 + _seasonalRng.NextDouble() * 0.9,
                    Phase = _seasonalRng.NextDouble() * Math.PI * 2.0,
                    Size = size,
                    Angle = startAngle,
                    RotSpeed = rotSpeed
                });
            }

            if (isNewYear)
            {
                (double Fx, double Fy, double Radius)[] sparklerAnchors =
                {
                    (0.08, 0.14, 5.2),
                    (0.15, 0.42, 4.0),
                    (0.91, 0.16, 5.0),
                    (0.84, 0.36, 4.2),
                    (0.93, 0.68, 3.8)
                };
                Color sparkColor = _isDarkTheme
                    ? Color.FromRgb(253, 224, 71)
                    : Color.FromRgb(180, 120, 10);
                double maxOp = _themeKind == ResolvedThemeKind.Light ? 0.30 : 0.38;
                for (int i = 0; i < sparklerAnchors.Length; i++)
                {
                    var anchor = sparklerAnchors[i];
                    var star = CreateSparklerStarElement(anchor.Radius, sparkColor);
                    Canvas.SetLeft(star, w * anchor.Fx - anchor.Radius);
                    Canvas.SetTop(star, h * anchor.Fy - anchor.Radius);
                    SeasonalParticleCanvas.Children.Add(star);
                    _newYearSparklers.Add(new NewYearSparkler
                    {
                        Element = star,
                        Phase = _seasonalRng.NextDouble() * Math.PI * 2.0,
                        Speed = 1.4 + _seasonalRng.NextDouble() * 1.1,
                        MaxOpacity = maxOp * (0.75 + _seasonalRng.NextDouble() * 0.25)
                    });
                }
                _nextRocketLaunchInSec = 1.6 + _seasonalRng.NextDouble() * 1.2;
            }
        }

        private void AddFourPointStar(Canvas canvas, double cx, double cy, double r, Brush fill)
        {
            double inner = r * 0.32;
            var geom = new StreamGeometry();
            using (var ctx = geom.Open())
            {
                ctx.BeginFigure(new Point(cx, cy - r), true, true);
                ctx.LineTo(new Point(cx + inner, cy - inner), true, false);
                ctx.LineTo(new Point(cx + r, cy), true, false);
                ctx.LineTo(new Point(cx + inner, cy + inner), true, false);
                ctx.LineTo(new Point(cx, cy + r), true, false);
                ctx.LineTo(new Point(cx - inner, cy + inner), true, false);
                ctx.LineTo(new Point(cx - r, cy), true, false);
                ctx.LineTo(new Point(cx - inner, cy - inner), true, false);
            }
            geom.Freeze();
            canvas.Children.Add(new System.Windows.Shapes.Path
            {
                Data = geom,
                Fill = fill,
                IsHitTestVisible = false
            });
        }

        private void RenderSeasonalCornerDecoration(SeasonalThemeId theme)
        {
            SeasonalCornerCanvas.Children.Clear();
            double w = SeasonalCornerCanvas.ActualWidth;
            if (w < 80) w = SeasonalParticleCanvas.ActualWidth;
            if (theme == SeasonalThemeId.None || w < 80) return;

            bool showLeft = _seasonalCornerShowLeft;

            if (theme == SeasonalThemeId.Christmas)
            {
                Brush pineBrush = Freeze(_isDarkTheme ? Color.FromArgb(165, 34, 94, 68) : Color.FromArgb(150, 29, 88, 63));
                Brush pineHighlight = Freeze(_isDarkTheme ? Color.FromArgb(120, 46, 125, 86) : Color.FromArgb(115, 42, 118, 82));
                Brush[] baubles =
                {
                    Freeze(Color.FromArgb(215, 201, 162, 75)),  // muted gold
                    Freeze(Color.FromArgb(210, 71, 130, 181)),  // steel blue
                    Freeze(Color.FromArgb(215, 139, 47, 75)),   // burgundy
                    Freeze(Color.FromArgb(205, 46, 111, 78))    // deep green
                };

                void DrawCornerGarland(bool isRight)
                {
                    double sx = isRight ? w : 0;
                    double dir = isRight ? -1.0 : 1.0;

                    var sprigGeom = new StreamGeometry();
                    using (var ctx = sprigGeom.Open())
                    {
                        ctx.BeginFigure(new Point(sx, 0), false, false);
                        ctx.QuadraticBezierTo(new Point(sx + dir * 24, 14), new Point(sx + dir * 56, 3), true, false);
                    }
                    sprigGeom.Freeze();
                    SeasonalCornerCanvas.Children.Add(new System.Windows.Shapes.Path
                    {
                        Data = sprigGeom,
                        Stroke = pineBrush,
                        StrokeThickness = 2.6,
                        StrokeStartLineCap = PenLineCap.Round,
                        StrokeEndLineCap = PenLineCap.Round,
                        IsHitTestVisible = false
                    });

                    // Subtle pine needles
                    for (int n = 0; n < 7; n++)
                    {
                        double t = 0.1 + n * 0.12;
                        double bx = sx + dir * (t * 54.0);
                        double by = Math.Sin(t * Math.PI) * 9.5 + 1.5;
                        double len = 5.5 + (n % 2) * 2.0;
                        SeasonalCornerCanvas.Children.Add(new Line
                        {
                            X1 = bx,
                            Y1 = by,
                            X2 = bx + dir * (n % 2 == 0 ? 4.0 : -3.5),
                            Y2 = by + len,
                            Stroke = pineHighlight,
                            StrokeThickness = 1.25,
                            StrokeStartLineCap = PenLineCap.Round,
                            StrokeEndLineCap = PenLineCap.Round,
                            IsHitTestVisible = false
                        });
                    }

                    // 2 matte baubles on each corner sprig
                    (double OffX, double OffY, double R, int ColorIdx)[] orbSpecs = isRight
                        ? new[] { (15.0, 12.0, 3.0, 0), (35.0, 10.5, 2.7, 2) }
                        : new[] { (14.0, 12.5, 2.9, 1), (34.0, 10.5, 2.6, 3) };

                    for (int o = 0; o < orbSpecs.Length; o++)
                    {
                        var spec = orbSpecs[o];
                        double cx = sx + dir * spec.OffX;
                        double cy = spec.OffY;
                        var orb = new Ellipse
                        {
                            Width = spec.R * 2,
                            Height = spec.R * 2,
                            Fill = baubles[spec.ColorIdx % baubles.Length],
                            IsHitTestVisible = false
                        };
                        Canvas.SetLeft(orb, cx - spec.R);
                        Canvas.SetTop(orb, cy - spec.R);
                        SeasonalCornerCanvas.Children.Add(orb);
                    }
                }

                DrawCornerGarland(isRight: true);
                if (showLeft)
                    DrawCornerGarland(isRight: false);
            }
            else if (theme == SeasonalThemeId.NewYear)
            {
                Brush goldLine = Freeze(_isDarkTheme ? Color.FromArgb(145, 234, 179, 8) : Color.FromArgb(150, 180, 120, 12));
                Brush goldStar = Freeze(_isDarkTheme ? Color.FromArgb(175, 250, 204, 21) : Color.FromArgb(165, 161, 98, 7));
                Brush silverStar = Freeze(_isDarkTheme ? Color.FromArgb(150, 226, 232, 240) : Color.FromArgb(140, 100, 116, 139));

                // Right corner gold line + dynamic year
                SeasonalCornerCanvas.Children.Add(new Line
                {
                    X1 = w - 64,
                    Y1 = 2,
                    X2 = w - 2,
                    Y2 = 2,
                    Stroke = goldLine,
                    StrokeThickness = 1.2,
                    IsHitTestVisible = false
                });
                SeasonalCornerCanvas.Children.Add(new Line
                {
                    X1 = w - 2,
                    Y1 = 2,
                    X2 = w - 2,
                    Y2 = 22,
                    Stroke = goldLine,
                    StrokeThickness = 1.2,
                    IsHitTestVisible = false
                });
                AddFourPointStar(SeasonalCornerCanvas, w - 58, 9, 4.2, goldStar);
                AddFourPointStar(SeasonalCornerCanvas, w - 11, 18, 3.0, silverStar);

                string yearStr = SeasonalThemeService.GetUpcomingNewYear(DateTime.Now).ToString(CultureInfo.InvariantCulture);
                var yearTb = new TextBlock
                {
                    Text = yearStr,
                    FontSize = 10.5,
                    FontWeight = FontWeights.SemiBold,
                    Foreground = goldLine,
                    IsHitTestVisible = false
                };
                Canvas.SetLeft(yearTb, w - 48);
                Canvas.SetTop(yearTb, 4);
                SeasonalCornerCanvas.Children.Add(yearTb);

                if (showLeft)
                {
                    SeasonalCornerCanvas.Children.Add(new Line
                    {
                        X1 = 2,
                        Y1 = 2,
                        X2 = 44,
                        Y2 = 2,
                        Stroke = goldLine,
                        StrokeThickness = 1.2,
                        IsHitTestVisible = false
                    });
                    SeasonalCornerCanvas.Children.Add(new Line
                    {
                        X1 = 2,
                        Y1 = 2,
                        X2 = 2,
                        Y2 = 20,
                        Stroke = goldLine,
                        StrokeThickness = 1.2,
                        IsHitTestVisible = false
                    });
                    AddFourPointStar(SeasonalCornerCanvas, 12, 10, 3.8, goldStar);
                    AddFourPointStar(SeasonalCornerCanvas, 26, 7, 2.6, silverStar);
                }
            }
        }

        private void RenderSeasonalBannerDecoration(int bannerKind)
        {
            SeasonalBannerCanvas.Children.Clear();
            AlarmBannerContentGrid.Margin = new Thickness(12, 9, 12, 9);
            if (bannerKind == 0 || !_config.EnableSeasonalThemes) return;
            var theme = _activeSeasonalTheme != SeasonalThemeId.None
                ? _activeSeasonalTheme
                : SeasonalThemeService.GetActiveTheme(DateTime.Now);
            if (theme == SeasonalThemeId.None) return;

            double w = SeasonalBannerCanvas.ActualWidth;
            double h = SeasonalBannerCanvas.ActualHeight;
            if (w < 40 || h < 18) return;

            if (theme == SeasonalThemeId.Christmas)
            {
                if (bannerKind == 1)
                {
                    // Low alarm (red): classic curved J-shaped candy cane slightly protruding past top-left corner
                    AlarmBannerContentGrid.Margin = new Thickness(28, 9, 12, 9);

                    double caneBottomY = Math.Max(22.0, h - 4.0);
                    double caneTopY = 3.0;
                    var caneGeom = new StreamGeometry();
                    using (var ctx = caneGeom.Open())
                    {
                        ctx.BeginFigure(new Point(2.5, caneBottomY), false, false);
                        ctx.LineTo(new Point(2.5, caneTopY), true, false);
                        ctx.ArcTo(new Point(17.5, caneTopY + 1.5), new Size(7.5, 8.2), 0, false, SweepDirection.Clockwise, true, false);
                        ctx.LineTo(new Point(17.5, caneTopY + 6.5), true, false);
                    }
                    caneGeom.Freeze();

                    // Soft outline/shadow for crisp separation in both Dark and Light mode
                    SeasonalBannerCanvas.Children.Add(new System.Windows.Shapes.Path
                    {
                        Data = caneGeom,
                        Stroke = Freeze(_isDarkTheme ? Color.FromArgb(165, 15, 23, 42) : Color.FromArgb(100, 136, 19, 55)),
                        StrokeThickness = 9.4,
                        StrokeStartLineCap = PenLineCap.Round,
                        StrokeEndLineCap = PenLineCap.Round,
                        StrokeLineJoin = PenLineJoin.Round,
                        IsHitTestVisible = false
                    });

                    // Repeating diagonal red-and-white candy cane stripes mapped directly onto the curved stroke
                    var stripeBrush = new LinearGradientBrush
                    {
                        MappingMode = BrushMappingMode.Absolute,
                        StartPoint = new Point(0, 0),
                        EndPoint = new Point(9.0, 9.0),
                        SpreadMethod = GradientSpreadMethod.Repeat
                    };
                    stripeBrush.GradientStops.Add(new GradientStop(Color.FromRgb(225, 29, 72), 0.00));
                    stripeBrush.GradientStops.Add(new GradientStop(Color.FromRgb(225, 29, 72), 0.45));
                    stripeBrush.GradientStops.Add(new GradientStop(Color.FromRgb(248, 250, 252), 0.46));
                    stripeBrush.GradientStops.Add(new GradientStop(Color.FromRgb(248, 250, 252), 0.99));
                    stripeBrush.Freeze();

                    SeasonalBannerCanvas.Children.Add(new System.Windows.Shapes.Path
                    {
                        Data = caneGeom,
                        Stroke = stripeBrush,
                        StrokeThickness = 7.4,
                        StrokeStartLineCap = PenLineCap.Round,
                        StrokeEndLineCap = PenLineCap.Round,
                        StrokeLineJoin = PenLineJoin.Round,
                        IsHitTestVisible = false
                    });

                    // Subtle glossy highlight running along the cane
                    var glossGeom = new StreamGeometry();
                    using (var ctx = glossGeom.Open())
                    {
                        ctx.BeginFigure(new Point(0.9, caneBottomY - 1.0), false, false);
                        ctx.LineTo(new Point(0.9, caneTopY), true, false);
                        ctx.ArcTo(new Point(15.6, caneTopY + 1.0), new Size(7.4, 8.0), 0, false, SweepDirection.Clockwise, true, false);
                    }
                    glossGeom.Freeze();
                    SeasonalBannerCanvas.Children.Add(new System.Windows.Shapes.Path
                    {
                        Data = glossGeom,
                        Stroke = Freeze(Color.FromArgb(120, 255, 255, 255)),
                        StrokeThickness = 1.6,
                        StrokeStartLineCap = PenLineCap.Round,
                        StrokeEndLineCap = PenLineCap.Round,
                        IsHitTestVisible = false
                    });
                }
                else if (bannerKind == 2)
                {
                    // High alarm (amber): tiny warm gold light string / sparkles in right corner
                    Brush wire = Freeze(_isDarkTheme ? Color.FromArgb(95, 250, 204, 21) : Color.FromArgb(110, 180, 110, 10));
                    var cordGeom = new StreamGeometry();
                    using (var ctx = cordGeom.Open())
                    {
                        ctx.BeginFigure(new Point(w - 58, 0), false, false);
                        ctx.QuadraticBezierTo(new Point(w - 30, 10), new Point(w, 2), true, false);
                    }
                    cordGeom.Freeze();
                    SeasonalBannerCanvas.Children.Add(new System.Windows.Shapes.Path
                    {
                        Data = cordGeom,
                        Stroke = wire,
                        StrokeThickness = 0.9,
                        IsHitTestVisible = false
                    });
                    (double x, double y, double r)[] bulbs = { (w - 46, 5.2, 2.0), (w - 31, 6.2, 2.2), (w - 15, 4.2, 2.0) };
                    Brush bulbGold = Freeze(_isDarkTheme ? Color.FromArgb(190, 253, 224, 71) : Color.FromArgb(180, 217, 119, 6));
                    for (int i = 0; i < bulbs.Length; i++)
                    {
                        var bulb = new Ellipse { Width = bulbs[i].r * 2, Height = bulbs[i].r * 2, Fill = bulbGold, IsHitTestVisible = false };
                        Canvas.SetLeft(bulb, bulbs[i].x - bulbs[i].r);
                        Canvas.SetTop(bulb, bulbs[i].y - bulbs[i].r);
                        SeasonalBannerCanvas.Children.Add(bulb);
                    }
                    AddFourPointStar(SeasonalBannerCanvas, w - 10, h - 9, 3.0, bulbGold);
                }
                else if (bannerKind == 3)
                {
                    // Predictive banner (blue): delicate icicles along top edge + small crystalline snowflake
                    Brush icicleFill = Freeze(_isDarkTheme ? Color.FromArgb(95, 186, 230, 253) : Color.FromArgb(110, 96, 165, 250));
                    double[] xs = { 24, 48, 86, 128, Math.Max(155, w - 64) };
                    double[] hs = { 6.5, 4.5, 7.5, 5.0, 6.5 };
                    for (int i = 0; i < xs.Length; i++)
                    {
                        if (xs[i] + 8 >= w) continue;
                        var tri = new StreamGeometry();
                        using (var ctx = tri.Open())
                        {
                            ctx.BeginFigure(new Point(xs[i], 0), true, true);
                            ctx.LineTo(new Point(xs[i] + 7, 0), true, false);
                            ctx.LineTo(new Point(xs[i] + 3.5, hs[i]), true, false);
                        }
                        tri.Freeze();
                        SeasonalBannerCanvas.Children.Add(new System.Windows.Shapes.Path
                        {
                            Data = tri,
                            Fill = icicleFill,
                            IsHitTestVisible = false
                        });
                    }

                    // Small 6-arm crystalline snowflake in top-right corner
                    double cx = w - 12;
                    double cy = 11;
                    double arm = 5.5;
                    Brush flakeStroke = Freeze(_isDarkTheme ? Color.FromArgb(135, 224, 242, 254) : Color.FromArgb(135, 59, 130, 246));
                    for (int k = 0; k < 3; k++)
                    {
                        double rad = k * Math.PI / 3.0;
                        double dx = Math.Cos(rad) * arm;
                        double dy = Math.Sin(rad) * arm;
                        SeasonalBannerCanvas.Children.Add(new Line
                        {
                            X1 = cx - dx,
                            Y1 = cy - dy,
                            X2 = cx + dx,
                            Y2 = cy + dy,
                            Stroke = flakeStroke,
                            StrokeThickness = 1.0,
                            StrokeStartLineCap = PenLineCap.Round,
                            StrokeEndLineCap = PenLineCap.Round,
                            IsHitTestVisible = false
                        });
                    }
                }
            }
            else if (theme == SeasonalThemeId.NewYear)
            {
                Brush gold = Freeze(_isDarkTheme ? Color.FromArgb(180, 250, 204, 21) : Color.FromArgb(165, 180, 120, 10));
                Brush silver = Freeze(_isDarkTheme ? Color.FromArgb(155, 226, 232, 240) : Color.FromArgb(145, 100, 116, 139));
                if (bannerKind == 1)
                {
                    // Subtle shimmering gold/rose accent stripe on left edge
                    var leftBar = new Rectangle
                    {
                        Width = 4.0,
                        Height = h,
                        Fill = Freeze(Color.FromArgb(170, 234, 179, 8)),
                        IsHitTestVisible = false
                    };
                    Canvas.SetLeft(leftBar, 0);
                    Canvas.SetTop(leftBar, 0);
                    SeasonalBannerCanvas.Children.Add(leftBar);
                    for (double sy = 6; sy < h - 4; sy += 11)
                    {
                        var glint = new Ellipse { Width = 2.6, Height = 2.6, Fill = Freeze(Color.FromArgb(200, 254, 240, 138)), IsHitTestVisible = false };
                        Canvas.SetLeft(glint, 0.7);
                        Canvas.SetTop(glint, sy);
                        SeasonalBannerCanvas.Children.Add(glint);
                    }
                }
                else if (bannerKind == 2)
                {
                    // Golden confetti / sparkle cluster in corner
                    AddFourPointStar(SeasonalBannerCanvas, w - 14, 11, 4.4, gold);
                    AddFourPointStar(SeasonalBannerCanvas, w - 27, 17, 2.6, silver);
                    var c1 = new Ellipse { Width = 3.2, Height = 3.2, Fill = gold, IsHitTestVisible = false };
                    Canvas.SetLeft(c1, w - 38);
                    Canvas.SetTop(c1, 7);
                    SeasonalBannerCanvas.Children.Add(c1);
                }
                else if (bannerKind == 3)
                {
                    // Blue-silver stars for predictive banner
                    Brush iceStar = Freeze(_isDarkTheme ? Color.FromArgb(175, 186, 230, 253) : Color.FromArgb(160, 59, 130, 246));
                    AddFourPointStar(SeasonalBannerCanvas, w - 13, 10, 4.2, iceStar);
                    AddFourPointStar(SeasonalBannerCanvas, w - 26, 16, 2.8, silver);
                    AddFourPointStar(SeasonalBannerCanvas, w - 36, 7, 2.1, iceStar);
                }
            }
        }

        private void OnDiscardClick(object sender, RoutedEventArgs e)
        {
            DiscardUnsavedSettings(onlyIfDirty: false);
        }

        private void OnSaveClick(object sender, RoutedEventArgs e)
        {
            if (!ComputeSettingsDirty())
                return;

            bool useMmol = UnitCombo.SelectedIndex == 0;
            _config.Unit = useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl;

            if (TryParseFlexibleDouble(TargetLowBox.Text, out double tLow))
            {
                int tLowMg = useMmol ? (int)Math.Round(tLow * 18.0182) : (int)Math.Round(tLow);
                _config.TargetLowMgDl = ClampThresholdLowMg(tLowMg);
            }
            if (TryParseFlexibleDouble(TargetHighBox.Text, out double tHigh))
            {
                int tHighMg = useMmol ? (int)Math.Round(tHigh * 18.0182) : (int)Math.Round(tHigh);
                _config.TargetHighMgDl = ClampThresholdHighMg(tHighMg, _config.TargetLowMgDl);
            }

            if (TryParseFlexibleDouble(LowAlarmBox.Text, out double lowVal))
            {
                int lowMg = useMmol ? (int)Math.Round(lowVal * 18.0182) : (int)Math.Round(lowVal);
                _config.LowThresholdMgDl = ClampThresholdLowMg(lowMg);
            }
            if (TryParseFlexibleDouble(HighAlarmBox.Text, out double highVal))
            {
                int highMg = useMmol ? (int)Math.Round(highVal * 18.0182) : (int)Math.Round(highVal);
                _config.HighThresholdMgDl = ClampThresholdHighMg(highMg, _config.LowThresholdMgDl);
            }

            int clampedPollMin = Math.Clamp((int)Math.Round(_config.PollIntervalSeconds / 60.0), 1, 5);
            if (TryParseFlexibleInt(PollMinBox.Text, out int pollMin))
            {
                clampedPollMin = Math.Clamp(pollMin, 1, 5);
                _config.PollIntervalSeconds = clampedPollMin * 60;
            }
            if (TryParseFlexibleInt(SnoozeMinutesBox.Text, out int snoozeMin))
                _config.SnoozeMinutes = Math.Clamp(snoozeMin, 1, 240);
            _config.PredictiveThresholdSource = PredictiveThresholdSourceCombo.SelectedIndex == 1
                ? PredictiveThresholdSource.TargetRange
                : PredictiveThresholdSource.AlarmThresholds;
            _config.PredictiveLeadMinutes = LeadIndexToMinutes(PredictiveLeadCombo.SelectedIndex);
            int minStaleForSave = _config.HasDexcomAccounts() ? Math.Max(clampedPollMin + 1, 11) : clampedPollMin + 1;
            if (TryParseFlexibleInt(StaleMinutesBox.Text, out int staleMin))
                _config.StaleMinutes = Math.Clamp(staleMin, minStaleForSave, 180);
            else
                _config.StaleMinutes = Math.Clamp(_config.StaleMinutes, minStaleForSave, 180);
            if (TryParseFlexibleInt(ChartHoursBox.Text, out int chartHrs))
                _config.ChartHours = Math.Clamp(chartHrs, 1, 24);
            if (TryParseFlexibleInt(OffsetBox.Text, out int offset))
                _config.LeftOffsetPx = Math.Clamp(offset, 0, 7680);
            if (TryParseFlexibleInt(RightOffsetBox.Text, out int rightOffset))
                _config.RightOffsetPx = Math.Clamp(rightOffset, 0, 7680);

            _config.EnableStaleGrayout = EnableStaleGrayCheck.IsChecked == true;
            _config.AgeFormat = AgeFormatCombo.SelectedIndex == 1 ? AgeDisplayMode.Seconds : AgeDisplayMode.Minutes;
            _config.TrendArrowMode = TrendArrowModeCombo.SelectedIndex == 1 ? TrendArrowMode.Extended : TrendArrowMode.Official;
            _config.WidgetSize = WidgetSizeCombo.SelectedIndex == 1 ? WidgetSizeMode.Compact : WidgetSizeMode.Standard;
            _config.WidgetBorderWidth = WidgetBorderWidthCombo.SelectedIndex == 1 ? WidgetBorderWidthMode.Standard : WidgetBorderWidthMode.Thin;
            _config.WidgetFrameMode = WidgetFrameModeCombo.SelectedIndex == 1 ? WidgetFrameMode.Frameless : WidgetFrameMode.Classic;
            _config.FramelessAlarmStyle = FramelessAlarmStyleCombo.SelectedIndex == 1 ? FramelessAlarmStyle.ElementsOnly : FramelessAlarmStyle.BorderAndTint;
            _config.WidgetMainFontSize = (WidgetMainFontSize)Math.Clamp(WidgetMainFontSizeCombo.SelectedIndex, 0, 4);
            _config.WidgetSecondaryFontSize = (WidgetSecondaryFontSize)Math.Clamp(WidgetSecondaryFontSizeCombo.SelectedIndex, 0, 4);

            _config.Placement = PlacementCombo.SelectedIndex switch
            {
                0 => PlacementMode.Both,
                1 => PlacementMode.TaskbarLeftOnly,
                _ => PlacementMode.TrayOnly
            };
            ResolveSettingsMonitorSelection(
                GetSelectedMonitorChoice(MonitorCombo),
                out string savedPrefId,
                out string savedPrefLabel,
                out bool savedTempFallback);
            _config.PreferredDisplayId = savedPrefId;
            _config.PreferredDisplayLabel = savedPrefLabel;
            _config.TemporaryFallbackToPrimary = savedTempFallback;
            _config.TaskbarAlignment = TaskbarAlignmentCombo.SelectedIndex == 1
                ? TaskbarAlignment.Right
                : TaskbarAlignment.Left;
            _config.Theme = ThemeCombo.SelectedIndex switch
            {
                0 => TaskbarThemeMode.Auto,
                1 => TaskbarThemeMode.Dark,
                3 => TaskbarThemeMode.Oled,
                _ => TaskbarThemeMode.Light
            };
            _config.FontSize = FontSizeCombo.SelectedIndex switch
            {
                1 => AppFontSize.Larger,
                2 => AppFontSize.Largest,
                _ => AppFontSize.Minimalist
            };
            _config.SensorDurationDays = SensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
            _config.Language = L.GetSelectedLanguage(LanguageCombo);
            L.SetLanguage(_config.Language);

            _config.EnableAlarms = BlinkAlarmCheck.IsChecked == true;
            _config.CriticalLowRealert = CriticalLowRealertCheck.IsChecked == true;
            _config.EnableVisualAlarm = VisualAlarmCheck.IsChecked == true;
            _config.BlinkOnAlarm = _config.EnableAlarms && _config.EnableVisualAlarm;
            _config.AlarmVisualMode = AlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;
            _config.EnableAdvancedAlerts = AdvancedAlertsCheck.IsChecked == true;
            _config.AdvancedAlertMode = AdvModeSoundOnlyRadio.IsChecked == true
                ? AdvancedAlertMode.SoundOnly
                : AdvancedAlertMode.SoundAndToast;
            _config.ShowNameInToast = ShowNameInToastCheck.IsChecked == true;
            _config.LowAlarmSound = GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.Low, _config.LowAlarmSound);
            _config.HighAlarmSound = GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.High, _config.HighAlarmSound);
            _config.PredictiveAlarmSound = GetSoundKeyFromDict(_settingsSoundKeys, AlertSoundChannel.Predictive, _config.PredictiveAlarmSound);
            _config.LowAlarmRepeatMinutes = LowRepeatIndexToMinutes(LowRepeatCombo.SelectedIndex);
            _config.HighAlarmRepeatMinutes = HighRepeatIndexToMinutes(HighRepeatCombo.SelectedIndex);
            bool soundCopyOk = CommitPendingCustomSounds(_settingsPendingCustomPaths, _settingsSoundKeys);
            _settingsPendingCustomPaths.Clear();
            _settingsPendingCustomNames.Clear();
            _settingsPendingCustomDurations.Clear();
            _settingsFallbackWarnings.Clear();
            CustomSoundCopyErrorText.Text = L.T("CustomSoundCopyError");
            CustomSoundCopyErrorText.Visibility = soundCopyOk ? Visibility.Collapsed : Visibility.Visible;
            _config.EnablePredictiveAlarms = PredictiveAlarmsCheck.IsChecked == true;
            _config.ShowOverFullscreenOnAlarm = ShowOverFullscreenOnAlarmCheck.IsChecked == true;
            _config.KeepBorderOnTimedSnooze = KeepBorderOnTimedSnoozeCheck.IsChecked == true;
            _config.ShowPatientNameInHeader = ShowNameHeaderCheck.IsChecked == true;
            if (_draftProfiles.Count > 0)
            {
                _config.Profiles = _draftProfiles.Select(p =>
                {
                    var copy = p.Clone();
                    copy.CustomName = (copy.CustomName ?? string.Empty).Trim();
                    return copy;
                }).ToList();
            }
            _config.ShowProfileNameInWidget = _config.Profiles.Any(p => p.ResolveShowNameInWidget(_config.Profiles.Count));
            _config.ShowUnitInTaskbar = ShowUnitCheck.IsChecked == true;
            _config.ShowDeltaInTaskbar = ShowDeltaCheck.IsChecked == true;
            _config.ShowAgeInTaskbar = ShowAgeCheck.IsChecked == true;
            _config.StartWithWindows = AutoStartCheck.IsChecked == true;
            _config.IncludeBetaUpdates = IncludeBetaUpdatesCheck.IsChecked == true;
            _config.NotifyOnUpdateToast = NotifyOnUpdateToastCheck.IsChecked == true;
            _config.ShowWhatsNewAfterUpdate = ShowWhatsNewCheck.IsChecked == true;
            _config.CloseWindowOnlyWithX = CloseWindowOnlyWithXCheck.IsChecked == true;
            _config.EnableSeasonalThemes = EnableSeasonalThemesCheck.IsChecked == true;
            _config.OledPixelShift = OledPixelShiftCheck.IsChecked == true;
            SyncWindowTopmost();
            _config.ExpandConnectionSection = ConnectionExpander.IsExpanded;
            _config.ExpandWidgetSection = WidgetPropsExpander.IsExpanded;
            _config.ExpandTargetChartSection = TargetsChartExpander.IsExpanded;
            _config.ExpandAlarmsSection = AlarmsExpander.IsExpanded;
            _config.ExpandPredictiveAlarmsSection = PredictiveAlarmsExpander.IsExpanded;
            _config.ExpandAlarmPresentationSection = AlarmPresentationExpander.IsExpanded;
            _config.ExpandGeneralSection = GeneralExpander.IsExpanded;
            _config.ExpandAboutCommunitySection = AboutCommunityExpander.IsExpanded;
            _config.ExpandAboutHelpSection = AboutHelpExpander.IsExpanded;
            _config.ExpandAboutContactSection = AboutContactExpander.IsExpanded;
            _config.ExpandAboutLinksSection = AboutLinksExpander.IsExpanded;

            if (_config.HasAnyCredentials())
            {
                if (!_config.HasCompletedOnboarding)
                {
                    _config.LastSeenWhatsNewVersion = CurrentBaseVersionString;
                    _config.LastSeenChangelogVersion = AppVersionLabel;
                }
                _config.HasCompletedOnboarding = true;
            }

            Win32TaskbarHelper.SetAutoStart(_config.StartWithWindows);
            _hasSuspendedDraftPreview = false;
            _config.Save();
            _savedSnapshot.CopyFrom(_config);
            LoadFromConfig();
            ApplyTheme(ResolveThemeKind());
            RefreshTranslations();
            UpdateSeasonalThemeUi();

            ConnectionActionNotice.Visibility = Visibility.Collapsed;
            _showingSavedFeedback = true;
            UpdateSaveButtonText();
            UpdateSaveButtonDirtyState();
            _saveFeedbackTimer.Stop();
            _saveFeedbackTimer.Start();
            ConfigSaved?.Invoke(!_isAccountConnected);
        }

        private void OpenUrlSafely(string url)
        {
            if (!UpdateCheckerService.IsAllowedGitHubUrl(url)) return;
            _resumeLastViewOnNextOpen = true;
            try
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            }
            catch
            {
                // Ignore if system browser cannot be launched
            }
        }

        private void OnOpenContactMailClick(object sender, RoutedEventArgs e)
        {
            _resumeLastViewOnNextOpen = true;
            try
            {
                string mailtoUri = $"mailto:{ContactEmailAddress}?subject={Uri.EscapeDataString("Podnět k aplikaci LibreBar11")}";
                Process.Start(new ProcessStartInfo(mailtoUri) { UseShellExecute = true });
            }
            catch
            {
                // Ignore if no default e-mail client is registered
            }
        }

        private void OnOpenCommunityClick(object sender, RoutedEventArgs e)
        {
            if (!string.Equals(CommunityFacebookUrl, "https://www.facebook.com/groups/librebar11", StringComparison.Ordinal))
                return;
            _resumeLastViewOnNextOpen = true;
            try
            {
                Process.Start(new ProcessStartInfo(CommunityFacebookUrl) { UseShellExecute = true });
            }
            catch
            {
                // Ignore if system browser cannot be launched
            }
        }

        public void LaunchUpdateUrl(string url) => OpenUrlSafely(url);

        public void SetUpdateCheckBusy(bool busy)
        {
            _isCheckingUpdates = busy;
            RenderUpdateStatus();
        }

        public void SetUpdateDownloadProgress(int percent)
        {
            _isDownloadingUpdate = true;
            int clamped = Math.Clamp(percent, 0, 100);
            _updateInstallStatusMessage = L.F("UpdateStatusDownloading", clamped);
            _updateInstallStatusErrorKey = string.Empty;
            _updateInstallStatusIsError = false;
            _updateProgressVisible = true;
            _updateProgressIndeterminate = false;
            _updateProgressPercent = clamped;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateVerifyingStatus()
        {
            _isDownloadingUpdate = true;
            _updateInstallStatusMessage = L.T("UpdateStatusVerifying");
            _updateInstallStatusErrorKey = string.Empty;
            _updateInstallStatusIsError = false;
            _updateProgressVisible = true;
            _updateProgressIndeterminate = true;
            _updateProgressPercent = 100;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateRestartingStatus()
        {
            _isDownloadingUpdate = true;
            _updateInstallStatusMessage = L.T("UpdateStatusRestarting");
            _updateInstallStatusErrorKey = string.Empty;
            _updateInstallStatusIsError = false;
            _updateProgressVisible = true;
            _updateProgressIndeterminate = false;
            _updateProgressPercent = 100;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateInstallError()
        {
            _isDownloadingUpdate = false;
            _updateInstallStatusErrorKey = "UpdateInstallError";
            _updateInstallStatusMessage = L.T(_updateInstallStatusErrorKey);
            _updateInstallStatusIsError = true;
            _updateProgressVisible = false;
            _updateProgressIndeterminate = false;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateDigestError()
        {
            _isDownloadingUpdate = false;
            _updateInstallStatusErrorKey = "UpdateDigestMissingError";
            _updateInstallStatusMessage = L.T(_updateInstallStatusErrorKey);
            _updateInstallStatusIsError = true;
            _updateProgressVisible = false;
            _updateProgressIndeterminate = false;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateSignatureError()
        {
            _isDownloadingUpdate = false;
            _updateInstallStatusErrorKey = "UpdateSignatureInvalidError";
            _updateInstallStatusMessage = L.T(_updateInstallStatusErrorKey);
            _updateInstallStatusIsError = true;
            _updateProgressVisible = false;
            _updateProgressIndeterminate = false;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void SetUpdateRollbackError()
        {
            _isDownloadingUpdate = false;
            _updateInstallStatusErrorKey = "UpdateRollbackError";
            _updateInstallStatusMessage = L.T(_updateInstallStatusErrorKey);
            _updateInstallStatusIsError = true;
            _updateProgressVisible = false;
            _updateProgressIndeterminate = false;
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        public void ApplyUpdateNotification(UpdateCheckResult? result, bool showDataPanel, bool showStatusLine)
        {
            _isCheckingUpdates = false;
            if (!_isDownloadingUpdate)
            {
                _updateInstallStatusMessage = string.Empty;
                _updateInstallStatusErrorKey = string.Empty;
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            if (result != null && result.Status == UpdateCheckStatus.UpdateAvailable)
            {
                string prevTag = _pendingUpdateDownload?.LatestTag ?? string.Empty;
                bool isNewTag = !string.Equals(prevTag, result.LatestTag ?? string.Empty, StringComparison.OrdinalIgnoreCase);
                _pendingUpdateDownload = result;
                if (showDataPanel && isNewTag)
                {
                    _snoozedUpdateBannerForCurrentOpen = false;
                    _preferAuthorMessageAfterUpdateLater = false;
                }
                if (showDataPanel && _isAuthorMessageVisible && !_config.IsAuthorMessageDismissed(ActiveAuthorMessageId))
                {
                    _deferUpdateBannerUntilNextOpen = true;
                }
                _isUpdateBannerPending = showDataPanel || _isUpdateBannerPending;
                if (showStatusLine)
                {
                    _lastManualCheckResult = result;
                }
                else if (_lastManualCheckResult?.Status != UpdateCheckStatus.UpdateAvailable)
                {
                    _lastManualCheckResult = null;
                }
            }
            else
            {
                _pendingUpdateDownload = null;
                _isUpdateBannerPending = false;
                _snoozedUpdateBannerForCurrentOpen = false;
                _preferAuthorMessageAfterUpdateLater = false;
                _deferUpdateBannerUntilNextOpen = false;
                _lastManualCheckResult = showStatusLine ? result : null;
            }

            RenderUpdatePanelTexts();
            RenderUpdateStatus();
            SyncDataOverlayVisibility();
        }

        private void RenderUpdatePanelTexts()
        {
            bool actionsEnabled = !_isDownloadingUpdate && !_isCheckingUpdates;
            UpdatePanelDownloadBtn.Content = L.T("UpdateBtnInstall");
            UpdatePanelDownloadBtn.IsEnabled = actionsEnabled;
            UpdatePanelLaterBtn.Content = L.T("UpdateBtnLater");
            UpdatePanelLaterBtn.IsEnabled = actionsEnabled;
            UpdatePanelSkipBtn.Content = L.T("UpdateBtnSkipVersion");
            UpdatePanelSkipBtn.IsEnabled = actionsEnabled;
            UpdatePanelSkippedHintText.Text = L.T("UpdateSkippedLaterHint");

            if (!string.IsNullOrWhiteSpace(_updateInstallStatusMessage))
            {
                UpdatePanelInstallStatusText.Text = _updateInstallStatusMessage;
                UpdatePanelInstallStatusText.Foreground = _updateInstallStatusIsError
                    ? ActiveRoseBrush
                    : (Brush)Resources["TextSecondaryBrush"];
                UpdatePanelInstallStatusText.Visibility = Visibility.Visible;
            }
            else
            {
                UpdatePanelInstallStatusText.Text = string.Empty;
                UpdatePanelInstallStatusText.Visibility = Visibility.Collapsed;
            }

            UpdatePanelProgressBar.Visibility = _updateProgressVisible ? Visibility.Visible : Visibility.Collapsed;
            UpdatePanelProgressBar.IsIndeterminate = _updateProgressIndeterminate;
            if (!_updateProgressIndeterminate)
                UpdatePanelProgressBar.Value = _updateProgressPercent;

            bool hideSkippedHint = _isDownloadingUpdate ||
                                   _updateProgressVisible ||
                                   UpdatePanelProgressBar.Visibility == Visibility.Visible ||
                                   UpdatePanelInstallStatusText.Visibility == Visibility.Visible;
            UpdatePanelSkippedHintText.Visibility = hideSkippedHint
                ? Visibility.Collapsed
                : Visibility.Visible;

            if (_pendingUpdateDownload == null)
            {
                UpdatePanelTitleText.Text = string.Empty;
                UpdatePanelSubText.Text = string.Empty;
                UpdatePanelGitHubLinkBtn.Visibility = Visibility.Collapsed;
                return;
            }

            string verDisplay = !string.IsNullOrWhiteSpace(_pendingUpdateDownload.LatestVersionDisplay)
                ? _pendingUpdateDownload.LatestVersionDisplay
                : UpdateCheckerService.CleanVersionDisplay(_pendingUpdateDownload.LatestTag ?? AppVersionLabel);
            UpdatePanelTitleText.Text = L.F("UpdatePanelHeadline", verDisplay);
            UpdatePanelSubText.Text = L.T("UpdatePanelChangesIntro");
            UpdatePanelGitHubLinkBtn.Content = L.T("UpdatePanelViewChangesLink");
            UpdatePanelGitHubLinkBtn.Visibility = UpdateCheckerService.IsAllowedGitHubUrl(_pendingUpdateDownload.ReleaseUrl)
                ? Visibility.Visible
                : Visibility.Collapsed;
        }

        private void OnUpdatePanelGitHubLinkClick(object sender, RoutedEventArgs e)
        {
            if (_pendingUpdateDownload != null && UpdateCheckerService.IsAllowedGitHubUrl(_pendingUpdateDownload.ReleaseUrl))
                OpenUrlSafely(_pendingUpdateDownload.ReleaseUrl!);
        }

        private void RenderUpdateStatus()
        {
            CheckUpdatesBtn.IsEnabled = !_isCheckingUpdates && !_isDownloadingUpdate;
            CheckUpdatesBtn.Content = _isCheckingUpdates ? L.T("BtnCheckingUpdates") : L.T("BtnCheckUpdates");

            AboutDownloadUpdateBtn.Content = L.T("BtnDownloadNewVersion");
            AboutDownloadUpdateBtn.IsEnabled = !_isDownloadingUpdate && !_isCheckingUpdates;
            AboutDownloadUpdateBtn.Visibility = Visibility.Collapsed;

            AboutUpdateBetaHintText.Text = string.Empty;
            AboutUpdateBetaHintText.Visibility = Visibility.Collapsed;

            AboutUpdateProgressBar.Visibility = _updateProgressVisible ? Visibility.Visible : Visibility.Collapsed;
            AboutUpdateProgressBar.IsIndeterminate = _updateProgressIndeterminate;
            if (!_updateProgressIndeterminate)
                AboutUpdateProgressBar.Value = _updateProgressPercent;

            if (_lastManualCheckResult == null)
            {
                if (!string.IsNullOrWhiteSpace(_updateInstallStatusMessage) && (_isDownloadingUpdate || _updateInstallStatusIsError))
                {
                    AboutUpdateStatusRow.Visibility = Visibility.Visible;
                    AboutUpdateStatusText.Text = _updateInstallStatusMessage;
                    AboutUpdateStatusText.Foreground = _updateInstallStatusIsError
                        ? ActiveRoseBrush
                        : (Brush)Resources["TextSecondaryBrush"];
                }
                else
                {
                    AboutUpdateStatusRow.Visibility = Visibility.Collapsed;
                    AboutUpdateStatusText.Text = string.Empty;
                    AboutUpdateStatusText.Foreground = (Brush)Resources["TextSecondaryBrush"];
                }
                return;
            }

            AboutUpdateStatusRow.Visibility = Visibility.Visible;
            switch (_lastManualCheckResult.Status)
            {
                case UpdateCheckStatus.UpdateAvailable:
                {
                    if (!string.IsNullOrWhiteSpace(_updateInstallStatusMessage))
                    {
                        AboutUpdateStatusText.Text = _updateInstallStatusMessage;
                        AboutUpdateStatusText.Foreground = _updateInstallStatusIsError
                            ? ActiveRoseBrush
                            : (Brush)Resources["TextSecondaryBrush"];
                    }
                    else
                    {
                        string tag = _lastManualCheckResult.LatestTag ?? AppVersionLabel;
                        AboutUpdateStatusText.Text = L.F("UpdateAvailable", tag);
                        AboutUpdateStatusText.Foreground = ActiveGreenBrush;
                    }
                    AboutDownloadUpdateBtn.Visibility = Visibility.Visible;
                    break;
                }
                case UpdateCheckStatus.UpToDate:
                    if (!string.IsNullOrWhiteSpace(_lastManualCheckResult.NewerPrereleaseTag))
                    {
                        AboutUpdateStatusText.Text = L.F("UpdateUpToDateMainOnly", AppVersionLabel);
                        AboutUpdateStatusText.Foreground = ActiveGreenBrush;
                        AboutUpdateBetaHintText.Text = L.F("UpdateBetaAvailableHint", _lastManualCheckResult.NewerPrereleaseTag);
                        AboutUpdateBetaHintText.Visibility = Visibility.Visible;
                    }
                    else
                    {
                        AboutUpdateStatusText.Text = L.F("UpdateUpToDate", AppVersionLabel);
                        AboutUpdateStatusText.Foreground = ActiveGreenBrush;
                    }
                    break;
                case UpdateCheckStatus.RepoPrivateOrNoReleases:
                    AboutUpdateStatusText.Text = L.T("UpdateRepoPrivate");
                    AboutUpdateStatusText.Foreground = (Brush)Resources["TextSecondaryBrush"];
                    break;
                default:
                    AboutUpdateStatusText.Text = L.F("UpdateCheckError", _lastManualCheckResult.ErrorDetail ?? "Error");
                    AboutUpdateStatusText.Foreground = ActiveRoseBrush;
                    break;
            }
        }

        private void OnHeaderDrag(object sender, MouseButtonEventArgs e)
        {
            if (e.LeftButton == MouseButtonState.Pressed)
                DragMove();
        }

        private void OnTabDataClick(object sender, RoutedEventArgs e) => ShowDataTab();
        private void OnTabSettingsClick(object sender, RoutedEventArgs e) => ShowSettingsTab();
        private void OnTabAboutClick(object sender, RoutedEventArgs e) => ShowAboutTab();

        private void OnOpenChangelogClick(object sender, RoutedEventArgs e) => OpenUrlSafely(ChangelogUrl);
        private void OnOpenWebsiteClick(object sender, RoutedEventArgs e) => OpenUrlSafely(WebsiteUrl);
        private void OnOpenSupportClick(object sender, RoutedEventArgs e) => OpenUrlSafely(ReleasesUrl);

        private void OnCheckUpdatesClick(object sender, RoutedEventArgs e)
        {
            if (_isCheckingUpdates || _isDownloadingUpdate) return;
            CheckUpdatesRequested?.Invoke();
        }

        private void OnDownloadUpdateClick(object sender, RoutedEventArgs e)
        {
            if (_isDownloadingUpdate || _isCheckingUpdates) return;
            DownloadUpdateRequested?.Invoke();
        }

        private void OnSnoozeUpdateBannerClick(object sender, RoutedEventArgs e)
        {
            if (_isDownloadingUpdate || _isCheckingUpdates) return;
            _snoozedUpdateBannerForCurrentOpen = true;
            _preferAuthorMessageAfterUpdateLater = true;
            SyncDataOverlayVisibility();
        }

        private void OnSkipUpdateVersionClick(object sender, RoutedEventArgs e)
        {
            if (_isDownloadingUpdate || _isCheckingUpdates || _pendingUpdateDownload == null) return;
            string ver = !string.IsNullOrWhiteSpace(_pendingUpdateDownload.LatestTag)
                ? _pendingUpdateDownload.LatestTag.Trim()
                : (_pendingUpdateDownload.LatestVersionDisplay ?? string.Empty).Trim();
            if (!string.IsNullOrEmpty(ver))
            {
                UpdateSavedSkippedUpdateVersion(ver);
                try
                {
                    var diskCfg = AppConfig.Load();
                    diskCfg.SkippedUpdateVersion = ver;
                    diskCfg.Save();
                }
                catch
                {
                    // Ignore transient disk write failures
                }
            }
            _isUpdateBannerPending = false;
            _snoozedUpdateBannerForCurrentOpen = false;
            SyncDataOverlayVisibility();
            DataStatusFooter.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
            DataStatusFooter.Text = L.T("UpdateSkippedLaterHint");
        }

        private static void SafeCopyToClipboard(string text)
        {
            if (string.IsNullOrEmpty(text)) return;
            try
            {
                Clipboard.SetText(text);
            }
            catch
            {
                try
                {
                    Clipboard.SetDataObject(text, true);
                }
                catch
                {
                    // Ignore clipboard lock errors from another process
                }
            }
        }

        private void ResetCopyButtonLabels()
        {
            AboutContactCopyBtn.Content = L.T("AboutContactCopyBtn");
            SupportCopyRow1Btn.Content = L.T("SupportCopyBtn");
            SupportCopyRow2Btn.Content = L.T("SupportCopyBtn");
        }

        private void ClearCopyFeedback()
        {
            _copyFeedbackTimer.Stop();
            _copyFeedbackBtn = null;
            ResetCopyButtonLabels();
        }

        private void ShowCopyFeedback(Button btn)
        {
            _copyFeedbackTimer.Stop();
            ResetCopyButtonLabels();
            _copyFeedbackBtn = btn;
            btn.Content = L.T("SupportCopied");
            _copyFeedbackTimer.Start();
        }

        private void OnCopyContactEmailClick(object sender, RoutedEventArgs e)
        {
            SafeCopyToClipboard(ContactEmailAddress);
            ShowCopyFeedback(AboutContactCopyBtn);
        }

        private void OnRevealSupportClick(object sender, RoutedEventArgs e)
        {
            _supportRevealed = true;
            RenderSupportSection();
        }

        private void OnSelectSupportCzkClick(object sender, RoutedEventArgs e)
        {
            _selectedSupportMethod = "czk";
            ClearCopyFeedback();
            RenderSupportSection();
        }

        private void OnSelectSupportEurClick(object sender, RoutedEventArgs e)
        {
            _selectedSupportMethod = "eur";
            ClearCopyFeedback();
            RenderSupportSection();
        }

        private void OnSelectSupportRevolutClick(object sender, RoutedEventArgs e)
        {
            _selectedSupportMethod = "revolut";
            ClearCopyFeedback();
            RenderSupportSection();
        }

        private void OnCopySupportRow1Click(object sender, RoutedEventArgs e)
        {
            string? val = _selectedSupportMethod switch
            {
                "czk" => SupportCzkAccount,
                "eur" => SupportEurAccount,
                "revolut" => SupportRevolutUrl,
                _ => null
            };
            if (!string.IsNullOrEmpty(val))
            {
                SafeCopyToClipboard(val);
                ShowCopyFeedback(SupportCopyRow1Btn);
            }
        }

        private void OnCopySupportRow2Click(object sender, RoutedEventArgs e)
        {
            string? val = _selectedSupportMethod switch
            {
                "czk" => SupportCzkIbanCopy,
                "eur" => SupportEurIbanCopy,
                _ => null
            };
            if (!string.IsNullOrEmpty(val))
            {
                SafeCopyToClipboard(val);
                ShowCopyFeedback(SupportCopyRow2Btn);
            }
        }

        private static BitmapImage? LoadQrBitmap(string packUri)
        {
            try
            {
                var bmp = new BitmapImage();
                bmp.BeginInit();
                bmp.UriSource = new Uri(packUri, UriKind.Absolute);
                bmp.CacheOption = BitmapCacheOption.OnLoad;
                bmp.EndInit();
                bmp.Freeze();
                return bmp;
            }
            catch
            {
                return null;
            }
        }

        private void RenderSupportSection()
        {
            if (SupportRevealBtn == null) return;

            SupportRevealBtn.IsEnabled = !_supportRevealed;
            Visibility revealedVis = _supportRevealed ? Visibility.Visible : Visibility.Collapsed;
            SupportCzkBtn.Visibility = revealedVis;
            SupportEurBtn.Visibility = revealedVis;
            SupportRevolutBtn.Visibility = revealedVis;
            SupportOperatorCard.Visibility = revealedVis;

            if (Resources["Win11PrimaryButton"] is Style primaryStyle && Resources["Win11Button"] is Style neutralStyle)
            {
                SupportCzkBtn.Style = _selectedSupportMethod == "czk" ? primaryStyle : neutralStyle;
                SupportEurBtn.Style = _selectedSupportMethod == "eur" ? primaryStyle : neutralStyle;
                SupportRevolutBtn.Style = _selectedSupportMethod == "revolut" ? primaryStyle : neutralStyle;
            }

            SupportRow1LabelRun.Text = string.Empty;
            SupportRow1ValueRun.Text = string.Empty;
            SupportRow2LabelRun.Text = string.Empty;
            SupportRow2ValueRun.Text = string.Empty;
            SupportRow2Grid.Visibility = Visibility.Collapsed;
            SupportQrBorder.Visibility = Visibility.Collapsed;
            SupportQrImage.Source = null;
            SupportQrExtraNoteText.Visibility = Visibility.Collapsed;
            SupportQrExtraNoteText.Text = string.Empty;

            if (!_supportRevealed || string.IsNullOrEmpty(_selectedSupportMethod))
            {
                SupportDetailsCard.Visibility = Visibility.Collapsed;
                return;
            }

            SupportDetailsCard.Visibility = Visibility.Visible;
            if (_selectedSupportMethod == "czk")
            {
                SupportRow1LabelRun.Text = L.T("SupportAccountLabel");
                SupportRow1ValueRun.Text = SupportCzkAccount;
                SupportRow2LabelRun.Text = L.T("SupportIbanLabel");
                SupportRow2ValueRun.Text = SupportCzkIbanDisplay;
                SupportRow2Grid.Visibility = Visibility.Visible;
                var qr = LoadQrBitmap("pack://application:,,,/Assets/qr-czk.jpg");
                if (qr != null)
                {
                    SupportQrImage.Source = qr;
                    SupportQrBorder.Visibility = Visibility.Visible;
                }
            }
            else if (_selectedSupportMethod == "eur")
            {
                SupportRow1LabelRun.Text = L.T("SupportAccountLabel");
                SupportRow1ValueRun.Text = SupportEurAccount;
                SupportRow2LabelRun.Text = L.T("SupportIbanLabel");
                SupportRow2ValueRun.Text = SupportEurIbanDisplay;
                SupportRow2Grid.Visibility = Visibility.Visible;
                SupportQrExtraNoteText.Text = L.T("SupportEurNoQrNote");
                SupportQrExtraNoteText.Visibility = Visibility.Visible;
            }
            else if (_selectedSupportMethod == "revolut")
            {
                SupportRow1LabelRun.Text = L.T("SupportRevolutUrlLabel");
                SupportRow1ValueRun.Text = SupportRevolutUrl;
                var qr = LoadQrBitmap("pack://application:,,,/Assets/qr-revolut.jpg");
                if (qr != null)
                {
                    SupportQrImage.Source = qr;
                    SupportQrBorder.Visibility = Visibility.Visible;
                }
                SupportQrExtraNoteText.Text = L.T("SupportRevolutPreferNote");
                SupportQrExtraNoteText.Visibility = Visibility.Visible;
            }

            if (_copyFeedbackBtn != null)
                _copyFeedbackBtn.Content = L.T("SupportCopied");
        }

        public void ResetSupportSectionState()
        {
            _supportRevealed = false;
            _selectedSupportMethod = null;
            ClearCopyFeedback();
            RenderSupportSection();
        }

        public void ResetAboutUpdateStatusState()
        {
            if (_isDownloadingUpdate) return;
            bool hasManualState = _lastManualCheckResult != null ||
                                  AboutUpdateStatusRow.Visibility == Visibility.Visible ||
                                  AboutDownloadUpdateBtn.Visibility == Visibility.Visible ||
                                  !string.IsNullOrWhiteSpace(_updateInstallStatusMessage);
            if (!hasManualState && (_isUpdateBannerPending || _pendingUpdateDownload == null))
                return;
            _lastManualCheckResult = null;
            if (!_isUpdateBannerPending)
            {
                _pendingUpdateDownload = null;
                _updateInstallStatusMessage = string.Empty;
                _updateInstallStatusErrorKey = string.Empty;
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            else if (_updateInstallStatusIsError)
            {
                _updateInstallStatusMessage = string.Empty;
                _updateInstallStatusErrorKey = string.Empty;
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        private void OnHideClick(object sender, RoutedEventArgs e)
        {
            bool wasWizard = _isWizardActive;
            CollapseConfirmOverlays();
            DeferAuthorMessageIfWhatsNewClosedViaX();
            HandleWindowHideOrMinimizeCleanup();
            if (_config.HasCompletedOnboarding)
                SetWizardActive(false);
            if (wasWizard)
                WizardCancelledOrClosed?.Invoke();
            PrepareOffscreenHide();
            Hide();
            Win32TaskbarHelper.RefreshForegroundLocationHook();
            ClosedOrHidden?.Invoke();
        }

        public void HideForDisplayChange()
        {
            if (!IsVisible) return;
            bool wasWizard = _isWizardActive;
            CollapseConfirmOverlays();
            HandleWindowHideOrMinimizeCleanup();
            if (_config.HasCompletedOnboarding)
                SetWizardActive(false);
            if (wasWizard)
                WizardCancelledOrClosed?.Invoke();
            LastDeactivatedUtc = DateTime.UtcNow;
            PrepareOffscreenHide();
            Hide();
            Win32TaskbarHelper.RefreshForegroundLocationHook();
            ClosedOrHidden?.Invoke();
        }

        private void OnLogoutClick(object sender, RoutedEventArgs e)
        {
            LogoutConfirmOverlay.Visibility = Visibility.Visible;
        }

        private void OnLogoutConfirmYesClick(object sender, RoutedEventArgs e)
        {
            LogoutConfirmOverlay.Visibility = Visibility.Collapsed;
            DiscardUnsavedSettings(onlyIfDirty: true);
            bool prev = _isInitializing;
            _isInitializing = true;
            try
            {
                EmailBox.Text = string.Empty;
                PasswordBox.Password = string.Empty;
                WizEmailBox.Text = string.Empty;
                WizPasswordBox.Password = string.Empty;
            }
            finally
            {
                _isInitializing = prev;
            }
            _profileSummaries.Clear();
            _wizardAddAccountMode = false;
            _lastWizardPreviewText = string.Empty;
            SetConnectionState(false);
            _saveFeedbackTimer.Stop();
            _showingSavedFeedback = false;
            UpdateSaveButtonDirtyState();
            UpdateSaveButtonText();
            LogoutRequested?.Invoke();
        }

        private void OnLogoutConfirmCancelClick(object sender, RoutedEventArgs e)
        {
            LogoutConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnLogoutOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            LogoutConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnInlineProviderLluClick(object sender, RoutedEventArgs e)
        {
            if (_isInlineLoginSubmitting) return;
            _inlineSelectedProvider = GlucoseProviderType.LibreLinkUp;
            InlineLoginErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("inline", resetRegion: true);
        }

        private void OnInlineProviderDexcomClick(object sender, RoutedEventArgs e)
        {
            if (_isInlineLoginSubmitting) return;
            _inlineSelectedProvider = GlucoseProviderType.DexcomShare;
            InlineLoginErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("inline", resetRegion: true);
        }

        private void OnInlineCustomNameChanged(object sender, TextChangedEventArgs e) =>
            UpdatePlaceholderVisibility(InlineCustomNameBox, InlineCustomNamePlaceholder);

        private void OnInlineCustomNameFocusChanged(object sender, RoutedEventArgs e) =>
            UpdatePlaceholderVisibility(InlineCustomNameBox, InlineCustomNamePlaceholder);

        private void OnWizProviderLluClick(object sender, RoutedEventArgs e)
        {
            if (_isWizardConnecting) return;
            _wizardSelectedProvider = GlucoseProviderType.LibreLinkUp;
            WizErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("wizard", resetRegion: true);
        }

        private void OnWizProviderDexcomClick(object sender, RoutedEventArgs e)
        {
            if (_isWizardConnecting) return;
            _wizardSelectedProvider = GlucoseProviderType.DexcomShare;
            WizErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("wizard", resetRegion: true);
        }

        private void OnWizCustomNameChanged(object sender, TextChangedEventArgs e) =>
            UpdatePlaceholderVisibility(WizCustomNameBox, WizCustomNamePlaceholder);

        private void OnWizCustomNameFocusChanged(object sender, RoutedEventArgs e) =>
            UpdatePlaceholderVisibility(WizCustomNameBox, WizCustomNamePlaceholder);

        private void OnAddAccountProviderLluClick(object sender, RoutedEventArgs e)
        {
            if (_isAddAccountSubmitting) return;
            _addAccountSelectedProvider = GlucoseProviderType.LibreLinkUp;
            AddAccountErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("add", resetRegion: true);
        }

        private void OnAddAccountProviderDexcomClick(object sender, RoutedEventArgs e)
        {
            if (_isAddAccountSubmitting) return;
            _addAccountSelectedProvider = GlucoseProviderType.DexcomShare;
            AddAccountErrorText.Visibility = Visibility.Collapsed;
            ApplyProviderUi("add", resetRegion: true);
        }

        private void OnAddAccountCustomNameChanged(object sender, TextChangedEventArgs e) =>
            UpdatePlaceholderVisibility(AddAccountCustomNameBox, AddAccountCustomNamePlaceholder);

        private void OnAddAccountCustomNameFocusChanged(object sender, RoutedEventArgs e) =>
            UpdatePlaceholderVisibility(AddAccountCustomNameBox, AddAccountCustomNamePlaceholder);

        private void OnInlineLoginKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Enter && InlineLoginPanel.IsVisible && InlineLoginSubmitBtn.IsEnabled && !_isInlineLoginSubmitting)
            {
                e.Handled = true;
                OnInlineLoginSubmitClick(sender, e);
            }
        }

        private void OnWizLoginKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Enter && WizStep2Panel.IsVisible && WizNewAccountFormPanel.IsVisible && WizConnectBtn.IsEnabled && !_isWizardConnecting)
            {
                e.Handled = true;
                OnWizConnectClick(sender, e);
            }
        }

        private void OnAddAccountLoginKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Enter && AddAccountOverlay.IsVisible && AddAccountSubmitBtn.IsEnabled && !_isAddAccountSubmitting)
            {
                e.Handled = true;
                OnAddAccountSubmitClick(sender, e);
            }
        }

        private void OnFooterShareHelpClick(object sender, RoutedEventArgs e)
        {
            ShareHelpTitleText.Text = L.T("ShareHelpTitle");
            ShareHelpBodyText.Text = L.T("ShareHelpBody");
            ShareHelpCloseBtn.Content = L.T("ShareHelpCloseBtn");
            ShareHelpOverlay.Visibility = Visibility.Visible;
        }

        private void OnShareHelpCloseClick(object sender, RoutedEventArgs e)
        {
            ShareHelpOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnShareHelpOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            ShareHelpOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnInlineLoginSubmitClick(object sender, RoutedEventArgs e)
        {
            if (_isInlineLoginSubmitting) return;
            string email = EmailBox.Text.Trim();
            string password = PasswordBox.Password;
            string region = GetSelectedRegionTag(RegionCombo);
            string customName = _inlineSelectedProvider == GlucoseProviderType.DexcomShare ? InlineCustomNameBox.Text.Trim() : string.Empty;
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                bool isDex = _inlineSelectedProvider == GlucoseProviderType.DexcomShare;
                InlineLoginErrorText.Text = isDex ? L.T("ErrMissingCredsDexcom") : L.T("ErrMissingCredsLlu");
                InlineLoginErrorText.Visibility = Visibility.Visible;
                return;
            }
            InlineLoginErrorText.Visibility = Visibility.Collapsed;
            _isInlineLoginSubmitting = true;
            InlineLoginSubmitBtn.IsEnabled = false;
            InlineProviderLluBtn.IsEnabled = false;
            InlineProviderDexcomBtn.IsEnabled = false;
            LaunchWizardBtn.IsEnabled = false;
            InlineLoginSubmitBtn.Content = L.T("WizConnecting");
            AddAccountRequested?.Invoke(_inlineSelectedProvider, email, password, region, customName);
        }

        private void OnLaunchWizardClick(object sender, RoutedEventArgs e)
        {
            Keyboard.ClearFocus();
            string email = EmailBox.Text.Trim();
            string password = PasswordBox.Password;
            string region = GetSelectedRegionTag(RegionCombo);
            string customName = _inlineSelectedProvider == GlucoseProviderType.DexcomShare ? InlineCustomNameBox.Text.Trim() : string.Empty;
            bool hasPrefill = !string.IsNullOrEmpty(email) || !string.IsNullOrEmpty(password) || !string.IsNullOrEmpty(customName);
            if (hasPrefill)
            {
                StartWizard(
                    startStep: 2,
                    prefillProvider: _inlineSelectedProvider,
                    prefillUsername: email,
                    prefillPassword: password,
                    prefillRegion: region,
                    prefillCustomName: customName);
            }
            else
            {
                StartWizard(1);
            }
        }

        private void OnAddAccountOpenClick(object sender, RoutedEventArgs e)
        {
            _addAccountSelectedProvider = GlucoseProviderType.LibreLinkUp;
            AddAccountEmailBox.Text = string.Empty;
            AddAccountPasswordBox.Password = string.Empty;
            AddAccountCustomNameBox.Text = string.Empty;
            ApplyProviderUi("add", resetRegion: true);
            AddAccountErrorText.Visibility = Visibility.Collapsed;
            AddAccountSubmitBtn.IsEnabled = true;
            AddAccountCancelBtn.IsEnabled = true;
            AddAccountProviderLluBtn.IsEnabled = true;
            AddAccountProviderDexcomBtn.IsEnabled = true;
            AddAccountSubmitBtn.Content = L.T("AddAccountModalBtn");
            AddAccountOverlay.Visibility = Visibility.Visible;
            AddAccountEmailBox.Focus();
        }

        private void OnAddAccountOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            if (_isAddAccountSubmitting) return;
            AddAccountOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnAddAccountCancelClick(object sender, RoutedEventArgs e)
        {
            if (_isAddAccountSubmitting) return;
            AddAccountOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnAddAccountSubmitClick(object sender, RoutedEventArgs e)
        {
            if (_isAddAccountSubmitting) return;
            string email = AddAccountEmailBox.Text.Trim();
            string password = AddAccountPasswordBox.Password;
            string region = GetSelectedRegionTag(AddAccountRegionCombo);
            string customName = _addAccountSelectedProvider == GlucoseProviderType.DexcomShare ? AddAccountCustomNameBox.Text.Trim() : string.Empty;
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                bool isDex = _addAccountSelectedProvider == GlucoseProviderType.DexcomShare;
                AddAccountErrorText.Text = isDex ? L.T("ErrMissingCredsDexcom") : L.T("ErrMissingCredsLlu");
                AddAccountErrorText.Visibility = Visibility.Visible;
                return;
            }
            AddAccountErrorText.Visibility = Visibility.Collapsed;
            _isAddAccountSubmitting = true;
            AddAccountSubmitBtn.IsEnabled = false;
            AddAccountCancelBtn.IsEnabled = false;
            AddAccountProviderLluBtn.IsEnabled = false;
            AddAccountProviderDexcomBtn.IsEnabled = false;
            AddAccountSubmitBtn.Content = L.T("WizConnecting");
            AddAccountRequested?.Invoke(_addAccountSelectedProvider, email, password, region, customName);
        }

        private void OnRemoveAccountOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            RemoveAccountConfirmOverlay.Visibility = Visibility.Collapsed;
            _pendingRemoveAccountId = string.Empty;
        }

        private void OnRemoveAccountConfirmCancelClick(object sender, RoutedEventArgs e)
        {
            RemoveAccountConfirmOverlay.Visibility = Visibility.Collapsed;
            _pendingRemoveAccountId = string.Empty;
        }

        private void OnRemoveAccountConfirmYesClick(object sender, RoutedEventArgs e)
        {
            string accId = _pendingRemoveAccountId;
            _pendingRemoveAccountId = string.Empty;
            RemoveAccountConfirmOverlay.Visibility = Visibility.Collapsed;
            if (!string.IsNullOrWhiteSpace(accId))
                RemoveAccountRequested?.Invoke(accId);
        }

        private void OnClearDataClick(object sender, RoutedEventArgs e)
        {
            ClearDataConfirmOverlay.Visibility = Visibility.Visible;
        }

        private void OnClearDataConfirmYesClick(object sender, RoutedEventArgs e)
        {
            ClearDataConfirmOverlay.Visibility = Visibility.Collapsed;
            ClearDataAndExitRequested?.Invoke();
        }

        private void OnClearDataOpenFolderClick(object sender, RoutedEventArgs e)
        {
            _keepOpenOnExplorerLaunchUntilUtc = DateTime.UtcNow.AddSeconds(2.5);
            try
            {
                string? exePath = Environment.ProcessPath;
                if (!string.IsNullOrWhiteSpace(exePath) && File.Exists(exePath))
                {
                    string args = $"/select,\"{exePath}\"";
                    Process.Start(new ProcessStartInfo("explorer.exe", args) { UseShellExecute = true });
                }
                else
                {
                    string dir = AppConfig.AppDataDirectory;
                    if (Directory.Exists(dir))
                        Process.Start(new ProcessStartInfo("explorer.exe", $"\"{dir}\"") { UseShellExecute = true });
                }
            }
            catch
            {
                // Ignore if Explorer cannot be launched
            }
        }

        private void OnClearDataConfirmCancelClick(object sender, RoutedEventArgs e)
        {
            ClearDataConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnClearDataOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            ClearDataConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private static string GetSoundKeyFromDict(Dictionary<AlertSoundChannel, string> dict, AlertSoundChannel channel, string? fallback)
        {
            return dict.TryGetValue(channel, out string? k) && !string.IsNullOrEmpty(k)
                ? ToastProtocolSecurity.NormalizeSoundKey(k, channel)
                : ToastProtocolSecurity.NormalizeSoundKey(fallback, channel);
        }

        private static string? GetDictOrNull(Dictionary<AlertSoundChannel, string?> dict, AlertSoundChannel channel) =>
            dict.TryGetValue(channel, out string? v) ? v : null;

        private string? GetSavedCustomDisplayName(AlertSoundChannel channel) => channel switch
        {
            AlertSoundChannel.Low => _config.LowAlarmCustomSoundDisplayName,
            AlertSoundChannel.High => _config.HighAlarmCustomSoundDisplayName,
            AlertSoundChannel.Predictive => _config.PredictiveAlarmCustomSoundDisplayName,
            _ => null
        };

        private string? GetSavedCustomFileName(AlertSoundChannel channel) => channel switch
        {
            AlertSoundChannel.Low => _config.LowAlarmCustomSoundFile,
            AlertSoundChannel.High => _config.HighAlarmCustomSoundFile,
            AlertSoundChannel.Predictive => _config.PredictiveAlarmCustomSoundFile,
            _ => null
        };

        private static int LowRepeatIndexToMinutes(int index) => index switch
        {
            0 => 5,
            1 => 10,
            2 => 15,
            3 => 30,
            _ => 0
        };

        private static int LowRepeatMinutesToIndex(int minutes) => AlertPolicy.ClampLowRepeatMinutes(minutes) switch
        {
            5 => 0,
            10 => 1,
            15 => 2,
            30 => 3,
            _ => 4
        };

        private static int HighRepeatIndexToMinutes(int index) => index switch
        {
            0 => 5,
            1 => 10,
            2 => 15,
            3 => 30,
            4 => 60,
            _ => 0
        };

        private static int HighRepeatMinutesToIndex(int minutes) => AlertPolicy.ClampHighRepeatMinutes(minutes) switch
        {
            5 => 0,
            10 => 1,
            15 => 2,
            30 => 3,
            60 => 4,
            _ => 5
        };

        private void PopulateRepeatCombo(ComboBox combo, AlertSoundChannel channel, int selectedMinutes)
        {
            bool prev = _isInitializing;
            _isInitializing = true;
            try
            {
                combo.Items.Clear();
                int[] options = channel == AlertSoundChannel.Low
                    ? new[] { 5, 10, 15, 30 }
                    : new[] { 5, 10, 15, 30, 60 };
                foreach (int m in options)
                    combo.Items.Add(new ComboBoxItem { Tag = m, Content = L.F("RepeatMinutesOptionFmt", m) });
                combo.Items.Add(new ComboBoxItem { Tag = 0, Content = L.T("RepeatNeverOption") });
                combo.SelectedIndex = channel == AlertSoundChannel.Low
                    ? LowRepeatMinutesToIndex(selectedMinutes)
                    : HighRepeatMinutesToIndex(selectedMinutes);
            }
            finally
            {
                _isInitializing = prev;
            }
        }

        private void PopulateSoundCombo(
            ComboBox combo,
            AlertSoundChannel channel,
            Dictionary<AlertSoundChannel, string> soundKeys,
            Dictionary<AlertSoundChannel, string?> pendingNames,
            bool isWizard)
        {
            bool prev = _isInitializing;
            _isInitializing = true;
            try
            {
                combo.Items.Clear();
                string prefix = channel switch
                {
                    AlertSoundChannel.Low => "nizka_",
                    AlertSoundChannel.High => "vysoka_",
                    AlertSoundChannel.Predictive => "predikce_",
                    _ => "nizka_"
                };
                string labelFmtKey = channel switch
                {
                    AlertSoundChannel.Low => "SoundOptionLowFmt",
                    AlertSoundChannel.High => "SoundOptionHighFmt",
                    AlertSoundChannel.Predictive => "SoundOptionPredFmt",
                    _ => "SoundOptionLowFmt"
                };
                int count = channel == AlertSoundChannel.Predictive ? 6 : 9;
                for (int i = 1; i <= count; i++)
                {
                    combo.Items.Add(new ComboBoxItem
                    {
                        Tag = $"{prefix}{i}",
                        Content = L.F(labelFmtKey, i)
                    });
                }

                string? customName = GetDictOrNull(pendingNames, channel);
                if (string.IsNullOrWhiteSpace(customName))
                    customName = GetSavedCustomDisplayName(channel);
                string currentKey = GetSoundKeyFromDict(soundKeys, channel, ToastProtocolSecurity.DefaultSoundKey(channel));
                bool hasExistingCustom = !string.IsNullOrWhiteSpace(customName) &&
                                         (currentKey == "custom" || !string.IsNullOrWhiteSpace(GetSavedCustomFileName(channel)));
                if (hasExistingCustom)
                {
                    combo.Items.Add(new ComboBoxItem
                    {
                        Tag = "custom",
                        Content = L.F("SoundOptionCustomFmt", customName!)
                    });
                }

                combo.Items.Add(new ComboBoxItem
                {
                    Tag = "__pick_custom__",
                    Content = L.T("SoundOptionCustom")
                });

                int selIdx = 0;
                for (int i = 0; i < combo.Items.Count; i++)
                {
                    if (combo.Items[i] is ComboBoxItem cbi &&
                        string.Equals(cbi.Tag as string, currentKey, StringComparison.OrdinalIgnoreCase))
                    {
                        selIdx = i;
                        break;
                    }
                }
                combo.SelectedIndex = selIdx;
            }
            finally
            {
                _isInitializing = prev;
            }
            _ = isWizard;
        }

        private bool CommitPendingCustomSounds(
            Dictionary<AlertSoundChannel, string?> pendingPaths,
            Dictionary<AlertSoundChannel, string> soundKeys)
        {
            bool allOk = true;
            foreach (var channel in new[] { AlertSoundChannel.Low, AlertSoundChannel.High, AlertSoundChannel.Predictive })
            {
                string key = GetSoundKeyFromDict(soundKeys, channel, ToastProtocolSecurity.DefaultSoundKey(channel));
                string? pendingSrc = GetDictOrNull(pendingPaths, channel);
                if (key == "custom" && !string.IsNullOrWhiteSpace(pendingSrc))
                {
                    var copied = AlarmAudioService.CopyCustomSoundToAppData(pendingSrc, channel);
                    if (copied.Ok)
                    {
                        SetConfigCustomSound(channel, copied.RelativeFileName, copied.DisplayName);
                    }
                    else
                    {
                        allOk = false;
                        // Fall back to default built-in if copy fails
                        SetConfigSoundKey(channel, ToastProtocolSecurity.DefaultSoundKey(channel));
                    }
                }
                else if (key != "custom")
                {
                    // Built-in selected; keep or ignore old custom file safely
                }
            }
            return allOk;
        }

        private void SetConfigSoundKey(AlertSoundChannel channel, string key)
        {
            switch (channel)
            {
                case AlertSoundChannel.Low: _config.LowAlarmSound = key; break;
                case AlertSoundChannel.High: _config.HighAlarmSound = key; break;
                case AlertSoundChannel.Predictive: _config.PredictiveAlarmSound = key; break;
            }
        }

        private void SetConfigCustomSound(AlertSoundChannel channel, string relFile, string displayName)
        {
            switch (channel)
            {
                case AlertSoundChannel.Low:
                    _config.LowAlarmCustomSoundFile = relFile;
                    _config.LowAlarmCustomSoundDisplayName = displayName;
                    break;
                case AlertSoundChannel.High:
                    _config.HighAlarmCustomSoundFile = relFile;
                    _config.HighAlarmCustomSoundDisplayName = displayName;
                    break;
                case AlertSoundChannel.Predictive:
                    _config.PredictiveAlarmCustomSoundFile = relFile;
                    _config.PredictiveAlarmCustomSoundDisplayName = displayName;
                    break;
            }
        }

        public void SetSoundPreviewState(bool playing, AlertSoundChannel channel)
        {
            _isPreviewPlaying = playing;
            _previewChannel = playing ? channel : AlertSoundChannel.None;
            UpdatePreviewButtonTexts();
        }

        public void ShowSoundFallbackWarning(AlertSoundChannel channel)
        {
            if (_isWizardActive)
                _wizFallbackWarnings[channel] = true;
            else
                _settingsFallbackWarnings[channel] = true;
            RefreshSoundHintLabels(_isWizardActive);
        }

        private void UpdatePreviewButtonTexts()
        {
            string playText = L.T("BtnPlayPreview");
            string stopText = L.T("BtnStopPreview");
            LowSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.Low) ? stopText : playText;
            HighSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.High) ? stopText : playText;
            PredSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.Predictive) ? stopText : playText;
            WizLowSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.Low) ? stopText : playText;
            WizHighSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.High) ? stopText : playText;
            WizPredSoundPreviewBtn.Content = (_isPreviewPlaying && _previewChannel == AlertSoundChannel.Predictive) ? stopText : playText;
        }

        private void RefreshSoundHintLabels(bool isWizard)
        {
            var durations = isWizard ? _wizPendingCustomDurations : _settingsPendingCustomDurations;
            var jokes = isWizard ? _wizJokeIndices : _settingsJokeIndices;
            var fallbacks = isWizard ? _wizFallbackWarnings : _settingsFallbackWarnings;
            var keys = isWizard ? _wizSoundKeys : _settingsSoundKeys;

            UpdateSingleSoundHint(isWizard ? WizLowSoundHintText : LowSoundHintText, AlertSoundChannel.Low, keys, durations, jokes, fallbacks);
            UpdateSingleSoundHint(isWizard ? WizHighSoundHintText : HighSoundHintText, AlertSoundChannel.High, keys, durations, jokes, fallbacks);
            UpdateSingleSoundHint(isWizard ? WizPredSoundHintText : PredSoundHintText, AlertSoundChannel.Predictive, keys, durations, jokes, fallbacks);
        }

        private static void UpdateSingleSoundHint(
            TextBlock hintBlock,
            AlertSoundChannel channel,
            Dictionary<AlertSoundChannel, string> keys,
            Dictionary<AlertSoundChannel, TimeSpan?> durations,
            Dictionary<AlertSoundChannel, int> jokes,
            Dictionary<AlertSoundChannel, bool> fallbacks)
        {
            if (fallbacks.TryGetValue(channel, out bool hasFallback) && hasFallback)
            {
                hintBlock.Text = L.T("SoundFallbackWarning");
                hintBlock.SetResourceReference(TextBlock.ForegroundProperty, "AlarmLowTextBrush");
                hintBlock.Visibility = Visibility.Visible;
                return;
            }

            if (string.Equals(GetSoundKeyFromDict(keys, channel, null), "custom", StringComparison.OrdinalIgnoreCase) &&
                durations.TryGetValue(channel, out TimeSpan? dur) &&
                dur.HasValue &&
                dur.Value.TotalSeconds > 60.0)
            {
                int jokeIdx = jokes.TryGetValue(channel, out int j) ? Math.Clamp(j, 1, 5) : 1;
                hintBlock.Text = L.F($"SoundLongJoke{jokeIdx}", AlertPolicy.FormatDuration(dur.Value));
                hintBlock.SetResourceReference(TextBlock.ForegroundProperty, "TextSecondaryBrush");
                hintBlock.Visibility = Visibility.Visible;
                return;
            }

            hintBlock.Text = string.Empty;
            hintBlock.Visibility = Visibility.Collapsed;
        }

        private async void HandleSoundComboSelectionChanged(ComboBox combo, AlertSoundChannel channel, bool isWizard)
        {
            if (_isInitializing) return;
            if (combo.SelectedItem is not ComboBoxItem item || item.Tag is not string tag) return;

            var soundKeys = isWizard ? _wizSoundKeys : _settingsSoundKeys;
            var pendingPaths = isWizard ? _wizPendingCustomPaths : _settingsPendingCustomPaths;
            var pendingNames = isWizard ? _wizPendingCustomNames : _settingsPendingCustomNames;
            var pendingDurations = isWizard ? _wizPendingCustomDurations : _settingsPendingCustomDurations;
            var jokes = isWizard ? _wizJokeIndices : _settingsJokeIndices;
            var fallbacks = isWizard ? _wizFallbackWarnings : _settingsFallbackWarnings;

            if (string.Equals(tag, "__pick_custom__", StringComparison.Ordinal))
            {
                var dlg = new Microsoft.Win32.OpenFileDialog
                {
                    Title = L.T("SoundFileDialogTitle"),
                    Filter = "Audio (*.wav;*.mp3)|*.wav;*.mp3",
                    CheckFileExists = true,
                    Multiselect = false
                };
                _isFileDialogOpen = true;
                bool? ok;
                try
                {
                    ok = dlg.ShowDialog(this);
                }
                finally
                {
                    _isFileDialogOpen = false;
                }
                if (IsVisible)
                    Activate();
                if (ok == true && !string.IsNullOrWhiteSpace(dlg.FileName))
                {
                    string pickedPath = dlg.FileName;
                    soundKeys[channel] = "custom";
                    pendingPaths[channel] = pickedPath;
                    pendingNames[channel] = System.IO.Path.GetFileName(pickedPath);
                    pendingDurations.Remove(channel);
                    fallbacks[channel] = false;
                    PopulateSoundCombo(combo, channel, soundKeys, pendingNames, isWizard);
                    RefreshSoundHintLabels(isWizard);
                    if (isWizard)
                        ApplyWizStep5ToConfig();
                    else
                        OnSettingsInputEdited(affectsVisuals: false);

                    TimeSpan? dur = await AlarmAudioService.ProbeAudioDurationAsync(pickedPath);
                    if (dur.HasValue && string.Equals(GetDictOrNull(pendingPaths, channel), pickedPath, StringComparison.Ordinal))
                    {
                        pendingDurations[channel] = dur.Value;
                        if (dur.Value.TotalSeconds > 60.0)
                            jokes[channel] = _jokeRng.Next(1, 6);
                        RefreshSoundHintLabels(isWizard);
                    }
                }
                else
                {
                    // Restore previous selection cleanly
                    PopulateSoundCombo(combo, channel, soundKeys, pendingNames, isWizard);
                }
                return;
            }

            soundKeys[channel] = ToastProtocolSecurity.NormalizeSoundKey(tag, channel);
            if (!string.Equals(tag, "custom", StringComparison.OrdinalIgnoreCase))
            {
                pendingPaths.Remove(channel);
                pendingNames.Remove(channel);
                pendingDurations.Remove(channel);
            }
            fallbacks[channel] = false;
            RefreshSoundHintLabels(isWizard);
            if (isWizard)
                ApplyWizStep5ToConfig();
            else
                OnSettingsInputEdited(affectsVisuals: false);
        }

        private void HandleSoundPreviewClick(AlertSoundChannel channel, bool isWizard)
        {
            var soundKeys = isWizard ? _wizSoundKeys : _settingsSoundKeys;
            var pendingPaths = isWizard ? _wizPendingCustomPaths : _settingsPendingCustomPaths;
            var fallbacks = isWizard ? _wizFallbackWarnings : _settingsFallbackWarnings;
            fallbacks[channel] = false;
            RefreshSoundHintLabels(isWizard);

            string key = GetSoundKeyFromDict(soundKeys, channel, ToastProtocolSecurity.DefaultSoundKey(channel));
            string? customPathOrRel = key == "custom"
                ? (GetDictOrNull(pendingPaths, channel) ?? GetSavedCustomFileName(channel))
                : null;
            SoundPreviewRequested?.Invoke(channel, key, customPathOrRel);
        }

        private void OnLowSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(LowSoundCombo, AlertSoundChannel.Low, isWizard: false);
        private void OnHighSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(HighSoundCombo, AlertSoundChannel.High, isWizard: false);
        private void OnPredSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(PredSoundCombo, AlertSoundChannel.Predictive, isWizard: false);

        private void OnWizLowSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(WizLowSoundCombo, AlertSoundChannel.Low, isWizard: true);
        private void OnWizHighSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(WizHighSoundCombo, AlertSoundChannel.High, isWizard: true);
        private void OnWizPredSoundComboSelectionChanged(object sender, SelectionChangedEventArgs e) =>
            HandleSoundComboSelectionChanged(WizPredSoundCombo, AlertSoundChannel.Predictive, isWizard: true);

        private void OnLowSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.Low, isWizard: false);
        private void OnHighSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.High, isWizard: false);
        private void OnPredSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.Predictive, isWizard: false);

        private void OnWizLowSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.Low, isWizard: true);
        private void OnWizHighSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.High, isWizard: true);
        private void OnWizPredSoundPreviewClick(object sender, RoutedEventArgs e) =>
            HandleSoundPreviewClick(AlertSoundChannel.Predictive, isWizard: true);

        private void OnAcknowledgeAlarmClick(object sender, RoutedEventArgs e) => AcknowledgeAlarmRequested?.Invoke();
        private void OnAcknowledgePredictiveClick(object sender, RoutedEventArgs e) => AcknowledgePredictiveRequested?.Invoke();
        private void OnSnoozeMinutesClick(object sender, RoutedEventArgs e) => SnoozeAlarmMinutesRequested?.Invoke();

        private void OnExitClick(object sender, RoutedEventArgs e)
        {
            ExitConfirmOverlay.Visibility = Visibility.Visible;
        }

        private void OnExitConfirmYesClick(object sender, RoutedEventArgs e)
        {
            ExitConfirmOverlay.Visibility = Visibility.Collapsed;
            ExitRequested?.Invoke();
        }

        private void OnExitConfirmNoClick(object sender, RoutedEventArgs e)
        {
            ExitConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnExitOverlayBackdropClick(object sender, MouseButtonEventArgs e)
        {
            ExitConfirmOverlay.Visibility = Visibility.Collapsed;
        }

        private void OnExitOverlayCardClick(object sender, MouseButtonEventArgs e)
        {
            e.Handled = true;
        }

        private void OnWindowPreviewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Escape)
            {
                if (ClearDataConfirmOverlay.Visibility == Visibility.Visible)
                {
                    ClearDataConfirmOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
                else if (LogoutConfirmOverlay.Visibility == Visibility.Visible)
                {
                    LogoutConfirmOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
                else if (RemoveAccountConfirmOverlay.Visibility == Visibility.Visible)
                {
                    RemoveAccountConfirmOverlay.Visibility = Visibility.Collapsed;
                    _pendingRemoveAccountId = string.Empty;
                    e.Handled = true;
                }
                else if (ExitConfirmOverlay.Visibility == Visibility.Visible)
                {
                    ExitConfirmOverlay.Visibility = Visibility.Collapsed;
                    e.Handled = true;
                }
            }
        }
    }
}
