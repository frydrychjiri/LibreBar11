using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Threading;
using Microsoft.Win32;
using LibreBar11.Core;
using LibreBar11.Models;
using LibreBar11.Services;
using LibreBar11.Views;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;
using Media = System.Windows.Media;

namespace LibreBar11
{
    public partial class App : Application
    {
        private enum PredictiveDirection { None = 0, Low = -1, High = 1 }

        private const string AppUserModelId = "LibreBar11.App";
        private const string SingleInstanceMutexName = "Local\\LibreBar11_SingleInstance";
        private const string ActivateInstanceEventName = "Local\\LibreBar11_ActivateEvent";
        private const string UpdateHandoffReadyEventName = "Local\\LibreBar11_UpdateReadyEvent";

        [DllImport("shell32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern int SetCurrentProcessExplicitAppUserModelID([MarshalAs(UnmanagedType.LPWStr)] string appID);

        private sealed class ProfileRuntimeState
        {
            public string ProfileId { get; init; } = string.Empty;
            public Dictionary<long, (DateTimeOffset TimeUtc, int MgDl)> HistoryCache24h { get; } = new();
            public GlucoseReading? LatestReading { get; set; }
            public string LastStatusNote { get; set; } = string.Empty;
            public AlarmKind ActiveAlarmKind { get; set; } = AlarmKind.None;
            public int LastEvaluatedLowThresholdMgDl { get; set; }
            public int LastEvaluatedHighThresholdMgDl { get; set; }
            public bool IsLowAlarmSnoozedUntilNextCross { get; set; }
            public bool IsHighAlarmSnoozedUntilNextCross { get; set; }
            public DateTimeOffset? SnoozeUntilUtc { get; set; }
            public AlarmKind TimedSnoozeDirection { get; set; } = AlarmKind.None;
            public DateTimeOffset? CriticalLowSnoozeUntilUtc { get; set; }
            public PredictiveDirection ActivePredictiveDirection { get; set; } = PredictiveDirection.None;
            public double ActivePredictiveMgDl { get; set; }
            public int ActivePredictiveMinutesToCross { get; set; }
            public DateTimeOffset? PredictiveLowCooldownUntilUtc { get; set; }
            public DateTimeOffset? PredictiveHighCooldownUntilUtc { get; set; }
            public bool LastFetchFailed { get; set; }
            public bool LastFetchAuthError { get; set; }
            public bool ShareDataMissing { get; set; }
            public int ConsecutiveFetchFailures { get; set; }
            public bool LastVisualSuppressed { get; set; }
            public AlarmKind LastToastedAlarmKind { get; set; } = AlarmKind.None;
            public PredictiveDirection LastToastedPredictiveDirection { get; set; } = PredictiveDirection.None;
        }

        private sealed class DexcomAccountSchedule
        {
            public DateTimeOffset LastTimestampUtc { get; set; } = DateTimeOffset.MinValue;
            public DateTimeOffset NextPollUtc { get; set; } = DateTimeOffset.UtcNow;
            public int RetryStep { get; set; }
        }

        private Mutex? _singleInstanceMutex;
        private bool _ownsSingleInstanceMutex;
        private EventWaitHandle? _activateInstanceEvent;
        private RegisteredWaitHandle? _activateInstanceWaitHandle;
        private EventWaitHandle? _updateHandoffWaitEvent;
        private StartupSplashWindow? _startupSplash;
        private DateTime _startupSplashShownUtc;
        private DispatcherTimer? _startupSplashCloseTimer;
        private const int StartupSplashMinDurationMs = 1350;
        private DisclaimerDialogWindow? _activeDisclaimerDialog;
        private AppConfig _config = null!;
        private LibreLinkUpClient _client = null!;
        private readonly Dictionary<string, LibreLinkUpClient> _clientsByAccount = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, DexcomShareService> _dexcomClientsByAccount = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, DexcomAccountSchedule> _dexcomSchedules = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, DateTimeOffset> _lluNextPollUtcByAccount = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, int> _lluRateLimitFailuresByAccount = new(StringComparer.OrdinalIgnoreCase);
        private readonly HashSet<string> _authBlockedAccountIds = new(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, ProfileRuntimeState> _profileStates = new(StringComparer.OrdinalIgnoreCase);
        private readonly List<TaskbarWidgetWindow> _widgets = new();
        private readonly HashSet<TaskbarWidgetWindow> _anchoringWidgets = new();
        private FlyoutWindow _flyout = null!;
        private AlarmMenuWindow _alarmMenu = null!;
        private Forms.NotifyIcon _trayIcon = null!;
        private AlarmAudioService _audioService = null!;
        private ToastNotificationService _toastService = null!;
        private DispatcherTimer _pollTimer = null!;
        private DispatcherTimer _dexcomPollTimer = null!;
        private DispatcherTimer _ageTimer = null!;
        private DispatcherTimer _blinkTimer = null!;
        private DispatcherTimer _dailyUpdateTimer = null!;
        private DispatcherTimer _wizardDemoTimer = null!;
        private DispatcherTimer _pixelShiftTimer = null!;
        private int _pixelShiftStep;
        private bool _wizardDemoActive;
        private AlarmVisualMode _wizardDemoMode = AlarmVisualMode.Blink;

        private bool _isShuttingDown;
        private bool _isSyncingWidgets;
        private bool _isUpdatingTaskbarPosition;
        private bool _pendingPositionForceAnchor;

        private GlucoseReading? _latestReading;
        private string _lastStatusNote = string.Empty;
        private AlarmKind _activeAlarmKind = AlarmKind.None;
        private bool _isLowAlarmSnoozedUntilNextCross;
        private bool _isHighAlarmSnoozedUntilNextCross;
        private DateTimeOffset? _snoozeUntilUtc;
        private AlarmKind _timedSnoozeDirection = AlarmKind.None;
        private DateTimeOffset? _criticalLowSnoozeUntilUtc;
        private PredictiveDirection _activePredictiveDirection = PredictiveDirection.None;
        private double _activePredictiveMgDl;
        private int _activePredictiveMinutesToCross;
        private DateTimeOffset? _predictiveLowCooldownUntilUtc;
        private DateTimeOffset? _predictiveHighCooldownUntilUtc;
        private bool _blinkPhase;
        private bool _lastFetchFailed;
        private bool _lastFetchAuthError;
        private bool _lastShareDataMissing;
        private int _consecutiveFetchFailures;
        private int _resumeRetrySequence;
        private Task<bool>? _inFlightRefreshTask;
        private bool _inFlightIsOnlyDueDexcom;
        private bool _updateCheckInFlight;
        private bool _updateInstallInFlight;
        private int _betaCheckSequence;
        private UpdateCheckResult? _pendingUpdateResult;

        private Forms.ToolStripMenuItem _menuOpenItem = null!;
        private Forms.ToolStripMenuItem _menuAckItem = null!;
        private Forms.ToolStripMenuItem _menuSettingsItem = null!;
        private Forms.ToolStripMenuItem _menuCheckUpdatesItem = null!;
        private Forms.ToolStripMenuItem _menuRefreshItem = null!;
        private Forms.ToolStripMenuItem _menuExitItem = null!;
        private Forms.ContextMenuStrip _trayContextMenu = null!;
        private string _lastTrayMenuSignature = string.Empty;

        private string _lastWidgetSignature = string.Empty;
        private string _lastTraySignature = string.Empty;
        private string _lastTooltip = string.Empty;
        private bool _lastVisualSuppressed;

        private static void LogLocalMessage(string source, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) return;
            try
            {
                string dir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "LibreBar11");
                Directory.CreateDirectory(dir);
                string logPath = Path.Combine(dir, "last-error.log");
                string entry = $"[{DateTimeOffset.UtcNow:O}] {source}{Environment.NewLine}{message}{Environment.NewLine}---{Environment.NewLine}";
                if (File.Exists(logPath) && new FileInfo(logPath).Length > 32 * 1024)
                {
                    File.WriteAllText(logPath, entry, Encoding.UTF8);
                }
                else
                {
                    File.AppendAllText(logPath, entry, Encoding.UTF8);
                }
            }
            catch
            {
                // Ignore local diagnostic log write failures
            }
        }

        private static void LogLocalError(string source, Exception? ex)
        {
            if (ex == null) return;
            LogLocalMessage(source, ex.ToString());
        }

        private static bool IsLowAlarmKind(AlarmKind kind) => AlarmEngine.IsLowKind(kind);

        private bool IsCurrentAlarmSnoozedUntilNextCross() =>
            AlarmEngine.IsSnoozedUntilNextCross(
                new AlarmState(_activeAlarmKind, _isLowAlarmSnoozedUntilNextCross, _isHighAlarmSnoozedUntilNextCross, _snoozeUntilUtc, _timedSnoozeDirection, _criticalLowSnoozeUntilUtc),
                _config.CriticalLowRealert);

        private DateTimeOffset? GetCurrentActiveTimedSnoozeUntilUtc(DateTimeOffset nowUtc) =>
            AlarmEngine.GetActiveTimedSnoozeUntilUtc(
                new AlarmState(_activeAlarmKind, _isLowAlarmSnoozedUntilNextCross, _isHighAlarmSnoozedUntilNextCross, _snoozeUntilUtc, _timedSnoozeDirection, _criticalLowSnoozeUntilUtc),
                nowUtc,
                _config.CriticalLowRealert);

        private void ResetAllAlarmSnoozes()
        {
            _isLowAlarmSnoozedUntilNextCross = false;
            _isHighAlarmSnoozedUntilNextCross = false;
            _snoozeUntilUtc = null;
            _timedSnoozeDirection = AlarmKind.None;
            _criticalLowSnoozeUntilUtc = null;
        }

        private void ResetAllPredictiveAcks(bool clearCooldown = false)
        {
            _activePredictiveDirection = PredictiveDirection.None;
            _activePredictiveMgDl = 0;
            _activePredictiveMinutesToCross = 0;
            if (clearCooldown)
            {
                _predictiveLowCooldownUntilUtc = null;
                _predictiveHighCooldownUntilUtc = null;
            }
        }

        private static DateTimeOffset? GetPredictiveCooldown(ProfileRuntimeState st, PredictiveDirection dir) => dir switch
        {
            PredictiveDirection.Low => st.PredictiveLowCooldownUntilUtc,
            PredictiveDirection.High => st.PredictiveHighCooldownUntilUtc,
            _ => null
        };

        private static void SetPredictiveCooldown(ProfileRuntimeState st, PredictiveDirection dir, DateTimeOffset? untilUtc)
        {
            if (dir == PredictiveDirection.Low)
                st.PredictiveLowCooldownUntilUtc = untilUtc;
            else if (dir == PredictiveDirection.High)
                st.PredictiveHighCooldownUntilUtc = untilUtc;
        }

        private static void ClearPredictiveCooldowns(ProfileRuntimeState st)
        {
            st.PredictiveLowCooldownUntilUtc = null;
            st.PredictiveHighCooldownUntilUtc = null;
        }

        private static bool IsPredictiveDirectionOnCooldown(ProfileRuntimeState st, PredictiveDirection dir, DateTimeOffset nowUtc)
        {
            var until = GetPredictiveCooldown(st, dir);
            return until.HasValue && nowUtc < until.Value;
        }

        private bool IsPredictiveAlarmActive
        {
            get
            {
                if (IsAlarmSuppressed(_latestReading) ||
                    _activeAlarmKind != AlarmKind.None ||
                    !_config.EnablePredictiveAlarms ||
                    _activePredictiveDirection == PredictiveDirection.None)
                    return false;

                var until = _activePredictiveDirection == PredictiveDirection.Low
                    ? _predictiveLowCooldownUntilUtc
                    : _predictiveHighCooldownUntilUtc;
                return !until.HasValue || DateTimeOffset.UtcNow >= until.Value;
            }
        }

        private void AcknowledgePredictiveAlarm() => AcknowledgePredictiveForProfile(GetActiveProfileState());

        private void AcknowledgePredictiveForProfile(ProfileRuntimeState? st)
        {
            if (st == null || st.LatestReading == null || IsAlarmSuppressed(st.LatestReading) || st.ActiveAlarmKind != AlarmKind.None || !IsProfilePredictiveAlarmActive(st))
                return;

            SetPredictiveCooldown(st, st.ActivePredictiveDirection, DateTimeOffset.UtcNow.AddMinutes(30));
            st.ActivePredictiveDirection = PredictiveDirection.None;
            st.ActivePredictiveMgDl = 0;
            st.ActivePredictiveMinutesToCross = 0;
            st.LastToastedPredictiveDirection = PredictiveDirection.None;
            _toastService?.RemovePredictiveToast(st.ProfileId);
            _audioService?.ClearProfilePredictive(st.ProfileId);

            SyncActiveStateToLegacyFields();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            RenderVisualState();
        }

        private AlarmSettings BuildAlarmSettings() => new(
            _config.EnableAlarms, _config.LowThresholdMgDl, _config.HighThresholdMgDl, _config.StaleMinutes, _config.EnableStaleGrayout, _config.CriticalLowRealert);

        private ReadingSnapshot? ToReadingSnapshot(GlucoseReading? reading)
        {
            if (reading == null) return null;
            bool isExpired = reading.ProviderType != GlucoseProviderType.DexcomShare && reading.IsSensorExpired(_config.SensorDurationDays);
            return new ReadingSnapshot(reading.ValueMgDl, reading.AgeMinutes, isExpired);
        }

        private static AlarmState ToAlarmState(ProfileRuntimeState st) => new(
            st.ActiveAlarmKind, st.IsLowAlarmSnoozedUntilNextCross, st.IsHighAlarmSnoozedUntilNextCross, st.SnoozeUntilUtc, st.TimedSnoozeDirection, st.CriticalLowSnoozeUntilUtc);

        private static void ApplyAlarmState(ProfileRuntimeState st, AlarmState state)
        {
            st.ActiveAlarmKind = state.Active;
            st.IsLowAlarmSnoozedUntilNextCross = state.LowSnoozedUntilNextCross;
            st.IsHighAlarmSnoozedUntilNextCross = state.HighSnoozedUntilNextCross;
            st.SnoozeUntilUtc = state.SnoozeUntilUtc;
            st.TimedSnoozeDirection = state.TimedSnoozeDirection;
            st.CriticalLowSnoozeUntilUtc = state.CriticalLowSnoozeUntilUtc;
        }

        private bool IsAlarmSuppressed(GlucoseReading? reading) =>
            AlarmEngine.IsSuppressed(ToReadingSnapshot(reading), BuildAlarmSettings());

        private static string FormatReadingTimeForFooter(DateTimeOffset timestampUtc)
        {
            var local = timestampUtc.ToLocalTime();
            return local.Date == DateTime.Now.Date
                ? local.ToString("HH:mm", CultureInfo.InvariantCulture)
                : local.ToString("dd.MM.yyyy HH:mm", CultureInfo.InvariantCulture);
        }

        private void SyncProfileStatesAndClients()
        {
            _config.EnsureMigrated();

            var validAccIds = new HashSet<string>(_config.Accounts.Select(a => a.AccountId), StringComparer.OrdinalIgnoreCase);
            foreach (var staleAccId in _clientsByAccount.Keys.Where(k => !validAccIds.Contains(k)).ToList())
            {
                try { _clientsByAccount[staleAccId].Dispose(); } catch { }
                _clientsByAccount.Remove(staleAccId);
            }
            foreach (var staleDexId in _dexcomClientsByAccount.Keys.Where(k => !validAccIds.Contains(k)).ToList())
            {
                try { _dexcomClientsByAccount[staleDexId].Dispose(); } catch { }
                _dexcomClientsByAccount.Remove(staleDexId);
            }
            foreach (var staleSchedId in _dexcomSchedules.Keys.Where(k => !validAccIds.Contains(k)).ToList())
                _dexcomSchedules.Remove(staleSchedId);

            foreach (var acc in _config.Accounts)
            {
                if (acc.ProviderType == GlucoseProviderType.DexcomShare)
                {
                    if (!_dexcomClientsByAccount.ContainsKey(acc.AccountId))
                        _dexcomClientsByAccount[acc.AccountId] = new DexcomShareService();
                    if (!_dexcomSchedules.ContainsKey(acc.AccountId))
                        _dexcomSchedules[acc.AccountId] = new DexcomAccountSchedule { NextPollUtc = DateTimeOffset.UtcNow };
                }
                else
                {
                    if (!_clientsByAccount.TryGetValue(acc.AccountId, out var existingLlu))
                    {
                        existingLlu = new LibreLinkUpClient();
                        existingLlu.RestoreSession(
                            acc.GetAuthToken(),
                            acc.AuthTokenExpiresEpoch,
                            acc.CachedAccountIdHash,
                            acc.CachedBaseUrl);
                        _clientsByAccount[acc.AccountId] = existingLlu;
                    }
                }
            }

            var validProfIds = new HashSet<string>(_config.Profiles.Select(p => p.ProfileId), StringComparer.OrdinalIgnoreCase);
            foreach (var staleProfId in _profileStates.Keys.Where(k => !validProfIds.Contains(k)).ToList())
                _profileStates.Remove(staleProfId);
            foreach (var prof in _config.Profiles)
            {
                if (!_profileStates.ContainsKey(prof.ProfileId))
                    _profileStates[prof.ProfileId] = new ProfileRuntimeState { ProfileId = prof.ProfileId };
            }
        }

        private void RearmDexcomPollTimer()
        {
            if (_isShuttingDown || _dexcomPollTimer == null) return;
            var dexIds = _config.Accounts
                .Where(a => a.ProviderType == GlucoseProviderType.DexcomShare &&
                            !string.IsNullOrWhiteSpace(a.Username) &&
                            !string.IsNullOrWhiteSpace(a.EncryptedPasswordBase64))
                .Select(a => a.AccountId)
                .ToList();
            if (dexIds.Count == 0)
            {
                _dexcomPollTimer.Stop();
                return;
            }
            DateTimeOffset now = DateTimeOffset.UtcNow;
            DateTimeOffset earliest = DateTimeOffset.MaxValue;
            foreach (var id in dexIds)
            {
                if (_dexcomSchedules.TryGetValue(id, out var sched))
                {
                    if (sched.NextPollUtc < earliest) earliest = sched.NextPollUtc;
                }
                else
                {
                    earliest = now.AddSeconds(5);
                }
            }
            double delaySec = earliest == DateTimeOffset.MaxValue ? 30.0 : (earliest - now).TotalSeconds;
            delaySec = Math.Clamp(delaySec, 5.0, 600.0);
            _dexcomPollTimer.Stop();
            _dexcomPollTimer.Interval = TimeSpan.FromSeconds(delaySec);
            _dexcomPollTimer.Start();
        }

        private ProfileRuntimeState GetOrCreateProfileState(string profileId)
        {
            if (!_profileStates.TryGetValue(profileId, out var st))
            {
                st = new ProfileRuntimeState { ProfileId = profileId };
                _profileStates[profileId] = st;
            }
            return st;
        }

        private ProfileRuntimeState? GetActiveProfileState()
        {
            var active = _config.GetActiveProfile();
            if (active == null) return null;
            return GetOrCreateProfileState(active.ProfileId);
        }

        private void SyncActiveStateToLegacyFields()
        {
            var st = GetActiveProfileState();
            if (st == null)
            {
                _latestReading = null;
                _activeAlarmKind = AlarmKind.None;
                _isLowAlarmSnoozedUntilNextCross = false;
                _isHighAlarmSnoozedUntilNextCross = false;
                _snoozeUntilUtc = null;
                _timedSnoozeDirection = AlarmKind.None;
                _criticalLowSnoozeUntilUtc = null;
                _activePredictiveDirection = PredictiveDirection.None;
                _activePredictiveMgDl = 0;
                _activePredictiveMinutesToCross = 0;
                _predictiveLowCooldownUntilUtc = null;
                _predictiveHighCooldownUntilUtc = null;
                _lastFetchFailed = false;
                _lastFetchAuthError = false;
                _lastShareDataMissing = false;
                _lastVisualSuppressed = true;
                return;
            }
            _latestReading = st.LatestReading;
            _lastStatusNote = st.LastStatusNote;
            _activeAlarmKind = st.ActiveAlarmKind;
            _isLowAlarmSnoozedUntilNextCross = st.IsLowAlarmSnoozedUntilNextCross;
            _isHighAlarmSnoozedUntilNextCross = st.IsHighAlarmSnoozedUntilNextCross;
            _snoozeUntilUtc = st.SnoozeUntilUtc;
            _timedSnoozeDirection = st.TimedSnoozeDirection;
            _criticalLowSnoozeUntilUtc = st.CriticalLowSnoozeUntilUtc;
            _activePredictiveDirection = st.ActivePredictiveDirection;
            _activePredictiveMgDl = st.ActivePredictiveMgDl;
            _activePredictiveMinutesToCross = st.ActivePredictiveMinutesToCross;
            _predictiveLowCooldownUntilUtc = st.PredictiveLowCooldownUntilUtc;
            _predictiveHighCooldownUntilUtc = st.PredictiveHighCooldownUntilUtc;
            _lastFetchFailed = st.LastFetchFailed;
            _lastFetchAuthError = st.LastFetchAuthError;
            _lastShareDataMissing = st.ShareDataMissing;
            _lastVisualSuppressed = st.LastVisualSuppressed;
        }

        private bool IsProfileAlarmSnoozedUntilNextCross(ProfileRuntimeState st) =>
            AlarmEngine.IsSnoozedUntilNextCross(ToAlarmState(st), _config.CriticalLowRealert);

        private bool IsProfileAlarmVisualAlertActive(ProfileRuntimeState st) =>
            AlarmEngine.IsVisualAlertActive(ToAlarmState(st), IsAlarmSuppressed(st.LatestReading), _config.EnableAlarms && _config.EnableVisualAlarm, DateTimeOffset.UtcNow, _config.CriticalLowRealert);

        private bool IsProfilePredictiveAlarmActive(ProfileRuntimeState st) =>
            !IsAlarmSuppressed(st.LatestReading) &&
            st.ActiveAlarmKind == AlarmKind.None &&
            _config.EnablePredictiveAlarms &&
            st.ActivePredictiveDirection != PredictiveDirection.None &&
            !IsPredictiveDirectionOnCooldown(st, st.ActivePredictiveDirection, DateTimeOffset.UtcNow);

        private bool IsAnyVisibleProfileAlarmVisualAlertActive()
        {
            if (!_config.EnableAlarms || !_config.EnableVisualAlarm) return false;
            foreach (var p in _config.GetVisibleTaskbarProfiles())
            {
                if (_profileStates.TryGetValue(p.ProfileId, out var st) && IsProfileAlarmVisualAlertActive(st))
                    return true;
            }
            return false;
        }

        private void UpdateAlarmStateForProfile(ProfileRuntimeState st)
        {
            st.LastEvaluatedLowThresholdMgDl = _config.LowThresholdMgDl;
            st.LastEvaluatedHighThresholdMgDl = _config.HighThresholdMgDl;
            ApplyAlarmState(st, AlarmEngine.Update(ToAlarmState(st), ToReadingSnapshot(st.LatestReading), BuildAlarmSettings(), DateTimeOffset.UtcNow));
        }

        private void UpdatePredictiveStateForProfile(ProfileRuntimeState st)
        {
            var nowUtc = DateTimeOffset.UtcNow;
            if (st.LatestReading == null ||
                IsAlarmSuppressed(st.LatestReading) ||
                !_config.EnablePredictiveAlarms)
            {
                st.ActivePredictiveDirection = PredictiveDirection.None;
                st.ActivePredictiveMgDl = 0;
                st.ActivePredictiveMinutesToCross = 0;
                if (!_config.EnablePredictiveAlarms)
                {
                    ClearPredictiveCooldowns(st);
                }
                else
                {
                    var snap = ToReadingSnapshot(st.LatestReading);
                    if (!AlarmEngine.ShouldRetainPredictiveCooldown(snap, st.PredictiveLowCooldownUntilUtc, nowUtc))
                        st.PredictiveLowCooldownUntilUtc = null;
                    if (!AlarmEngine.ShouldRetainPredictiveCooldown(snap, st.PredictiveHighCooldownUntilUtc, nowUtc))
                        st.PredictiveHighCooldownUntilUtc = null;
                }
                return;
            }

            if (st.PredictiveLowCooldownUntilUtc.HasValue && nowUtc >= st.PredictiveLowCooldownUntilUtc.Value)
                st.PredictiveLowCooldownUntilUtc = null;
            if (st.PredictiveHighCooldownUntilUtc.HasValue && nowUtc >= st.PredictiveHighCooldownUntilUtc.Value)
                st.PredictiveHighCooldownUntilUtc = null;

            // Active real alarm hides the predictive banner without wiping the 30-min predictive cooldown(s).
            if (st.ActiveAlarmKind != AlarmKind.None)
            {
                st.ActivePredictiveDirection = PredictiveDirection.None;
                st.ActivePredictiveMgDl = 0;
                st.ActivePredictiveMinutesToCross = 0;
                return;
            }

            if (st.LatestReading.TryEvaluatePredictiveAlert(
                    _config.PredictiveThresholdSource,
                    _config.PredictiveLeadMinutes,
                    _config.LowThresholdMgDl,
                    _config.HighThresholdMgDl,
                    _config.TargetLowMgDl,
                    _config.TargetHighMgDl,
                    out int direction,
                    out int minutesToCross,
                    out double predictedMgDl))
            {
                PredictiveDirection predDir = direction < 0 ? PredictiveDirection.Low : PredictiveDirection.High;
                if (IsPredictiveDirectionOnCooldown(st, predDir, nowUtc))
                {
                    st.ActivePredictiveDirection = PredictiveDirection.None;
                    st.ActivePredictiveMgDl = 0;
                    st.ActivePredictiveMinutesToCross = 0;
                    return;
                }
                st.ActivePredictiveDirection = predDir;
                st.ActivePredictiveMgDl = predictedMgDl;
                st.ActivePredictiveMinutesToCross = minutesToCross;
            }
            else
            {
                st.ActivePredictiveDirection = PredictiveDirection.None;
                st.ActivePredictiveMgDl = 0;
                st.ActivePredictiveMinutesToCross = 0;
            }
        }

        private void MergeHistory24hForProfile(ProfileRuntimeState st, GlucoseReading reading)
        {
            var cutoff24h = DateTimeOffset.UtcNow.AddHours(-24);
            foreach (var pt in reading.History)
            {
                if (pt.TimeUtc < cutoff24h) continue;
                long minuteKey = pt.TimeUtc.ToUnixTimeSeconds() / 60;
                st.HistoryCache24h[minuteKey] = pt;
            }
            var staleKeys = new List<long>();
            foreach (var kv in st.HistoryCache24h)
            {
                if (kv.Value.TimeUtc < cutoff24h)
                    staleKeys.Add(kv.Key);
            }
            foreach (long k in staleKeys)
                st.HistoryCache24h.Remove(k);

            reading.History.Clear();
            reading.History.AddRange(st.HistoryCache24h.Values);
            reading.History.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));
            reading.UpdateDeltaFromHistory();
            reading.UpdateEffectiveTrend(_config.TrendArrowMode, _config.StaleMinutes, _config.SensorDurationDays);
        }

