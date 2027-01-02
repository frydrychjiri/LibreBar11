using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace LibreBar11.Models
{
    public enum GlucoseUnit { MmolL, MgDl }
    public enum PlacementMode { Both, TaskbarLeftOnly, TrayOnly }
    public enum TaskbarAlignment { Left, Right }
    public enum TrayIconStyle { SolidCard, TransparentNumber, RingBadge }
    public enum WidgetSizeMode { Standard, Compact }
    public enum WidgetBorderWidthMode { Thin, Standard }
    public enum WidgetFrameMode { Classic = 0, Frameless = 1 }
    public enum FramelessAlarmStyle { BorderAndTint = 0, ElementsOnly = 1 }
    public enum WidgetMainFontSize { Compact = 0, Standard = 1, Larger = 2, Large = 3, Max = 4 }
    public enum WidgetSecondaryFontSize { Small = 0, Standard = 1, Larger = 2, Large = 3, Max = 4 }
    public enum TaskbarThemeMode { Auto, Dark, Light, Oled }
    public enum ResolvedThemeKind { Light, Dark, Oled }
    public enum AgeDisplayMode { Minutes, Seconds }
    public enum AppLanguage { Auto, Cs, Sk, Pl, En, De, Es, Uk }
    public enum AppFontSize { Minimalist, Larger, Largest }
    public enum TrendArrowMode { Official, Extended }
    public enum AlarmVisualMode { Blink = 0, Solid = 1 }
    public enum AdvancedAlertMode { SoundOnly = 0, SoundAndToast = 1 }
    public enum PredictiveThresholdSource { AlarmThresholds = 0, TargetRange = 1 }
    public enum GlucoseProviderType { LibreLinkUp = 0, DexcomShare = 1 }
    public enum ProfileNameMode { FromServer = 0, Custom = 1 }

    public sealed class GlucoseAccount
    {
        public string AccountId { get; set; } = Guid.NewGuid().ToString("D");
        public GlucoseProviderType ProviderType { get; set; } = GlucoseProviderType.LibreLinkUp;
        public string Username { get; set; } = string.Empty;
        public string EncryptedPasswordBase64 { get; set; } = string.Empty;
        public string Region { get; set; } = "auto";
        public string EncryptedAuthTokenBase64 { get; set; } = string.Empty;
        public long AuthTokenExpiresEpoch { get; set; }
        public string CachedAccountIdHash { get; set; } = string.Empty;
        public string CachedBaseUrl { get; set; } = string.Empty;

        public string GetPassword() => AppConfig.UnprotectPasswordBase64(EncryptedPasswordBase64);

        public void SetPassword(string plainPassword)
        {
            EncryptedPasswordBase64 = AppConfig.ProtectPasswordBase64(plainPassword);
        }

        public string GetAuthToken() => AppConfig.UnprotectPasswordBase64(EncryptedAuthTokenBase64);

        public void SetAuthToken(string plainToken, long expiresEpoch, string accountIdHash, string baseUrl)
        {
            if (string.IsNullOrWhiteSpace(plainToken) || expiresEpoch <= 0)
            {
                ClearCachedSession();
                return;
            }
            EncryptedAuthTokenBase64 = AppConfig.ProtectPasswordBase64(plainToken);
            AuthTokenExpiresEpoch = expiresEpoch;
            CachedAccountIdHash = accountIdHash ?? string.Empty;
            CachedBaseUrl = baseUrl ?? string.Empty;
        }

        public void ClearCachedSession()
        {
            EncryptedAuthTokenBase64 = string.Empty;
            AuthTokenExpiresEpoch = 0;
            CachedAccountIdHash = string.Empty;
            CachedBaseUrl = string.Empty;
        }

        public GlucoseAccount Clone() => new GlucoseAccount
        {
            AccountId = AccountId,
            ProviderType = ProviderType,
            Username = Username,
            EncryptedPasswordBase64 = EncryptedPasswordBase64,
            Region = Region,
            EncryptedAuthTokenBase64 = EncryptedAuthTokenBase64,
            AuthTokenExpiresEpoch = AuthTokenExpiresEpoch,
            CachedAccountIdHash = CachedAccountIdHash,
            CachedBaseUrl = CachedBaseUrl
        };
    }

    public sealed class GlucoseProfile
    {
        public string ProfileId { get; set; } = Guid.NewGuid().ToString("D");
        public string AccountId { get; set; } = string.Empty;
        public string ExternalPatientId { get; set; } = string.Empty;
        public string RemoteName { get; set; } = string.Empty;
        public ProfileNameMode NameMode { get; set; } = ProfileNameMode.FromServer;
        public string CustomName { get; set; } = string.Empty;
        public bool ShowOnTaskbar { get; set; } = true;
        public bool? ShowNameInWidget { get; set; } = null;

        public bool ResolveShowNameInWidget(int totalProfileCount) =>
            ShowNameInWidget ?? (totalProfileCount >= 2);

        [JsonIgnore]
        public string DisplayName
        {
            get
            {
                if (NameMode == ProfileNameMode.Custom && !string.IsNullOrWhiteSpace(CustomName))
                    return CustomName.Trim();
                if (!string.IsNullOrWhiteSpace(RemoteName))
                    return RemoteName.Trim();
                if (!string.IsNullOrWhiteSpace(CustomName))
                    return CustomName.Trim();
                return string.Empty;
            }
        }

        public string GetDisplayName(string? fallbackUsername)
        {
            string dn = DisplayName;
            if (!string.IsNullOrWhiteSpace(dn))
                return dn;
            if (!string.IsNullOrWhiteSpace(fallbackUsername))
                return fallbackUsername.Trim();
            return "Libre 2+";
        }

        public GlucoseProfile Clone() => new GlucoseProfile
        {
            ProfileId = ProfileId,
            AccountId = AccountId,
            ExternalPatientId = ExternalPatientId,
            RemoteName = RemoteName,
            NameMode = NameMode,
            CustomName = CustomName,
            ShowOnTaskbar = ShowOnTaskbar,
            ShowNameInWidget = ShowNameInWidget
        };
    }

    public sealed class AppConfig
    {
        private bool _hasExplicitLeadMinutes;
        private int _predictiveLeadMinutes = %%CFG_predLeadSafe%%;

        public List<GlucoseAccount> Accounts { get; set; } = new();
        public List<GlucoseProfile> Profiles { get; set; } = new();
        public string ActiveProfileId { get; set; } = string.Empty;
        public bool ShowProfileNameInWidget { get; set; } = false;

        public string Email { get; set; } = string.Empty;
        public string EncryptedPasswordBase64 { get; set; } = string.Empty;
        public string Region { get; set; } = "%%CFG_region%%";
        public GlucoseUnit Unit { get; set; } = GlucoseUnit.%%CFG_unitEnum%%;
        public PlacementMode Placement { get; set; } = PlacementMode.%%CFG_placementEnum%%;
        public string PreferredDisplayId { get; set; } = string.Empty;
        public string PreferredDisplayLabel { get; set; } = string.Empty;
        public bool TemporaryFallbackToPrimary { get; set; } = false;
        public string TaskbarMonitorTarget { get; set; } = %%CFG_monitorTargetSafe%%;
        public TaskbarAlignment TaskbarAlignment { get; set; } = TaskbarAlignment.%%CFG_taskbarAlignmentEnum%%;
        public TrayIconStyle TrayStyle { get; set; } = TrayIconStyle.%%CFG_trayStyleEnum%%;
        public WidgetSizeMode WidgetSize { get; set; } = WidgetSizeMode.%%CFG_widgetSizeEnum%%;
        public WidgetBorderWidthMode WidgetBorderWidth { get; set; } = WidgetBorderWidthMode.%%CFG_borderWidthEnum%%;
        public WidgetFrameMode WidgetFrameMode { get; set; } = WidgetFrameMode.Classic;
        public FramelessAlarmStyle FramelessAlarmStyle { get; set; } = FramelessAlarmStyle.BorderAndTint;
        public WidgetMainFontSize WidgetMainFontSize { get; set; } = WidgetMainFontSize.Standard;
        public WidgetSecondaryFontSize WidgetSecondaryFontSize { get; set; } = WidgetSecondaryFontSize.Standard;
        public TaskbarThemeMode Theme { get; set; } = TaskbarThemeMode.%%CFG_themeEnum%%;
        public AppLanguage Language { get; set; } = AppLanguage.%%CFG_languageEnum%%;
        public AppFontSize FontSize { get; set; } = AppFontSize.%%CFG_fontSizeEnum%%;
        public int TargetLowMgDl { get; set; } = %%CFG_targetLowMgDl%%;
        public int TargetHighMgDl { get; set; } = %%CFG_targetHighMgDl%%;
        public int LowThresholdMgDl { get; set; } = %%CFG_lowThresholdMgDl%%;
        public int HighThresholdMgDl { get; set; } = %%CFG_highThresholdMgDl%%;
        public int PollIntervalSeconds { get; set; } = %%CFG_pollIntervalSec%%;
        public int SnoozeMinutes { get; set; } = %%CFG_snoozeMinutes%%;
        public bool EnableStaleGrayout { get; set; } = %%CFG_enableStaleGrayout%%;
        public int StaleMinutes { get; set; } = %%CFG_staleMinutes%%;
        public int ChartHours { get; set; } = %%CFG_chartHours%%;
        public AgeDisplayMode AgeFormat { get; set; } = AgeDisplayMode.%%CFG_ageModeEnum%%;
        public int LeftOffsetPx { get; set; } = %%CFG_leftOffsetPx%%;
        public int RightOffsetPx { get; set; } = %%CFG_rightOffsetPx%%;
        public bool ShowUnitInTaskbar { get; set; } = %%CFG_showUnitInTaskbar%%;
        public bool ShowDeltaInTaskbar { get; set; } = %%CFG_showDeltaInTaskbar%%;
        public bool ShowAgeInTaskbar { get; set; } = %%CFG_showAgeInTaskbar%%;
        public bool ShowPatientNameInHeader { get; set; } = %%CFG_showPatientNameInHeader%%;
        public bool BlinkOnAlarm { get; set; } = %%CFG_blinkOnAlarm%%;
        public bool EnableAlarms { get; set; } = true;
        public bool CriticalLowRealert { get; set; } = false;
        public bool EnableVisualAlarm { get; set; } = true;
        public AlarmVisualMode AlarmVisualMode { get; set; } = AlarmVisualMode.%%CFG_alarmVisualModeEnum%%;
        public bool EnableAdvancedAlerts { get; set; } = false;
        public AdvancedAlertMode AdvancedAlertMode { get; set; } = AdvancedAlertMode.SoundAndToast;
        public bool? ShowNameInToast { get; set; } = null;
        public bool NotifyOnUpdateToast { get; set; } = false;
        public string LowAlarmSound { get; set; } = "nizka_1";
        public string HighAlarmSound { get; set; } = "vysoka_1";
        public string PredictiveAlarmSound { get; set; } = "predikce_1";
        public string LowAlarmCustomSoundFile { get; set; } = string.Empty;
        public string HighAlarmCustomSoundFile { get; set; } = string.Empty;
        public string PredictiveAlarmCustomSoundFile { get; set; } = string.Empty;
        public string LowAlarmCustomSoundDisplayName { get; set; } = string.Empty;
        public string HighAlarmCustomSoundDisplayName { get; set; } = string.Empty;
        public string PredictiveAlarmCustomSoundDisplayName { get; set; } = string.Empty;
        public int LowAlarmRepeatMinutes { get; set; } = 5;
        public int HighAlarmRepeatMinutes { get; set; } = 0;
        public bool ShowOverFullscreenOnAlarm { get; set; } = %%CFG_showOverFullscreenOnAlarm%%;
        public bool KeepBorderOnTimedSnooze { get; set; } = %%CFG_keepBorderOnTimedSnooze%%;
        public bool EnablePredictiveAlarms { get; set; } = %%CFG_enablePredictiveAlarms%%;
        public PredictiveThresholdSource PredictiveThresholdSource { get; set; } = PredictiveThresholdSource.%%CFG_predSourceEnum%%;
        public int PredictiveLeadMinutes
        {
            get => _predictiveLeadMinutes;
            set
            {
                _hasExplicitLeadMinutes = true;
                _predictiveLeadMinutes = ClampPredictiveLeadMinutes(value);
            }
        }
        [JsonPropertyName("PredictiveHorizonMinutes")]
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public int? LegacyPredictiveHorizonMinutes
        {
            get => null;
            set
            {
                if (value.HasValue && !_hasExplicitLeadMinutes)
                    _predictiveLeadMinutes = ClampPredictiveLeadMinutes(value.Value);
            }
        }
        public bool StartWithWindows { get; set; } = %%CFG_startWithWindows%%;
        public bool IncludeBetaUpdates { get; set; } = %%CFG_includeBetaUpdates%%;
        public bool ShowWhatsNewAfterUpdate { get; set; } = %%CFG_showWhatsNewAfterUpdate%%;
        public bool CloseWindowOnlyWithX { get; set; } = %%CFG_closeWindowOnlyWithX%%;
        public bool EnableSeasonalThemes { get; set; } = %%CFG_enableSeasonalThemes%%;
        public bool OledPixelShift { get; set; } = %%CFG_oledPixelShift%%;
        public TrendArrowMode TrendArrowMode { get; set; } = TrendArrowMode.%%CFG_trendArrowModeEnum%%;
        public int SensorDurationDays { get; set; } = %%CFG_sensorDurationDays%%;
        public string LastSeenChangelogVersion { get; set; } = string.Empty;
        public string LastSeenWhatsNewVersion { get; set; } = string.Empty;
        public string LastAutoUpdateCheckDate { get; set; } = string.Empty;
        public string DismissedUpdateVersion { get; set; } = string.Empty;
        public string SkippedUpdateVersion { get; set; } = string.Empty;
        public List<string> DismissedAuthorMessageIds { get; set; } = new();
        public int AuthorMessageSkipNextOpens { get; set; } = 0;
        public bool HasCompletedOnboarding { get; set; } = false;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerAccepted")]
        public bool DisclaimerAccepted { get; set; } = false;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerVersion")]
        public string DisclaimerVersion { get; set; } = string.Empty;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerAcceptedAtUtc")]
        public string DisclaimerAcceptedAtUtc { get; set; } = string.Empty;
        public bool ExpandConnectionSection { get; set; } = %%CFG_expandConnectionSection%%;
        public bool ExpandWidgetSection { get; set; } = %%CFG_expandWidgetSection%%;
        public bool ExpandTargetChartSection { get; set; } = %%CFG_expandTargetChartSection%%;
        public bool ExpandAlarmsSection { get; set; } = %%CFG_expandAlarmsSection%%;
        public bool ExpandPredictiveAlarmsSection { get; set; } = %%CFG_expandPredictiveAlarmsSection%%;
        public bool ExpandAlarmPresentationSection { get; set; } = true;
        public bool ExpandGeneralSection { get; set; } = %%CFG_expandGeneralSection%%;
        public bool ExpandAboutCommunitySection { get; set; } = %%CFG_expandAboutCommunitySection%%;
        public bool ExpandAboutHelpSection { get; set; } = %%CFG_expandAboutHelpSection%%;
        public bool ExpandAboutContactSection { get; set; } = %%CFG_expandAboutContactSection%%;
        public bool ExpandAboutLinksSection { get; set; } = %%CFG_expandAboutLinksSection%%;

        private static string ConfigDir =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "LibreBar11");

        private static string LegacyConfigPath =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "LibreTaskbar", "config.json");

        private static string ConfigPath => Path.Combine(ConfigDir, "config.json");

        public AppConfig Clone()
        {
            var copy = new AppConfig();
            copy.CopyFrom(this);
            return copy;
        }

        public void CopyFrom(AppConfig src)
        {
            Accounts = src.Accounts != null ? src.Accounts.Select(a => a.Clone()).ToList() : new List<GlucoseAccount>();
            Profiles = src.Profiles != null ? src.Profiles.Select(p => p.Clone()).ToList() : new List<GlucoseProfile>();
            ActiveProfileId = src.ActiveProfileId ?? string.Empty;
            ShowProfileNameInWidget = src.ShowProfileNameInWidget;
            Email = src.Email;
            EncryptedPasswordBase64 = src.EncryptedPasswordBase64;
            Region = src.Region;
            Unit = src.Unit;
            Placement = src.Placement;
            PreferredDisplayId = (src.PreferredDisplayId ?? string.Empty).Trim();
            PreferredDisplayLabel = (src.PreferredDisplayLabel ?? string.Empty).Trim();
            TemporaryFallbackToPrimary = src.TemporaryFallbackToPrimary;
            TaskbarMonitorTarget = (src.TaskbarMonitorTarget ?? string.Empty).Trim();
            TaskbarAlignment = src.TaskbarAlignment;
            TrayStyle = src.TrayStyle;
            WidgetSize = src.WidgetSize;
            WidgetBorderWidth = src.WidgetBorderWidth;
            WidgetFrameMode = src.WidgetFrameMode;
            FramelessAlarmStyle = src.FramelessAlarmStyle;
            WidgetMainFontSize = src.WidgetMainFontSize;
            WidgetSecondaryFontSize = src.WidgetSecondaryFontSize;
            Theme = src.Theme;
            Language = src.Language;
            FontSize = src.FontSize;
            TargetLowMgDl = src.TargetLowMgDl;
            TargetHighMgDl = src.TargetHighMgDl;
            LowThresholdMgDl = src.LowThresholdMgDl;
            HighThresholdMgDl = src.HighThresholdMgDl;
            PollIntervalSeconds = src.PollIntervalSeconds;
            SnoozeMinutes = src.SnoozeMinutes;
            EnableStaleGrayout = src.EnableStaleGrayout;
            StaleMinutes = src.StaleMinutes;
            ChartHours = src.ChartHours;
            AgeFormat = src.AgeFormat;
            LeftOffsetPx = src.LeftOffsetPx;
            RightOffsetPx = src.RightOffsetPx;
            ShowUnitInTaskbar = src.ShowUnitInTaskbar;
            ShowDeltaInTaskbar = src.ShowDeltaInTaskbar;
            ShowAgeInTaskbar = src.ShowAgeInTaskbar;
            ShowPatientNameInHeader = src.ShowPatientNameInHeader;
            BlinkOnAlarm = src.BlinkOnAlarm;
            EnableAlarms = src.EnableAlarms;
            CriticalLowRealert = src.CriticalLowRealert;
            EnableVisualAlarm = src.EnableVisualAlarm;
            AlarmVisualMode = src.AlarmVisualMode;
            EnableAdvancedAlerts = src.EnableAdvancedAlerts;
            AdvancedAlertMode = src.AdvancedAlertMode;
            ShowNameInToast = src.ShowNameInToast;
            NotifyOnUpdateToast = src.NotifyOnUpdateToast;
            LowAlarmSound = src.LowAlarmSound ?? "nizka_1";
            HighAlarmSound = src.HighAlarmSound ?? "vysoka_1";
            PredictiveAlarmSound = src.PredictiveAlarmSound ?? "predikce_1";
            LowAlarmCustomSoundFile = src.LowAlarmCustomSoundFile ?? string.Empty;
            HighAlarmCustomSoundFile = src.HighAlarmCustomSoundFile ?? string.Empty;
            PredictiveAlarmCustomSoundFile = src.PredictiveAlarmCustomSoundFile ?? string.Empty;
            LowAlarmCustomSoundDisplayName = src.LowAlarmCustomSoundDisplayName ?? string.Empty;
            HighAlarmCustomSoundDisplayName = src.HighAlarmCustomSoundDisplayName ?? string.Empty;
            PredictiveAlarmCustomSoundDisplayName = src.PredictiveAlarmCustomSoundDisplayName ?? string.Empty;
            LowAlarmRepeatMinutes = src.LowAlarmRepeatMinutes;
            HighAlarmRepeatMinutes = src.HighAlarmRepeatMinutes;
            ShowOverFullscreenOnAlarm = src.ShowOverFullscreenOnAlarm;
            KeepBorderOnTimedSnooze = src.KeepBorderOnTimedSnooze;
            EnablePredictiveAlarms = src.EnablePredictiveAlarms;
            PredictiveThresholdSource = src.PredictiveThresholdSource;
            PredictiveLeadMinutes = ClampPredictiveLeadMinutes(src.PredictiveLeadMinutes);
            StartWithWindows = src.StartWithWindows;
            IncludeBetaUpdates = src.IncludeBetaUpdates;
            ShowWhatsNewAfterUpdate = src.ShowWhatsNewAfterUpdate;
            CloseWindowOnlyWithX = src.CloseWindowOnlyWithX;
            EnableSeasonalThemes = src.EnableSeasonalThemes;
            OledPixelShift = src.OledPixelShift;
            TrendArrowMode = src.TrendArrowMode;
            SensorDurationDays = src.SensorDurationDays == 14 ? 14 : 15;
            LastSeenChangelogVersion = src.LastSeenChangelogVersion;
            LastSeenWhatsNewVersion = src.LastSeenWhatsNewVersion;
            LastAutoUpdateCheckDate = src.LastAutoUpdateCheckDate;
            DismissedUpdateVersion = src.DismissedUpdateVersion;
            SkippedUpdateVersion = (src.SkippedUpdateVersion ?? string.Empty).Trim();
            DismissedAuthorMessageIds = src.DismissedAuthorMessageIds != null
                ? src.DismissedAuthorMessageIds.Where(id => !string.IsNullOrWhiteSpace(id)).Select(id => id.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToList()
                : new List<string>();
            AuthorMessageSkipNextOpens = Math.Max(0, src.AuthorMessageSkipNextOpens);
            HasCompletedOnboarding = src.HasCompletedOnboarding;
            DisclaimerAccepted = src.DisclaimerAccepted;
            DisclaimerVersion = src.DisclaimerVersion;
            DisclaimerAcceptedAtUtc = src.DisclaimerAcceptedAtUtc;
            ExpandConnectionSection = src.ExpandConnectionSection;
            ExpandWidgetSection = src.ExpandWidgetSection;
            ExpandTargetChartSection = src.ExpandTargetChartSection;
            ExpandAlarmsSection = src.ExpandAlarmsSection;
            ExpandPredictiveAlarmsSection = src.ExpandPredictiveAlarmsSection;
            ExpandAlarmPresentationSection = src.ExpandAlarmPresentationSection;
            ExpandGeneralSection = src.ExpandGeneralSection;
            ExpandAboutCommunitySection = src.ExpandAboutCommunitySection;
            ExpandAboutHelpSection = src.ExpandAboutHelpSection;
            ExpandAboutContactSection = src.ExpandAboutContactSection;
            ExpandAboutLinksSection = src.ExpandAboutLinksSection;
        }

        public static string UnprotectPasswordBase64(string? encryptedBase64)
        {
            if (string.IsNullOrWhiteSpace(encryptedBase64))
                return string.Empty;
            byte[]? plain = null;
            try
            {
                byte[] encrypted = Convert.FromBase64String(encryptedBase64);
                plain = DpapiHelper.Unprotect(encrypted);
                return Encoding.UTF8.GetString(plain);
            }
            catch
            {
                return string.Empty;
            }
            finally
            {
                if (plain != null)
                    CryptographicOperations.ZeroMemory(plain);
            }
        }

        public static string ProtectPasswordBase64(string? plainPassword)
        {
            if (string.IsNullOrEmpty(plainPassword))
                return string.Empty;
            byte[] plain = Encoding.UTF8.GetBytes(plainPassword);
            try
            {
                byte[] encrypted = DpapiHelper.Protect(plain);
                return Convert.ToBase64String(encrypted);
            }
            finally
            {
                CryptographicOperations.ZeroMemory(plain);
            }
        }

        public string GetPassword() => UnprotectPasswordBase64(EncryptedPasswordBase64);

        public void SetPassword(string plainPassword)
        {
            EncryptedPasswordBase64 = ProtectPasswordBase64(plainPassword);
        }

        public void EnsureMigrated()
        {
            if (Accounts == null) Accounts = new List<GlucoseAccount>();
            if (Profiles == null) Profiles = new List<GlucoseProfile>();

            if (Accounts.Count == 0 && !string.IsNullOrWhiteSpace(Email) && !string.IsNullOrWhiteSpace(EncryptedPasswordBase64))
            {
                var acc = new GlucoseAccount
                {
                    AccountId = Guid.NewGuid().ToString("D"),
                    ProviderType = GlucoseProviderType.LibreLinkUp,
                    Username = Email.Trim(),
                    EncryptedPasswordBase64 = EncryptedPasswordBase64,
                    Region = string.IsNullOrWhiteSpace(Region) ? "auto" : Region.Trim()
                };
                Accounts.Add(acc);

                var prof = new GlucoseProfile
                {
                    ProfileId = Guid.NewGuid().ToString("D"),
                    AccountId = acc.AccountId,
                    ExternalPatientId = string.Empty,
                    RemoteName = string.Empty,
                    NameMode = ProfileNameMode.FromServer,
                    CustomName = string.Empty,
                    ShowOnTaskbar = true
                };
                Profiles.Add(prof);
                ActiveProfileId = prof.ProfileId;
            }

            foreach (var acc in Accounts)
            {
                if (string.IsNullOrWhiteSpace(acc.AccountId))
                    acc.AccountId = Guid.NewGuid().ToString("D");
                if (string.IsNullOrWhiteSpace(acc.Region))
                    acc.Region = "auto";
            }

            // Remove orphan profiles referencing missing accounts
            var validAccountIds = new HashSet<string>(Accounts.Select(a => a.AccountId), StringComparer.OrdinalIgnoreCase);
            Profiles.RemoveAll(p => string.IsNullOrWhiteSpace(p.AccountId) || !validAccountIds.Contains(p.AccountId));

            foreach (var prof in Profiles)
            {
                if (string.IsNullOrWhiteSpace(prof.ProfileId))
                    prof.ProfileId = Guid.NewGuid().ToString("D");
                var ownerAcc = Accounts.FirstOrDefault(a => string.Equals(a.AccountId, prof.AccountId, StringComparison.OrdinalIgnoreCase));
                if (ownerAcc != null && ownerAcc.ProviderType == GlucoseProviderType.DexcomShare)
                {
                    prof.RemoteName = string.Empty;
                    prof.NameMode = ProfileNameMode.Custom;
                }
            }

            if (Profiles.Count > 0)
            {
                if (string.IsNullOrWhiteSpace(ActiveProfileId) ||
                    !Profiles.Any(p => string.Equals(p.ProfileId, ActiveProfileId, StringComparison.OrdinalIgnoreCase)))
                {
                    ActiveProfileId = Profiles[0].ProfileId;
                }

                if (!Profiles.Any(p => p.ShowOnTaskbar))
                {
                    Profiles[0].ShowOnTaskbar = true;
                }

                // Migrate legacy global ShowProfileNameInWidget into per-profile flags (default OFF for 1 profile, ON for newly added/missing profiles when 2+)
                foreach (var prof in Profiles)
                {
                    if (!prof.ShowNameInWidget.HasValue)
                        prof.ShowNameInWidget = Profiles.Count >= 2;
                }
            }
            else
            {
                ActiveProfileId = string.Empty;
            }

            SyncLegacyFromPrimaryAccount();
        }

        public void SyncLegacyFromPrimaryAccount()
        {
            if (Accounts != null && Accounts.Count > 0)
            {
                var primary = Accounts.FirstOrDefault(a => a.ProviderType == GlucoseProviderType.LibreLinkUp) ?? Accounts[0];
                Email = primary.Username ?? string.Empty;
                EncryptedPasswordBase64 = primary.EncryptedPasswordBase64 ?? string.Empty;
                Region = string.IsNullOrWhiteSpace(primary.Region) ? "auto" : primary.Region;
            }
            else
            {
                Email = string.Empty;
                EncryptedPasswordBase64 = string.Empty;
            }
        }

        public GlucoseProfile? GetActiveProfile()
        {
            if (Profiles == null || Profiles.Count == 0) return null;
            return Profiles.FirstOrDefault(p => string.Equals(p.ProfileId, ActiveProfileId, StringComparison.OrdinalIgnoreCase))
                ?? Profiles[0];
        }

        public GlucoseAccount? GetAccountForProfile(GlucoseProfile? profile)
        {
            if (profile == null || Accounts == null) return null;
            return Accounts.FirstOrDefault(a => string.Equals(a.AccountId, profile.AccountId, StringComparison.OrdinalIgnoreCase));
        }

        public List<GlucoseProfile> GetVisibleTaskbarProfiles()
        {
            if (Profiles == null || Profiles.Count == 0) return new List<GlucoseProfile>();
            var visible = Profiles.Where(p => p.ShowOnTaskbar).ToList();
            if (visible.Count == 0)
            {
                Profiles[0].ShowOnTaskbar = true;
                visible.Add(Profiles[0]);
            }
            return visible;
        }

        public bool HasAnyCredentials()
        {
            if (Accounts != null && Accounts.Count > 0)
                return Accounts.Any(a => !string.IsNullOrWhiteSpace(a.Username) && !string.IsNullOrWhiteSpace(a.EncryptedPasswordBase64));
            return !string.IsNullOrWhiteSpace(Email) && !string.IsNullOrWhiteSpace(EncryptedPasswordBase64);
        }

        public bool IsAuthorMessageDismissed(string messageId) =>
            !string.IsNullOrWhiteSpace(messageId) &&
            DismissedAuthorMessageIds != null &&
            DismissedAuthorMessageIds.Any(id => string.Equals(id, messageId, StringComparison.OrdinalIgnoreCase));

        public bool ResolveShowNameInToast(int totalProfileCount) =>
            ShowNameInToast ?? (totalProfileCount >= 2);

        public bool HasLibreLinkUpAccounts() => Accounts != null && Accounts.Any(a => a.ProviderType == GlucoseProviderType.LibreLinkUp);
        public bool HasDexcomAccounts() => Accounts != null && Accounts.Any(a => a.ProviderType == GlucoseProviderType.DexcomShare);

        public static int? ParseLegacyMonitorTargetNumber(string? raw)
        {
            string s = (raw ?? string.Empty).Trim().ToLowerInvariant();
            if (s.StartsWith("display:", StringComparison.Ordinal) &&
                int.TryParse(s.AsSpan(8), out int n) && n >= 1 && n <= 99)
            {
                return n;
            }
            int end = s.Length - 1;
            while (end >= 0 && char.IsDigit(s[end]))
                end--;
            int start = end + 1;
            if (start < s.Length && int.TryParse(s.AsSpan(start), out int gdiNum) && gdiNum >= 1 && gdiNum <= 99)
                return gdiNum;
            return null;
        }

        public static int ClampPredictiveLeadMinutes(int minutes)
        {
            if (minutes <= 12) return 10;
            if (minutes <= 17) return 15;
            if (minutes <= 25) return 20;
            return 30;
        }

        public void ClampValues()
        {
            PreferredDisplayId = (PreferredDisplayId ?? string.Empty).Trim();
            PreferredDisplayLabel = (PreferredDisplayLabel ?? string.Empty).Trim();
            TaskbarMonitorTarget = (TaskbarMonitorTarget ?? string.Empty).Trim();
            if (!Enum.IsDefined(typeof(TaskbarAlignment), TaskbarAlignment))
                TaskbarAlignment = TaskbarAlignment.Left;
            if (!Enum.IsDefined(typeof(TrendArrowMode), TrendArrowMode))
                TrendArrowMode = TrendArrowMode.Official;
            if (!Enum.IsDefined(typeof(AlarmVisualMode), AlarmVisualMode))
                AlarmVisualMode = AlarmVisualMode.Blink;
            if (!Enum.IsDefined(typeof(AdvancedAlertMode), AdvancedAlertMode))
                AdvancedAlertMode = AdvancedAlertMode.SoundAndToast;
            if (!Enum.IsDefined(typeof(PredictiveThresholdSource), PredictiveThresholdSource))
                PredictiveThresholdSource = PredictiveThresholdSource.AlarmThresholds;
            if (!Enum.IsDefined(typeof(WidgetFrameMode), WidgetFrameMode))
                WidgetFrameMode = WidgetFrameMode.Classic;
            if (!Enum.IsDefined(typeof(FramelessAlarmStyle), FramelessAlarmStyle))
                FramelessAlarmStyle = FramelessAlarmStyle.BorderAndTint;
            if (!Enum.IsDefined(typeof(WidgetMainFontSize), WidgetMainFontSize))
                WidgetMainFontSize = WidgetMainFontSize.Standard;
            if (!Enum.IsDefined(typeof(WidgetSecondaryFontSize), WidgetSecondaryFontSize))
                WidgetSecondaryFontSize = WidgetSecondaryFontSize.Standard;
            LowAlarmSound = LibreBar11.Core.ToastProtocolSecurity.NormalizeSoundKey(LowAlarmSound, LibreBar11.Core.AlertSoundChannel.Low);
            HighAlarmSound = LibreBar11.Core.ToastProtocolSecurity.NormalizeSoundKey(HighAlarmSound, LibreBar11.Core.AlertSoundChannel.High);
            PredictiveAlarmSound = LibreBar11.Core.ToastProtocolSecurity.NormalizeSoundKey(PredictiveAlarmSound, LibreBar11.Core.AlertSoundChannel.Predictive);
            LowAlarmCustomSoundFile = Path.GetFileName((LowAlarmCustomSoundFile ?? string.Empty).Trim());
            HighAlarmCustomSoundFile = Path.GetFileName((HighAlarmCustomSoundFile ?? string.Empty).Trim());
            PredictiveAlarmCustomSoundFile = Path.GetFileName((PredictiveAlarmCustomSoundFile ?? string.Empty).Trim());
            LowAlarmCustomSoundDisplayName = (LowAlarmCustomSoundDisplayName ?? string.Empty).Trim();
            HighAlarmCustomSoundDisplayName = (HighAlarmCustomSoundDisplayName ?? string.Empty).Trim();
            PredictiveAlarmCustomSoundDisplayName = (PredictiveAlarmCustomSoundDisplayName ?? string.Empty).Trim();
            LowAlarmRepeatMinutes = LibreBar11.Core.AlertPolicy.ClampLowRepeatMinutes(LowAlarmRepeatMinutes);
            HighAlarmRepeatMinutes = LibreBar11.Core.AlertPolicy.ClampHighRepeatMinutes(HighAlarmRepeatMinutes);
            ChartHours = Math.Clamp(ChartHours, 1, 24);
            int pollMin = Math.Clamp((int)Math.Round(PollIntervalSeconds / 60.0), 1, 5);
            PollIntervalSeconds = pollMin * 60;
            StaleMinutes = Math.Clamp(StaleMinutes, pollMin + 1, 180);
            SnoozeMinutes = Math.Clamp(SnoozeMinutes, 1, 240);
            PredictiveLeadMinutes = ClampPredictiveLeadMinutes(PredictiveLeadMinutes);
            LeftOffsetPx = Math.Clamp(LeftOffsetPx, 0, 7680);
            RightOffsetPx = Math.Clamp(RightOffsetPx, 0, 7680);
            SensorDurationDays = SensorDurationDays == 14 ? 14 : 15;
            TargetLowMgDl = Math.Clamp(TargetLowMgDl, 18, 261);
            TargetHighMgDl = Math.Clamp(TargetHighMgDl, Math.Max(TargetLowMgDl + 9, 18), 270);
            LowThresholdMgDl = Math.Clamp(LowThresholdMgDl, 18, 261);
            HighThresholdMgDl = Math.Clamp(HighThresholdMgDl, Math.Max(LowThresholdMgDl + 9, 18), 270);
            if (DismissedAuthorMessageIds == null)
                DismissedAuthorMessageIds = new List<string>();
            else
                DismissedAuthorMessageIds = DismissedAuthorMessageIds.Where(id => !string.IsNullOrWhiteSpace(id)).Select(id => id.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToList();
            AuthorMessageSkipNextOpens = Math.Max(0, AuthorMessageSkipNextOpens);
        }

        public static string? LastCorruptedConfigBackupPath { get; private set; }

        public static AppConfig Load()
        {
            LastCorruptedConfigBackupPath = null;
            string? sourcePath = null;
            try
            {
                sourcePath = File.Exists(ConfigPath)
                    ? ConfigPath
                    : (File.Exists(LegacyConfigPath) ? LegacyConfigPath : null);
                if (sourcePath != null)
                {
                    string json = File.ReadAllText(sourcePath, Encoding.UTF8);
                    var loaded = JsonSerializer.Deserialize<AppConfig>(json) ?? new AppConfig();
                    bool hasEnableAlarms = json.Contains("\"EnableAlarms\"", StringComparison.OrdinalIgnoreCase);
                    bool hasEnableVisualAlarm = json.Contains("\"EnableVisualAlarm\"", StringComparison.OrdinalIgnoreCase);
                    if (!hasEnableAlarms && !hasEnableVisualAlarm)
                    {
                        loaded.EnableAlarms = loaded.BlinkOnAlarm;
                        loaded.EnableVisualAlarm = loaded.BlinkOnAlarm;
                    }
                    else
                    {
                        if (!hasEnableAlarms)
                            loaded.EnableAlarms = loaded.BlinkOnAlarm;
                        if (!hasEnableVisualAlarm)
                            loaded.EnableVisualAlarm = loaded.BlinkOnAlarm;
                    }
                    if (!json.Contains("\"EnableAdvancedAlerts\"", StringComparison.OrdinalIgnoreCase))
                        loaded.EnableAdvancedAlerts = false;
                    if (!json.Contains("\"NotifyOnUpdateToast\"", StringComparison.OrdinalIgnoreCase))
                        loaded.NotifyOnUpdateToast = false;
                    loaded.EnsureMigrated();
                    loaded.ClampValues();
                    if (string.IsNullOrWhiteSpace(loaded.LastSeenWhatsNewVersion) &&
                        !string.IsNullOrWhiteSpace(loaded.LastSeenChangelogVersion))
                    {
                        string normalizedLegacy = LibreBar11.Services.L.NormalizeBaseVersion(loaded.LastSeenChangelogVersion);
                        loaded.LastSeenWhatsNewVersion = !string.IsNullOrEmpty(normalizedLegacy)
                            ? normalizedLegacy
                            : loaded.LastSeenChangelogVersion.Trim();
                    }
                    if (!json.Contains("HasCompletedOnboarding", StringComparison.OrdinalIgnoreCase) &&
                        loaded.HasAnyCredentials())
                    {
                        loaded.HasCompletedOnboarding = true;
                    }
                    return loaded;
                }
            }
            catch
            {
                // Preserve corrupted config file before falling back to defaults
                if (!string.IsNullOrEmpty(sourcePath) && File.Exists(sourcePath))
                {
                    try
                    {
                        string dir = Path.GetDirectoryName(sourcePath) ?? ConfigDir;
                        Directory.CreateDirectory(dir);
                        string backupPath = Path.Combine(dir, $"config.json.bad-{DateTime.Now:yyyyMMdd-HHmmss}");
                        File.Copy(sourcePath, backupPath, overwrite: true);
                        LastCorruptedConfigBackupPath = backupPath;
                    }
                    catch { }
                }
            }
            var fallback = new AppConfig();
            fallback.ClampValues();
            return fallback;
        }

        private static volatile bool _suppressAllSaves;

        public void Save()
        {
            if (_suppressAllSaves) return;
            SyncLegacyFromPrimaryAccount();
            BlinkOnAlarm = EnableAlarms && EnableVisualAlarm;
            ClampValues();
            Directory.CreateDirectory(ConfigDir);
            var options = new JsonSerializerOptions { WriteIndented = true };
            string json = JsonSerializer.Serialize(this, options);
            string tmpPath = ConfigPath + ".tmp";
            using (var fs = new FileStream(tmpPath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
            using (var writer = new StreamWriter(fs, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false)))
            {
                writer.Write(json);
                writer.Flush();
                fs.Flush(true);
            }
            File.Move(tmpPath, ConfigPath, overwrite: true);
        }

        public static string AppDataDirectory => ConfigDir;

        public static string SoundsDirectory => Path.Combine(ConfigDir, "Sounds");

        public static void DeleteAllAppData()
        {
            _suppressAllSaves = true;
            try
            {
                if (Directory.Exists(ConfigDir))
                    Directory.Delete(ConfigDir, recursive: true);
            }
            catch
            {
                try
                {
                    if (File.Exists(ConfigPath))
                        File.Delete(ConfigPath);
                    string tmpPath = ConfigPath + ".tmp";
                    if (File.Exists(tmpPath))
                        File.Delete(tmpPath);
                    string logPath = Path.Combine(ConfigDir, "last-error.log");
                    if (File.Exists(logPath))
                        File.Delete(logPath);
                    if (Directory.Exists(SoundsDirectory))
                        Directory.Delete(SoundsDirectory, recursive: true);
                }
                catch
                {
                    // Best-effort cleanup on exit
                }
            }

            try
            {
                if (File.Exists(LegacyConfigPath))
                    File.Delete(LegacyConfigPath);
                string legacyTmpPath = LegacyConfigPath + ".tmp";
                if (File.Exists(legacyTmpPath))
                    File.Delete(legacyTmpPath);
                string? legacyDir = Path.GetDirectoryName(LegacyConfigPath);
                if (!string.IsNullOrEmpty(legacyDir) && Directory.Exists(legacyDir) && !Directory.EnumerateFileSystemEntries(legacyDir).Any())
                    Directory.Delete(legacyDir, recursive: false);
            }
            catch
            {
                // Best-effort cleanup of legacy config path on exit
            }
        }
    }

    internal static class DpapiHelper
    {
        private static readonly byte[] AppEntropy = Encoding.UTF8.GetBytes("LibreBar11-Config-DPAPI-v1");

        [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private struct DATA_BLOB
        {
            public int cbData;
            public IntPtr pbData;
        }

        [System.Runtime.InteropServices.DllImport("crypt32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern bool CryptProtectData(ref DATA_BLOB pDataIn, string? szDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

        [System.Runtime.InteropServices.DllImport("crypt32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern bool CryptUnprotectData(ref DATA_BLOB pDataIn, IntPtr ppszDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

        [System.Runtime.InteropServices.DllImport("kernel32.dll")]
        private static extern IntPtr LocalFree(IntPtr hMem);

        private static (IntPtr StructPtr, IntPtr DataPtr) AllocBlob(byte[]? bytes)
        {
            if (bytes == null || bytes.Length == 0)
                return (IntPtr.Zero, IntPtr.Zero);
            IntPtr dataPtr = System.Runtime.InteropServices.Marshal.AllocHGlobal(bytes.Length);
            System.Runtime.InteropServices.Marshal.Copy(bytes, 0, dataPtr, bytes.Length);
            var blob = new DATA_BLOB { cbData = bytes.Length, pbData = dataPtr };
            IntPtr structPtr = System.Runtime.InteropServices.Marshal.AllocHGlobal(System.Runtime.InteropServices.Marshal.SizeOf<DATA_BLOB>());
            System.Runtime.InteropServices.Marshal.StructureToPtr(blob, structPtr, false);
            return (structPtr, dataPtr);
        }

        private static void FreeBlob(IntPtr structPtr, IntPtr dataPtr, int len)
        {
            if (dataPtr != IntPtr.Zero)
            {
                if (len > 0)
                    System.Runtime.InteropServices.Marshal.Copy(new byte[len], 0, dataPtr, len);
                System.Runtime.InteropServices.Marshal.FreeHGlobal(dataPtr);
            }
            if (structPtr != IntPtr.Zero)
                System.Runtime.InteropServices.Marshal.FreeHGlobal(structPtr);
        }

        public static byte[] Protect(byte[] data)
        {
            DATA_BLOB inBlob = default;
            DATA_BLOB outBlob = default;
            var (entropyPtr, entropyDataPtr) = AllocBlob(AppEntropy);
            try
            {
                inBlob.cbData = data.Length;
                inBlob.pbData = System.Runtime.InteropServices.Marshal.AllocHGlobal(data.Length);
                System.Runtime.InteropServices.Marshal.Copy(data, 0, inBlob.pbData, data.Length);
                if (!CryptProtectData(ref inBlob, "LibreBar11", entropyPtr, IntPtr.Zero, IntPtr.Zero, 0, ref outBlob))
                    throw new CryptographicException("CryptProtectData failed.");
                byte[] result = new byte[outBlob.cbData];
                System.Runtime.InteropServices.Marshal.Copy(outBlob.pbData, result, 0, outBlob.cbData);
                return result;
            }
            finally
            {
                if (inBlob.pbData != IntPtr.Zero)
                {
                    System.Runtime.InteropServices.Marshal.Copy(new byte[inBlob.cbData], 0, inBlob.pbData, inBlob.cbData);
                    System.Runtime.InteropServices.Marshal.FreeHGlobal(inBlob.pbData);
                }
                if (outBlob.pbData != IntPtr.Zero) LocalFree(outBlob.pbData);
                FreeBlob(entropyPtr, entropyDataPtr, AppEntropy.Length);
            }
        }

        public static byte[] Unprotect(byte[] data)
        {
            if (TryUnprotectWithEntropy(data, AppEntropy, out byte[]? modern))
                return modern!;
            if (TryUnprotectWithEntropy(data, null, out byte[]? legacy))
                return legacy!;
            throw new CryptographicException("CryptUnprotectData failed.");
        }

        private static bool TryUnprotectWithEntropy(byte[] data, byte[]? entropy, out byte[]? result)
        {
            result = null;
            DATA_BLOB inBlob = default;
            DATA_BLOB outBlob = default;
            var (entropyPtr, entropyDataPtr) = AllocBlob(entropy);
            try
            {
                inBlob.cbData = data.Length;
                inBlob.pbData = System.Runtime.InteropServices.Marshal.AllocHGlobal(data.Length);
                System.Runtime.InteropServices.Marshal.Copy(data, 0, inBlob.pbData, data.Length);
                if (!CryptUnprotectData(ref inBlob, IntPtr.Zero, entropyPtr, IntPtr.Zero, IntPtr.Zero, 0, ref outBlob))
                    return false;
                result = new byte[outBlob.cbData];
                System.Runtime.InteropServices.Marshal.Copy(outBlob.pbData, result, 0, outBlob.cbData);
                return true;
            }
            finally
            {
                if (inBlob.pbData != IntPtr.Zero)
                    System.Runtime.InteropServices.Marshal.FreeHGlobal(inBlob.pbData);
                if (outBlob.pbData != IntPtr.Zero) LocalFree(outBlob.pbData);
                FreeBlob(entropyPtr, entropyDataPtr, entropy?.Length ?? 0);
            }
        }
    }
}