        private List<ProfileUiSummary> BuildProfileSummaries()
        {
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            var list = new List<ProfileUiSummary>();
            foreach (var p in _config.Profiles)
            {
                var acc = _config.GetAccountForProfile(p);
                var st = GetOrCreateProfileState(p.ProfileId);
                var r = st.LatestReading;
                bool isExpired = r != null && r.ProviderType != GlucoseProviderType.DexcomShare && r.IsSensorExpired(_config.SensorDurationDays);
                bool isStale = r != null && r.AgeMinutes >= _config.StaleMinutes;
                bool suppressed = r == null || AlarmEngine.IsVisualSuppressed(isStale, isExpired, _config.EnableStaleGrayout);
                bool hasAlarm = !suppressed && _config.EnableAlarms && st.ActiveAlarmKind != AlarmKind.None;
                bool isLowAlarm = hasAlarm && IsLowAlarmKind(st.ActiveAlarmKind);
                bool isHighAlarm = hasAlarm && st.ActiveAlarmKind == AlarmKind.High;
                bool showLow = isLowAlarm || (!isHighAlarm && r != null && r.ValueMgDl < _config.TargetLowMgDl);
                bool showHigh = !isLowAlarm && (isHighAlarm || (r != null && r.ValueMgDl > _config.TargetHighMgDl));
                bool isOledTheme = ResolveThemeKind() == ResolvedThemeKind.Oled;
                string dotHex = suppressed
                    ? (isOledTheme ? "#525252" : "#94A3B8")
                    : showLow
                        ? (isOledTheme ? "#C94A4A" : "#F43F5E")
                        : showHigh
                            ? (isOledTheme ? "#C98A2E" : "#F59E0B")
                            : (isOledTheme ? "#3BA55C" : "#10B981");
                list.Add(new ProfileUiSummary
                {
                    ProfileId = p.ProfileId,
                    AccountId = p.AccountId,
                    DisplayName = p.GetDisplayName(acc?.Username),
                    DotColorHex = dotHex,
                    HasAlarm = hasAlarm,
                    IsLowAlarm = isLowAlarm,
                    HasPredictive = IsProfilePredictiveAlarmActive(st),
                    IsStale = suppressed,
                    ValueText = r != null ? $"{r.FormatValue(useMmol)} {(useMmol ? "mmol/l" : "mg/dl")}" : "--",
                    AgeLong = r != null ? r.FormatAge(_config.AgeFormat).Long : string.Empty,
                    IsFetchError = st.LastFetchFailed
                });
            }
            return list;
        }

        private bool IsAlarmVisualAlertActive =>
            AlarmEngine.IsVisualAlertActive(
                new AlarmState(_activeAlarmKind, _isLowAlarmSnoozedUntilNextCross, _isHighAlarmSnoozedUntilNextCross, _snoozeUntilUtc, _timedSnoozeDirection, _criticalLowSnoozeUntilUtc),
                IsAlarmSuppressed(_latestReading),
                _config.EnableAlarms && _config.EnableVisualAlarm,
                DateTimeOffset.UtcNow,
                _config.CriticalLowRealert);

        private bool ShouldBlinkTimerRun =>
            (_wizardDemoActive && _wizardDemoMode == AlarmVisualMode.Blink) ||
            (!_wizardDemoActive && _config.AlarmVisualMode == AlarmVisualMode.Blink && IsAnyVisibleProfileAlarmVisualAlertActive());

        private void SyncBlinkTimerState()
        {
            if (ShouldBlinkTimerRun)
            {
                if (!_blinkTimer.IsEnabled)
                    _blinkTimer.Start();
            }
            else
            {
                if (_blinkTimer.IsEnabled)
                    _blinkTimer.Stop();
                if (!_wizardDemoActive)
                    _blinkPhase = false;
            }
        }

        private void StartWizardAlarmDemo(AlarmVisualMode mode)
        {
            if (_isShuttingDown) return;
            _wizardDemoActive = true;
            _wizardDemoMode = mode;
            _blinkPhase = true;
            SyncBlinkTimerState();
            _wizardDemoTimer.Stop();
            _wizardDemoTimer.Start();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderTaskbarAndTrayOnly();
        }

        private void StopWizardAlarmDemo()
        {
            _wizardDemoTimer?.Stop();
            if (!_wizardDemoActive)
                return;
            _wizardDemoActive = false;
            _blinkPhase = false;
            SyncBlinkTimerState();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderTaskbarAndTrayOnly();
        }

        private ResolvedThemeKind ResolveThemeKind() => _config.Theme switch
        {
            TaskbarThemeMode.Oled => ResolvedThemeKind.Oled,
            TaskbarThemeMode.Dark => ResolvedThemeKind.Dark,
            TaskbarThemeMode.Light => ResolvedThemeKind.Light,
            _ => Win32TaskbarHelper.IsWindowsTaskbarDark() ? ResolvedThemeKind.Dark : ResolvedThemeKind.Light
        };

        private (int TaskbarHeightPhys, double TbScale) GetTaskbarMetricsForWidget(TaskbarWidgetWindow widget)
        {
            double fallbackScale = widget.TargetMonitorDpi > 0 ? widget.TargetMonitorDpi / 96.0 : 1.0;
            if (Win32TaskbarHelper.TryGetTaskbarMetricsPhysical(
                widget.TargetTaskbarHwnd,
                widget.TargetMonitorHandle,
                out _,
                out int tbTop,
                out _,
                out int tbBottom,
                out _,
                out double tbScale))
            {
                int tbH = Math.Max(1, tbBottom - tbTop);
                double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1) ? tbScale : fallbackScale;
                return (tbH, safeScale);
            }
            return ((int)Math.Round(48.0 * fallbackScale), fallbackScale);
        }

        private void ApplyPixelShiftToAllWidgets()
        {
            foreach (var w in _widgets.ToArray())
                w.ApplyPixelShift(0, 0);
            UpdateTaskbarPosition(forceAnchor: true);
        }

        private void SyncPixelShiftTimerState()
        {
            if (_pixelShiftTimer == null) return;
            if (_config.OledPixelShift)
            {
                if (!_pixelShiftTimer.IsEnabled)
                    _pixelShiftTimer.Start();
            }
            else
            {
                if (_pixelShiftTimer.IsEnabled)
                    _pixelShiftTimer.Stop();
                _pixelShiftStep = 0;
            }
            ApplyPixelShiftToAllWidgets();
        }

        private void UpdateAgeTimerInterval()
        {
            if (_ageTimer == null) return;
            bool needFastTick =
                (_flyout != null && _flyout.IsVisible && _flyout.IsDataTabVisible) ||
                ShouldBlinkTimerRun ||
                (_config.ShowAgeInTaskbar && _config.AgeFormat == AgeDisplayMode.Seconds);
            TimeSpan desired = needFastTick ? TimeSpan.FromSeconds(1) : TimeSpan.FromSeconds(15);
            if (_ageTimer.Interval != desired)
            {
                _ageTimer.Interval = desired;
            }
        }

        private TaskbarWidgetWindow CreateWidgetWindow(MonitorDisplayInfo display, string profileId)
        {
            var w = new TaskbarWidgetWindow
            {
                ProfileId = profileId,
                TargetTaskbarHwnd = display.TaskbarHwnd,
                TargetMonitorHandle = display.MonitorHandle,
                TargetDisplayNumber = display.DisplayNumber,
                TargetHardwareId = display.HardwareId,
                TargetMonitorDpi = Win32TaskbarHelper.GetMonitorEffectiveDpi(display.MonitorHandle, display.TaskbarHwnd),
                IsSecondaryTaskbar = !display.IsPrimary
            };
            w.Clicked += src => HandlePrimaryOverlayClick(src);
            w.OpenSettingsRequested += src =>
            {
                if (!string.IsNullOrWhiteSpace(src.ProfileId) && !string.Equals(_config.ActiveProfileId, src.ProfileId, StringComparison.OrdinalIgnoreCase))
                {
                    _config.ActiveProfileId = src.ProfileId;
                    try { _config.Save(); } catch { }
                    SyncActiveStateToLegacyFields();
                    RenderVisualState();
                }
                if (_flyout.IsWizardActive)
                {
                    if (!_flyout.IsVisible)
                        ShowFlyout(src);
                    else
                        _flyout.Activate();
                    return;
                }
                ShowFlyout(src, targetTab: "settings");
            };
            w.AcknowledgeAlarmRequested += src => AcknowledgeUntilNormalForWidget(src);
            w.RefreshRequested += async () => await RefreshDataAsync();
            w.ExitRequested += ShutdownApp;
            w.WidgetSizeChanged += src => UpdateTaskbarPosition(forceAnchor: true);
            w.ReanchorRequested += src => UpdateTaskbarPosition(forceAnchor: true);
            return w;
        }

        private void SyncWidgetInstances()
        {
            if (_isShuttingDown || _isSyncingWidgets) return;
            _isSyncingWidgets = true;
            try
            {
                SyncProfileStatesAndClients();
                bool clearedTempFallback = false;
                var targets = _config.Placement == PlacementMode.TrayOnly
                    ? new List<MonitorDisplayInfo>()
                    : Win32TaskbarHelper.ResolveTargetDisplays(_config, out clearedTempFallback);

                if (clearedTempFallback)
                {
                    try { _config.Save(); } catch { }
                    _flyout?.SyncDisplaySelectionFromConfig();
                }

                var visibleProfiles = _config.GetVisibleTaskbarProfiles();
                if (visibleProfiles.Count == 0)
                {
                    visibleProfiles.Add(new GlucoseProfile { ProfileId = string.Empty, ShowOnTaskbar = true });
                }

                var remainingExisting = new List<TaskbarWidgetWindow>(_widgets);
                var nextWidgets = new List<TaskbarWidgetWindow>();
                bool changed = false;

                foreach (var display in targets)
                {
                    uint targetDpi = Win32TaskbarHelper.GetMonitorEffectiveDpi(display.MonitorHandle, display.TaskbarHwnd);
                    foreach (var prof in visibleProfiles)
                    {
                        TaskbarWidgetWindow? match = null;
                        for (int i = 0; i < remainingExisting.Count; i++)
                        {
                            var candidate = remainingExisting[i];
                            if (candidate.IsClosed)
                                continue;
                            bool dpiVisualMatches = true;
                            var ps = PresentationSource.FromVisual(candidate);
                            if (ps?.CompositionTarget != null)
                            {
                                double m22 = ps.CompositionTarget.TransformToDevice.M22;
                                if (m22 > 0.1 && double.IsFinite(m22))
                                {
                                    uint visualDpi = (uint)Math.Max(96, Math.Round(m22 * 96.0));
                                    if (Math.Abs((int)visualDpi - (int)targetDpi) >= 4)
                                        dpiVisualMatches = false;
                                }
                            }

                            if (candidate.TargetTaskbarHwnd == display.TaskbarHwnd &&
                                candidate.TargetMonitorHandle == display.MonitorHandle &&
                                string.Equals(candidate.TargetHardwareId, display.HardwareId, StringComparison.OrdinalIgnoreCase) &&
                                string.Equals(candidate.ProfileId, prof.ProfileId, StringComparison.OrdinalIgnoreCase) &&
                                candidate.TargetMonitorDpi == targetDpi &&
                                dpiVisualMatches)
                            {
                                match = candidate;
                                remainingExisting.RemoveAt(i);
                                break;
                            }
                        }

                        if (match != null)
                        {
                            match.TargetDisplayNumber = display.DisplayNumber;
                            match.IsSecondaryTaskbar = !display.IsPrimary;
                            match.RefreshTranslations();
                            nextWidgets.Add(match);
                        }
                        else
                        {
                            var created = CreateWidgetWindow(display, prof.ProfileId);
                            nextWidgets.Add(created);
                            changed = true;
                        }
                    }
                }

                foreach (var obsolete in remainingExisting)
                {
                    changed = true;
                    if (obsolete.IsClosed)
                        continue;
                    try
                    {
                        obsolete.HidePrepared();
                        obsolete.Close();
                    }
                    catch (Exception ex)
                    {
                        LogLocalError("SyncWidgetInstances.CloseObsolete", ex);
                    }
                }

                _widgets.Clear();
                _widgets.AddRange(nextWidgets);

                if (changed)
                {
                    _lastWidgetSignature = string.Empty;
                    foreach (var w in _widgets.ToArray())
                        ApplyCurrentStateToWidget(w);
                }

                UpdateWizardLockTooltips();

                Win32TaskbarHelper.InstallForegroundZOrderHooks(_widgets);
            }
            catch (Exception ex)
            {
                LogLocalError("SyncWidgetInstances", ex);
            }
            finally
            {
                _isSyncingWidgets = false;
            }
        }

        private void RefreshAllWidgetTranslations()
        {
            foreach (var w in _widgets.ToArray())
                w.RefreshTranslations();
            UpdateWizardLockTooltips();
        }

        private void UpdateWizardLockTooltips()
        {
            bool wiz = _flyout != null && _flyout.IsWizardActive;
            string? wizTip = wiz ? Truncate63(L.T("WizActiveTooltip")) : null;
            foreach (var w in _widgets.ToArray())
                w.SetWizardTooltip(wizTip);
            if (_trayIcon != null)
            {
                if (wiz)
                {
                    _lastTooltip = wizTip!;
                    _trayIcon.Text = wizTip!;
                }
                else if (_latestReading == null)
                {
                    _lastTooltip = Truncate63(L.T("TrayWaiting"));
                    _trayIcon.Text = _lastTooltip;
                }
                else
                {
                    RenderTaskbarAndTrayOnly();
                }
            }
        }

        private void EnsureAllWidgetsAboveTaskbar()
        {
            if (_isShuttingDown || _widgets.Count == 0) return;
            Win32TaskbarHelper.EnsureWidgetsAboveTaskbar(_widgets.ToArray(), allowReshowFallback: false);
        }

        private void ApplyCurrentStateToWidget(TaskbarWidgetWindow widget)
        {
            ResolvedThemeKind theme = ResolveThemeKind();
            bool isOled = theme == ResolvedThemeKind.Oled;
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";

            var profile = _config.Profiles.FirstOrDefault(p => string.Equals(p.ProfileId, widget.ProfileId, StringComparison.OrdinalIgnoreCase));
            var account = _config.GetAccountForProfile(profile);
            bool showProfileName = profile != null && profile.ResolveShowNameInWidget(_config.Profiles.Count);
            string profileName = profile != null ? profile.GetDisplayName(account?.Username) : string.Empty;

            ProfileRuntimeState? st = !string.IsNullOrWhiteSpace(widget.ProfileId) && _profileStates.TryGetValue(widget.ProfileId, out var foundSt)
                ? foundSt
                : GetActiveProfileState();
            GlucoseReading? reading = st?.LatestReading ?? (_config.Profiles.Count <= 1 ? _latestReading : null);

            if (reading == null)
            {
                bool demoInvertNull = _wizardDemoActive && (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase);
                Media.Color nullColor = _wizardDemoActive
                    ? (isOled ? Media.Color.FromRgb(201, 138, 46) : Media.Color.FromRgb(245, 158, 11))
                    : (isOled ? Media.Color.FromRgb(82, 82, 82) : Media.Color.FromRgb(148, 163, 184));
                var (tbHeightPhysNull, tbScaleNull) = GetTaskbarMetricsForWidget(widget);
                bool isTaskbarDarkNull = Win32TaskbarHelper.IsWindowsTaskbarDark();
                widget.UpdateDisplay(
                    "--",
                    unitStr,
                    string.Empty,
                    -1,
                    "0 m",
                    nullColor,
                    _config.WidgetSize,
                    _config.WidgetBorderWidth,
                    _config.ShowUnitInTaskbar,
                    false,
                    _config.ShowAgeInTaskbar,
                    theme,
                    !_wizardDemoActive,
                    demoInvertNull,
                    _wizardDemoActive,
                    _wizardDemoActive,
                    false,
                    profileName,
                    showProfileName,
                    _config.WidgetFrameMode,
                    _config.FramelessAlarmStyle,
                    _config.WidgetMainFontSize,
                    _config.WidgetSecondaryFontSize,
                    tbHeightPhysNull,
                    tbScaleNull,
                    _config.OledPixelShift,
                    false,
                    isTaskbarDarkNull,
                    _wizardDemoActive);
                widget.ApplyPixelShift(0, 0);
                return;
            }

            string valueStr = reading.FormatValue(useMmol);
            var age = reading.FormatAge(_config.AgeFormat);
            bool isGrayed = !_wizardDemoActive && IsAlarmSuppressed(reading);
            bool showDelta = _config.ShowDeltaInTaskbar && reading.HasDelta && !isGrayed;
            string deltaStr = showDelta ? reading.FormatDeltaWidget(useMmol) : string.Empty;
            AlarmKind pAlarm = st?.ActiveAlarmKind ?? _activeAlarmKind;
            bool pSnoozed = st != null ? IsProfileAlarmSnoozedUntilNextCross(st) : IsCurrentAlarmSnoozedUntilNextCross();
            DateTimeOffset? pSnoozeUntil = st != null
                ? AlarmEngine.GetActiveTimedSnoozeUntilUtc(ToAlarmState(st), DateTimeOffset.UtcNow, _config.CriticalLowRealert)
                : GetCurrentActiveTimedSnoozeUntilUtc(DateTimeOffset.UtcNow);
            bool pVisualAlert = st != null ? IsProfileAlarmVisualAlertActive(st) : IsAlarmVisualAlertActive;
            bool pPred = st != null ? IsProfilePredictiveAlarmActive(st) : IsPredictiveAlarmActive;

            bool hasExceedingAlarm = !isGrayed && _config.EnableAlarms && pAlarm != AlarmKind.None;
            bool hasUnackAlarm = hasExceedingAlarm && !pSnoozed;
            bool isAlarmLow = hasExceedingAlarm && IsLowAlarmKind(pAlarm);
            bool isAlarmHigh = hasExceedingAlarm && pAlarm == AlarmKind.High;
            bool showLowColor = isAlarmLow || (!isAlarmHigh && reading.ValueMgDl < _config.TargetLowMgDl);
            bool showHighColor = !isAlarmLow && (isAlarmHigh || reading.ValueMgDl > _config.TargetHighMgDl);
            bool isTimedSnoozed = !_wizardDemoActive && hasUnackAlarm && pSnoozeUntil.HasValue && pSnoozeUntil.Value > DateTimeOffset.UtcNow;
            bool isFrameless = _config.WidgetFrameMode == WidgetFrameMode.Frameless;
            bool showAlarmBorder = WidgetLayoutPolicy.ShouldShowAlarmBorder(
                isWizardDemo: _wizardDemoActive,
                isFrameless: isFrameless,
                hasUnackAlarm: hasUnackAlarm,
                isTimedSnoozed: isTimedSnoozed,
                keepIndicatorOnTimedSnooze: _config.KeepBorderOnTimedSnooze);
            bool highlightValueDuringTimedSnooze = WidgetLayoutPolicy.ShouldHighlightValueDuringTimedSnooze(
                isFrameless: isFrameless,
                hasUnackAlarm: hasUnackAlarm,
                isTimedSnoozed: isTimedSnoozed,
                keepIndicatorOnTimedSnooze: _config.KeepBorderOnTimedSnooze);
            bool flashInvert = _wizardDemoActive
                ? (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase)
                : (pVisualAlert && (_config.AlarmVisualMode == AlarmVisualMode.Solid || _blinkPhase));
            bool isPredictiveAlarm = !_wizardDemoActive && pPred;

            Media.Color lowCol = isOled ? Media.Color.FromRgb(201, 74, 74) : Media.Color.FromRgb(244, 63, 94);
            Media.Color highCol = isOled ? Media.Color.FromRgb(201, 138, 46) : Media.Color.FromRgb(245, 158, 11);
            Media.Color okCol = isOled ? Media.Color.FromRgb(59, 165, 92) : Media.Color.FromRgb(16, 185, 129);
            Media.Color wpfColor = _wizardDemoActive
                ? (showLowColor ? lowCol : highCol)
                : (showLowColor ? lowCol : showHighColor ? highCol : okCol);

            int trendCode = reading.EffectiveTrendCode;

            var (tbHeightPhys, tbScale) = GetTaskbarMetricsForWidget(widget);
            bool isTaskbarDark = Win32TaskbarHelper.IsWindowsTaskbarDark();
            widget.UpdateDisplay(
                valueStr,
                unitStr,
                deltaStr,
                trendCode,
                age.Compact,
                wpfColor,
                _config.WidgetSize,
                _config.WidgetBorderWidth,
                _config.ShowUnitInTaskbar,
                showDelta,
                _config.ShowAgeInTaskbar,
                theme,
                isGrayed,
                flashInvert,
                _wizardDemoActive || hasUnackAlarm,
                showAlarmBorder,
                isPredictiveAlarm,
                profileName,
                showProfileName,
                _config.WidgetFrameMode,
                _config.FramelessAlarmStyle,
                _config.WidgetMainFontSize,
                _config.WidgetSecondaryFontSize,
                tbHeightPhys,
                tbScale,
                _config.OledPixelShift,
                highlightValueDuringTimedSnooze,
                isTaskbarDark,
                _wizardDemoActive || pVisualAlert);
            widget.ApplyPixelShift(0, 0);
        }

        private void OnDisplayTopologyChanged()
        {
            _lastWidgetSignature = string.Empty;
            SyncWidgetInstances();
            _flyout?.RefreshMonitorCombos();
            RenderVisualState();
            UpdateTaskbarPosition(forceAnchor: true);
        }

        private void TryCleanupOldExecutable(bool scheduleRetryIfLocked)
        {
            try
            {
                string? currentExe = Environment.ProcessPath;
                if (string.IsNullOrWhiteSpace(currentExe)) return;
                string oldExePath = currentExe + ".old";
                if (!File.Exists(oldExePath)) return;
                try
                {
                    File.Delete(oldExePath);
                }
                catch (Exception) when (scheduleRetryIfLocked)
                {
                    _ = Task.Run(async () =>
                    {
                        int[] delaysMs = { 600, 1800, 4000 };
                        foreach (int delay in delaysMs)
                        {
                            await Task.Delay(delay);
                            try
                            {
                                if (!File.Exists(oldExePath))
                                    return;
                                File.Delete(oldExePath);
                                return;
                            }
                            catch { }
                        }
                    });
                }
            }
            catch { }
        }

        private void CloseStartupSplash(bool forceImmediate = false)
        {
            if (_startupSplash == null) return;
            if (!forceImmediate && !_isShuttingDown)
            {
                double elapsedMs = (DateTime.UtcNow - _startupSplashShownUtc).TotalMilliseconds;
                if (elapsedMs < StartupSplashMinDurationMs)
                {
                    if (_startupSplashCloseTimer == null)
                    {
                        double remainingMs = Math.Max(20, StartupSplashMinDurationMs - elapsedMs);
                        _startupSplashCloseTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(remainingMs) };
                        _startupSplashCloseTimer.Tick += (_, _) =>
                        {
                            _startupSplashCloseTimer?.Stop();
                            _startupSplashCloseTimer = null;
                            CloseStartupSplash(forceImmediate: true);
                        };
                        _startupSplashCloseTimer.Start();
                    }
                    return;
                }
            }
            try
            {
                _startupSplashCloseTimer?.Stop();
                _startupSplashCloseTimer = null;
            }
            catch { }
            try
            {
                _startupSplash.Close();
            }
            catch { }
            _startupSplash = null;
        }

        private void SaveOnlyActiveProfileId(string profileId)
        {
            if (_isShuttingDown) return;
            try
            {
                var diskCfg = AppConfig.Load();
                diskCfg.ActiveProfileId = profileId;
                diskCfg.Save();
            }
            catch { }
        }

        private void RegisterActivateInstanceEvent()
        {
            if (_activateInstanceEvent != null) return;
            _activateInstanceEvent = new EventWaitHandle(false, EventResetMode.AutoReset, ActivateInstanceEventName);
            _activateInstanceWaitHandle = ThreadPool.RegisterWaitForSingleObject(
                _activateInstanceEvent,
                (_, timedOut) =>
                {
                    if (timedOut) return;
                    Dispatcher.BeginInvoke(() =>
                    {
                        if (_isShuttingDown) return;
                        if (_activeDisclaimerDialog != null && _activeDisclaimerDialog.IsVisible)
                        {
                            if (_activeDisclaimerDialog.WindowState == WindowState.Minimized)
                                _activeDisclaimerDialog.WindowState = WindowState.Normal;
                            _activeDisclaimerDialog.Activate();
                            return;
                        }
                        if (_flyout == null) return;
                        if (_flyout.IsVisible && _flyout.Opacity >= 0.99 && _flyout.Left > -5000 && _flyout.Top > -5000)
                        {
                            _flyout.BringToForeground();
                            return;
                        }
                        ShowFlyout(sourceWidget: null, targetTab: _flyout.IsWizardActive ? null : "default");
                    });
                },
                null,
                Timeout.Infinite,
                false);
        }

        private bool CompleteUpdateHandoffIfNeeded()
        {
            if (_ownsSingleInstanceMutex)
                return true;

            try
            {
                if (EventWaitHandle.TryOpenExisting(UpdateHandoffReadyEventName, out var readyEvt))
                {
                    using (readyEvt)
                    {
                        readyEvt.Set();
                    }
                }
            }
            catch { }

            if (_singleInstanceMutex == null)
                return false;

            bool acquired;
            try
            {
                acquired = _singleInstanceMutex.WaitOne(TimeSpan.FromSeconds(10), false);
            }
            catch (AbandonedMutexException)
            {
                acquired = true;
            }

            if (!acquired)
            {
                ShutdownApp();
                return false;
            }

            _ownsSingleInstanceMutex = true;
            if (_trayIcon != null)
                _trayIcon.Visible = true;
            RegisterActivateInstanceEvent();
            _toastService?.StartIpcServer();
            TryCleanupOldExecutable(true);
            return true;
        }

        protected override async void OnStartup(StartupEventArgs e)
        {
            try
            {
                SetCurrentProcessExplicitAppUserModelID(AppUserModelId);
            }
            catch { }

            base.OnStartup(e);

            DispatcherUnhandledException += (_, args) =>
            {
                LogLocalError("DispatcherUnhandledException", args.Exception);
                if (!_isShuttingDown && args.Exception is not OutOfMemoryException)
                    args.Handled = true;
            };
            AppDomain.CurrentDomain.UnhandledException += (_, args) =>
                LogLocalError("DomainUnhandledException", args.ExceptionObject as Exception);
            TaskScheduler.UnobservedTaskException += (_, args) =>
            {
                LogLocalError("UnobservedTaskException", args.Exception);
                args.SetObserved();
            };

            bool afterUpdate = e.Args != null &&
                Array.Exists(e.Args, a => string.Equals(a, "--after-update", StringComparison.OrdinalIgnoreCase));

            _singleInstanceMutex = new Mutex(false, SingleInstanceMutexName, out _);
            bool hasUpdateHandoff = false;
            if (afterUpdate)
            {
                try
                {
                    if (EventWaitHandle.TryOpenExisting(UpdateHandoffReadyEventName, out var existingReady))
                    {
                        existingReady.Dispose();
                        hasUpdateHandoff = true;
                    }
                }
                catch { }
            }

            if (!hasUpdateHandoff)
            {
                bool acquiredMutex;
                try
                {
                    acquiredMutex = afterUpdate
                        ? _singleInstanceMutex.WaitOne(TimeSpan.FromSeconds(10), false)
                        : _singleInstanceMutex.WaitOne(0, false);
                }
                catch (AbandonedMutexException)
                {
                    acquiredMutex = true;
                }

                if (!acquiredMutex)
                {
                    if (!afterUpdate)
                    {
                        string? protocolArg = e.Args?.FirstOrDefault(a =>
                            !string.IsNullOrWhiteSpace(a) &&
                            a.Trim().StartsWith("librebar11:", StringComparison.OrdinalIgnoreCase));
                        string ipcPayload = !string.IsNullOrWhiteSpace(protocolArg) ? protocolArg.Trim() : "OPEN";
                        bool sentViaPipe = ToastNotificationService.TrySendToRunningInstance(ipcPayload);
                        if (!sentViaPipe)
                        {
                            try
                            {
                                if (EventWaitHandle.TryOpenExisting(ActivateInstanceEventName, out var existingEvt))
                                {
                                    using (existingEvt)
                                    {
                                        existingEvt.Set();
                                    }
                                }
                            }
                            catch { }
                        }
                    }
                    _singleInstanceMutex.Dispose();
                    _singleInstanceMutex = null;
                    Shutdown();
                    return;
                }

                _ownsSingleInstanceMutex = true;
                TryCleanupOldExecutable(afterUpdate);
                RegisterActivateInstanceEvent();
            }

            _audioService = new AlarmAudioService();
            _toastService = new ToastNotificationService(msg => LogLocalError("ToastNotification", new InvalidOperationException(msg)));
            _toastService.ProtocolCommandReceived += HandleToastProtocolCommand;
            if (_ownsSingleInstanceMutex)
                _toastService.StartIpcServer();

            _config = AppConfig.Load();
            L.SetLanguage(_config.Language);
            if (!string.IsNullOrEmpty(AppConfig.LastCorruptedConfigBackupPath))
            {
                try
                {
                    System.Windows.MessageBox.Show(
                        L.F("ConfigCorruptedBody", AppConfig.LastCorruptedConfigBackupPath),
                        L.T("ConfigCorruptedTitle"),
                        System.Windows.MessageBoxButton.OK,
                        System.Windows.MessageBoxImage.Warning);
                }
                catch { }
            }
            Win32TaskbarHelper.MigrateLegacyMonitorTarget(_config);
            _toastService.SyncRegistrationForConfig(_config);

            if (!afterUpdate)
            {
                try
                {
                    _startupSplash = new StartupSplashWindow(ResolveThemeKind());
                    _startupSplashShownUtc = DateTime.UtcNow;
                    _startupSplash.Show();
                    Dispatcher.Invoke(() => { }, DispatcherPriority.Render);
                }
                catch
                {
                    CloseStartupSplash(forceImmediate: true);
                }
            }

            if (!_config.DisclaimerAccepted)
            {
                if (!CompleteUpdateHandoffIfNeeded())
                {
                    CloseStartupSplash(forceImmediate: true);
                    return;
                }
                if (_startupSplash != null)
                {
                    double elapsedMs = (DateTime.UtcNow - _startupSplashShownUtc).TotalMilliseconds;
                    if (elapsedMs < StartupSplashMinDurationMs)
                    {
                        await Task.Delay((int)Math.Ceiling(StartupSplashMinDurationMs - elapsedMs));
                    }
                    CloseStartupSplash(forceImmediate: true);
                }
                var disclaimerDialog = new DisclaimerDialogWindow(ResolveThemeKind());
                _activeDisclaimerDialog = disclaimerDialog;
                bool? accepted = disclaimerDialog.ShowDialog();
                _activeDisclaimerDialog = null;
                if (accepted != true)
                {
                    Shutdown();
                    return;
                }
                _config.DisclaimerAccepted = true;
                _config.DisclaimerVersion = "1.0";
                _config.DisclaimerAcceptedAtUtc = DateTimeOffset.UtcNow.ToString("O");
                _config.Save();
            }

            if (_config.StartWithWindows)
            {
                try
                {
                    Win32TaskbarHelper.SetAutoStart(true);
                }
                catch (Exception ex)
                {
                    LogLocalError("OnStartup.SyncAutoStart", ex);
                }
            }

            _lastStatusNote = L.T("DataFooterReady");
            _client = new LibreLinkUpClient();

            _flyout = new FlyoutWindow(_config);
            _flyout.SuppressDeactivateHideCheck = hwnd =>
                _toastService != null &&
                _toastService.HasActiveToasts &&
                (hwnd != IntPtr.Zero
                    ? Win32TaskbarHelper.IsShellOverlayWindowPublic(hwnd)
                    : Win32TaskbarHelper.IsForegroundShellOverlayWindow());
            _flyout.SettingsPreviewSuspended += () =>
            {
                L.SetLanguage(_config.Language);
                RefreshTrayContextMenuTexts();
                SyncWidgetInstances();
                RefreshAllWidgetTranslations();
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                UpdateAgeTimerInterval();
                SyncPixelShiftTimerState();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
            };
            new System.Windows.Interop.WindowInteropHelper(_flyout).EnsureHandle();
            Win32TaskbarHelper.EnsureTaskbarCreatedHook(_flyout);
            _alarmMenu = new AlarmMenuWindow();

            _flyout.ConfigSaved += async (shouldReconnect) =>
            {
                L.SetLanguage(_config.Language);
                RefreshTrayContextMenuTexts();
                SyncWidgetInstances();
                RefreshAllWidgetTranslations();
                _consecutiveFetchFailures = 0;
                _pollTimer.Interval = TimeSpan.FromSeconds(Math.Clamp(_config.PollIntervalSeconds, 60, 300));
                if (shouldReconnect)
                {
                    _client.ResetSession();
                    foreach (var c in _clientsByAccount.Values)
                        c.ResetSession();
                    foreach (var acc in _config.Accounts)
                    {
                        if (acc.ProviderType == GlucoseProviderType.LibreLinkUp)
                        {
                            acc.ClearCachedSession();
                            SaveOnlyAccountSession(acc);
                        }
                    }
                    _lluNextPollUtcByAccount.Clear();
                    _lluRateLimitFailuresByAccount.Clear();
                    _authBlockedAccountIds.Clear();
                }
                foreach (var st in _profileStates.Values)
                {
                    UpdateAlarmStateForProfile(st);
                    UpdatePredictiveStateForProfile(st);
                }
                SyncActiveStateToLegacyFields();
                if (_latestReading != null && !_lastFetchFailed)
                {
                    _lastStatusNote = L.F("DataFooterUpdated", FormatReadingTimeForFooter(_latestReading.TimestampUtc));
                }
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                UpdateAgeTimerInterval();
                SyncPixelShiftTimerState();
                _toastService.RemoveTestToast();
                _toastService.SyncRegistrationForConfig(_config);
                SyncAlarmAudioAndToasts();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
                if (shouldReconnect)
                    await RefreshDataAsync(allowCoalesce: false);
            };

            _flyout.SettingsLivePreviewRequested += () =>
            {
                L.SetLanguage(_config.Language);
                RefreshTrayContextMenuTexts();
                SyncWidgetInstances();
                RefreshAllWidgetTranslations();
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                UpdateAgeTimerInterval();
                SyncPixelShiftTimerState();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
            };

            _flyout.WizardLivePreviewRequested += () =>
            {
                L.SetLanguage(_config.Language);
                RefreshTrayContextMenuTexts();
                SyncWidgetInstances();
                RefreshAllWidgetTranslations();
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                UpdateAgeTimerInterval();
                SyncPixelShiftTimerState();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
            };
            _flyout.WizardAlarmDemoRequested += StartWizardAlarmDemo;
            _flyout.WizardAlarmDemoStopped += StopWizardAlarmDemo;
            _audioService.PreviewStateChanged += (playing, channel) =>
                Dispatcher.BeginInvoke(() => _flyout.SetSoundPreviewState(playing, channel));
            _audioService.CustomSoundFallbackOccurred += channel =>
                Dispatcher.BeginInvoke(() => _flyout.ShowSoundFallbackWarning(channel));
            _audioService.PlaybackEnded += () =>
                Dispatcher.BeginInvoke(() =>
                {
                    if (!_isShuttingDown)
                        SyncAlarmAudioAndToasts();
                });
            _flyout.SoundPreviewRequested += (channel, key, customPath) =>
                _audioService.PlayPreview(key, customPath, channel);
            _flyout.SoundPreviewStopRequested += () =>
            {
                if (_audioService.IsPreviewPlaying)
                    _audioService.StopImmediately();
            };
            _flyout.WizardTestToastRequested += includeName =>
            {
                string title = includeName
                    ? L.F("ToastTestTitleWithName", L.T("ToastTestSampleName"))
                    : L.T("ToastTestTitle");
                _toastService.ShowWizardTestToast(title, L.T("ToastTestBody"), L.T("ToastTestDismissBtn"));
            };
            _flyout.WizardCancelledOrClosed += () =>
            {
                _toastService.RemoveTestToast();
                _toastService.SyncRegistrationForConfig(_config);
            };

            _flyout.WizardConnectRequested += async (providerType, email, password, region, customName) =>
            {
                await HandleConnectOrAddAccountAsync(providerType, email, password, region, customName, fromWizard: true);
            };

            _flyout.AddAccountRequested += async (providerType, email, password, region, customName) =>
            {
                await HandleConnectOrAddAccountAsync(providerType, email, password, region, customName, fromWizard: false);
            };

            _flyout.RemoveAccountRequested += HandleRemoveAccountRequested;

            _flyout.ActiveProfileSelected += profileId =>
            {
                if (string.IsNullOrWhiteSpace(profileId)) return;
                if (!_config.Profiles.Any(p => string.Equals(p.ProfileId, profileId, StringComparison.OrdinalIgnoreCase))) return;
                _config.ActiveProfileId = profileId;
                SaveOnlyActiveProfileId(profileId);
                SyncActiveStateToLegacyFields();
                _lastTrayMenuSignature = string.Empty;
                RenderVisualState();
            };

            _flyout.ProfileSettingsChanged += () =>
            {
                SyncProfileStatesAndClients();
                SyncWidgetInstances();
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
            };

            _flyout.CheckUpdatesRequested += async () => await RunManualUpdateCheckAsync();
            _flyout.DownloadUpdateRequested += async () => await HandleDownloadUpdateAsync();
            _flyout.BetaChannelPreferenceChanged += async includeBeta => await RunBetaChannelCheckAsync(includeBeta);
            _flyout.LogoutRequested += HandleLogoutRequested;
            _flyout.ClearDataAndExitRequested += HandleClearDataAndExitRequested;
            _flyout.AcknowledgeAlarmRequested += AcknowledgeUntilNormal;
            _flyout.AcknowledgePredictiveRequested += AcknowledgePredictiveAlarm;
            _flyout.SnoozeAlarmMinutesRequested += SnoozeForConfiguredMinutes;
            _flyout.ExitRequested += ShutdownApp;
            _flyout.TabChanged += UpdateAgeTimerInterval;
            _flyout.WizardStateChanged += UpdateWizardLockTooltips;
            _flyout.ClosedOrHidden += () =>
            {
                if (!_flyout.IsUpdateBannerPending && !_flyout.IsDownloadingUpdate)
                    _pendingUpdateResult = null;
                UpdateAgeTimerInterval();
                EnsureAllWidgetsAboveTaskbar();
            };

            _alarmMenu.AckUntilNormalRequested += AcknowledgeUntilNormal;
            _alarmMenu.SnoozeMinutesRequested += SnoozeForConfiguredMinutes;
            _alarmMenu.OpenDashboardRequested += () => ShowFlyout(sourceWidget: null, targetTab: "data");
            _alarmMenu.ClosedOrHidden += EnsureAllWidgetsAboveTaskbar;

            ResolvedThemeKind startupTheme = ResolveThemeKind();
            _lastTraySignature = $"--|--|{_config.TrayStyle}|{startupTheme}";
            _trayIcon = new Forms.NotifyIcon
            {
                Visible = _ownsSingleInstanceMutex,
                Text = Truncate63(L.T("TrayWaiting")),
                Icon = TrayIconRenderer.RenderGlucoseIcon("--", Drawing.Color.SlateGray, _config.TrayStyle, startupTheme, true, false)
            };
            _trayIcon.MouseClick += (_, args) =>
            {
                if (args.Button == Forms.MouseButtons.Left)
                    Dispatcher.Invoke(() => HandlePrimaryOverlayClick(null));
            };

            _trayContextMenu = new Forms.ContextMenuStrip();
            _menuOpenItem = new Forms.ToolStripMenuItem(L.T("MenuOpenApp"), null, (_, _) => Dispatcher.BeginInvoke(DispatcherPriority.Background, () =>
            {
                if (_isShuttingDown) return;
                if (_flyout.IsWizardActive)
                {
                    if (!_flyout.IsVisible) ShowFlyout(sourceWidget: null, preferTrayIfNull: true);
                    else _flyout.Activate();
                    return;
                }
                ShowFlyout(sourceWidget: null, preferTrayIfNull: true, targetTab: "default");
            }));
            _menuAckItem = new Forms.ToolStripMenuItem(L.T("MenuSnoozeAlarm"), null, (_, _) => Dispatcher.Invoke(AcknowledgeHighestPriorityAlarm))
            {
                Enabled = false
            };
            _menuSettingsItem = new Forms.ToolStripMenuItem(L.T("MenuSettings"), null, (_, _) => Dispatcher.BeginInvoke(DispatcherPriority.Background, () =>
            {
                if (_isShuttingDown) return;
                if (_flyout.IsWizardActive)
                {
                    if (!_flyout.IsVisible) ShowFlyout(sourceWidget: null, preferTrayIfNull: true);
                    else _flyout.Activate();
                    return;
                }
                ShowFlyout(sourceWidget: null, preferTrayIfNull: true, targetTab: "settings");
            }));
            _menuCheckUpdatesItem = new Forms.ToolStripMenuItem(L.T("MenuCheckUpdates"), null, async (_, _) =>
            {
                if (_isShuttingDown) return;
                if (!_flyout.IsVisible)
                    ShowFlyout(sourceWidget: null, preferTrayIfNull: true, targetTab: "about");
                await RunManualUpdateCheckAsync();
            });
            _menuRefreshItem = new Forms.ToolStripMenuItem(L.T("MenuRefreshNow"), null, async (_, _) => await RefreshDataAsync(allowCoalesce: false, userInitiated: true));
            _menuExitItem = new Forms.ToolStripMenuItem(L.T("MenuExit"), null, (_, _) => Dispatcher.Invoke(ShutdownApp));

            RebuildTrayContextMenu();
            _trayIcon.ContextMenuStrip = _trayContextMenu;

            _ageTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(15) };
            _ageTimer.Tick += (_, _) => OnOneSecondTick();
            UpdateAgeTimerInterval();
            _ageTimer.Start();

            _blinkTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(600) };
            _blinkTimer.Tick += (_, _) =>
            {
                _blinkPhase = !_blinkPhase;
                RenderTaskbarAndTrayOnly();
            };

            _wizardDemoTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(2500) };
            _wizardDemoTimer.Tick += (_, _) => StopWizardAlarmDemo();

            _pixelShiftTimer = new DispatcherTimer { Interval = TimeSpan.FromMinutes(4) };
            _pixelShiftTimer.Tick += (_, _) =>
            {
                if (_isShuttingDown || !_config.OledPixelShift) return;
                _pixelShiftStep = (_pixelShiftStep + 1) % WidgetLayoutPolicy.ShiftStepCount;
                ApplyPixelShiftToAllWidgets();
            };

            _pollTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(Math.Clamp(_config.PollIntervalSeconds, 60, 300)) };
            _pollTimer.Tick += async (_, _) =>
            {
                try
                {
                    await RefreshDataAsync(allowCoalesce: true, includeDexcom: false, onlyDueDexcom: false);
                }
                catch (Exception ex)
                {
                    LogLocalError("PollTimerTick", ex);
                }
            };
            _pollTimer.Start();

            _dexcomPollTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
            _dexcomPollTimer.Tick += async (_, _) =>
            {
                try
                {
                    await RefreshDataAsync(allowCoalesce: true, includeDexcom: true, onlyDueDexcom: true);
                }
                catch (Exception ex)
                {
                    LogLocalError("DexcomPollTimerTick", ex);
                }
            };
            RearmDexcomPollTimer();

            _dailyUpdateTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(60) };
            _dailyUpdateTimer.Tick += (_, _) => CheckDailyAutoUpdateDue();
            _dailyUpdateTimer.Start();
            SystemEvents.PowerModeChanged += OnPowerModeChanged;
            _ = Task.Delay(4000).ContinueWith(_ =>
            {
                if (!_isShuttingDown)
                    Dispatcher.BeginInvoke(CheckDailyAutoUpdateDue);
            });

            Win32TaskbarHelper.FullscreenOrGeometryChanged += taskbarMoved =>
                UpdateTaskbarPosition(forceAnchor: taskbarMoved);
            Win32TaskbarHelper.DisplayTopologyChanged += OnDisplayTopologyChanged;
            Win32TaskbarHelper.DisplaySettingsChangedImmediate += CloseOpenPopupsOnDisplayChange;
            Win32TaskbarHelper.EnsureDisplayEventsSubscribed();

            SyncWidgetInstances();
            SyncPixelShiftTimerState();
            UpdateTaskbarPosition(forceAnchor: true);

            Action openStartupFlyout = null!;
            openStartupFlyout = () =>
            {
                if (_isShuttingDown || _flyout == null) return;
                if (!afterUpdate && _startupSplash != null)
                {
                    double elapsedMs = (DateTime.UtcNow - _startupSplashShownUtc).TotalMilliseconds;
                    if (elapsedMs < StartupSplashMinDurationMs)
                    {
                        int waitMs = (int)Math.Ceiling(StartupSplashMinDurationMs - elapsedMs);
                        _ = Task.Delay(Math.Max(20, waitMs)).ContinueWith(_ =>
                        {
                            if (!_isShuttingDown)
                                Dispatcher.BeginInvoke(openStartupFlyout);
                        });
                        return;
                    }
                }
                CloseStartupSplash();
                if (!CompleteUpdateHandoffIfNeeded()) return;
                var activeWidget = _widgets.Find(w => w.IsVisible) ?? (_widgets.Count > 0 ? _widgets[0] : null);
                ShowFlyout(activeWidget, preferTrayIfNull: false);
            };

            SyncProfileStatesAndClients();
            bool hasSavedCreds = _config.HasAnyCredentials();
            if (!hasSavedCreds || !_config.HasCompletedOnboarding)
            {
                _flyout.SetConnectionState(hasSavedCreds);
                _flyout.StartWizard(hasSavedCreds ? 3 : 1);
                var activeWidget = _widgets.Find(w => w.IsVisible);
                if (activeWidget != null)
                    activeWidget.RunWhenRevealed(openStartupFlyout);
                else
                    _ = Dispatcher.BeginInvoke(DispatcherPriority.Loaded, openStartupFlyout);
                if (hasSavedCreds)
                {
                    int startupSeq = ++_resumeRetrySequence;
                    _ = RunStartupRefreshRetriesAsync(startupSeq);
                }
            }
            else
            {
                if (string.IsNullOrWhiteSpace(_config.LastSeenWhatsNewVersion) ||
                    !L.TryParseBaseVersion(_config.LastSeenWhatsNewVersion, out _, out _, out _))
                {
                    _config.LastSeenWhatsNewVersion = FlyoutWindow.CurrentBaseVersionString;
                    _config.LastSeenChangelogVersion = FlyoutWindow.AppVersionLabel;
                    _config.Save();
                    _flyout.SyncSavedSnapshotFromConfig();
                }

                bool shouldOpenWhatsNew = _config.ShowWhatsNewAfterUpdate &&
                    FlyoutWindow.ShouldShowWhatsNew(_config.LastSeenWhatsNewVersion, _config.LastSeenChangelogVersion);
                if (shouldOpenWhatsNew)
                    _flyout.SetWhatsNewPending(true, _config.LastSeenWhatsNewVersion, _config.LastSeenChangelogVersion);

                if (shouldOpenWhatsNew || afterUpdate)
                {
                    _flyout.ShowDataTab();
                    var activeWidget = _widgets.Find(w => w.IsVisible);
                    if (activeWidget != null)
                        activeWidget.RunWhenRevealed(openStartupFlyout);
                    else
                        _ = Dispatcher.BeginInvoke(DispatcherPriority.Loaded, openStartupFlyout);
                }
                else
                {
                    CompleteUpdateHandoffIfNeeded();
                    if (_startupSplash != null)
                    {
                        var activeWidget = _widgets.Find(w => w.IsVisible);
                        if (activeWidget != null)
                            activeWidget.RunWhenRevealed(() => CloseStartupSplash());
                        else
                            _ = Dispatcher.BeginInvoke(DispatcherPriority.ApplicationIdle, () => CloseStartupSplash());
                    }
                }
                int startupSeq = ++_resumeRetrySequence;
                _ = RunStartupRefreshRetriesAsync(startupSeq);
            }

            if (_startupSplash != null)
            {
                _ = Task.Delay(2500).ContinueWith(_ =>
                {
                    if (!_isShuttingDown)
                        Dispatcher.BeginInvoke(() => CloseStartupSplash());
                });
            }
        }

        private async Task HandleConnectOrAddAccountAsync(GlucoseProviderType providerType, string email, string password, string region, string customName, bool fromWizard)
        {
            string trimmedEmail = (email ?? string.Empty).Trim();
            string trimmedCustomName = (customName ?? string.Empty).Trim();

            if (providerType == GlucoseProviderType.DexcomShare)
            {
                string dexRegion = DexcomShareService.NormalizeRegion(region);
                using var tempDex = new DexcomShareService();
                try
                {
                    var dexRes = await tempDex.FetchLatestAsync(trimmedEmail, password, dexRegion, minutes: 1440, maxCount: 288, throwOnEmpty: true);
                    int prevProfileCount = _config.Profiles.Count;
                    var existingAcc = _config.Accounts.FirstOrDefault(a =>
                        a.ProviderType == GlucoseProviderType.DexcomShare &&
                        string.Equals(a.Username, trimmedEmail, StringComparison.OrdinalIgnoreCase));

                    if (existingAcc == null)
                    {
                        existingAcc = new GlucoseAccount
                        {
                            AccountId = Guid.NewGuid().ToString("D"),
                            ProviderType = GlucoseProviderType.DexcomShare,
                            Username = trimmedEmail,
                            Region = dexRegion
                        };
                        existingAcc.SetPassword(password);
                        _config.Accounts.Add(existingAcc);
                    }
                    else
                    {
                        existingAcc.SetPassword(password);
                        existingAcc.Region = dexRegion;
                    }

                    if (!_dexcomClientsByAccount.TryGetValue(existingAcc.AccountId, out var accDexClient))
                    {
                        accDexClient = new DexcomShareService();
                        _dexcomClientsByAccount[existingAcc.AccountId] = accDexClient;
                    }
                    accDexClient.ResetSession();

                    var prof = _config.Profiles.FirstOrDefault(p =>
                        string.Equals(p.AccountId, existingAcc.AccountId, StringComparison.OrdinalIgnoreCase));
                    if (prof == null)
                    {
                        prof = new GlucoseProfile
                        {
                            ProfileId = Guid.NewGuid().ToString("D"),
                            AccountId = existingAcc.AccountId,
                            ExternalPatientId = dexRes.AccountId,
                            RemoteName = string.Empty,
                            NameMode = ProfileNameMode.Custom,
                            CustomName = trimmedCustomName,
                            ShowOnTaskbar = true
                        };
                        _config.Profiles.Add(prof);
                    }
                    else
                    {
                        prof.ExternalPatientId = dexRes.AccountId;
                        if (!string.IsNullOrWhiteSpace(trimmedCustomName))
                            prof.CustomName = trimmedCustomName;
                        prof.NameMode = ProfileNameMode.Custom;
                    }

                    GlucoseReading? dexReading = dexRes.Reading;
                    var st = GetOrCreateProfileState(prof.ProfileId);
                    if (dexReading != null)
                    {
                        MergeHistory24hForProfile(st, dexReading);
                        st.LatestReading = dexReading;
                        st.LastFetchFailed = false;
                        st.LastFetchAuthError = false;
                        st.ShareDataMissing = false;
                        st.ConsecutiveFetchFailures = 0;
                        st.LastStatusNote = L.F("DataFooterUpdated", FormatReadingTimeForFooter(dexReading.TimestampUtc));
                        UpdateAlarmStateForProfile(st);
                        UpdatePredictiveStateForProfile(st);
                        var nowUtc = DateTimeOffset.UtcNow;
                        var nextTarget = dexReading.TimestampUtc.AddSeconds(315);
                        _dexcomSchedules[existingAcc.AccountId] = new DexcomAccountSchedule
                        {
                            LastTimestampUtc = dexReading.TimestampUtc,
                            NextPollUtc = nextTarget >= nowUtc.AddSeconds(15) ? nextTarget : nowUtc.AddSeconds(30),
                            RetryStep = 0
                        };
                    }

                    if (prevProfileCount <= 1 && _config.Profiles.Count >= 2)
                    {
                        foreach (var p in _config.Profiles)
                            p.ShowNameInWidget = true;
                        _config.ShowProfileNameInWidget = true;
                    }
                    if (_config.StaleMinutes < 11)
                        _config.StaleMinutes = 11;

                    if (string.IsNullOrWhiteSpace(_config.ActiveProfileId) ||
                        !_config.Profiles.Any(p => string.Equals(p.ProfileId, _config.ActiveProfileId, StringComparison.OrdinalIgnoreCase)))
                    {
                        _config.ActiveProfileId = _config.Profiles.FirstOrDefault()?.ProfileId ?? string.Empty;
                    }

                    _config.SyncLegacyFromPrimaryAccount();
                    _config.Save();
                    SyncProfileStatesAndClients();
                    SyncActiveStateToLegacyFields();
                    _flyout.SyncSavedSnapshotFromConfig();
                    _flyout.SetConnectionState(true);
                    _authBlockedAccountIds.Remove(existingAcc.AccountId);

                    RearmDexcomPollTimer();
                    _lastWidgetSignature = string.Empty;
                    _lastTraySignature = string.Empty;
                    SyncWidgetInstances();
                    RenderVisualState();
                    UpdateTaskbarPosition(forceAnchor: true);

                    if (fromWizard)
                    {
                        bool useMmol = _config.Unit == GlucoseUnit.MmolL;
                        string unitStr = useMmol ? "mmol/l" : "mg/dl";
                        string preview = dexReading != null
                            ? $"{dexReading.FormatValue(useMmol)} {unitStr} {dexReading.FormatTrendSymbol()}"
                            : string.Empty;
                        _flyout.NotifyWizardConnectResult(true, null, preview);
                    }
                    else
                    {
                        _flyout.NotifyAddAccountResult(true, null);
                    }
                }
                catch (Exception ex)
                {
                    string msg = L.F("WizardErrorAccountFmt", trimmedEmail, ex.Message);
                    if (fromWizard)
                    {
                        string badgeErr = ex is DexcomShareService.DexcomAuthException
                            ? L.T("ConnAuthErrShort")
                            : L.T("ConnErrShort");
                        if (!_config.HasAnyCredentials())
                            _flyout.SetConnectionState(false, badgeErr);
                        _flyout.NotifyWizardConnectResult(false, msg, null);
                    }
                    else
                    {
                        _flyout.NotifyAddAccountResult(false, msg);
                    }
                }
                return;
            }

            string cleanRegion = string.IsNullOrWhiteSpace(region) ? "auto" : region.Trim();
            using var tempClient = new LibreLinkUpClient();
            try
            {
                var batch = await tempClient.DiscoverAndFetchAllAsync(trimmedEmail, password, cleanRegion, _config.SensorDurationDays);

                int prevProfileCount = _config.Profiles.Count;
                var existingAcc = _config.Accounts.FirstOrDefault(a =>
                    a.ProviderType == GlucoseProviderType.LibreLinkUp &&
                    string.Equals(a.Username, trimmedEmail, StringComparison.OrdinalIgnoreCase));

                if (existingAcc == null)
                {
                    existingAcc = new GlucoseAccount
                    {
                        AccountId = Guid.NewGuid().ToString("D"),
                        ProviderType = GlucoseProviderType.LibreLinkUp,
                        Username = trimmedEmail,
                        Region = cleanRegion
                    };
                    existingAcc.SetPassword(password);
                    _config.Accounts.Add(existingAcc);
                }
                else
                {
                    existingAcc.SetPassword(password);
                    existingAcc.Region = cleanRegion;
                }

                if (!_clientsByAccount.TryGetValue(existingAcc.AccountId, out var accClient))
                {
                    accClient = new LibreLinkUpClient();
                    _clientsByAccount[existingAcc.AccountId] = accClient;
                }
                var freshSession = tempClient.ExportSession();
                accClient.ResetSession();
                accClient.RestoreSession(freshSession.Token, freshSession.ExpiresEpoch, freshSession.AccountIdHash, freshSession.BaseUrl);
                existingAcc.SetAuthToken(freshSession.Token, freshSession.ExpiresEpoch, freshSession.AccountIdHash, freshSession.BaseUrl);

                GlucoseReading? firstReading = null;
                foreach (var conn in batch.Connections)
                {
                    var prof = _config.Profiles.FirstOrDefault(p =>
                        string.Equals(p.AccountId, existingAcc.AccountId, StringComparison.OrdinalIgnoreCase) &&
                        (string.Equals(p.ExternalPatientId, conn.PatientId, StringComparison.OrdinalIgnoreCase) ||
                         string.IsNullOrWhiteSpace(p.ExternalPatientId)));
                    if (prof == null)
                    {
                        prof = new GlucoseProfile
                        {
                            ProfileId = Guid.NewGuid().ToString("D"),
                            AccountId = existingAcc.AccountId,
                            ExternalPatientId = conn.PatientId,
                            RemoteName = conn.FirstName ?? string.Empty,
                            NameMode = ProfileNameMode.FromServer,
                            ShowOnTaskbar = true
                        };
                        _config.Profiles.Add(prof);
                    }
                    else
                    {
                        prof.ExternalPatientId = conn.PatientId;
                        if (!string.IsNullOrWhiteSpace(conn.FirstName))
                            prof.RemoteName = conn.FirstName;
                    }

                    var st = GetOrCreateProfileState(prof.ProfileId);
                    if (batch.ReadingsByPatientId.TryGetValue(conn.PatientId, out var reading))
                    {
                        string serverName = !string.IsNullOrWhiteSpace(conn.FirstName)
                            ? conn.FirstName.Trim()
                            : (!string.IsNullOrWhiteSpace(reading.PatientName) && !string.Equals(reading.PatientName.Trim(), "Libre 2+", StringComparison.OrdinalIgnoreCase)
                                ? reading.PatientName.Trim()
                                : string.Empty);
                        if (!string.IsNullOrWhiteSpace(serverName) && !string.Equals(prof.RemoteName, serverName, StringComparison.Ordinal))
                            prof.RemoteName = serverName;
                        MergeHistory24hForProfile(st, reading);
                        st.LatestReading = reading;
                        st.LastFetchFailed = false;
                        st.LastFetchAuthError = false;
                        st.ShareDataMissing = false;
                        st.ConsecutiveFetchFailures = 0;
                        st.LastStatusNote = L.F("DataFooterUpdated", FormatReadingTimeForFooter(reading.TimestampUtc));
                        UpdateAlarmStateForProfile(st);
                        UpdatePredictiveStateForProfile(st);
                        firstReading ??= reading;
                    }
                }

                if (prevProfileCount <= 1 && _config.Profiles.Count >= 2)
                {
                    foreach (var p in _config.Profiles)
                        p.ShowNameInWidget = true;
                    _config.ShowProfileNameInWidget = true;
                }

                if (string.IsNullOrWhiteSpace(_config.ActiveProfileId) ||
                    !_config.Profiles.Any(p => string.Equals(p.ProfileId, _config.ActiveProfileId, StringComparison.OrdinalIgnoreCase)))
                {
                    _config.ActiveProfileId = _config.Profiles.FirstOrDefault()?.ProfileId ?? string.Empty;
                }

                _config.SyncLegacyFromPrimaryAccount();
                _config.Save();
                SyncProfileStatesAndClients();
                SyncActiveStateToLegacyFields();
                _flyout.SyncSavedSnapshotFromConfig();
                _flyout.SetConnectionState(true);
                _authBlockedAccountIds.Remove(existingAcc.AccountId);
                _lluNextPollUtcByAccount.Remove(existingAcc.AccountId);
                _lluRateLimitFailuresByAccount.Remove(existingAcc.AccountId);

                _pollTimer.Interval = TimeSpan.FromSeconds(Math.Clamp(_config.PollIntervalSeconds, 60, 300));
                _pollTimer.Start();
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                SyncWidgetInstances();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);

                if (fromWizard)
                {
                    bool useMmol = _config.Unit == GlucoseUnit.MmolL;
                    string unitStr = useMmol ? "mmol/l" : "mg/dl";
                    string preview = firstReading != null
                        ? $"{firstReading.FormatValue(useMmol)} {unitStr} {firstReading.FormatTrendSymbol()}"
                        : string.Empty;
                    _flyout.NotifyWizardConnectResult(true, null, preview);
                }
                else
                {
                    _flyout.NotifyAddAccountResult(true, null);
                }
            }
            catch (Exception ex)
            {
                string msg = L.F("WizardErrorAccountFmt", trimmedEmail, ex.Message);
                if (fromWizard)
                {
                    string badgeErr = ex is LibreLinkUpClient.LibreLinkUpAuthException
                        ? L.T("ConnAuthErrShort")
                        : L.T("ConnErrShort");
                    if (!_config.HasAnyCredentials())
                        _flyout.SetConnectionState(false, badgeErr);
                    _flyout.NotifyWizardConnectResult(false, msg, null);
                }
                else
                {
                    _flyout.NotifyAddAccountResult(false, msg);
                }
            }
        }

        private void HandleRemoveAccountRequested(string accountId)
        {
            if (string.IsNullOrWhiteSpace(accountId)) return;
            _config.Accounts.RemoveAll(a => string.Equals(a.AccountId, accountId, StringComparison.OrdinalIgnoreCase));
            var removedProfileIds = _config.Profiles
                .Where(p => string.Equals(p.AccountId, accountId, StringComparison.OrdinalIgnoreCase))
                .Select(p => p.ProfileId)
                .ToList();
            _config.Profiles.RemoveAll(p => string.Equals(p.AccountId, accountId, StringComparison.OrdinalIgnoreCase));
            foreach (var pid in removedProfileIds)
                _profileStates.Remove(pid);
            if (_clientsByAccount.TryGetValue(accountId, out var oldClient))
            {
                try { oldClient.Dispose(); } catch { }
                _clientsByAccount.Remove(accountId);
            }
            if (_dexcomClientsByAccount.TryGetValue(accountId, out var oldDex))
            {
                try { oldDex.Dispose(); } catch { }
                _dexcomClientsByAccount.Remove(accountId);
            }
            _dexcomSchedules.Remove(accountId);
            _lluNextPollUtcByAccount.Remove(accountId);
            _lluRateLimitFailuresByAccount.Remove(accountId);
            _authBlockedAccountIds.Remove(accountId);

            if (_config.Profiles.Count == 0)
            {
                HandleLogoutRequested();
                return;
            }

            if (!_config.Profiles.Any(p => string.Equals(p.ProfileId, _config.ActiveProfileId, StringComparison.OrdinalIgnoreCase)))
                _config.ActiveProfileId = _config.Profiles[0].ProfileId;
            if (!_config.Profiles.Any(p => p.ShowOnTaskbar))
                _config.Profiles[0].ShowOnTaskbar = true;
            if (_config.Profiles.Count <= 1)
            {
                foreach (var p in _config.Profiles)
                    p.ShowNameInWidget = false;
                _config.ShowProfileNameInWidget = false;
            }

            _config.SyncLegacyFromPrimaryAccount();
            _config.Save();
            SyncProfileStatesAndClients();
            SyncActiveStateToLegacyFields();
            _flyout.RefreshAfterAccountsChanged();
            RearmDexcomPollTimer();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            SyncWidgetInstances();
            RenderVisualState();
            UpdateTaskbarPosition(forceAnchor: true);
        }

        private void HandleLogoutRequested()
        {
            var diskCfg = AppConfig.Load();
            diskCfg.Accounts.Clear();
            diskCfg.Profiles.Clear();
            diskCfg.ActiveProfileId = string.Empty;
            diskCfg.ShowProfileNameInWidget = false;
            diskCfg.Email = string.Empty;
            diskCfg.SetPassword(string.Empty);
            diskCfg.Save();
            _config.Accounts.Clear();
            _config.Profiles.Clear();
            _config.ActiveProfileId = string.Empty;
            _config.ShowProfileNameInWidget = false;
            _config.Email = string.Empty;
            _config.SetPassword(string.Empty);
            foreach (var c in _clientsByAccount.Values)
            {
                try { c.Dispose(); } catch { }
            }
            _clientsByAccount.Clear();
            foreach (var d in _dexcomClientsByAccount.Values)
            {
                try { d.Dispose(); } catch { }
            }
            _dexcomClientsByAccount.Clear();
            _dexcomSchedules.Clear();
            _lluNextPollUtcByAccount.Clear();
            _lluRateLimitFailuresByAccount.Clear();
            _authBlockedAccountIds.Clear();
            _profileStates.Clear();
            _flyout.ClearSavedCredentialsSnapshot();
            _client.ResetSession();
            _resumeRetrySequence++;
            _consecutiveFetchFailures = 0;
            _lastFetchFailed = false;
            _lastFetchAuthError = false;
            _lastShareDataMissing = false;
            _pollTimer.Stop();
            _pollTimer.Interval = TimeSpan.FromSeconds(Math.Clamp(_config.PollIntervalSeconds, 60, 300));
            _dexcomPollTimer?.Stop();
            _latestReading = null;
            _activeAlarmKind = AlarmKind.None;
            ResetAllAlarmSnoozes();
            ResetAllPredictiveAcks(clearCooldown: true);
            _audioService?.StopImmediately();
            _audioService?.ClearAllPlaybackHistory();
            _toastService?.RemoveAllToasts();
            if (_menuAckItem != null) _menuAckItem.Enabled = false;
            _wizardDemoTimer?.Stop();
            _wizardDemoActive = false;
            _blinkPhase = false;
            _blinkTimer.Stop();
            _lastStatusNote = L.T("DataFooterFillCreds");
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            SyncWidgetInstances();

            ResolvedThemeKind theme = ResolveThemeKind();
            foreach (var w in _widgets.ToArray())
                ApplyCurrentStateToWidget(w);

            var oldIcon = _trayIcon.Icon;
            _trayIcon.Icon = TrayIconRenderer.RenderGlucoseIcon("--", Drawing.Color.SlateGray, _config.TrayStyle, theme, true, false);
            oldIcon?.Dispose();
            _lastTooltip = Truncate63(L.T("TrayWaiting"));
            _trayIcon.Text = _lastTooltip;

            _flyout.UpdateProfilesUi(new List<ProfileUiSummary>());
            _flyout.RenderReading(null, _lastStatusNote, false, false, null, 0, 0);
            _flyout.PrepareLoggedOutSettingsView();
        }

        private void HandleClearDataAndExitRequested()
        {
            _isShuttingDown = true;
            _pollTimer?.Stop();
            _dexcomPollTimer?.Stop();
            _ageTimer?.Stop();
            _blinkTimer?.Stop();
            _pixelShiftTimer?.Stop();
            _dailyUpdateTimer?.Stop();
            _config.Accounts.Clear();
            _config.Profiles.Clear();
            _config.ActiveProfileId = string.Empty;
            _config.Email = string.Empty;
            _config.SetPassword(string.Empty);
            _profileStates.Clear();
            try
            {
                Win32TaskbarHelper.SetAutoStart(false);
            }
            catch { }
            _audioService?.StopImmediately();
            _toastService?.UnregisterAndCleanup();
            AppConfig.DeleteAllAppData();
            ShutdownApp();
        }

        private void RefreshTrayContextMenuTexts()
        {
            _menuOpenItem.Text = L.T("MenuOpenApp");
            _menuAckItem.Text = L.T("MenuSnoozeAlarm");
            _menuSettingsItem.Text = L.T("MenuSettings");
            _menuCheckUpdatesItem.Text = L.T("MenuCheckUpdates");
            _menuRefreshItem.Text = L.T("MenuRefreshNow");
            _menuExitItem.Text = L.T("MenuExit");
            _lastTrayMenuSignature = string.Empty;
            RebuildTrayContextMenu();
        }

        private void RebuildTrayContextMenu()
        {
            if (_trayContextMenu == null) return;
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            var sb = new StringBuilder();
            sb.Append(_config.Language).Append('|').Append(_config.ActiveProfileId).Append('|').Append(useMmol).Append('|').Append(_config.Profiles.Count);
            foreach (var p in _config.Profiles)
            {
                _profileStates.TryGetValue(p.ProfileId, out var st);
                var acc = _config.GetAccountForProfile(p);
                var r = st?.LatestReading;
                sb.Append(';').Append(p.ProfileId).Append(':').Append(p.GetDisplayName(acc?.Username))
                    .Append(':').Append(r?.ValueMgDl ?? -1).Append(':').Append(r?.EffectiveTrendCode ?? 0);
            }
            string sig = sb.ToString();
            if (sig == _lastTrayMenuSignature) return;
            _lastTrayMenuSignature = sig;

            _trayContextMenu.Items.Clear();
            if (_config.Profiles.Count >= 2)
            {
                foreach (var p in _config.Profiles)
                {
                    var acc = _config.GetAccountForProfile(p);
                    _profileStates.TryGetValue(p.ProfileId, out var st);
                    var r = st?.LatestReading;
                    string name = p.GetDisplayName(acc?.Username);
                    string label = r != null
                        ? $"{name}: {r.FormatValue(useMmol)} {r.FormatTrendSymbol()}"
                        : $"{name}: --";
                    string pid = p.ProfileId;
                    var item = new Forms.ToolStripMenuItem(label, null, (_, _) => Dispatcher.BeginInvoke(DispatcherPriority.Background, () =>
                    {
                        if (_isShuttingDown) return;
                        _config.ActiveProfileId = pid;
                        SaveOnlyActiveProfileId(pid);
                        SyncActiveStateToLegacyFields();
                        _lastTrayMenuSignature = string.Empty;
                        RenderVisualState();
                        ShowFlyout(sourceWidget: null, preferTrayIfNull: true, targetTab: "data");
                    }))
                    {
                        Checked = string.Equals(p.ProfileId, _config.ActiveProfileId, StringComparison.OrdinalIgnoreCase)
                    };
                    _trayContextMenu.Items.Add(item);
                }
                _trayContextMenu.Items.Add(new Forms.ToolStripSeparator());
            }
            else
            {
                _trayContextMenu.Items.Add(_menuOpenItem);
            }

            _trayContextMenu.Items.Add(_menuAckItem);
            _trayContextMenu.Items.Add(_menuSettingsItem);
            _trayContextMenu.Items.Add(_menuCheckUpdatesItem);
            _trayContextMenu.Items.Add(new Forms.ToolStripSeparator());
            _trayContextMenu.Items.Add(_menuRefreshItem);
            _trayContextMenu.Items.Add(_menuExitItem);
        }

        private static string Truncate63(string s) => s.Length > 63 ? s[..63] : s;
        private static string Truncate127(string s) => s.Length > 127 ? s[..127] : s;

        private void SetTrayTooltipSafe(string tooltip)
        {
            string t127 = Truncate127(tooltip);
            if (t127 == _lastTooltip) return;
            try
            {
                _trayIcon.Text = t127;
                _lastTooltip = t127;
            }
            catch
            {
                string t63 = Truncate63(tooltip);
                try { _trayIcon.Text = t63; } catch { }
                _lastTooltip = t63;
            }
        }

        private int GetTrayPriorityRank(ProfileRuntimeState? st, GlucoseReading? r)
        {
            if (r == null || IsAlarmSuppressed(r)) return 4;
            bool hasAlarm = _config.EnableAlarms && st != null && st.ActiveAlarmKind != AlarmKind.None;
            bool isLowAlarm = hasAlarm && IsLowAlarmKind(st!.ActiveAlarmKind);
            bool isHighAlarm = hasAlarm && st!.ActiveAlarmKind == AlarmKind.High;
            bool isLow = isLowAlarm || (!isHighAlarm && r.ValueMgDl < _config.TargetLowMgDl);
            bool isHigh = !isLowAlarm && (isHighAlarm || r.ValueMgDl > _config.TargetHighMgDl);
            bool isPred = st != null && IsProfilePredictiveAlarmActive(st);
            if (isLow) return 0;   // Red (low / below target)
            if (isPred) return 1;  // Blue (predictive)
            if (isHigh) return 2;  // Orange (high / above target)
            return 3;              // Green (normal)
        }

        private (GlucoseProfile? Profile, ProfileRuntimeState? State, int Rank) ResolveHighestPriorityProfile()
        {
            GlucoseProfile? bestProf = null;
            ProfileRuntimeState? bestState = null;
            int bestRank = int.MaxValue;
            foreach (var p in _config.Profiles)
            {
                _profileStates.TryGetValue(p.ProfileId, out var st);
                int rank = GetTrayPriorityRank(st, st?.LatestReading);
                if (rank < bestRank)
                {
                    bestRank = rank;
                    bestProf = p;
                    bestState = st;
                }
            }
            return (bestProf, bestState, bestRank);
        }

        private bool IsWidgetAlarmVisualAlertActive(TaskbarWidgetWindow w)
        {
            if (!_config.EnableAlarms || !_config.EnableVisualAlarm) return false;
            if (!string.IsNullOrWhiteSpace(w.ProfileId) && _profileStates.TryGetValue(w.ProfileId, out var st))
                return IsProfileAlarmVisualAlertActive(st);
            return _config.Profiles.Count <= 1 && IsAlarmVisualAlertActive;
        }

        private bool UpdateSingleWidgetPosition(TaskbarWidgetWindow w, bool forceAnchor, int siblingOffsetPhysPx = 0, int shiftPhysX = 0, int shiftPhysY = 0)
        {
            if (_isShuttingDown) return true;
            if (w.IsClosed) return false;
            if (_anchoringWidgets.Contains(w)) return true;
            _anchoringWidgets.Add(w);
            try
            {
                bool allowOverFullscreen = _config.ShowOverFullscreenOnAlarm && IsWidgetAlarmVisualAlertActive(w);
                bool showWidget = _config.Placement != PlacementMode.TrayOnly &&
                                  (allowOverFullscreen || !Win32TaskbarHelper.IsFullscreenAppActive(w.TargetMonitorHandle));
                if (showWidget)
                {
                    if (!w.IsVisible)
                    {
                        ApplyCurrentStateToWidget(w);
                        Win32TaskbarHelper.PrePositionForTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, siblingOffsetPhysPx, shiftPhysX, shiftPhysY);
                        if (w.IsClosed) return false;
                        w.Show();
                        w.UpdateLayout();
                        Win32TaskbarHelper.AnchorToTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, allowReshowFallback: false, siblingOffsetPhysPx: siblingOffsetPhysPx, shiftPhysX: shiftPhysX, shiftPhysY: shiftPhysY);
                        w.RevealAfterAnchor();
                    }
                    else
                    {
                        if (forceAnchor)
                        {
                            w.UpdateLayout();
                            Win32TaskbarHelper.AnchorToTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, allowReshowFallback: false, siblingOffsetPhysPx: siblingOffsetPhysPx, shiftPhysX: shiftPhysX, shiftPhysY: shiftPhysY);
                        }
                        if (w.Opacity < 0.99 && !w.IsRevealInProgress)
                            w.RevealAfterAnchor();
                    }
                }
                else if (w.IsVisible)
                {
                    w.HidePrepared();
                }
                return !w.IsClosed;
            }
            catch (InvalidOperationException) when (w.IsClosed)
            {
                return false;
            }
            catch (Exception ex)
            {
                LogLocalError("UpdateSingleWidgetPosition", ex);
                return !w.IsClosed;
            }
            finally
            {
                _anchoringWidgets.Remove(w);
            }
        }

        private void UpdateTaskbarPosition(bool forceAnchor = true)
        {
            if (_isShuttingDown) return;
            if (_isUpdatingTaskbarPosition)
            {
                if (forceAnchor)
                    _pendingPositionForceAnchor = true;
                return;
            }

            _isUpdatingTaskbarPosition = true;
            try
            {
                bool nextForce = forceAnchor;
                for (int pass = 0; pass < 2; pass++)
                {
                    _pendingPositionForceAnchor = false;
                    int removedClosed = _widgets.RemoveAll(x => x.IsClosed);
                    if ((removedClosed > 0 || _widgets.Count == 0) && _config.Placement != PlacementMode.TrayOnly)
                    {
                        SyncWidgetInstances();
                    }

                    const int siblingGapPhysPx = 2;
                    var groups = _widgets.Where(x => !x.IsClosed).ToArray().GroupBy(x => x.TargetTaskbarHwnd);
                    bool needsWidgetRecreate = false;
                    foreach (var grp in groups)
                    {
                        var groupList = grp.ToList();
                        int groupShiftPhysX = 0;
                        int groupShiftPhysY = 0;

                        if (_config.OledPixelShift && groupList.Count > 0)
                        {
                            var first = groupList[0];
                            if (Win32TaskbarHelper.TryGetTaskbarMetricsPhysical(
                                first.TargetTaskbarHwnd,
                                first.TargetMonitorHandle,
                                out int tbLeft,
                                out int tbTop,
                                out int tbRight,
                                out int tbBottom,
                                out int anchorRightLeft,
                                out double tbScale))
                            {
                                int tbHeightPhys = Math.Max(1, tbBottom - tbTop);
                                int maxVisHPhys = 0;
                                int totalGroupWPhys = 0;
                                int visCount = 0;
                                foreach (var gw in groupList)
                                {
                                    if (gw.IsClosed) continue;
                                    bool gAllowFs = _config.ShowOverFullscreenOnAlarm && IsWidgetAlarmVisualAlertActive(gw);
                                    bool gWillShow = _config.Placement != PlacementMode.TrayOnly &&
                                                     (gAllowFs || !Win32TaskbarHelper.IsFullscreenAppActive(gw.TargetMonitorHandle));
                                    if (!gWillShow) continue;

                                    int visH = (int)Math.Round(gw.GetVisibleHeightDip() * tbScale);
                                    if (visH > maxVisHPhys) maxVisHPhys = visH;

                                    double logicalW = gw.ActualWidth > 1 ? gw.ActualWidth : (gw.DesiredSize.Width > 1 ? gw.DesiredSize.Width : 96.0);
                                    int physW = (int)Math.Ceiling(logicalW * tbScale);
                                    int gExtraBothPhys = Math.Max(0, (int)Math.Round(2.0 * Math.Max(0.0, gw.CurrentOuterMarginDip - 1.0) * tbScale));
                                    if (visCount > 0) totalGroupWPhys += siblingGapPhysPx;
                                    totalGroupWPhys += Math.Max(0, physW - gExtraBothPhys);
                                    visCount++;
                                }

                                if (visCount > 0)
                                {
                                    var (reqDx, reqDy) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(
                                        _pixelShiftStep,
                                        isAlignedLeft: _config.TaskbarAlignment == TaskbarAlignment.Left,
                                        isAlignedRight: _config.TaskbarAlignment == TaskbarAlignment.Right,
                                        taskbarHeightPhys: tbHeightPhys,
                                        visibleWidgetHeightPhys: maxVisHPhys);

                                    int minVisLeft = tbLeft + WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
                                    int maxVisRight = _config.TaskbarAlignment == TaskbarAlignment.Right
                                        ? anchorRightLeft - WidgetLayoutPolicy.VerticalEdgeReservePhysPx
                                        : tbRight - WidgetLayoutPolicy.VerticalEdgeReservePhysPx;

                                    int groupVisLeft;
                                    int groupVisRight;
                                    if (_config.TaskbarAlignment == TaskbarAlignment.Right)
                                    {
                                        int clampedRight = (int)Math.Round(Math.Clamp(_config.RightOffsetPx, 0, 7680) * tbScale);
                                        groupVisRight = anchorRightLeft - clampedRight;
                                        groupVisLeft = groupVisRight - totalGroupWPhys;
                                    }
                                    else
                                    {
                                        int clampedLeft = (int)Math.Round(Math.Clamp(_config.LeftOffsetPx, 0, 7680) * tbScale);
                                        groupVisLeft = tbLeft + clampedLeft;
                                        groupVisRight = groupVisLeft + totalGroupWPhys;
                                    }

                                    groupShiftPhysX = WidgetLayoutPolicy.ClampGroupHorizontalShiftPhysPx(
                                        reqDx,
                                        groupVisLeft,
                                        groupVisRight,
                                        minVisLeft,
                                        maxVisRight);
                                    groupShiftPhysY = reqDy;
                                }
                            }
                        }

                        int cumulativeOffsetPhysPx = 0;
                        foreach (var w in groupList)
                        {
                            if (!UpdateSingleWidgetPosition(w, nextForce, cumulativeOffsetPhysPx, groupShiftPhysX, groupShiftPhysY))
                            {
                                _widgets.Remove(w);
                                needsWidgetRecreate = true;
                                continue;
                            }
                            if (w.IsVisible)
                            {
                                double dpiScale = w.TargetMonitorDpi > 0 ? w.TargetMonitorDpi / 96.0 : 1.0;
                                double logicalW = w.ActualWidth > 1 ? w.ActualWidth : (w.DesiredSize.Width > 1 ? w.DesiredSize.Width : 96.0);
                                int physW = (int)Math.Ceiling(logicalW * dpiScale);
                                int extraMarginBothPhys = Math.Max(0, (int)Math.Round(2.0 * Math.Max(0.0, w.CurrentOuterMarginDip - 1.0) * dpiScale));
                                cumulativeOffsetPhysPx += Math.Max(0, physW - extraMarginBothPhys) + siblingGapPhysPx;
                            }
                        }
                    }

                    if (needsWidgetRecreate && pass == 0 && _config.Placement != PlacementMode.TrayOnly)
                    {
                        SyncWidgetInstances();
                        _pendingPositionForceAnchor = true;
                    }

                    bool wantTray = _config.Placement != PlacementMode.TaskbarLeftOnly;
                    if (_trayIcon != null && _trayIcon.Visible != wantTray)
                        _trayIcon.Visible = wantTray;

                    if (!_pendingPositionForceAnchor)
                        break;
                    nextForce = true;
                }
            }
            catch (Exception ex)
            {
                LogLocalError("UpdateTaskbarPosition", ex);
            }
            finally
            {
                _pendingPositionForceAnchor = false;
                _isUpdatingTaskbarPosition = false;
            }
        }

        private AlarmKind EvaluateAlarm(int mgdl) => AlarmEngine.Evaluate(mgdl, BuildAlarmSettings());

        private void AcknowledgeProfileAlarm(ProfileRuntimeState? st)
        {
            if (st == null) return;
            if (!AlarmEngine.TryAcknowledgeUntilNormal(ToAlarmState(st), IsAlarmSuppressed(st.LatestReading), DateTimeOffset.UtcNow, _config.SnoozeMinutes, _config.CriticalLowRealert, out var acknowledged)) return;
            ApplyAlarmState(st, acknowledged);
            st.LastToastedAlarmKind = AlarmKind.None;
            _toastService?.RemoveAlarmToast(st.ProfileId);
            _audioService?.ClearProfileAlarms(st.ProfileId);
            SyncActiveStateToLegacyFields();
            _blinkPhase = false;
            SyncBlinkTimerState();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderVisualState();
            UpdateTaskbarPosition();
        }

        private void AcknowledgeUntilNormalForWidget(TaskbarWidgetWindow? sourceWidget)
        {
            ProfileRuntimeState? st = (sourceWidget != null && !string.IsNullOrWhiteSpace(sourceWidget.ProfileId) && _profileStates.TryGetValue(sourceWidget.ProfileId, out var found))
                ? found
                : GetActiveProfileState();
            AcknowledgeProfileAlarm(st);
        }

        private void AcknowledgeHighestPriorityAlarm()
        {
            var (_, prioState, _) = ResolveHighestPriorityProfile();
            AcknowledgeProfileAlarm(prioState ?? GetActiveProfileState());
        }

        private void AcknowledgeUntilNormal() => AcknowledgeUntilNormalForWidget(null);

        private void SnoozeProfileForMinutes(ProfileRuntimeState? st)
        {
            if (st == null) return;
            if (!AlarmEngine.TrySnoozeForMinutes(ToAlarmState(st), IsAlarmSuppressed(st.LatestReading), DateTimeOffset.UtcNow, _config.SnoozeMinutes, _config.CriticalLowRealert, out var snoozed)) return;
            ApplyAlarmState(st, snoozed);
            st.LastToastedAlarmKind = AlarmKind.None;
            _toastService?.RemoveAlarmToast(st.ProfileId);
            _audioService?.ClearProfileAlarms(st.ProfileId);
            SyncActiveStateToLegacyFields();
            _blinkPhase = false;
            SyncBlinkTimerState();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderVisualState();
            UpdateTaskbarPosition();
        }

        private void SnoozeForConfiguredMinutes() => SnoozeProfileForMinutes(GetActiveProfileState());

        private TimeSpan ComputePollInterval(int baseSeconds, bool isRateLimited) =>
            PollIntervalCalculator.Compute(baseSeconds, _consecutiveFetchFailures, isRateLimited);

        private async Task<bool> RefreshDataAsync(bool allowCoalesce = true, bool includeDexcom = true, bool onlyDueDexcom = false, bool userInitiated = false)
        {
            var existing = _inFlightRefreshTask;
            if (existing != null)
            {
                bool canReuse = allowCoalesce && (onlyDueDexcom || !_inFlightIsOnlyDueDexcom);
                if (canReuse)
                    return await existing;
                return false;
            }

            if (_menuRefreshItem != null)
                _menuRefreshItem.Enabled = false;

            var task = RefreshDataCoreAsync(includeDexcom, onlyDueDexcom, userInitiated);
            _inFlightRefreshTask = task;
            _inFlightIsOnlyDueDexcom = onlyDueDexcom;
            try
            {
                return await task;
            }
            finally
            {
                if (ReferenceEquals(_inFlightRefreshTask, task))
                {
                    _inFlightRefreshTask = null;
                    _inFlightIsOnlyDueDexcom = false;
                }
                if (_menuRefreshItem != null)
                    _menuRefreshItem.Enabled = true;
            }
        }

        private async Task<bool> RefreshDataCoreAsync(bool includeDexcom = true, bool onlyDueDexcom = false, bool userInitiated = false)
        {
            if (userInitiated)
            {
                _authBlockedAccountIds.Clear();
            }
            int baseSeconds = Math.Clamp(_config.PollIntervalSeconds, 60, 300);
            SyncProfileStatesAndClients();
            var lluAccounts = _config.Accounts.Where(a =>
                a.ProviderType == GlucoseProviderType.LibreLinkUp &&
                !string.IsNullOrWhiteSpace(a.Username) &&
                !string.IsNullOrWhiteSpace(a.EncryptedPasswordBase64) &&
                !_authBlockedAccountIds.Contains(a.AccountId)).ToList();

            var nowUtc = DateTimeOffset.UtcNow;
            var dexAccounts = includeDexcom
                ? _config.Accounts.Where(a =>
                    a.ProviderType == GlucoseProviderType.DexcomShare &&
                    !string.IsNullOrWhiteSpace(a.Username) &&
                    !string.IsNullOrWhiteSpace(a.EncryptedPasswordBase64) &&
                    !_authBlockedAccountIds.Contains(a.AccountId) &&
                    (!onlyDueDexcom || !_dexcomSchedules.TryGetValue(a.AccountId, out var sc) || sc.NextPollUtc <= nowUtc)).ToList()
                : new List<GlucoseAccount>();

            if (onlyDueDexcom && dexAccounts.Count == 0)
            {
                RearmDexcomPollTimer();
                return true;
            }

            if (lluAccounts.Count == 0 && _config.Accounts.All(a => a.ProviderType != GlucoseProviderType.DexcomShare || string.IsNullOrWhiteSpace(a.Username) || string.IsNullOrWhiteSpace(a.EncryptedPasswordBase64)))
            {
                _consecutiveFetchFailures = 0;
                foreach (var st in _profileStates.Values)
                {
                    st.LastFetchFailed = false;
                    st.LastFetchAuthError = false;
                    st.ShareDataMissing = false;
                }
                SyncActiveStateToLegacyFields();
                _pollTimer.Interval = TimeSpan.FromSeconds(baseSeconds);
                _dexcomPollTimer?.Stop();
                _flyout.SetConnectionState(false);
                _lastStatusNote = L.T("DataFooterFillCreds");
                _flyout.UpdateProfilesUi(new List<ProfileUiSummary>());
                _flyout.RenderReading(null, _lastStatusNote, false, false, null, 0, 0);
                return false;
            }

            int prevProfileCount = _config.Profiles.Count;
            bool anySuccess = false;
            bool anyAuthError = false;
            bool anyRateLimited = false;
            bool configChanged = false;
            bool remoteMetadataChanged = false;
            var updatedMetadataProfiles = new List<GlucoseProfile>();
            string? firstErrorMsg = null;

            var dueLluAccounts = !onlyDueDexcom
                ? lluAccounts.Where(acc =>
                    !_lluNextPollUtcByAccount.TryGetValue(acc.AccountId, out var nextPoll) || nextPoll <= nowUtc).ToList()
                : new List<GlucoseAccount>();

            if (!onlyDueDexcom && dueLluAccounts.Count == 0 && dexAccounts.Count == 0)
            {
                _pollTimer.Interval = TimeSpan.FromSeconds(baseSeconds);
                return false;
            }

            var fetchLluTasks = dueLluAccounts.Select(async acc =>
            {
                var client = _clientsByAccount[acc.AccountId];
                string pwd = acc.GetPassword();
                var prevSession = client.ExportSession();
                using var accCts = new CancellationTokenSource(TimeSpan.FromSeconds(25));
                try
                {
                    var batch = await client.DiscoverAndFetchAllAsync(acc.Username, pwd, acc.Region, _config.SensorDurationDays, accCts.Token);
                    var nextSession = client.ExportSession();
                    if (!string.Equals(prevSession.Token, nextSession.Token, StringComparison.Ordinal) ||
                        prevSession.ExpiresEpoch != nextSession.ExpiresEpoch ||
                        !string.Equals(prevSession.BaseUrl, nextSession.BaseUrl, StringComparison.Ordinal))
                    {
                        acc.SetAuthToken(nextSession.Token, nextSession.ExpiresEpoch, nextSession.AccountIdHash, nextSession.BaseUrl);
                        SaveOnlyAccountSession(acc);
                    }
                    return (Account: acc, Batch: (LibreLinkUpClient.LluBatchFetchResult?)batch, Error: (Exception?)null);
                }
                catch (Exception ex)
                {
                    return (Account: acc, Batch: (LibreLinkUpClient.LluBatchFetchResult?)null, Error: (Exception?)ex);
                }
            }).ToList();

            var fetchDexTasks = dexAccounts.Select(async acc =>
            {
                var dexClient = _dexcomClientsByAccount[acc.AccountId];
                string pwd = acc.GetPassword();
                try
                {
                    var res = await dexClient.FetchLatestAsync(acc.Username, pwd, acc.Region, minutes: 1440, maxCount: 288, throwOnEmpty: false);
                    return (Account: acc, Result: (DexcomShareService.DexcomFetchResult?)res, Error: (Exception?)null);
                }
                catch (Exception ex)
                {
                    return (Account: acc, Result: (DexcomShareService.DexcomFetchResult?)null, Error: (Exception?)ex);
                }
            }).ToList();

            var lluAllTask = Task.WhenAll(fetchLluTasks);
            var dexAllTask = Task.WhenAll(fetchDexTasks);
            await Task.WhenAll(lluAllTask, dexAllTask);
            var results = await lluAllTask;
            var dexResults = await dexAllTask;

            foreach (var res in results)
            {
                var acc = res.Account;
                if (res.Batch != null)
                {
                    anySuccess = true;
                    _lluRateLimitFailuresByAccount.Remove(acc.AccountId);
                    _lluNextPollUtcByAccount.Remove(acc.AccountId);
                    _authBlockedAccountIds.Remove(acc.AccountId);
                    foreach (var conn in res.Batch.Connections)
                    {
                        var prof = _config.Profiles.FirstOrDefault(p =>
                            string.Equals(p.AccountId, acc.AccountId, StringComparison.OrdinalIgnoreCase) &&
                            (string.Equals(p.ExternalPatientId, conn.PatientId, StringComparison.OrdinalIgnoreCase) ||
                             string.IsNullOrWhiteSpace(p.ExternalPatientId)));
                        if (prof == null)
                        {
                            prof = new GlucoseProfile
                            {
                                ProfileId = Guid.NewGuid().ToString("D"),
                                AccountId = acc.AccountId,
                                ExternalPatientId = conn.PatientId,
                                RemoteName = conn.FirstName ?? string.Empty,
                                NameMode = ProfileNameMode.FromServer,
                                ShowOnTaskbar = true
                            };
                            _config.Profiles.Add(prof);
                            configChanged = true;
                        }
                        else
                        {
                            bool thisProfMetaChanged = false;
                            if (string.IsNullOrWhiteSpace(prof.ExternalPatientId))
                            {
                                prof.ExternalPatientId = conn.PatientId;
                                thisProfMetaChanged = true;
                            }
                            string connFirstName = !string.IsNullOrWhiteSpace(conn.FirstName) ? conn.FirstName.Trim() : string.Empty;
                            if (!string.IsNullOrWhiteSpace(connFirstName) && !string.Equals(prof.RemoteName, connFirstName, StringComparison.Ordinal))
                            {
                                prof.RemoteName = connFirstName;
                                thisProfMetaChanged = true;
                            }
                            if (thisProfMetaChanged)
                            {
                                remoteMetadataChanged = true;
                                updatedMetadataProfiles.Add(prof);
                            }
                        }

                        var st = GetOrCreateProfileState(prof.ProfileId);
                        if (res.Batch.ReadingsByPatientId.TryGetValue(conn.PatientId, out var reading))
                        {
                            string readingName = !string.IsNullOrWhiteSpace(reading.PatientName) &&
                                                 !string.Equals(reading.PatientName.Trim(), "Libre 2+", StringComparison.OrdinalIgnoreCase)
                                ? reading.PatientName.Trim()
                                : string.Empty;
                            if (!string.IsNullOrWhiteSpace(readingName) &&
                                !string.Equals(prof.RemoteName, readingName, StringComparison.Ordinal))
                            {
                                prof.RemoteName = readingName;
                                remoteMetadataChanged = true;
                                if (!updatedMetadataProfiles.Contains(prof))
                                    updatedMetadataProfiles.Add(prof);
                            }

                            MergeHistory24hForProfile(st, reading);
                            st.LatestReading = reading;
                            st.LastFetchFailed = false;
                            st.LastFetchAuthError = false;
                            st.ShareDataMissing = false;
                            st.ConsecutiveFetchFailures = 0;
                            st.LastStatusNote = L.F("DataFooterUpdated", FormatReadingTimeForFooter(reading.TimestampUtc));
                            UpdateAlarmStateForProfile(st);
                            UpdatePredictiveStateForProfile(st);
                        }
                        else if (res.Batch.ErrorsByPatientId.TryGetValue(conn.PatientId, out var pEx))
                        {
                            st.LastFetchFailed = true;
                            st.LastFetchAuthError = pEx is LibreLinkUpClient.LibreLinkUpAuthException;
                            st.ConsecutiveFetchFailures = Math.Min(st.ConsecutiveFetchFailures + 1, 10);
                            st.LastStatusNote = L.F("DataFooterError", pEx.Message);
                            firstErrorMsg ??= pEx.Message;
                        }
                    }
                }
                else if (res.Error != null)
                {
                    var authEx = res.Error as LibreLinkUpClient.LibreLinkUpAuthException;
                    var rateEx = res.Error as LibreLinkUpClient.LibreLinkUpRateLimitException;
                    bool isAuth = authEx != null;
                    bool isTermsPending = authEx?.IsTermsPending == true;
                    bool isRate = rateEx != null;
                    bool isLoginRate = rateEx?.IsFromLogin == true;
                    if (isTermsPending)
                    {
                        anyAuthError = true;
                        // Retry LibreLinkUp status 4 (TOU/MFA confirmation pending) at most once every 15 minutes
                        _lluNextPollUtcByAccount[acc.AccountId] = DateTimeOffset.UtcNow.AddMinutes(15);
                    }
                    else if (isAuth)
                    {
                        anyAuthError = true;
                        // Stop automatic retries on status 2 (invalid credentials) until password/connection changes or restart
                        _authBlockedAccountIds.Add(acc.AccountId);
                    }
                    if (isRate)
                    {
                        anyRateLimited = true;
                        if (isLoginRate)
                        {
                            // Stop automatic retries when login itself is rate-limited
                            _authBlockedAccountIds.Add(acc.AccountId);
                        }
                        else
                        {
                            int rlFails = _lluRateLimitFailuresByAccount.TryGetValue(acc.AccountId, out var prevRl) ? prevRl + 1 : 1;
                            _lluRateLimitFailuresByAccount[acc.AccountId] = Math.Min(rlFails, 5);
                            int cooldownSec = Math.Clamp(180 * (1 << Math.Min(rlFails - 1, 2)), 180, 600);
                            _lluNextPollUtcByAccount[acc.AccountId] = DateTimeOffset.UtcNow.AddSeconds(cooldownSec);
                        }
                    }
                    firstErrorMsg ??= res.Error.Message;
                    foreach (var prof in _config.Profiles.Where(p => string.Equals(p.AccountId, acc.AccountId, StringComparison.OrdinalIgnoreCase)))
                    {
                        var st = GetOrCreateProfileState(prof.ProfileId);
                        st.LastFetchFailed = true;
                        st.LastFetchAuthError = isAuth;
                        st.ConsecutiveFetchFailures = Math.Min(st.ConsecutiveFetchFailures + 1, 10);
                        st.LastStatusNote = L.F("DataFooterError", res.Error.Message);
                        if (st.LatestReading != null && IsAlarmSuppressed(st.LatestReading))
                        {
                            UpdateAlarmStateForProfile(st);
                            UpdatePredictiveStateForProfile(st);
                        }
                    }
                }
            }

            foreach (var dRes in dexResults)
            {
                var acc = dRes.Account;
                if (!_dexcomSchedules.TryGetValue(acc.AccountId, out var sched))
                {
                    sched = new DexcomAccountSchedule();
                    _dexcomSchedules[acc.AccountId] = sched;
                }
                var prof = _config.Profiles.FirstOrDefault(p => string.Equals(p.AccountId, acc.AccountId, StringComparison.OrdinalIgnoreCase));
                if (prof == null)
                {
                    prof = new GlucoseProfile
                    {
                        ProfileId = Guid.NewGuid().ToString("D"),
                        AccountId = acc.AccountId,
                        ExternalPatientId = dRes.Result?.AccountId ?? string.Empty,
                        NameMode = ProfileNameMode.Custom,
                        ShowOnTaskbar = true
                    };
                    _config.Profiles.Add(prof);
                    configChanged = true;
                }
                var st = GetOrCreateProfileState(prof.ProfileId);
                DateTimeOffset doneUtc = DateTimeOffset.UtcNow;

                if (dRes.Result != null)
                {
                    anySuccess = true;
                    if (dRes.Result.NoData || dRes.Result.Reading == null)
                    {
                        st.ShareDataMissing = true;
                        st.LastFetchFailed = false;
                        st.LastFetchAuthError = false;
                        st.LastStatusNote = L.T("ShareMissingFooter");
                        sched.RetryStep = Math.Min(sched.RetryStep + 1, 3);
                        sched.NextPollUtc = doneUtc.AddSeconds(sched.RetryStep == 1 ? 30 : 60);
                    }
                    else
                    {
                        var dexReading = dRes.Result.Reading;
                        bool isNewer = dexReading.TimestampUtc > sched.LastTimestampUtc;
                        MergeHistory24hForProfile(st, dexReading);
                        st.LatestReading = dexReading;
                        st.LastFetchFailed = false;
                        st.LastFetchAuthError = false;
                        st.ShareDataMissing = false;
                        st.ConsecutiveFetchFailures = 0;
                        st.LastStatusNote = L.F("DataFooterUpdated", FormatReadingTimeForFooter(dexReading.TimestampUtc));
                        UpdateAlarmStateForProfile(st);
                        UpdatePredictiveStateForProfile(st);

                        if (isNewer)
                        {
                            sched.LastTimestampUtc = dexReading.TimestampUtc;
                            sched.RetryStep = 0;
                            var nextTarget = dexReading.TimestampUtc.AddSeconds(315);
                            sched.NextPollUtc = nextTarget >= doneUtc.AddSeconds(15) ? nextTarget : doneUtc.AddSeconds(30);
                        }
                        else
                        {
                            sched.RetryStep = Math.Min(sched.RetryStep + 1, 3);
                            sched.NextPollUtc = doneUtc.AddSeconds(sched.RetryStep == 1 ? 30 : 60);
                        }
                    }
                }
                else if (dRes.Error != null)
                {
                    bool isAuth = dRes.Error is DexcomShareService.DexcomAuthException;
                    var dexRateEx = dRes.Error as DexcomShareService.DexcomRateLimitException;
                    bool isRate = dexRateEx != null;
                    bool isLoginRate = dexRateEx?.IsFromLogin == true;
                    if (isAuth)
                    {
                        anyAuthError = true;
                        _authBlockedAccountIds.Add(acc.AccountId);
                    }
                    if (isRate)
                    {
                        anyRateLimited = true;
                        if (isLoginRate)
                            _authBlockedAccountIds.Add(acc.AccountId);
                    }
                    firstErrorMsg ??= dRes.Error.Message;
                    st.LastFetchFailed = true;
                    st.LastFetchAuthError = isAuth;
                    st.ConsecutiveFetchFailures = Math.Min(st.ConsecutiveFetchFailures + 1, 10);
                    st.LastStatusNote = L.F("DataFooterError", dRes.Error.Message);
                    sched.RetryStep = Math.Min(sched.RetryStep + 1, 3);
                    sched.NextPollUtc = isRate ? doneUtc.AddSeconds(300) : doneUtc.AddSeconds(sched.RetryStep == 1 ? 30 : 60);
                }
            }

            if (includeDexcom)
                RearmDexcomPollTimer();

            if (prevProfileCount <= 1 && _config.Profiles.Count >= 2)
            {
                foreach (var p in _config.Profiles)
                    p.ShowNameInWidget = true;
                _config.ShowProfileNameInWidget = true;
                configChanged = true;
            }

            if (configChanged)
            {
                if (string.IsNullOrWhiteSpace(_config.ActiveProfileId) ||
                    !_config.Profiles.Any(p => string.Equals(p.ProfileId, _config.ActiveProfileId, StringComparison.OrdinalIgnoreCase)))
                {
                    _config.ActiveProfileId = _config.Profiles.FirstOrDefault()?.ProfileId ?? string.Empty;
                }
                if (!_isShuttingDown)
                    try { _config.Save(); } catch { }
                SyncWidgetInstances();
                _flyout.SyncProfileServerMetadata(_config.Profiles, forceFullRefresh: true);
            }
            else if (remoteMetadataChanged)
            {
                foreach (var mp in updatedMetadataProfiles)
                    SaveOnlyProfileServerMetadata(mp);
                SyncWidgetInstances();
                _flyout.SyncProfileServerMetadata(_config.Profiles, forceFullRefresh: false);
            }

            SyncActiveStateToLegacyFields();

            if (anySuccess)
            {
                _consecutiveFetchFailures = 0;
                if (!onlyDueDexcom)
                    _pollTimer.Interval = TimeSpan.FromSeconds(baseSeconds);
                _flyout.SetConnectionState(true);
                _lastWidgetSignature = string.Empty;
                _lastTraySignature = string.Empty;
                UpdateAgeTimerInterval();
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: false);
                return true;
            }
            else
            {
                var polledAccountIds = new HashSet<string>(
                    dueLluAccounts.Select(a => a.AccountId).Concat(dexAccounts.Select(a => a.AccountId)),
                    StringComparer.OrdinalIgnoreCase);
                foreach (var prof in _config.Profiles)
                {
                    if (_authBlockedAccountIds.Contains(prof.AccountId))
                    {
                        var blockedState = GetOrCreateProfileState(prof.ProfileId);
                        blockedState.LastFetchFailed = true;
                        blockedState.LastFetchAuthError = true;
                    }
                    else if (!onlyDueDexcom && polledAccountIds.Contains(prof.AccountId))
                    {
                        var failedState = GetOrCreateProfileState(prof.ProfileId);
                        failedState.LastFetchFailed = true;
                    }
                }
                SyncActiveStateToLegacyFields();
                _consecutiveFetchFailures = Math.Min(_consecutiveFetchFailures + 1, 10);
                if (!onlyDueDexcom)
                    _pollTimer.Interval = ComputePollInterval(baseSeconds, anyRateLimited);
                if (anyAuthError)
                    _flyout.SetConnectionState(false, L.T("ConnAuthErrShort"), isTransientError: false);
                else
                    _flyout.SetConnectionState(false, L.T("ConnErrShort"), isTransientError: true);
                var activeProfForErr = _config.GetActiveProfile();
                var activeAccForErr = activeProfForErr != null ? _config.GetAccountForProfile(activeProfForErr) : null;
                var activeStForErr = activeProfForErr != null && _profileStates.TryGetValue(activeProfForErr.ProfileId, out var astErr) ? astErr : null;
                string fallbackNetErr = activeAccForErr?.ProviderType == GlucoseProviderType.DexcomShare
                    ? L.T("ErrDexcomNetwork")
                    : L.T("ErrNetworkConnection");
                _lastStatusNote = activeStForErr != null && activeStForErr.LastFetchFailed && !string.IsNullOrWhiteSpace(activeStForErr.LastStatusNote)
                    ? activeStForErr.LastStatusNote
                    : L.F("DataFooterError", firstErrorMsg ?? fallbackNetErr);
                _flyout.UpdateProfilesUi(BuildProfileSummaries());
                bool hasAlarm = _config.EnableAlarms && !IsAlarmSuppressed(_latestReading) && _activeAlarmKind != AlarmKind.None;
                bool isAck = hasAlarm && IsCurrentAlarmSnoozedUntilNextCross();
                int predDir = IsPredictiveAlarmActive ? (int)_activePredictiveDirection : 0;
                int predEta = IsPredictiveAlarmActive ? _activePredictiveMinutesToCross : 0;
                _flyout.SetActiveAlarmGuardState(HasAnyBlockingAlarmForAuthorMessage());
                _flyout.RenderReading(_latestReading, _lastStatusNote, hasAlarm, isAck, GetCurrentActiveTimedSnoozeUntilUtc(DateTimeOffset.UtcNow), predDir, _activePredictiveMgDl, predEta, isFetchError: _lastFetchFailed, isAuthError: _lastFetchAuthError, isShareDataMissing: _lastShareDataMissing);
                if (!_flyout.IsWizardActive)
                {
                    _lastTooltip = Truncate63(L.T("TrayError"));
                    _trayIcon.Text = _lastTooltip;
                }
                return false;
            }
        }

        private void SaveOnlyAccountSession(GlucoseAccount updatedAcc)
        {
            if (_isShuttingDown || updatedAcc == null || string.IsNullOrWhiteSpace(updatedAcc.AccountId)) return;
            try
            {
                var disk = AppConfig.Load();
                var target = disk.Accounts.FirstOrDefault(a =>
                    string.Equals(a.AccountId, updatedAcc.AccountId, StringComparison.OrdinalIgnoreCase));
                if (target == null) return;
                target.EncryptedAuthTokenBase64 = updatedAcc.EncryptedAuthTokenBase64;
                target.AuthTokenExpiresEpoch = updatedAcc.AuthTokenExpiresEpoch;
                target.CachedAccountIdHash = updatedAcc.CachedAccountIdHash;
                target.CachedBaseUrl = updatedAcc.CachedBaseUrl;
                disk.Save();
            }
            catch { }
        }

        private void SaveOnlyProfileServerMetadata(GlucoseProfile updatedProf)
        {
            if (_isShuttingDown || updatedProf == null || string.IsNullOrWhiteSpace(updatedProf.ProfileId)) return;
            try
            {
                var disk = AppConfig.Load();
                var target = disk.Profiles.FirstOrDefault(p =>
                    string.Equals(p.ProfileId, updatedProf.ProfileId, StringComparison.OrdinalIgnoreCase));
                if (target == null) return;
                var ownerAcc = disk.Accounts.FirstOrDefault(a =>
                    string.Equals(a.AccountId, target.AccountId, StringComparison.OrdinalIgnoreCase));
                if (ownerAcc != null && ownerAcc.ProviderType == GlucoseProviderType.DexcomShare)
                    return;
                target.ExternalPatientId = updatedProf.ExternalPatientId;
                target.RemoteName = updatedProf.RemoteName;
                disk.Save();
            }
            catch { }
        }

        private async Task RunStartupRefreshRetriesAsync(int seq)
        {
            bool ok = await RefreshDataAsync(allowCoalesce: true);
            if (ok || _isShuttingDown || seq != _resumeRetrySequence || _lastFetchAuthError)
                return;

            int[] retryDelaysMs = { 5000, 10000 };
            for (int i = 0; i < retryDelaysMs.Length; i++)
            {
                await Task.Delay(retryDelaysMs[i]);
                if (_isShuttingDown || seq != _resumeRetrySequence) return;
                if (!_config.HasAnyCredentials())
                    return;
                ok = await RefreshDataAsync(allowCoalesce: true);
                if (ok || _isShuttingDown || seq != _resumeRetrySequence || _lastFetchAuthError)
                    return;
            }
        }

        private async Task RunResumeRefreshRetriesAsync(int seq)
        {
            int[] retryDelaysMs = { 2500, 3500, 5000 };
            for (int i = 0; i < retryDelaysMs.Length; i++)
            {
                await Task.Delay(retryDelaysMs[i]);
                if (_isShuttingDown || seq != _resumeRetrySequence) return;
                if (!_config.HasAnyCredentials())
                    return;
                bool ok = await RefreshDataAsync(allowCoalesce: true);
                if (ok || _isShuttingDown || seq != _resumeRetrySequence || _lastFetchAuthError)
                    return;
            }
        }

        private void OnPowerModeChanged(object? sender, PowerModeChangedEventArgs e)
        {
            if (_isShuttingDown) return;
            if (e.Mode == PowerModes.Resume)
            {
                Dispatcher.BeginInvoke(() =>
                {
                    if (_isShuttingDown) return;
                    int seq = ++_resumeRetrySequence;
                    _consecutiveFetchFailures = 0;
                    _pollTimer.Interval = TimeSpan.FromSeconds(Math.Clamp(_config.PollIntervalSeconds, 60, 300));
                    foreach (var sched in _dexcomSchedules.Values)
                    {
                        if (sched.NextPollUtc < DateTimeOffset.UtcNow.AddSeconds(60))
                            sched.NextPollUtc = DateTimeOffset.UtcNow;
                    }
                    RearmDexcomPollTimer();
                    CloseOpenPopupsOnDisplayChange();
                    OnOneSecondTick();
                    SyncWidgetInstances();
                    UpdateTaskbarPosition(forceAnchor: true);
                    CheckDailyAutoUpdateDue();
                    _pollTimer.Stop();
                    _pollTimer.Start();
                    _ = RunResumeRefreshRetriesAsync(seq);
                });
            }
            else if (e.Mode == PowerModes.Suspend)
            {
                Dispatcher.BeginInvoke(() =>
                {
                    _resumeRetrySequence++;
                    CloseOpenPopupsOnDisplayChange();
                });
            }
        }

        private void CheckDailyAutoUpdateDue()
        {
            if (_isShuttingDown || _updateCheckInFlight || _flyout == null) return;
            DateTime localNow = DateTime.Now;
            string todayKey = localNow.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            if (localNow.Hour >= 14 && _config.LastAutoUpdateCheckDate != todayKey)
            {
                _ = RunAutoDailyUpdateCheckAsync(todayKey);
            }
        }

        private async Task RunAutoDailyUpdateCheckAsync(string todayKey)
        {
            if (_updateCheckInFlight || _isShuttingDown) return;
            _updateCheckInFlight = true;
            try
            {
                var result = await UpdateCheckerService.CheckForUpdateAsync(
                    FlyoutWindow.AppVersionLabel,
                    _flyout.CurrentIncludeBetaPreference);

                if (result.Status != UpdateCheckStatus.NetworkError)
                {
                    var diskCfg = AppConfig.Load();
                    diskCfg.LastAutoUpdateCheckDate = todayKey;
                    diskCfg.Save();
                    _flyout.UpdateSavedAutoUpdateCheckDate(todayKey);
                }

                if (result.Status == UpdateCheckStatus.UpdateAvailable)
                {
                    bool notDismissed =
                        UpdateCheckerService.IsVersionNewerThan(result.LatestTag, _config.DismissedUpdateVersion) &&
                        UpdateCheckerService.IsVersionNewerThan(result.LatestTag, _config.SkippedUpdateVersion);
                    if (notDismissed)
                    {
                        _pendingUpdateResult = result;
                        _flyout.ApplyUpdateNotification(result, showDataPanel: true, showStatusLine: false);
                        if (_config.NotifyOnUpdateToast)
                        {
                            string verText = !string.IsNullOrWhiteSpace(result.LatestTag)
                                ? result.LatestTag!
                                : (result.LatestVersionDisplay ?? string.Empty);
                            _toastService?.ShowUpdateToast(
                                L.F("ToastUpdateTitle", verText),
                                L.T("ToastUpdateBody"),
                                L.T("ToastOpenAppBtn"),
                                L.T("ToastLaterBtn"));
                        }
                    }
                }
            }
            finally
            {
                _updateCheckInFlight = false;
            }
        }

        private async Task RunManualUpdateCheckAsync()
        {
            if (_updateCheckInFlight || _isShuttingDown) return;
            _updateCheckInFlight = true;
            _flyout.SetUpdateCheckBusy(true);
            try
            {
                var result = await UpdateCheckerService.CheckForUpdateAsync(
                    FlyoutWindow.AppVersionLabel,
                    _flyout.CurrentIncludeBetaPreference);

                bool canShowStatus = _flyout.IsVisible;
                if (result.Status == UpdateCheckStatus.UpdateAvailable)
                {
                    _pendingUpdateResult = result;
                    _flyout.ApplyUpdateNotification(result, showDataPanel: false, showStatusLine: canShowStatus);
                }
                else
                {
                    if (result.Status == UpdateCheckStatus.UpToDate || result.Status == UpdateCheckStatus.RepoPrivateOrNoReleases)
                    {
                        _pendingUpdateResult = null;
                    }
                    _flyout.ApplyUpdateNotification(result, showDataPanel: false, showStatusLine: canShowStatus);
                }
            }
            catch (Exception ex)
            {
                if (!_isShuttingDown)
                {
                    _flyout.ApplyUpdateNotification(
                        new UpdateCheckResult { Status = UpdateCheckStatus.NetworkError, ErrorDetail = ex.Message },
                        showDataPanel: false,
                        showStatusLine: _flyout.IsVisible);
                }
            }
            finally
            {
                _updateCheckInFlight = false;
                _flyout.SetUpdateCheckBusy(false);
            }
        }

        private async Task RunBetaChannelCheckAsync(bool includeBeta)
        {
            if (_isShuttingDown) return;
            int seq = ++_betaCheckSequence;

            try
            {
                if (!includeBeta && _pendingUpdateResult?.IsPrerelease == true)
                {
                    _pendingUpdateResult = null;
                    _flyout.ApplyUpdateNotification(null, showDataPanel: false, showStatusLine: false);
                }

                var result = await UpdateCheckerService.CheckForUpdateAsync(
                    FlyoutWindow.AppVersionLabel,
                    includeBeta);

                if (seq != _betaCheckSequence || _isShuttingDown) return;

                if (result.Status == UpdateCheckStatus.UpdateAvailable)
                {
                    if (UpdateCheckerService.IsVersionNewerThan(result.LatestTag, _config.DismissedUpdateVersion) &&
                        UpdateCheckerService.IsVersionNewerThan(result.LatestTag, _config.SkippedUpdateVersion))
                    {
                        _pendingUpdateResult = result;
                        _flyout.ApplyUpdateNotification(result, showDataPanel: true, showStatusLine: false);
                    }
                    else
                    {
                        _pendingUpdateResult = null;
                        _flyout.ApplyUpdateNotification(null, showDataPanel: false, showStatusLine: false);
                    }
                }
                else if (result.Status == UpdateCheckStatus.UpToDate || result.Status == UpdateCheckStatus.RepoPrivateOrNoReleases)
                {
                    _pendingUpdateResult = null;
                    _flyout.ApplyUpdateNotification(null, showDataPanel: false, showStatusLine: false);
                }
            }
            catch
            {
                // Ignore background beta channel check failures
            }
        }

        private static async Task RetryFileOperationAsync(Action op, int maxAttempts = 6, int delayMs = 350)
        {
            for (int attempt = 1; ; attempt++)
            {
                try
                {
                    op();
                    return;
                }
                catch (Exception ex) when ((ex is IOException || ex is UnauthorizedAccessException) && attempt < maxAttempts)
                {
                    await Task.Delay(delayMs);
                }
            }
        }

        private async Task HandleDownloadUpdateAsync()
        {
            if (_isShuttingDown || _updateInstallInFlight) return;
            _updateInstallInFlight = true;
            var fallbackResult = _pendingUpdateResult;
            _flyout.SetUpdateDownloadProgress(0);

            string? currentExePath = Environment.ProcessPath;
            if (string.IsNullOrWhiteSpace(currentExePath) ||
                !File.Exists(currentExePath) ||
                !currentExePath.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
            {
                LogLocalMessage("Update.Precheck", $"Invalid currentExePath: '{currentExePath ?? "(null)"}'.");
                _flyout.SetUpdateInstallError();
                _updateInstallInFlight = false;
                return;
            }

            string newExePath = currentExePath + ".new";
            string oldExePath = currentExePath + ".old";
            bool renamedCurrentToOld = false;
            bool startedNewProcess = false;

            try
            {
                UpdateCheckResult liveResult;
                try
                {
                    liveResult = await UpdateCheckerService.CheckForUpdateAsync(
                        FlyoutWindow.AppVersionLabel,
                        _flyout.CurrentIncludeBetaPreference,
                        timeoutSeconds: 8);
                }
                catch
                {
                    liveResult = new UpdateCheckResult { Status = UpdateCheckStatus.NetworkError };
                }

                UpdateCheckResult? chosen = (liveResult.Status == UpdateCheckStatus.UpdateAvailable &&
                                             !string.IsNullOrWhiteSpace(liveResult.ExeAssetUrl))
                    ? liveResult
                    : fallbackResult;

                string? exeAssetUrl = chosen?.ExeAssetUrl;
                if (chosen == null ||
                    chosen.Status != UpdateCheckStatus.UpdateAvailable ||
                    string.IsNullOrWhiteSpace(exeAssetUrl) ||
                    !UpdateCheckerService.IsAllowedGitHubUrl(exeAssetUrl))
                {
                    LogLocalMessage("Update.Precheck", $"No valid release/asset (live={liveResult.Status}, chosen={chosen?.Status}, tag='{chosen?.LatestTag ?? "(null)"}').");
                    _flyout.SetUpdateInstallError();
                    return;
                }

                if (File.Exists(newExePath))
                    await RetryFileOperationAsync(() => File.Delete(newExePath));

                int downloadDoneFlag = 0;
                bool downloaded = await Task.Run(() => UpdateCheckerService.DownloadExeUpdateAsync(
                    exeAssetUrl,
                    newExePath,
                    chosen.ExeAssetSize,
                    pct =>
                    {
                        if (Volatile.Read(ref downloadDoneFlag) != 0)
                            return;
                        Dispatcher.BeginInvoke(() =>
                        {
                            if (!_isShuttingDown && Volatile.Read(ref downloadDoneFlag) == 0)
                                _flyout.SetUpdateDownloadProgress(pct);
                        });
                    },
                    onDiagnostic: msg => LogLocalMessage("Update.Download", msg)));
                Volatile.Write(ref downloadDoneFlag, 1);

                if (!downloaded || _isShuttingDown)
                {
                    try { if (File.Exists(newExePath)) File.Delete(newExePath); } catch { }
                    if (!_isShuttingDown)
                        _flyout.SetUpdateInstallError();
                    return;
                }

                _flyout.SetUpdateVerifyingStatus();
                await Dispatcher.InvokeAsync(() => { }, DispatcherPriority.Render);
                await Task.Delay(150);
                if (_isShuttingDown)
                    return;

                EventWaitHandle? readyEvent = null;
                try
                {
                    readyEvent = new EventWaitHandle(false, EventResetMode.ManualReset, UpdateHandoffReadyEventName);
                    readyEvent.Reset();
                }
                catch
                {
                    readyEvent?.Dispose();
                    readyEvent = null;
                }
                try { _updateHandoffWaitEvent?.Dispose(); } catch { }
                _updateHandoffWaitEvent = readyEvent;

                string versionToDismiss = !string.IsNullOrWhiteSpace(chosen.LatestVersionDisplay)
                    ? chosen.LatestVersionDisplay
                    : UpdateCheckerService.CleanVersionDisplay(chosen.LatestTag);
                string previousDismissedVersion = _config.DismissedUpdateVersion ?? string.Empty;

                if (!UpdateCheckerService.IsValidSha256DigestFormat(chosen.ExeAssetDigest))
                {
                    LogLocalMessage("Update.Digest", $"Invalid SHA-256 digest format for tag '{chosen.LatestTag ?? "(null)"}': '{chosen.ExeAssetDigest ?? "(null)"}'.");
                    try { if (File.Exists(newExePath)) File.Delete(newExePath); } catch { }
                    try { readyEvent?.Dispose(); } catch { }
                    if (ReferenceEquals(_updateHandoffWaitEvent, readyEvent))
                        _updateHandoffWaitEvent = null;
                    _flyout.SetUpdateDigestError();
                    return;
                }

                var installOutcome = await Task.Run(async () =>
                {
                    bool verified = await UpdateCheckerService.VerifyExeFileAsync(
                        newExePath,
                        chosen.ExeAssetSize,
                        chosen.ExeAssetDigest,
                        onDiagnostic: msg => LogLocalMessage("Update.Digest", msg)).ConfigureAwait(false);
                    if (!verified)
                        return (Ok: false, RenamedOld: false, Started: false, DigestInvalid: true, SignatureInvalid: false, ChildProc: (Process?)null);

                    bool signatureVerified = await UpdateCheckerService.VerifyExeSignatureAsync(
                        newExePath,
                        chosen.ExeSignatureUrl,
                        chosen.LatestTag,
                        onDiagnostic: msg => LogLocalMessage("Update.Signature", msg)).ConfigureAwait(false);
                    if (!signatureVerified)
                        return (Ok: false, RenamedOld: false, Started: false, DigestInvalid: false, SignatureInvalid: true, ChildProc: (Process?)null);

                    bool movedOld = false;
                    Process? startedProc = null;
                    try
                    {
                        if (File.Exists(oldExePath))
                            await RetryFileOperationAsync(() => File.Delete(oldExePath)).ConfigureAwait(false);

                        await RetryFileOperationAsync(() => File.Move(currentExePath, oldExePath)).ConfigureAwait(false);
                        movedOld = true;

                        await RetryFileOperationAsync(() => File.Move(newExePath, currentExePath)).ConfigureAwait(false);

                        var psi = new ProcessStartInfo
                        {
                            FileName = currentExePath,
                            Arguments = "--after-update",
                            WorkingDirectory = Path.GetDirectoryName(currentExePath) ?? string.Empty,
                            UseShellExecute = false
                        };
                        startedProc = Process.Start(psi);
                        if (startedProc == null)
                        {
                            LogLocalMessage("Update.Launch", "Process.Start returned null.");
                            return (Ok: false, RenamedOld: true, Started: false, DigestInvalid: false, SignatureInvalid: false, ChildProc: (Process?)null);
                        }

                        Win32TaskbarHelper.AllowSetForegroundWindowForProcess(startedProc.Id);

                        if (!string.IsNullOrWhiteSpace(versionToDismiss))
                        {
                            try
                            {
                                var diskCfg = AppConfig.Load();
                                diskCfg.DismissedUpdateVersion = versionToDismiss;
                                diskCfg.Save();
                            }
                            catch { }
                        }

                        return (Ok: true, RenamedOld: true, Started: true, DigestInvalid: false, SignatureInvalid: false, ChildProc: startedProc);
                    }
                    catch (Exception ex)
                    {
                        LogLocalError("Update.Install", ex);
                        try { startedProc?.Dispose(); } catch { }
                        return (Ok: false, RenamedOld: movedOld, Started: false, DigestInvalid: false, SignatureInvalid: false, ChildProc: (Process?)null);
                    }
                });

                renamedCurrentToOld = installOutcome.RenamedOld;
                startedNewProcess = installOutcome.Started;

                if (!installOutcome.Ok || _isShuttingDown)
                {
                    try { installOutcome.ChildProc?.Dispose(); } catch { }
                    if (!startedNewProcess && renamedCurrentToOld && File.Exists(oldExePath))
                    {
                        try
                        {
                            await RetryFileOperationAsync(() =>
                            {
                                if (File.Exists(currentExePath))
                                    File.Delete(currentExePath);
                                File.Move(oldExePath, currentExePath);
                            });
                            renamedCurrentToOld = false;
                        }
                        catch { }
                    }
                    if (!startedNewProcess)
                    {
                        try { if (File.Exists(newExePath)) File.Delete(newExePath); } catch { }
                        if (!_isShuttingDown)
                        {
                            if (installOutcome.DigestInvalid)
                                _flyout.SetUpdateDigestError();
                            else if (installOutcome.SignatureInvalid)
                                _flyout.SetUpdateSignatureError();
                            else
                                _flyout.SetUpdateInstallError();
                        }
                    }
                    return;
                }

                if (!string.IsNullOrWhiteSpace(versionToDismiss))
                    _flyout.UpdateSavedDismissedUpdateVersion(versionToDismiss);

                _pollTimer?.Stop();
                _dexcomPollTimer?.Stop();
                _ageTimer?.Stop();
                _blinkTimer?.Stop();
                _dailyUpdateTimer?.Stop();

                _flyout.SetUpdateRestartingStatus();

                if (readyEvent != null)
                {
                    Process? watchedProc = installOutcome.ChildProc;
                    _ = Task.Run(async () =>
                    {
                        bool signaled = false;
                        bool childExitedWithoutSignal = false;
                        try
                        {
                            var sw = Stopwatch.StartNew();
                            var initialWait = TimeSpan.FromSeconds(45);
                            var maxWait = TimeSpan.FromSeconds(120);

                            while (sw.Elapsed < maxWait && !_isShuttingDown)
                            {
                                if (readyEvent.WaitOne(TimeSpan.FromMilliseconds(500)))
                                {
                                    signaled = true;
                                    break;
                                }

                                bool hasExited = false;
                                try
                                {
                                    hasExited = watchedProc != null && watchedProc.HasExited;
                                }
                                catch { }

                                if (hasExited)
                                {
                                    // Final check in case the event was set right before exit
                                    if (readyEvent.WaitOne(0))
                                        signaled = true;
                                    else
                                        childExitedWithoutSignal = true;
                                    break;
                                }

                                // If still running past 45 s (e.g. antivirus/Defender scan), keep waiting up to 120 s total
                                _ = initialWait;
                            }
                        }
                        catch { }
                        finally
                        {
                            try { watchedProc?.Dispose(); } catch { }
                        }

                        if (_isShuttingDown)
                            return;

                        if (childExitedWithoutSignal)
                        {
                            LogLocalMessage("Update.Rollback", $"New process exited without signaling readyEvent for tag '{chosen.LatestTag ?? "(null)"}'. Restoring previous executable.");
                            try
                            {
                                if (File.Exists(oldExePath))
                                {
                                    await RetryFileOperationAsync(() =>
                                    {
                                        if (File.Exists(currentExePath))
                                            File.Delete(currentExePath);
                                        File.Move(oldExePath, currentExePath);
                                    }).ConfigureAwait(false);
                                }
                            }
                            catch (Exception ex)
                            {
                                LogLocalError("Update.Rollback.RestoreExe", ex);
                            }

                            try
                            {
                                var diskCfg = AppConfig.Load();
                                diskCfg.DismissedUpdateVersion = previousDismissedVersion;
                                diskCfg.Save();
                            }
                            catch { }

                            try { if (File.Exists(newExePath)) File.Delete(newExePath); } catch { }

                            try
                            {
                                await Dispatcher.BeginInvoke(() =>
                                {
                                    if (_isShuttingDown) return;
                                    _flyout.UpdateSavedDismissedUpdateVersion(previousDismissedVersion);
                                    _pollTimer?.Start();
                                    RearmDexcomPollTimer();
                                    _ageTimer?.Start();
                                    _blinkTimer?.Start();
                                    _dailyUpdateTimer?.Start();
                                    _flyout.SetUpdateRollbackError();
                                    RenderVisualState();
                                });
                            }
                            catch { }
                            return;
                        }

                        // Signaled OR still running after 120 s without signal:
                        // Do NOT kill the new process and do NOT delete .old; exit the old instance cleanly.
                        try
                        {
                            _ = signaled;
                            await Dispatcher.BeginInvoke(() =>
                            {
                                if (!_isShuttingDown)
                                    ShutdownApp();
                            });
                        }
                        catch { }
                    });
                }
                else
                {
                    try { installOutcome.ChildProc?.Dispose(); } catch { }
                    ShutdownApp();
                }
            }
            catch (Exception ex)
            {
                LogLocalError("Update.Unhandled", ex);
                if (!startedNewProcess)
                {
                    try
                    {
                        if (renamedCurrentToOld && File.Exists(oldExePath))
                        {
                            await RetryFileOperationAsync(() =>
                            {
                                if (File.Exists(currentExePath))
                                    File.Delete(currentExePath);
                                File.Move(oldExePath, currentExePath);
                            });
                        }
                    }
                    catch { }
                    try { if (File.Exists(newExePath)) File.Delete(newExePath); } catch { }
                    if (!_isShuttingDown)
                        _flyout.SetUpdateInstallError();
                }
            }
            finally
            {
                _updateInstallInFlight = false;
            }
        }

        private void OnOneSecondTick()
        {
            DateTimeOffset nowUtc = DateTimeOffset.UtcNow;
            bool timerExpired = false;
            bool stateChanged = false;
            bool activeProfileChanged = false;
            string activeProfileId = _config.ActiveProfileId ?? string.Empty;

            foreach (var st in _profileStates.Values)
            {
                bool isActive = string.Equals(st.ProfileId, activeProfileId, StringComparison.OrdinalIgnoreCase);

                if (st.SnoozeUntilUtc.HasValue && nowUtc >= st.SnoozeUntilUtc.Value)
                {
                    st.SnoozeUntilUtc = null;
                    st.TimedSnoozeDirection = AlarmKind.None;
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.CriticalLowSnoozeUntilUtc.HasValue && nowUtc >= st.CriticalLowSnoozeUntilUtc.Value)
                {
                    st.CriticalLowSnoozeUntilUtc = null;
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.PredictiveLowCooldownUntilUtc.HasValue && nowUtc >= st.PredictiveLowCooldownUntilUtc.Value)
                {
                    st.PredictiveLowCooldownUntilUtc = null;
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.PredictiveHighCooldownUntilUtc.HasValue && nowUtc >= st.PredictiveHighCooldownUntilUtc.Value)
                {
                    st.PredictiveHighCooldownUntilUtc = null;
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.LatestReading == null)
                    continue;

                bool nowSuppressed = IsAlarmSuppressed(st.LatestReading);
                if (nowSuppressed)
                {
                    UpdateAlarmStateForProfile(st);
                    UpdatePredictiveStateForProfile(st);
                }

                int prevTrend = st.LatestReading.EffectiveTrendCode;
                int nextTrend = st.LatestReading.UpdateEffectiveTrend(_config.TrendArrowMode, _config.StaleMinutes, _config.SensorDurationDays);
                if (nowSuppressed != st.LastVisualSuppressed || nextTrend != prevTrend)
                {
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }
            }

            if (timerExpired)
            {
                RenderVisualState();
                UpdateTaskbarPosition();
                return;
            }

            bool flyoutThemeChanged = _flyout.IsVisible && _flyout.ApplyTheme(ResolveThemeKind());

            if (flyoutThemeChanged || stateChanged)
            {
                if (activeProfileChanged || flyoutThemeChanged || _flyout.IsVisible)
                {
                    RenderVisualState();
                }
                else
                {
                    foreach (var st in _profileStates.Values)
                    {
                        st.LastVisualSuppressed = IsAlarmSuppressed(st.LatestReading);
                        UpdateAlarmStateForProfile(st);
                        UpdatePredictiveStateForProfile(st);
                    }
                    SyncActiveStateToLegacyFields();
                    SyncBlinkTimerState();
                    UpdateAgeTimerInterval();
                    RenderTaskbarAndTrayOnly();
                }
                return;
            }

            if (_latestReading == null)
            {
                RenderTaskbarAndTrayOnly();
                return;
            }

            if (_flyout.IsVisible)
            {
                _flyout.UpdateAgeOnly(_latestReading);
            }
            SyncAlarmAudioAndToasts();
            UpdateAgeTimerInterval();
            RenderTaskbarAndTrayOnly();
        }

        private void RenderVisualState()
        {
            foreach (var st in _profileStates.Values)
            {
                st.LatestReading?.UpdateEffectiveTrend(_config.TrendArrowMode, _config.StaleMinutes, _config.SensorDurationDays);
                st.LastVisualSuppressed = IsAlarmSuppressed(st.LatestReading);
                UpdateAlarmStateForProfile(st);
                UpdatePredictiveStateForProfile(st);
            }
            SyncActiveStateToLegacyFields();
            SyncBlinkTimerState();
            SyncAlarmAudioAndToasts();

            UpdateAgeTimerInterval();
            int predDir = IsPredictiveAlarmActive ? (int)_activePredictiveDirection : 0;
            int predEta = IsPredictiveAlarmActive ? _activePredictiveMinutesToCross : 0;
            _flyout.UpdateProfilesUi(BuildProfileSummaries());
            _flyout.SetActiveAlarmGuardState(HasAnyBlockingAlarmForAuthorMessage());
            _flyout.RenderReading(_latestReading, _lastStatusNote, _config.EnableAlarms && _activeAlarmKind != AlarmKind.None && !_lastVisualSuppressed, _config.EnableAlarms && _activeAlarmKind != AlarmKind.None && !_lastVisualSuppressed && IsCurrentAlarmSnoozedUntilNextCross(), GetCurrentActiveTimedSnoozeUntilUtc(DateTimeOffset.UtcNow), predDir, _activePredictiveMgDl, predEta, isFetchError: _lastFetchFailed, isAuthError: _lastFetchAuthError, isShareDataMissing: _lastShareDataMissing);
            RenderTaskbarAndTrayOnly();
        }

        private void HandleToastProtocolCommand(ToastProtocolCommand cmd, ToastTokenEntry? tokenEntry)
        {
            Dispatcher.BeginInvoke(() =>
            {
                switch (cmd.Action)
                {
                    case ToastActionKind.SnoozeTimed:
                        if (tokenEntry != null && _profileStates.TryGetValue(tokenEntry.ProfileId, out var stTimed))
                            SnoozeProfileForMinutes(stTimed);
                        break;
                    case ToastActionKind.SnoozeUntilNextCross:
                        if (tokenEntry != null && _profileStates.TryGetValue(tokenEntry.ProfileId, out var stAck))
                            AcknowledgeProfileAlarm(stAck);
                        break;
                    case ToastActionKind.SnoozePredictive:
                        if (tokenEntry != null && _profileStates.TryGetValue(tokenEntry.ProfileId, out var stPred))
                            AcknowledgePredictiveForProfile(stPred);
                        break;
                    case ToastActionKind.UpdateOpen:
                        _toastService?.RemoveUpdateToast();
                        if (!(_flyout.IsVisible && _flyout.Opacity >= 0.99 && _flyout.Left > -5000 && _flyout.Top > -5000))
                            ShowFlyout(sourceWidget: null, targetTab: _flyout.HasUnsavedSettingsChanges ? "settings" : "data");
                        break;
                    case ToastActionKind.UpdateLater:
                        _toastService?.RemoveUpdateToast();
                        break;
                    case ToastActionKind.TestDismiss:
                        _toastService?.RemoveTestToast();
                        break;
                    case ToastActionKind.Open:
                    default:
                        if (_flyout.IsVisible && _flyout.Opacity >= 0.99 && _flyout.Left > -5000 && _flyout.Top > -5000)
                            break;

                        if (_flyout.HasUnsavedSettingsChanges)
                        {
                            ShowFlyout(sourceWidget: null, targetTab: "settings");
                            break;
                        }

                        if (tokenEntry != null && !string.IsNullOrWhiteSpace(tokenEntry.ProfileId))
                        {
                            var targetProfile = _config.Profiles.FirstOrDefault(p =>
                                string.Equals(p.ProfileId, tokenEntry.ProfileId, StringComparison.OrdinalIgnoreCase));
                            if (targetProfile != null &&
                                !string.Equals(_config.ActiveProfileId, targetProfile.ProfileId, StringComparison.OrdinalIgnoreCase))
                            {
                                _config.ActiveProfileId = targetProfile.ProfileId;
                                SaveOnlyActiveProfileId(_config.ActiveProfileId);
                                SyncActiveStateToLegacyFields();
                                _lastTrayMenuSignature = string.Empty;
                                RenderVisualState();
                            }
                        }

                        ShowFlyout(sourceWidget: null, targetTab: "data");
                        break;
                }
            });
        }

        private void ShowAlarmToastForProfile(GlucoseProfile profile, ProfileRuntimeState st, bool showName, bool useMmol, string unitStr)
        {
            if (_toastService == null || st.LatestReading == null) return;
            var acc = _config.GetAccountForProfile(profile);
            string name = profile.GetDisplayName(acc?.Username);
            string title = st.ActiveAlarmKind switch
            {
                AlarmKind.CriticalLow => showName ? L.F("ToastCriticalLowTitleWithName", name) : L.T("ToastCriticalLowTitle"),
                AlarmKind.Low => showName ? L.F("ToastLowTitleWithName", name) : L.T("ToastLowTitle"),
                _ => showName ? L.F("ToastHighTitleWithName", name) : L.T("ToastHighTitle")
            };
            string valStr = st.LatestReading.FormatValue(useMmol);
            string arrow = st.LatestReading.FormatTrendSymbol();
            string body = L.F("ToastAlarmBody", valStr, unitStr, arrow);
            bool criticalTimedOnly = _config.CriticalLowRealert && st.ActiveAlarmKind == AlarmKind.CriticalLow;
            int effectiveSnoozeMin = AlarmEngine.ResolveSnoozeMinutes(st.ActiveAlarmKind, _config.SnoozeMinutes, _config.CriticalLowRealert);
            _toastService.ShowAlarmToast(
                profile.ProfileId,
                st.ActiveAlarmKind,
                title,
                body,
                effectiveSnoozeMin,
                L.F("ToastSnoozeTimedBtn", effectiveSnoozeMin),
                L.T("ToastSnoozeBtn"),
                timedOnly: criticalTimedOnly);
            st.LastToastedAlarmKind = st.ActiveAlarmKind;
        }

        private void SyncAlarmAudioAndToasts()
        {
            if (_isShuttingDown || _audioService == null || _toastService == null) return;

            bool alarmsEnabled = _config.EnableAlarms;
            bool predEnabled = _config.EnablePredictiveAlarms;
            bool advEnabled = (alarmsEnabled || predEnabled) && _config.EnableAdvancedAlerts;
            bool toastEnabled = advEnabled && _config.AdvancedAlertMode == AdvancedAlertMode.SoundAndToast;
            var profiles = _config.Profiles ?? new List<GlucoseProfile>();
            bool showName = _config.ResolveShowNameInToast(profiles.Count);
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";
            DateTimeOffset nowUtc = DateTimeOffset.UtcNow;

            var snapshots = new List<ActiveAlertSnapshot>(profiles.Count);
            var shownAlarmToastProfilesThisPass = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var p in profiles)
            {
                if (!_profileStates.TryGetValue(p.ProfileId, out var st)) continue;
                bool suppressed = st.LatestReading == null || IsAlarmSuppressed(st.LatestReading);
                var alarmState = ToAlarmState(st);
                bool unSnoozedAlarm = !suppressed && AlarmEngine.IsAlertActive(alarmState, suppressed, alarmsEnabled, nowUtc, _config.CriticalLowRealert);
                bool rawAlarm = !suppressed && alarmsEnabled && st.ActiveAlarmKind != AlarmKind.None;
                bool unSnoozedPred = !suppressed && st.ActiveAlarmKind == AlarmKind.None && IsProfilePredictiveAlarmActive(st);

                snapshots.Add(new ActiveAlertSnapshot(
                    p.ProfileId,
                    st.ActiveAlarmKind,
                    unSnoozedAlarm,
                    rawAlarm,
                    unSnoozedPred,
                    (int)st.ActivePredictiveDirection));

                // Toast transitions & Action Center cleanup
                if (toastEnabled && unSnoozedAlarm && st.LatestReading != null)
                {
                    if (st.LastToastedAlarmKind != st.ActiveAlarmKind)
                    {
                        ShowAlarmToastForProfile(p, st, showName, useMmol, unitStr);
                        shownAlarmToastProfilesThisPass.Add(p.ProfileId);
                    }
                    if (st.LastToastedPredictiveDirection != PredictiveDirection.None)
                    {
                        st.LastToastedPredictiveDirection = PredictiveDirection.None;
                        _toastService.RemovePredictiveToast(p.ProfileId);
                    }
                }
                else
                {
                    if (st.LastToastedAlarmKind != AlarmKind.None)
                    {
                        st.LastToastedAlarmKind = AlarmKind.None;
                        _toastService.RemoveAlarmToast(p.ProfileId);
                    }

                    if (toastEnabled && unSnoozedPred)
                    {
                        if (st.LastToastedPredictiveDirection != st.ActivePredictiveDirection)
                        {
                            var acc = _config.GetAccountForProfile(p);
                            string name = p.GetDisplayName(acc?.Username);
                            string title = showName ? L.F("ToastPredictiveTitleWithName", name) : L.T("ToastPredictiveTitle");
                            double dispMg = Math.Max(18.0, st.ActivePredictiveMgDl);
                            string predVal = useMmol
                                ? (dispMg / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)
                                : ((int)Math.Round(dispMg)).ToString(CultureInfo.InvariantCulture);
                            string dirSym = st.ActivePredictiveDirection == PredictiveDirection.Low ? "▽" : "△";
                            int eta = st.ActivePredictiveMinutesToCross > 0
                                ? st.ActivePredictiveMinutesToCross
                                : AppConfig.ClampPredictiveLeadMinutes(_config.PredictiveLeadMinutes);
                            string body = L.F("ToastPredictiveBody", eta, predVal, unitStr, dirSym);
                            _toastService.ShowPredictiveToast(
                                p.ProfileId,
                                (int)st.ActivePredictiveDirection,
                                title,
                                body,
                                L.T("ToastSnoozeBtn"));
                            st.LastToastedPredictiveDirection = st.ActivePredictiveDirection;
                        }
                    }
                    else if (st.LastToastedPredictiveDirection != PredictiveDirection.None)
                    {
                        st.LastToastedPredictiveDirection = PredictiveDirection.None;
                        _toastService.RemovePredictiveToast(p.ProfileId);
                    }
                }
            }

            // Audio playback, per-profile/per-event tracking, priority interrupt, repeat-after-end, and smooth fade-out
            var decision = _audioService.EvaluatePlayback(
                advEnabled,
                snapshots,
                _config.LowAlarmRepeatMinutes,
                _config.HighAlarmRepeatMinutes,
                nowUtc);

            switch (decision.Action)
            {
                case AlertPlaybackAction.Play:
                case AlertPlaybackAction.InterruptAndPlay:
                    bool started = _audioService.PlayAlert(_config, decision.Channel, decision.AnnouncedKeys);
                    if (started && toastEnabled)
                    {
                        foreach (string repeatProfileId in AlertPolicy.GetAlarmProfilesToRepeatToast(
                            decision,
                            _config.LowAlarmRepeatMinutes,
                            _config.HighAlarmRepeatMinutes))
                        {
                            if (shownAlarmToastProfilesThisPass.Contains(repeatProfileId))
                                continue;
                            var repeatProfile = profiles.FirstOrDefault(p =>
                                string.Equals(p.ProfileId, repeatProfileId, StringComparison.OrdinalIgnoreCase));
                            if (repeatProfile != null &&
                                _profileStates.TryGetValue(repeatProfile.ProfileId, out var repeatSt) &&
                                repeatSt.LatestReading != null &&
                                !IsAlarmSuppressed(repeatSt.LatestReading))
                            {
                                ShowAlarmToastForProfile(repeatProfile, repeatSt, showName, useMmol, unitStr);
                            }
                        }
                    }
                    break;
                case AlertPlaybackAction.ResumeFadeOut:
                    _audioService.CancelFadeOutAndResume();
                    break;
                case AlertPlaybackAction.FadeOutSnoozed:
                    _audioService.StartFadeOut(TimeSpan.FromSeconds(1));
                    break;
                case AlertPlaybackAction.FadeOutReturnToRange:
                    _audioService.StartFadeOut(TimeSpan.FromSeconds(5));
                    break;
                case AlertPlaybackAction.StopImmediately:
                    if (_audioService.IsPlaying && !_audioService.IsPreviewPlaying)
                        _audioService.StopImmediately();
                    break;
            }
        }

        private bool HasAnyBlockingAlarmForAuthorMessage()
        {
            foreach (var st in _profileStates.Values)
            {
                if (st.ActiveAlarmKind != AlarmKind.None || st.ActivePredictiveDirection != PredictiveDirection.None)
                    return true;
            }
            return false;
        }

        private void RenderTaskbarAndTrayOnly()
        {
            ResolvedThemeKind theme = ResolveThemeKind();
            bool isOled = theme == ResolvedThemeKind.Oled;
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";

            if (_config.Placement != PlacementMode.TrayOnly && _widgets.Count > 0)
            {
                bool isTaskbarDarkSig = Win32TaskbarHelper.IsWindowsTaskbarDark();
                DateTimeOffset sigNowUtc = DateTimeOffset.UtcNow;
                var sigBuilder = new StringBuilder();
                sigBuilder.Append(theme).Append('|').Append(isTaskbarDarkSig).Append('|').Append(useMmol).Append('|')
                    .Append(_config.WidgetSize).Append('|').Append(_config.WidgetBorderWidth).Append('|')
                    .Append(_config.WidgetFrameMode).Append('|').Append(_config.FramelessAlarmStyle).Append('|')
                    .Append(_config.KeepBorderOnTimedSnooze).Append('|')
                    .Append(_config.WidgetMainFontSize).Append('|').Append(_config.WidgetSecondaryFontSize).Append('|')
                    .Append(_config.OledPixelShift).Append('|').Append(_pixelShiftStep).Append('|')
                    .Append(_config.ShowUnitInTaskbar).Append('|').Append(_config.ShowDeltaInTaskbar).Append('|')
                    .Append(_config.ShowAgeInTaskbar).Append('|')
                    .Append(_config.AlarmVisualMode).Append('|').Append(_wizardDemoActive).Append('|')
                    .Append(_wizardDemoMode).Append('|').Append(_blinkPhase).Append('|').Append(_widgets.Count);
                foreach (var w in _widgets.ToArray())
                {
                    ProfileRuntimeState? pst = !string.IsNullOrWhiteSpace(w.ProfileId) && _profileStates.TryGetValue(w.ProfileId, out var foundSt) ? foundSt : GetActiveProfileState();
                    var pr = pst?.LatestReading;
                    var pProf = _config.Profiles.FirstOrDefault(p => string.Equals(p.ProfileId, w.ProfileId, StringComparison.OrdinalIgnoreCase));
                    DateTimeOffset? pSnoozeUntilSig = pst != null
                        ? AlarmEngine.GetActiveTimedSnoozeUntilUtc(ToAlarmState(pst), sigNowUtc, _config.CriticalLowRealert)
                        : GetCurrentActiveTimedSnoozeUntilUtc(sigNowUtc);
                    bool pTimedSnoozedSig = pSnoozeUntilSig.HasValue && pSnoozeUntilSig.Value > sigNowUtc;
                    sigBuilder.Append(';').Append(w.ProfileId).Append(':')
                        .Append(pr?.ValueMgDl ?? -1).Append(':')
                        .Append(pr?.EffectiveTrendCode ?? 0).Append(':')
                        .Append(pr != null ? pr.FormatAge(_config.AgeFormat).Compact : "").Append(':')
                        .Append(pst?.ActiveAlarmKind ?? AlarmKind.None).Append(':')
                        .Append(pst != null && IsProfileAlarmVisualAlertActive(pst)).Append(':')
                        .Append(pTimedSnoozedSig).Append(':')
                        .Append(pst != null && IsProfilePredictiveAlarmActive(pst)).Append(':')
                        .Append(pProf != null && pProf.ResolveShowNameInWidget(_config.Profiles.Count)).Append(':')
                        .Append(pProf?.GetDisplayName(_config.GetAccountForProfile(pProf)?.Username) ?? "");
                }
                string widgetSig = sigBuilder.ToString();
                if (widgetSig != _lastWidgetSignature)
                {
                    _lastWidgetSignature = widgetSig;
                    foreach (var w in _widgets.ToArray())
                        ApplyCurrentStateToWidget(w);
                    UpdateTaskbarPosition(forceAnchor: true);
                }
            }

            RebuildTrayContextMenu();

            bool multiAccountTray = _config.Accounts.Count >= 2;
            var (prioProf, prioState, prioRank) = ResolveHighestPriorityProfile();
            GlucoseReading? trayReading = _config.Profiles.Count >= 2
                ? (prioState?.LatestReading ?? _latestReading)
                : _latestReading;

            if (trayReading == null)
            {
                bool demoInvertNull = _wizardDemoActive && (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase);
                if (_config.Placement != PlacementMode.TaskbarLeftOnly)
                {
                    string traySig = $"--|--|{_config.TrayStyle}|{theme}|{multiAccountTray}|{_wizardDemoActive}|{_wizardDemoMode}|{demoInvertNull}";
                    if (traySig != _lastTraySignature)
                    {
                        _lastTraySignature = traySig;
                        Drawing.Color trayDemoColor = _wizardDemoActive
                            ? (isOled ? Drawing.Color.FromArgb(201, 138, 46) : Drawing.Color.FromArgb(245, 158, 11))
                            : (isOled ? Drawing.Color.FromArgb(82, 82, 82) : Drawing.Color.SlateGray);
                        var oldIcon = _trayIcon.Icon;
                        _trayIcon.Icon = multiAccountTray
                            ? TrayIconRenderer.RenderStatusDotIcon(trayDemoColor, theme, !_wizardDemoActive, demoInvertNull)
                            : TrayIconRenderer.RenderGlucoseIcon("--", trayDemoColor, _config.TrayStyle, theme, !_wizardDemoActive, demoInvertNull);
                        oldIcon?.Dispose();
                    }
                }
                return;
            }

            string valueStr = trayReading.FormatValue(useMmol);
            var age = trayReading.FormatAge(_config.AgeFormat);
            bool isGrayed = !_wizardDemoActive && IsAlarmSuppressed(trayReading);
            bool hasExceedingAlarm = !isGrayed && _config.EnableAlarms && (prioState?.ActiveAlarmKind ?? _activeAlarmKind) != AlarmKind.None;
            bool prioSnoozed = prioState != null ? IsProfileAlarmSnoozedUntilNextCross(prioState) : IsCurrentAlarmSnoozedUntilNextCross();
            bool hasUnackAlarm = hasExceedingAlarm && !prioSnoozed;
            if (_menuAckItem != null)
            {
                AlarmKind prioKind = prioState?.ActiveAlarmKind ?? _activeAlarmKind;
                bool prioCritTimed = hasUnackAlarm && _config.CriticalLowRealert && prioKind == AlarmKind.CriticalLow;
                _menuAckItem.Text = prioCritTimed
                    ? L.F("ToastSnoozeTimedBtn", AlarmEngine.ResolveSnoozeMinutes(AlarmKind.CriticalLow, _config.SnoozeMinutes, true))
                    : L.T("MenuSnoozeAlarm");
                _menuAckItem.Enabled = hasUnackAlarm;
            }
            bool prioVisualAlert = prioState != null ? IsProfileAlarmVisualAlertActive(prioState) : IsAlarmVisualAlertActive;
            bool flashInvert = _wizardDemoActive
                ? (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase)
                : (prioVisualAlert && (_config.AlarmVisualMode == AlarmVisualMode.Solid || _blinkPhase));
            string trayTrendSymbol = trayReading.FormatTrendSymbol();

            Drawing.Color trayLow = isOled ? Drawing.Color.FromArgb(201, 74, 74) : Drawing.Color.FromArgb(244, 63, 94);
            Drawing.Color trayPred = isOled ? Drawing.Color.FromArgb(74, 143, 231) : Drawing.Color.FromArgb(14, 165, 233);
            Drawing.Color trayHigh = isOled ? Drawing.Color.FromArgb(201, 138, 46) : Drawing.Color.FromArgb(245, 158, 11);
            Drawing.Color trayOk = isOled ? Drawing.Color.FromArgb(59, 165, 92) : Drawing.Color.FromArgb(16, 185, 129);
            Drawing.Color trayStale = isOled ? Drawing.Color.FromArgb(82, 82, 82) : Drawing.Color.SlateGray;

            Drawing.Color trayColor;
            char colorCode;
            if (_wizardDemoActive)
            {
                bool demoLow = prioRank == 0;
                trayColor = demoLow ? trayLow : trayHigh;
                colorCode = demoLow ? 'L' : 'H';
            }
            else
            {
                switch (prioRank)
                {
                    case 0:
                        trayColor = trayLow;
                        colorCode = 'L';
                        break;
                    case 1:
                        trayColor = trayPred;
                        colorCode = 'P';
                        break;
                    case 2:
                        trayColor = trayHigh;
                        colorCode = 'H';
                        break;
                    case 3:
                        trayColor = trayOk;
                        colorCode = 'N';
                        break;
                    default:
                        trayColor = trayStale;
                        colorCode = 'S';
                        break;
                }
            }

            if (_config.Placement != PlacementMode.TaskbarLeftOnly)
            {
                string traySig = $"{valueStr}|{colorCode}|{multiAccountTray}|{_config.TrayStyle}|{_config.AlarmVisualMode}|{_wizardDemoActive}|{_wizardDemoMode}|{theme}|{isGrayed}|{flashInvert}";
                if (traySig != _lastTraySignature)
                {
                    _lastTraySignature = traySig;
                    var oldIcon = _trayIcon.Icon;
                    _trayIcon.Icon = multiAccountTray
                        ? TrayIconRenderer.RenderStatusDotIcon(trayColor, theme, isGrayed, flashInvert)
                        : TrayIconRenderer.RenderGlucoseIcon(valueStr, trayColor, _config.TrayStyle, theme, isGrayed, flashInvert);
                    oldIcon?.Dispose();
                }

                string tooltip;
                if (_flyout != null && _flyout.IsWizardActive)
                {
                    tooltip = L.T("WizActiveTooltip");
                }
                else if (_config.Profiles.Count >= 2)
                {
                    var lines = new List<string>();
                    foreach (var p in _config.Profiles)
                    {
                        var acc = _config.GetAccountForProfile(p);
                        _profileStates.TryGetValue(p.ProfileId, out var st);
                        var r = st?.LatestReading;
                        string name = p.GetDisplayName(acc?.Username);
                        lines.Add(r != null
                            ? $"{name}: {r.FormatValue(useMmol)} {r.FormatTrendSymbol()}"
                            : $"{name}: --");
                    }
                    tooltip = string.Join(Environment.NewLine, lines);
                }
                else if (_lastFetchFailed)
                {
                    tooltip = L.T("TrayError");
                }
                else
                {
                    tooltip = $"{valueStr} {unitStr} {trayTrendSymbol} ({age.Long})";
                }
                SetTrayTooltipSafe(tooltip);
            }
        }

        private (TaskbarWidgetWindow? Widget, IntPtr MonitorHandle, IntPtr TaskbarHwnd, bool TrayOnly) ResolvePopupTarget(TaskbarWidgetWindow? sourceWidget, bool preferTrayIfNull)
        {
            if (sourceWidget != null)
                return (sourceWidget, sourceWidget.TargetMonitorHandle, sourceWidget.TargetTaskbarHwnd, false);

            if (preferTrayIfNull && _config.Placement != PlacementMode.TaskbarLeftOnly)
                return (null, IntPtr.Zero, IntPtr.Zero, true);

            if (_widgets.Count > 0)
            {
                var preferred = _widgets.Find(w => !w.IsSecondaryTaskbar) ?? _widgets[0];
                return (preferred, preferred.TargetMonitorHandle, preferred.TargetTaskbarHwnd, false);
            }

            return (null, IntPtr.Zero, IntPtr.Zero, true);
        }

        private void HandlePrimaryOverlayClick(TaskbarWidgetWindow? sourceWidget)
        {
            bool profileChanged = false;
            if (sourceWidget != null && !string.IsNullOrWhiteSpace(sourceWidget.ProfileId) &&
                !string.Equals(_config.ActiveProfileId, sourceWidget.ProfileId, StringComparison.OrdinalIgnoreCase) &&
                _config.Profiles.Any(p => string.Equals(p.ProfileId, sourceWidget.ProfileId, StringComparison.OrdinalIgnoreCase)))
            {
                _config.ActiveProfileId = sourceWidget.ProfileId;
                profileChanged = true;
            }
            else if (sourceWidget == null && _config.Profiles.Count >= 2)
            {
                var (prioProf, _, _) = ResolveHighestPriorityProfile();
                if (prioProf != null && !string.Equals(_config.ActiveProfileId, prioProf.ProfileId, StringComparison.OrdinalIgnoreCase))
                {
                    _config.ActiveProfileId = prioProf.ProfileId;
                    profileChanged = true;
                }
            }

            if (profileChanged)
            {
                SaveOnlyActiveProfileId(_config.ActiveProfileId);
                SyncActiveStateToLegacyFields();
                _lastTrayMenuSignature = string.Empty;
                RenderVisualState();
            }

            if (_flyout.IsWizardActive)
            {
                if (!_flyout.IsVisible)
                    ShowFlyout(sourceWidget, preferTrayIfNull: sourceWidget == null);
                else
                    _flyout.Activate();
                return;
            }

            if (!profileChanged && (DateTime.UtcNow - _flyout.LastDeactivatedUtc).TotalMilliseconds < 250)
                return;
            if (!profileChanged && (DateTime.UtcNow - _alarmMenu.LastDeactivatedUtc).TotalMilliseconds < 250)
                return;

            bool fromTray = sourceWidget == null;
            if (_flyout.HasUnsavedSettingsChanges)
            {
                ShowFlyout(sourceWidget, preferTrayIfNull: fromTray, targetTab: "settings");
                return;
            }
            if (IsAlarmVisualAlertActive)
            {
                ShowAlarmMenu(sourceWidget, preferTrayIfNull: fromTray);
                return;
            }

            if (IsPredictiveAlarmActive)
            {
                if (_flyout.IsVisible && _flyout.IsDataTabVisible)
                {
                    if (profileChanged || _config.CloseWindowOnlyWithX ||
                        (!_flyout.IsActive && Win32TaskbarHelper.IsWindowCoveredByForeignWindow(_flyout)))
                        ShowFlyout(sourceWidget, preferTrayIfNull: fromTray, targetTab: "data");
                    else
                        _flyout.HideSafely();
                    EnsureAllWidgetsAboveTaskbar();
                }
                else
                {
                    ShowFlyout(sourceWidget, preferTrayIfNull: fromTray, targetTab: "data");
                }
                return;
            }

            if (_flyout.IsVisible)
            {
                if (profileChanged || _config.CloseWindowOnlyWithX ||
                    (!_flyout.IsActive && Win32TaskbarHelper.IsWindowCoveredByForeignWindow(_flyout)))
                    ShowFlyout(sourceWidget, preferTrayIfNull: fromTray, targetTab: profileChanged ? "data" : "default");
                else
                    _flyout.HideSafely();
                EnsureAllWidgetsAboveTaskbar();
            }
            else
            {
                ShowFlyout(sourceWidget, preferTrayIfNull: fromTray, targetTab: "default");
            }
        }

        private void ShowAlarmMenu(TaskbarWidgetWindow? sourceWidget = null, bool preferTrayIfNull = false)
        {
            if (_latestReading == null) return;
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string val = _latestReading.FormatValue(useMmol);
            string unit = useMmol ? "mmol/l" : "mg/dl";
            bool isLow = _latestReading.ValueMgDl < 54 || _latestReading.ValueMgDl <= _config.LowThresholdMgDl;
            ResolvedThemeKind theme = ResolveThemeKind();
            bool isOled = theme == ResolvedThemeKind.Oled;
            Media.Color color = isLow
                ? (isOled ? Media.Color.FromRgb(201, 74, 74) : Media.Color.FromRgb(244, 63, 94))
                : (isOled ? Media.Color.FromRgb(201, 138, 46) : Media.Color.FromRgb(245, 158, 11));
            bool isCriticalLowTimedOnly = _config.CriticalLowRealert && _activeAlarmKind == AlarmKind.CriticalLow;
            string prefix = isCriticalLowTimedOnly
                ? L.T("ToastCriticalLowTitle")
                : (isLow ? L.T("AlarmLowPrefix") : L.T("AlarmHighPrefix"));
            int effectiveSnoozeMinutes = AlarmEngine.ResolveSnoozeMinutes(_activeAlarmKind, _config.SnoozeMinutes, _config.CriticalLowRealert);
            string? critSubOverride = isCriticalLowTimedOnly
                ? L.T(useMmol ? "AlarmCriticalLowSnoozeMinutesSubMmol" : "AlarmCriticalLowSnoozeMinutesSubMgdl")
                : null;

            string? personName = null;
            if (sourceWidget == null && _config.Profiles.Count > 1)
            {
                var activeProf = _config.GetActiveProfile();
                var activeAcc = activeProf != null ? _config.GetAccountForProfile(activeProf) : null;
                personName = activeProf?.GetDisplayName(activeAcc?.Username);
            }

            _alarmMenu.Configure($"{prefix} · {val} {unit}", color, effectiveSnoozeMinutes, theme, personName, timedOnly: isCriticalLowTimedOnly, snoozeMinutesSubOverride: critSubOverride);
            var (srcWidget, mon, tb, trayOnly) = ResolvePopupTarget(sourceWidget, preferTrayIfNull);
            Win32TaskbarHelper.PositionPopupAboveSource(_alarmMenu, srcWidget, mon, tb, _config.TaskbarAlignment, trayOnly);
        }

        private void CloseOpenPopupsOnDisplayChange()
        {
            if (_isShuttingDown) return;
            if (_alarmMenu != null && _alarmMenu.IsVisible)
            {
                try { _alarmMenu.Opacity = 0; _alarmMenu.Hide(); } catch { }
            }
            if (_flyout != null && _flyout.IsVisible)
            {
                try { _flyout.HideForDisplayChange(); } catch { }
            }
        }

        private void ShowFlyout(TaskbarWidgetWindow? sourceWidget = null, bool preferTrayIfNull = false, string? targetTab = null)
        {
            if (_flyout.HasUnsavedSettingsChanges && !_flyout.IsWizardActive)
                targetTab = "settings";
            _flyout.ApplyTheme(ResolveThemeKind());
            if (_latestReading != null)
                _flyout.UpdateAgeOnly(_latestReading);
            var (srcWidget, mon, tb, trayOnly) = ResolvePopupTarget(sourceWidget, preferTrayIfNull);
            _flyout.ShowPositioned(
                anchorToTray: trayOnly,
                targetTab: targetTab,
                sourceWidget: srcWidget,
                targetMonitorHandle: mon,
                targetTaskbarHwnd: tb,
                alignment: _config.TaskbarAlignment);
            UpdateAgeTimerInterval();
        }

        private void ReleaseSingleInstanceResources()
        {
            try
            {
                _activateInstanceWaitHandle?.Unregister(null);
            }
            catch { }
            _activateInstanceWaitHandle = null;

            try
            {
                _activateInstanceEvent?.Dispose();
            }
            catch { }
            _activateInstanceEvent = null;

            if (_singleInstanceMutex != null)
            {
                if (_ownsSingleInstanceMutex)
                {
                    try
                    {
                        _singleInstanceMutex.ReleaseMutex();
                    }
                    catch { }
                    _ownsSingleInstanceMutex = false;
                }
                try
                {
                    _singleInstanceMutex.Dispose();
                }
                catch { }
                _singleInstanceMutex = null;
            }
        }

        private void ShutdownApp()
        {
            _isShuttingDown = true;
            CloseStartupSplash(forceImmediate: true);
            _pollTimer?.Stop();
            _dexcomPollTimer?.Stop();
            _ageTimer?.Stop();
            _blinkTimer?.Stop();
            _wizardDemoTimer?.Stop();
            _pixelShiftTimer?.Stop();
            _dailyUpdateTimer?.Stop();
            SystemEvents.PowerModeChanged -= OnPowerModeChanged;
            Win32TaskbarHelper.UninstallHooks();
            try { _updateHandoffWaitEvent?.Dispose(); } catch { }
            _updateHandoffWaitEvent = null;
            foreach (var w in _widgets.ToArray())
            {
                try
                {
                    w.Close();
                }
                catch { }
            }
            _widgets.Clear();
            ReleaseSingleInstanceResources();
            if (_trayIcon != null)
            {
                _trayIcon.Visible = false;
                _trayIcon.Dispose();
            }
            foreach (var c in _clientsByAccount.Values)
            {
                try { c.Dispose(); } catch { }
            }
            _clientsByAccount.Clear();
            foreach (var d in _dexcomClientsByAccount.Values)
            {
                try { d.Dispose(); } catch { }
            }
            _dexcomClientsByAccount.Clear();
            _dexcomSchedules.Clear();
            _audioService?.Dispose();
            _toastService?.Dispose();
            _client?.Dispose();
            Shutdown();
        }

        protected override void OnExit(ExitEventArgs e)
        {
            CloseStartupSplash();
            try { _updateHandoffWaitEvent?.Dispose(); } catch { }
            _updateHandoffWaitEvent = null;
            _audioService?.Dispose();
            _toastService?.Dispose();
            ReleaseSingleInstanceResources();
            base.OnExit(e);
        }
    }
}
