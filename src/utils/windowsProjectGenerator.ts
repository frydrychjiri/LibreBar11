import JSZip from 'jszip';
import type { WindowsAppConfig } from '../types/glucose';
import { getAppIconBytes } from './appIconData';
import { getQrCzkBytes, getQrRevolutBytes } from './qrAssetsData';
import { localizationServiceCs } from './localizationGeneratorCs';

export interface GeneratedProjectFile {
  path: string;
  language: 'xml' | 'csharp' | 'batch' | 'text' | 'binary';
  description: string;
  content: string;
  binaryContent?: Uint8Array;
}

export function generateWindowsProjectFiles(config: WindowsAppConfig): GeneratedProjectFile[] {
  const unitEnum = config.unit === 'mmol' ? 'MmolL' : 'MgDl';
  const placementEnum =
    config.placementMode === 'both'
      ? 'Both'
      : config.placementMode === 'taskbar_left'
        ? 'TaskbarLeftOnly'
        : 'TrayOnly';
  const taskbarAlignmentEnum = config.widgetTaskbarSide === 'right' ? 'Right' : 'Left';
  const trayStyleEnum =
    config.trayStyle === 'solid_card'
      ? 'SolidCard'
      : config.trayStyle === 'transparent_number'
        ? 'TransparentNumber'
        : 'RingBadge';
  const widgetSizeEnum = config.widgetSize === 'compact' ? 'Compact' : 'Standard';
  const borderWidthEnum = config.widgetBorderWidth === 'standard' ? 'Standard' : 'Thin';
  const themeEnum =
    config.taskbarTheme === 'dark' ? 'Dark' : config.taskbarTheme === 'light' ? 'Light' : 'Auto';
  const ageModeEnum = config.ageDisplayMode === 'seconds' ? 'Seconds' : 'Minutes';
  const languageEnum =
    config.language === 'cs'
      ? 'Cs'
      : config.language === 'sk'
        ? 'Sk'
        : config.language === 'pl'
          ? 'Pl'
          : config.language === 'en'
            ? 'En'
            : config.language === 'de'
              ? 'De'
              : config.language === 'es'
                ? 'Es'
                : 'Auto';
  const fontSizeEnum =
    config.fontSize === 'larger' ? 'Larger' : config.fontSize === 'largest' ? 'Largest' : 'Minimalist';
  const trendArrowModeEnum = config.trendArrowMode === 'extended' ? 'Extended' : 'Official';
  const alarmVisualModeEnum = config.alarmVisualMode === 'solid' ? 'Solid' : 'Blink';
  const predSourceEnum =
    config.predictiveThresholdSource === 'target_range' ? 'TargetRange' : 'AlarmThresholds';
  const allowedLeads = [10, 15, 20, 30];
  const predLeadRaw = Math.round(config.predictiveLeadMinutes ?? 20);
  const predLeadSafe = allowedLeads.reduce(
    (best, cur) => (Math.abs(cur - predLeadRaw) < Math.abs(best - predLeadRaw) ? cur : best),
    20
  );
  const monitorTargetRaw = (config.taskbarMonitorTarget || '').trim().toLowerCase();
  const monitorTargetSafe = /^display:[1-9][0-9]?$/.test(monitorTargetRaw) ? monitorTargetRaw : '';

  const csproj = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <UseWindowsForms>true</UseWindowsForms>
    <ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>
    <ImplicitUsings>disable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <AssemblyName>LibreBar11</AssemblyName>
    <RootNamespace>LibreBar11</RootNamespace>
    <Product>LibreBar11</Product>
    <AssemblyTitle>LibreBar11</AssemblyTitle>
    <ApplicationIcon>app.ico</ApplicationIcon>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <PublishSingleFile>true</PublishSingleFile>
    <SelfContained>true</SelfContained>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
    <ServerGarbageCollection>false</ServerGarbageCollection>
    <RetainVMGarbageCollection>false</RetainVMGarbageCollection>
    <Authors>Jiří Frydrych</Authors>
    <Company>LibreBar11</Company>
    <Description>Windows 11 taskbar glucose monitor for FreeStyle Libre (LibreLinkUp) and Dexcom (Share)</Description>
    <Copyright>Copyright © 2026 Jiří Frydrych</Copyright>
    <Version>1.3.32</Version>
  </PropertyGroup>
  <ItemGroup>
    <Resource Include="app.ico" />
    <Resource Include="Assets\\qr-czk.jpg" />
    <Resource Include="Assets\\qr-revolut.jpg" />
  </ItemGroup>
</Project>
`;

  const manifest = `<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.3.32.0" name="LibreBar11.app"/>
</assembly>
`;

  const appConfigCs = `using System;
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
    public enum TaskbarThemeMode { Auto, Dark, Light }
    public enum AgeDisplayMode { Minutes, Seconds }
    public enum AppLanguage { Auto, Cs, Sk, Pl, En, De, Es }
    public enum AppFontSize { Minimalist, Larger, Largest }
    public enum TrendArrowMode { Official, Extended }
    public enum AlarmVisualMode { Blink = 0, Solid = 1 }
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
        private int _predictiveLeadMinutes = ${predLeadSafe};

        public List<GlucoseAccount> Accounts { get; set; } = new();
        public List<GlucoseProfile> Profiles { get; set; } = new();
        public string ActiveProfileId { get; set; } = string.Empty;
        public bool ShowProfileNameInWidget { get; set; } = false;

        public string Email { get; set; } = string.Empty;
        public string EncryptedPasswordBase64 { get; set; } = string.Empty;
        public string Region { get; set; } = "${config.region}";
        public GlucoseUnit Unit { get; set; } = GlucoseUnit.${unitEnum};
        public PlacementMode Placement { get; set; } = PlacementMode.${placementEnum};
        public string PreferredDisplayId { get; set; } = string.Empty;
        public string PreferredDisplayLabel { get; set; } = string.Empty;
        public bool TemporaryFallbackToPrimary { get; set; } = false;
        public string TaskbarMonitorTarget { get; set; } = ${monitorTargetSafe ? `"${monitorTargetSafe}"` : 'string.Empty'};
        public TaskbarAlignment TaskbarAlignment { get; set; } = TaskbarAlignment.${taskbarAlignmentEnum};
        public TrayIconStyle TrayStyle { get; set; } = TrayIconStyle.${trayStyleEnum};
        public WidgetSizeMode WidgetSize { get; set; } = WidgetSizeMode.${widgetSizeEnum};
        public WidgetBorderWidthMode WidgetBorderWidth { get; set; } = WidgetBorderWidthMode.${borderWidthEnum};
        public TaskbarThemeMode Theme { get; set; } = TaskbarThemeMode.${themeEnum};
        public AppLanguage Language { get; set; } = AppLanguage.${languageEnum};
        public AppFontSize FontSize { get; set; } = AppFontSize.${fontSizeEnum};
        public int TargetLowMgDl { get; set; } = ${config.targetLowMgDl};
        public int TargetHighMgDl { get; set; } = ${config.targetHighMgDl};
        public int LowThresholdMgDl { get; set; } = ${config.lowThresholdMgDl};
        public int HighThresholdMgDl { get; set; } = ${config.highThresholdMgDl};
        public int PollIntervalSeconds { get; set; } = ${config.pollIntervalSec};
        public int SnoozeMinutes { get; set; } = ${config.snoozeMinutes};
        public bool EnableStaleGrayout { get; set; } = ${config.enableStaleGrayout ? 'true' : 'false'};
        public int StaleMinutes { get; set; } = ${config.staleMinutes};
        public int ChartHours { get; set; } = ${config.chartHours};
        public AgeDisplayMode AgeFormat { get; set; } = AgeDisplayMode.${ageModeEnum};
        public int LeftOffsetPx { get; set; } = ${config.leftOffsetPx};
        public int RightOffsetPx { get; set; } = ${config.rightOffsetPx};
        public bool ShowUnitInTaskbar { get; set; } = ${config.showUnitInTaskbar ? 'true' : 'false'};
        public bool ShowDeltaInTaskbar { get; set; } = ${config.showDeltaInTaskbar ? 'true' : 'false'};
        public bool ShowAgeInTaskbar { get; set; } = ${config.showAgeInTaskbar ? 'true' : 'false'};
        public bool ShowPatientNameInHeader { get; set; } = ${config.showPatientNameInHeader ? 'true' : 'false'};
        public bool BlinkOnAlarm { get; set; } = ${config.blinkOnAlarm ? 'true' : 'false'};
        public AlarmVisualMode AlarmVisualMode { get; set; } = AlarmVisualMode.${alarmVisualModeEnum};
        public bool ShowOverFullscreenOnAlarm { get; set; } = ${config.showOverFullscreenOnAlarm ? 'true' : 'false'};
        public bool KeepBorderOnTimedSnooze { get; set; } = ${config.keepBorderOnTimedSnooze ? 'true' : 'false'};
        public bool EnablePredictiveAlarms { get; set; } = ${config.enablePredictiveAlarms !== false ? 'true' : 'false'};
        public PredictiveThresholdSource PredictiveThresholdSource { get; set; } = PredictiveThresholdSource.${predSourceEnum};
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
        public bool StartWithWindows { get; set; } = ${config.startWithWindows ? 'true' : 'false'};
        public bool IncludeBetaUpdates { get; set; } = ${config.includeBetaUpdates ? 'true' : 'false'};
        public bool ShowWhatsNewAfterUpdate { get; set; } = ${config.showWhatsNewAfterUpdate ? 'true' : 'false'};
        public bool CloseWindowOnlyWithX { get; set; } = ${config.closeWindowOnlyWithX ? 'true' : 'false'};
        public TrendArrowMode TrendArrowMode { get; set; } = TrendArrowMode.${trendArrowModeEnum};
        public int SensorDurationDays { get; set; } = ${config.sensorDurationDays === 14 ? 14 : 15};
        public string LastSeenChangelogVersion { get; set; } = string.Empty;
        public string LastSeenWhatsNewVersion { get; set; } = string.Empty;
        public string LastAutoUpdateCheckDate { get; set; } = string.Empty;
        public string DismissedUpdateVersion { get; set; } = string.Empty;
        public string SkippedUpdateVersion { get; set; } = string.Empty;
        public bool HasCompletedOnboarding { get; set; } = false;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerAccepted")]
        public bool DisclaimerAccepted { get; set; } = false;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerVersion")]
        public string DisclaimerVersion { get; set; } = string.Empty;
        [System.Text.Json.Serialization.JsonPropertyName("disclaimerAcceptedAtUtc")]
        public string DisclaimerAcceptedAtUtc { get; set; } = string.Empty;
        public bool ExpandConnectionSection { get; set; } = ${config.expandConnectionSection ? 'true' : 'false'};
        public bool ExpandWidgetSection { get; set; } = ${config.expandWidgetSection ? 'true' : 'false'};
        public bool ExpandTargetChartSection { get; set; } = ${config.expandTargetChartSection ? 'true' : 'false'};
        public bool ExpandAlarmsSection { get; set; } = ${config.expandAlarmsSection ? 'true' : 'false'};
        public bool ExpandPredictiveAlarmsSection { get; set; } = ${config.expandPredictiveAlarmsSection !== false ? 'true' : 'false'};
        public bool ExpandGeneralSection { get; set; } = ${config.expandGeneralSection ? 'true' : 'false'};
        public bool ExpandAboutHelpSection { get; set; } = ${config.expandAboutHelpSection ? 'true' : 'false'};
        public bool ExpandAboutContactSection { get; set; } = ${config.expandAboutContactSection ? 'true' : 'false'};
        public bool ExpandAboutLinksSection { get; set; } = ${config.expandAboutLinksSection ? 'true' : 'false'};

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
            AlarmVisualMode = src.AlarmVisualMode;
            ShowOverFullscreenOnAlarm = src.ShowOverFullscreenOnAlarm;
            KeepBorderOnTimedSnooze = src.KeepBorderOnTimedSnooze;
            EnablePredictiveAlarms = src.EnablePredictiveAlarms;
            PredictiveThresholdSource = src.PredictiveThresholdSource;
            PredictiveLeadMinutes = ClampPredictiveLeadMinutes(src.PredictiveLeadMinutes);
            StartWithWindows = src.StartWithWindows;
            IncludeBetaUpdates = src.IncludeBetaUpdates;
            ShowWhatsNewAfterUpdate = src.ShowWhatsNewAfterUpdate;
            CloseWindowOnlyWithX = src.CloseWindowOnlyWithX;
            TrendArrowMode = src.TrendArrowMode;
            SensorDurationDays = src.SensorDurationDays == 14 ? 14 : 15;
            LastSeenChangelogVersion = src.LastSeenChangelogVersion;
            LastSeenWhatsNewVersion = src.LastSeenWhatsNewVersion;
            LastAutoUpdateCheckDate = src.LastAutoUpdateCheckDate;
            DismissedUpdateVersion = src.DismissedUpdateVersion;
            SkippedUpdateVersion = (src.SkippedUpdateVersion ?? string.Empty).Trim();
            HasCompletedOnboarding = src.HasCompletedOnboarding;
            DisclaimerAccepted = src.DisclaimerAccepted;
            DisclaimerVersion = src.DisclaimerVersion;
            DisclaimerAcceptedAtUtc = src.DisclaimerAcceptedAtUtc;
            ExpandConnectionSection = src.ExpandConnectionSection;
            ExpandWidgetSection = src.ExpandWidgetSection;
            ExpandTargetChartSection = src.ExpandTargetChartSection;
            ExpandAlarmsSection = src.ExpandAlarmsSection;
            ExpandPredictiveAlarmsSection = src.ExpandPredictiveAlarmsSection;
            ExpandGeneralSection = src.ExpandGeneralSection;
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
            if (!Enum.IsDefined(typeof(PredictiveThresholdSource), PredictiveThresholdSource))
                PredictiveThresholdSource = PredictiveThresholdSource.AlarmThresholds;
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
        }

        public static AppConfig Load()
        {
            try
            {
                string? sourcePath = File.Exists(ConfigPath)
                    ? ConfigPath
                    : (File.Exists(LegacyConfigPath) ? LegacyConfigPath : null);
                if (sourcePath != null)
                {
                    string json = File.ReadAllText(sourcePath, Encoding.UTF8);
                    var loaded = JsonSerializer.Deserialize<AppConfig>(json) ?? new AppConfig();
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
                // Fallback to defaults when config is unreadable
            }
            var fallback = new AppConfig();
            fallback.ClampValues();
            return fallback;
        }

        public void Save()
        {
            SyncLegacyFromPrimaryAccount();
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

        public static void DeleteAllAppData()
        {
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
                }
                catch
                {
                    // Best-effort cleanup on exit
                }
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
`;

  const lluClientCs = `using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public sealed class GlucoseReading
    {
        public int ValueMgDl { get; init; }
        public int TrendArrow { get; init; } = 3;
        public GlucoseProviderType ProviderType { get; init; } = GlucoseProviderType.LibreLinkUp;
        public int? DirectTrendCode { get; init; }
        public DateTimeOffset TimestampUtc { get; init; } = DateTimeOffset.UtcNow;
        public int DeltaMgDl { get; private set; }
        public bool HasDelta { get; private set; }
        public string PatientName { get; init; } = string.Empty;
        public string SensorSerial { get; init; } = string.Empty;
        public int SensorDay { get; init; } = 1;
        public DateTimeOffset? ActivationTimeUtc { get; init; }
        public List<(DateTimeOffset TimeUtc, int MgDl)> History { get; init; } = new();

        public TimeSpan? GetSensorRemaining(int durationDays)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare || !ActivationTimeUtc.HasValue) return null;
            int totalDays = durationDays == 14 ? 14 : 15;
            return ActivationTimeUtc.Value.AddDays(totalDays) - DateTimeOffset.UtcNow;
        }

        public bool IsSensorExpired(int durationDays)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare) return false;
            var rem = GetSensorRemaining(durationDays);
            return rem.HasValue && rem.Value <= TimeSpan.Zero;
        }

        public string FormatValue(bool useMmol) =>
            useMmol ? (ValueMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture) : ValueMgDl.ToString(CultureInfo.InvariantCulture);

        public string FormatDelta(bool useMmol)
        {
            string sign = DeltaMgDl > 0 ? "+" : DeltaMgDl < 0 ? "-" : "±";
            int abs = Math.Abs(DeltaMgDl);
            return useMmol
                ? $"{sign}{(abs / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)} mmol/l"
                : $"{sign}{abs} mg/dl";
        }

        public string FormatDeltaWidget(bool useMmol)
        {
            string sign = DeltaMgDl > 0 ? "+" : DeltaMgDl < 0 ? "−" : "±";
            int abs = Math.Abs(DeltaMgDl);
            return useMmol
                ? $"{sign}{(abs / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)}"
                : $"{sign}{abs}";
        }

        public void UpdateDeltaFromHistory()
        {
            double bestDist = double.MaxValue;
            int bestMgDl = 0;
            bool foundWindow = false;

            double fallbackBestDist = double.MaxValue;
            double fallbackElapsed = 0;
            int fallbackMgDl = 0;
            bool foundFallback = false;

            for (int i = 0; i < History.Count; i++)
            {
                var pt = History[i];
                if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;
                if (elapsedMin <= 0.5) continue;

                if (elapsedMin >= 2.0 && elapsedMin <= 8.5)
                {
                    double dist = Math.Abs(elapsedMin - 5.0);
                    if (dist < bestDist)
                    {
                        bestDist = dist;
                        bestMgDl = pt.MgDl;
                        foundWindow = true;
                    }
                }
                else if (elapsedMin <= 35.0)
                {
                    double dist = Math.Abs(elapsedMin - 5.0);
                    if (dist < fallbackBestDist)
                    {
                        fallbackBestDist = dist;
                        fallbackElapsed = elapsedMin;
                        fallbackMgDl = pt.MgDl;
                        foundFallback = true;
                    }
                }
            }

            if (foundWindow)
            {
                DeltaMgDl = ValueMgDl - bestMgDl;
                HasDelta = true;
            }
            else if (foundFallback && fallbackElapsed > 0.5)
            {
                DeltaMgDl = (int)Math.Round((ValueMgDl - fallbackMgDl) * (5.0 / fallbackElapsed));
                HasDelta = true;
            }
            else
            {
                DeltaMgDl = 0;
                HasDelta = false;
            }
        }

        public int EffectiveTrendCode { get; private set; } = 3;

        public static string GetTrendSymbol(int effectiveCode) => effectiveCode switch
        {
            0 => "↓↓",
            1 => "↓",
            2 => "↘",
            4 => "↗",
            5 => "↑",
            6 => "↑↑",
            _ => "→"
        };

        public static string GetDexcomTrendSymbol(int effectiveCode) => effectiveCode switch
        {
            0 => "⇊",
            1 => "↓",
            2 => "↘",
            4 => "↗",
            5 => "↑",
            6 => "⇈",
            _ => "→"
        };

        public string FormatTrendSymbol() =>
            ProviderType == GlucoseProviderType.DexcomShare
                ? GetDexcomTrendSymbol(EffectiveTrendCode)
                : GetTrendSymbol(EffectiveTrendCode);

        public static string GetTrayTrendSymbol(int effectiveCode) => GetTrendSymbol(effectiveCode);

        public int ComputeEffectiveTrendCode(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare && DirectTrendCode.HasValue)
                return Math.Clamp(DirectTrendCode.Value, 0, 6);

            int officialCode = Math.Clamp(TrendArrow, 1, 5);
            if (mode != TrendArrowMode.Extended)
                return officialCode;

            // 1. Reference point in 5..20 min window before current reading, closest to 10 min ago (xDrip+)
            double bestDist = double.MaxValue;
            double refElapsedMin = 0;
            int refMgDl = 0;
            bool foundRef = false;

            // 2. Immediately preceding point (>= 0.5 min before current reading) to prevent false double arrows when already slowing
            double prevElapsedMin = double.MaxValue;
            int prevMgDl = 0;
            bool foundPrev = false;

            for (int i = 0; i < History.Count; i++)
            {
                var pt = History[i];
                if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;

                if (elapsedMin >= 0.5 && elapsedMin < prevElapsedMin)
                {
                    prevElapsedMin = elapsedMin;
                    prevMgDl = pt.MgDl;
                    foundPrev = true;
                }

                if (elapsedMin >= 5.0 && elapsedMin <= 20.0)
                {
                    double dist = Math.Abs(elapsedMin - 10.0);
                    if (dist < bestDist)
                    {
                        bestDist = dist;
                        refElapsedMin = elapsedMin;
                        refMgDl = pt.MgDl;
                        foundRef = true;
                    }
                }
            }

            if (!foundRef || refElapsedMin < 5.0)
                return officialCode;

            double currentMmol = ValueMgDl / 18.0182;
            double refMmol = refMgDl / 18.0182;
            double ratePerMin = (currentMmol - refMmol) / refElapsedMin;

            double lastStepRatePerMin = ratePerMin;
            if (foundPrev && prevElapsedMin >= 0.5 && prevElapsedMin < double.MaxValue)
            {
                double prevMmol = prevMgDl / 18.0182;
                lastStepRatePerMin = (currentMmol - prevMmol) / prevElapsedMin;
            }

            if (ratePerMin > 0.167 && lastStepRatePerMin >= 0.111)
                return 6;
            if (ratePerMin < -0.167 && lastStepRatePerMin <= -0.111)
                return 0;

            return officialCode;
        }

        private const double PredictiveDampingTauMin = 18.0;
        private const int PredictiveStepMinutes = 5;
        private const double PredictiveMaxRateMgDlPerMin = 0.14 * 18.0182;
        private const double PredictiveMaxTotalExcursionMgDl = 3.2 * 18.0182;
        private const double PredictiveMinMgDl = 1.1 * 18.0182;
        private const double PredictiveMaxMgDl = 27.8 * 18.0182;

        public bool TryComputeWeightedSlopeMgDlPerMin(out double slopeMgPerMin)
        {
            slopeMgPerMin = 0;
            if (ValueMgDl <= 0 || History == null || History.Count < 3)
                return false;
            if (AgeMinutes > 20.0)
                return false;

            List<(double ElapsedMin, double MgDl)> CollectSamples(double maxElapsedMin)
            {
                var raw = new List<(double ElapsedMin, double MgDl)>
                {
                    (0.0, ValueMgDl)
                };
                for (int i = 0; i < History.Count; i++)
                {
                    var pt = History[i];
                    if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                    double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;
                    if (elapsedMin >= 0.4 && elapsedMin <= maxElapsedMin)
                        raw.Add((elapsedMin, pt.MgDl));
                }
                raw.Sort((a, b) => a.ElapsedMin.CompareTo(b.ElapsedMin));
                var deduped = new List<(double ElapsedMin, double MgDl)>(raw.Count);
                for (int i = 0; i < raw.Count; i++)
                {
                    if (deduped.Count == 0 || raw[i].ElapsedMin - deduped[deduped.Count - 1].ElapsedMin >= 0.4)
                        deduped.Add(raw[i]);
                }
                return deduped;
            }

            bool TryComputeFromSamples(List<(double ElapsedMin, double MgDl)> samplesNewestFirst, double minSpanMin, double maxLatestGapMin, double maxStepDtMin, out double rateOut)
            {
                rateOut = 0;
                // Require current reading + at least 2 distinct earlier contiguous history points
                if (samplesNewestFirst.Count < 3) return false;
                double latestGap = samplesNewestFirst[1].ElapsedMin - samplesNewestFirst[0].ElapsedMin;
                if (latestGap <= 0.0 || latestGap > maxLatestGapMin) return false;
                double latestJumpMg = Math.Abs(samplesNewestFirst[0].MgDl - samplesNewestFirst[1].MgDl);
                if (latestJumpMg > 72.0 || (latestGap <= 5.0 && latestJumpMg > 54.0)) return false;

                double sumWeightedRate = 0;
                double sumWeights = 0;
                double contiguousSpan = 0;
                int contiguousCount = 1;
                for (int i = 1; i < samplesNewestFirst.Count; i++)
                {
                    var curr = samplesNewestFirst[i - 1];
                    var prev = samplesNewestFirst[i];
                    double dtMin = prev.ElapsedMin - curr.ElapsedMin;
                    if (dtMin < 0.4) continue;
                    // Stop at the first outage gap so only the contiguous tail ending at TimestampUtc is used
                    if (dtMin > maxStepDtMin) break;

                    double rate = (curr.MgDl - prev.MgDl) / dtMin;
                    double midAgeMin = (prev.ElapsedMin + curr.ElapsedMin) * 0.5;
                    // Scale by sqrt(min(dt, 12)) so a single newly arrived 1-min step right after startup
                    // blends smoothly with already-fetched 15-min graphData instead of dominating the slope.
                    // For uniform 1-min or 5-min histories the factor cancels out cleanly.
                    double weight = Math.Sqrt(Math.Min(dtMin, 12.0)) * Math.Exp(-midAgeMin / 14.0);
                    sumWeightedRate += rate * weight;
                    sumWeights += weight;
                    contiguousSpan = prev.ElapsedMin - samplesNewestFirst[0].ElapsedMin;
                    contiguousCount++;
                }

                if (contiguousCount < 3 || contiguousSpan < minSpanMin || sumWeights <= 1e-9) return false;
                double rawRate = sumWeightedRate / sumWeights;
                if (!double.IsFinite(rawRate)) return false;

                // Blend conservatively with official/effective trend direction to suppress exaggerated plunges on flat arrows
                int fallbackTrendCode = ProviderType == GlucoseProviderType.DexcomShare && DirectTrendCode.HasValue
                    ? Math.Clamp(DirectTrendCode.Value, 0, 6)
                    : Math.Clamp(TrendArrow, 1, 5);
                int trendCode = EffectiveTrendCode >= 0 && EffectiveTrendCode <= 6
                    ? EffectiveTrendCode
                    : fallbackTrendCode;
                if (trendCode == 3)
                {
                    rawRate *= 0.35;
                    double flatMax = 0.035 * 18.0182;
                    rawRate = Math.Clamp(rawRate, -flatMax, flatMax);
                }
                else if (trendCode == 2 || trendCode == 4)
                {
                    rawRate *= 0.65;
                }
                else if (trendCode == 1 || trendCode == 5)
                {
                    rawRate *= 0.80;
                }
                else
                {
                    rawRate *= 0.90;
                }

                rateOut = Math.Clamp(rawRate, -PredictiveMaxRateMgDlPerMin, PredictiveMaxRateMgDlPerMin);
                return true;
            }

            // Include contiguous history up to 48 min before TimestampUtc so sparse 15-min LibreLinkUp
            // graphData points produce a smooth prediction immediately after startup or update.
            var samples48 = CollectSamples(48.0);
            if (samples48.Count >= 3 && TryComputeFromSamples(samples48, 10.0, 20.0, 22.0, out slopeMgPerMin))
                return true;

            return false;
        }

        public List<(double Minutes, double MgDl)> EvaluateDampedPredictionCurve(double initialRateMgPerMin, int chartHorizonMinutes = 60)
        {
            int horizon = Math.Clamp(chartHorizonMinutes, 15, 60);
            var curve = new List<(double Minutes, double MgDl)>((horizon / PredictiveStepMinutes) + 1);
            for (int t = 0; t <= horizon; t += PredictiveStepMinutes)
            {
                double rawOffset = initialRateMgPerMin * PredictiveDampingTauMin * (1.0 - Math.Exp(-t / PredictiveDampingTauMin));
                double offset = Math.Clamp(rawOffset, -PredictiveMaxTotalExcursionMgDl, PredictiveMaxTotalExcursionMgDl);
                double val = Math.Clamp(ValueMgDl + offset, PredictiveMinMgDl, PredictiveMaxMgDl);
                curve.Add((t, val));
            }
            return curve;
        }

        public bool TryComputePredictiveCurve(
            int chartHorizonMinutes,
            out double initialRateMgPerMin,
            out List<(double Minutes, double MgDl)> curvePoints)
        {
            curvePoints = new List<(double Minutes, double MgDl)>();
            initialRateMgPerMin = 0;
            if (ValueMgDl <= 0 || History == null || History.Count < 3 || AgeMinutes > 20.0)
                return false;
            if (!TryComputeWeightedSlopeMgDlPerMin(out initialRateMgPerMin))
                return false;

            curvePoints = EvaluateDampedPredictionCurve(initialRateMgPerMin, chartHorizonMinutes);
            return curvePoints.Count >= 2;
        }

        public bool TryComputePredictiveChartPoint(int chartHorizonMinutes, out double slopeMgPerMin, out double projectedMgDl)
        {
            projectedMgDl = ValueMgDl;
            if (!TryComputePredictiveCurve(chartHorizonMinutes, out slopeMgPerMin, out var curvePoints))
                return false;
            projectedMgDl = curvePoints[curvePoints.Count - 1].MgDl;
            return true;
        }

        public bool TryEvaluatePredictiveAlert(
            PredictiveThresholdSource source,
            int leadMinutes,
            int lowAlarmMgDl,
            int highAlarmMgDl,
            int targetLowMgDl,
            int targetHighMgDl,
            out int direction,
            out int minutesToCross,
            out double predictedMgDl)
        {
            direction = 0;
            minutesToCross = 0;
            predictedMgDl = ValueMgDl;

            if (!TryComputePredictiveCurve(60, out double initialRate, out var curvePoints))
                return false;

            int clampedLead = AppConfig.ClampPredictiveLeadMinutes(leadMinutes);
            int evalLow = source == PredictiveThresholdSource.TargetRange ? targetLowMgDl : lowAlarmMgDl;
            int evalHigh = source == PredictiveThresholdSource.TargetRange ? targetHighMgDl : highAlarmMgDl;

            if (initialRate < -0.05 && ValueMgDl > evalLow)
            {
                for (int i = 0; i < curvePoints.Count - 1; i++)
                {
                    var p0 = curvePoints[i];
                    var p1 = curvePoints[i + 1];
                    if (p0.Minutes >= clampedLead) break;
                    if (p0.MgDl > evalLow && p1.MgDl <= evalLow && Math.Abs(p1.MgDl - p0.MgDl) > 1e-6)
                    {
                        double frac = (evalLow - p0.MgDl) / (p1.MgDl - p0.MgDl);
                        double tCross = p0.Minutes + frac * (p1.Minutes - p0.Minutes);
                        if (tCross > 0.0 && tCross <= clampedLead)
                        {
                            direction = -1;
                            minutesToCross = Math.Clamp((int)Math.Round(tCross), 1, clampedLead);
                            predictedMgDl = evalLow;
                            return true;
                        }
                    }
                }
            }
            else if (initialRate > 0.05 && ValueMgDl < evalHigh)
            {
                for (int i = 0; i < curvePoints.Count - 1; i++)
                {
                    var p0 = curvePoints[i];
                    var p1 = curvePoints[i + 1];
                    if (p0.Minutes >= clampedLead) break;
                    if (p0.MgDl < evalHigh && p1.MgDl >= evalHigh && Math.Abs(p1.MgDl - p0.MgDl) > 1e-6)
                    {
                        double frac = (evalHigh - p0.MgDl) / (p1.MgDl - p0.MgDl);
                        double tCross = p0.Minutes + frac * (p1.Minutes - p0.Minutes);
                        if (tCross > 0.0 && tCross <= clampedLead)
                        {
                            direction = 1;
                            minutesToCross = Math.Clamp((int)Math.Round(tCross), 1, clampedLead);
                            predictedMgDl = evalHigh;
                            return true;
                        }
                    }
                }
            }

            return false;
        }

        public int UpdateEffectiveTrend(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
        {
            EffectiveTrendCode = ComputeEffectiveTrendCode(mode, staleMinutes, sensorDurationDays);
            return EffectiveTrendCode;
        }

        public int GetEffectiveTrendCode(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
            => UpdateEffectiveTrend(mode, staleMinutes, sensorDurationDays);

        public string TrendSymbol => GetTrendSymbol(EffectiveTrendCode);

        public string TrendLabel => L.TrendLabel(EffectiveTrendCode, EffectiveTrendCode == 0 || EffectiveTrendCode == 6);

        public int AgeMinutes
        {
            get
            {
                var span = DateTimeOffset.UtcNow - TimestampUtc;
                return span.TotalSeconds <= 0 ? 0 : (int)Math.Floor(span.TotalMinutes);
            }
        }

        public (string Compact, string Long, string NoPrefix) FormatAge(AgeDisplayMode mode)
        {
            return L.FormatAge(DateTimeOffset.UtcNow - TimestampUtc, mode);
        }
    }

    public sealed class LibreLinkUpClient : IDisposable
    {
        private readonly HttpClient _http = new();
        private readonly SemaphoreSlim _sessionLock = new(1, 1);
        private string _baseUrl = "https://api.libreview.io";
        private string _token = string.Empty;
        private string _accountIdHash = string.Empty;
        private long _tokenExpiresEpoch;

        public LibreLinkUpClient()
        {
            _http.Timeout = TimeSpan.FromSeconds(12);
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("product", "llu.android");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("version", "5.2.0");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Cache-Control", "no-cache");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36");
        }

        public sealed class LluConnectionInfo
        {
            public string PatientId { get; init; } = string.Empty;
            public string FirstName { get; set; } = string.Empty;
        }

        public sealed class LluBatchFetchResult
        {
            public List<LluConnectionInfo> Connections { get; } = new();
            public Dictionary<string, GlucoseReading> ReadingsByPatientId { get; } = new(StringComparer.OrdinalIgnoreCase);
            public Dictionary<string, Exception> ErrorsByPatientId { get; } = new(StringComparer.OrdinalIgnoreCase);
        }

        public void ResetSession()
        {
            _token = string.Empty;
            _accountIdHash = string.Empty;
            _tokenExpiresEpoch = 0;
            _baseUrl = "https://api.libreview.io";
        }

        private static readonly Regex SafeRegionRegex = new("^[a-z0-9]{2,4}$", RegexOptions.Compiled);
        private static readonly Regex SafeBaseUrlRegex = new(@"^https://api(-[a-z0-9]{2,4})?\\.libreview\\.io$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        public void RestoreSession(string? token, long expiresEpoch, string? accountIdHash, string? baseUrl)
        {
            if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(accountIdHash) || expiresEpoch <= 0)
                return;
            long nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (nowEpoch >= expiresEpoch - 120)
                return;
            _token = token;
            _tokenExpiresEpoch = expiresEpoch;
            _accountIdHash = accountIdHash;
            if (!string.IsNullOrWhiteSpace(baseUrl) && SafeBaseUrlRegex.IsMatch(baseUrl.Trim()))
                _baseUrl = baseUrl.Trim();
        }

        public (string Token, long ExpiresEpoch, string AccountIdHash, string BaseUrl) ExportSession()
        {
            return (_token, _tokenExpiresEpoch, _accountIdHash, _baseUrl);
        }

        private static string ResolveBaseUrl(string region)
        {
            string key = (region ?? "auto").Trim().ToLowerInvariant();
            if (key == "auto" || !SafeRegionRegex.IsMatch(key))
                return "https://api.libreview.io";
            return $"https://api-{key}.libreview.io";
        }

        private static string ComputeSha256Hex(string input)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        private static DateTimeOffset ParseLluTimestamp(JsonElement el)
        {
            if (el.TryGetProperty("FactoryTimestamp", out var ftsEl))
            {
                string? raw = ftsEl.GetString();
                if (!string.IsNullOrWhiteSpace(raw) &&
                    DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var utcDt))
                {
                    return utcDt;
                }
            }
            if (el.TryGetProperty("Timestamp", out var tsEl))
            {
                string? raw = tsEl.GetString();
                if (!string.IsNullOrWhiteSpace(raw) &&
                    DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeLocal, out var localDt))
                {
                    return localDt.ToUniversalTime();
                }
            }
            return DateTimeOffset.UtcNow;
        }

        public async Task AuthenticateAsync(string email, string password, string region, CancellationToken ct = default)
        {
            _baseUrl = ResolveBaseUrl(region);
            JsonDocument? doc = null;

            try
            {
                doc = await PostLoginAsync(_baseUrl, email, password, ct);
                for (int hop = 0; hop < 3; hop++)
                {
                    var root = doc.RootElement;
                    if (root.TryGetProperty("data", out var dataEl) &&
                        dataEl.TryGetProperty("redirect", out var redirEl) &&
                        redirEl.ValueKind == JsonValueKind.True &&
                        dataEl.TryGetProperty("region", out var regEl))
                    {
                        string nextHost = ResolveBaseUrl(regEl.GetString() ?? "eu");
                        if (nextHost == _baseUrl) break;
                        _baseUrl = nextHost;
                        doc.Dispose();
                        doc = await PostLoginAsync(_baseUrl, email, password, ct);
                    }
                    else
                    {
                        break;
                    }
                }

                ExtractSession(doc.RootElement);
            }
            finally
            {
                doc?.Dispose();
            }
        }

        private sealed class UnauthorizedSessionException : Exception { }

        public sealed class LibreLinkUpAuthException : InvalidOperationException
        {
            public LibreLinkUpAuthException(string message) : base(message) { }
        }

        public sealed class LibreLinkUpRateLimitException : InvalidOperationException
        {
            public LibreLinkUpRateLimitException(string message) : base(message) { }
        }

        private async Task<JsonDocument> SendForJsonAsync(Func<HttpRequestMessage> requestFactory, bool throwOnUnauthorized = false, CancellationToken ct = default)
        {
            try
            {
                using var req = requestFactory();
                using var res = await _http.SendAsync(req, ct);
                if (throwOnUnauthorized && res.StatusCode == HttpStatusCode.Unauthorized)
                    throw new UnauthorizedSessionException();
                if (res.StatusCode == HttpStatusCode.TooManyRequests)
                    throw new LibreLinkUpRateLimitException(L.T("Err429"));
                string json = await res.Content.ReadAsStringAsync(ct);
                if (!res.IsSuccessStatusCode)
                {
                    if (res.StatusCode == HttpStatusCode.Unauthorized)
                        throw new LibreLinkUpAuthException(L.T("Err2"));
                    throw new InvalidOperationException($"{L.T("ErrNetworkConnection")} (HTTP {(int)res.StatusCode})");
                }
                if (string.IsNullOrWhiteSpace(json))
                    throw new InvalidOperationException(L.T("ErrNetworkConnection"));
                return JsonDocument.Parse(json);
            }
            catch (UnauthorizedSessionException)
            {
                throw;
            }
            catch (InvalidOperationException)
            {
                throw;
            }
            catch (HttpRequestException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (TaskCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (OperationCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (JsonException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
        }

        private Task<JsonDocument> PostLoginAsync(string host, string email, string password, CancellationToken ct = default)
        {
            string body = JsonSerializer.Serialize(new { email, password });
            return SendForJsonAsync(() => new HttpRequestMessage(HttpMethod.Post, $"{host}/llu/auth/login")
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            }, throwOnUnauthorized: false, ct: ct);
        }

        private static void ValidateApiStatus(JsonElement root, bool requireStatusProperty)
        {
            if (!root.TryGetProperty("status", out var s) || s.ValueKind != JsonValueKind.Number)
            {
                if (requireStatusProperty)
                    throw new InvalidOperationException(L.F("ErrStatus", -1));
                return;
            }
            int status = s.GetInt32();
            if (status == 429)
                throw new LibreLinkUpRateLimitException(L.T("Err429"));
            if (status == 4)
                throw new LibreLinkUpAuthException(L.T("Err4"));
            if (status == 2)
                throw new LibreLinkUpAuthException(L.T("Err2"));
            if (status != 0)
                throw new InvalidOperationException(L.F("ErrStatus", status));
        }

        private void ExtractSession(JsonElement root)
        {
            ValidateApiStatus(root, requireStatusProperty: true);

            var data = root.GetProperty("data");
            _token = data.GetProperty("authTicket").GetProperty("token").GetString() ?? string.Empty;
            _tokenExpiresEpoch = data.GetProperty("authTicket").GetProperty("expires").GetInt64();
            string userId = data.GetProperty("user").GetProperty("id").GetString() ?? string.Empty;
            _accountIdHash = ComputeSha256Hex(userId);
        }

        public async Task<LluBatchFetchResult> DiscoverAndFetchAllAsync(string email, string password, string region, int sensorDurationDays = 15, CancellationToken ct = default)
        {
            int validDurationDays = sensorDurationDays == 14 ? 14 : 15;
            var batch = new LluBatchFetchResult();
            JsonDocument? connDoc = null;

            for (int attempt = 0; attempt < 2; attempt++)
            {
                try
                {
                    long nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                    if (string.IsNullOrEmpty(_token) || nowEpoch >= _tokenExpiresEpoch - 120)
                    {
                        await _sessionLock.WaitAsync(ct);
                        try
                        {
                            nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                            if (string.IsNullOrEmpty(_token) || nowEpoch >= _tokenExpiresEpoch - 120)
                            {
                                await AuthenticateAsync(email, password, region, ct);
                            }
                        }
                        finally
                        {
                            _sessionLock.Release();
                        }
                    }

                    connDoc?.Dispose();
                    connDoc = await SendForJsonAsync(() =>
                    {
                        var req = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl}/llu/connections");
                        req.Headers.TryAddWithoutValidation("Authorization", $"Bearer {_token}");
                        req.Headers.TryAddWithoutValidation("Account-Id", _accountIdHash);
                        return req;
                    }, throwOnUnauthorized: true, ct: ct);
                    ValidateApiStatus(connDoc.RootElement, requireStatusProperty: false);

                    if (!connDoc.RootElement.TryGetProperty("data", out var connArray) ||
                        connArray.ValueKind != JsonValueKind.Array ||
                        connArray.GetArrayLength() == 0)
                        throw new InvalidOperationException(L.T("ErrNoConn"));

                    var rawList = new List<(string PatientId, string FirstName, JsonElement ConnEl)>();
                    foreach (var el in connArray.EnumerateArray())
                    {
                        string pid = el.TryGetProperty("patientId", out var pidEl) && pidEl.ValueKind == JsonValueKind.String
                            ? (pidEl.GetString() ?? string.Empty).Trim()
                            : string.Empty;
                        if (string.IsNullOrWhiteSpace(pid)) continue;
                        string fn = TryReadFirstName(el);
                        rawList.Add((pid, fn, el));
                    }

                    if (rawList.Count == 0)
                        throw new InvalidOperationException(L.T("ErrNoConn"));

                    foreach (var item in rawList)
                    {
                        batch.Connections.Add(new LluConnectionInfo
                        {
                            PatientId = item.PatientId,
                            FirstName = item.FirstName
                        });
                    }

                    string capturedBaseUrl = _baseUrl;
                    string capturedToken = _token;
                    string capturedAccountHash = _accountIdHash;

                    var graphTasks = new List<Task<(string PatientId, GlucoseReading? Reading, Exception? Error, bool Unauthorized)>>(rawList.Count);
                    foreach (var item in rawList)
                    {
                        var currentItem = item;
                        graphTasks.Add(Task.Run(async () =>
                        {
                            JsonDocument? graphDoc = null;
                            try
                            {
                                graphDoc = await SendForJsonAsync(() =>
                                {
                                    var req = new HttpRequestMessage(HttpMethod.Get, $"{capturedBaseUrl}/llu/connections/{Uri.EscapeDataString(currentItem.PatientId)}/graph");
                                    req.Headers.TryAddWithoutValidation("Authorization", $"Bearer {capturedToken}");
                                    req.Headers.TryAddWithoutValidation("Account-Id", capturedAccountHash);
                                    return req;
                                }, throwOnUnauthorized: true, ct: ct);
                                ValidateApiStatus(graphDoc.RootElement, requireStatusProperty: false);

                                var reading = ParseGraphReading(graphDoc.RootElement, currentItem.ConnEl, currentItem.FirstName, validDurationDays);
                                return (currentItem.PatientId, (GlucoseReading?)reading, (Exception?)null, false);
                            }
                            catch (UnauthorizedSessionException)
                            {
                                return (currentItem.PatientId, (GlucoseReading?)null, (Exception?)null, true);
                            }
                            catch (Exception ex)
                            {
                                return (currentItem.PatientId, (GlucoseReading?)null, (Exception?)ex, false);
                            }
                            finally
                            {
                                graphDoc?.Dispose();
                            }
                        }, ct));
                    }

                    var graphResults = await Task.WhenAll(graphTasks);
                    bool anyUnauthorized = false;
                    foreach (var gr in graphResults)
                    {
                        if (gr.Unauthorized)
                        {
                            anyUnauthorized = true;
                            break;
                        }
                    }
                    if (anyUnauthorized)
                        throw new UnauthorizedSessionException();

                    foreach (var gr in graphResults)
                    {
                        if (gr.Reading != null)
                        {
                            batch.ReadingsByPatientId[gr.PatientId] = gr.Reading;
                            if (!string.IsNullOrWhiteSpace(gr.Reading.PatientName))
                            {
                                for (int ci = 0; ci < batch.Connections.Count; ci++)
                                {
                                    var connInfo = batch.Connections[ci];
                                    if (string.Equals(connInfo.PatientId, gr.PatientId, StringComparison.OrdinalIgnoreCase))
                                    {
                                        if (string.IsNullOrWhiteSpace(connInfo.FirstName))
                                            connInfo.FirstName = gr.Reading.PatientName.Trim();
                                        break;
                                    }
                                }
                            }
                        }
                        else if (gr.Error != null)
                        {
                            batch.ErrorsByPatientId[gr.PatientId] = gr.Error;
                        }
                    }

                    break;
                }
                catch (UnauthorizedSessionException) when (attempt == 0 && !ct.IsCancellationRequested)
                {
                    connDoc?.Dispose();
                    connDoc = null;
                    batch.Connections.Clear();
                    batch.ReadingsByPatientId.Clear();
                    batch.ErrorsByPatientId.Clear();
                    ResetSession();
                }
                catch (UnauthorizedSessionException)
                {
                    connDoc?.Dispose();
                    throw new InvalidOperationException(L.T("ErrNetworkConnection"));
                }
            }

            connDoc?.Dispose();
            return batch;
        }

        private static string TryReadFirstName(JsonElement el)
        {
            if (el.ValueKind != JsonValueKind.Object)
                return string.Empty;
            if (el.TryGetProperty("firstName", out var fnLower) && fnLower.ValueKind == JsonValueKind.String)
            {
                string val = (fnLower.GetString() ?? string.Empty).Trim();
                if (!string.IsNullOrEmpty(val)) return val;
            }
            if (el.TryGetProperty("FirstName", out var fnUpper) && fnUpper.ValueKind == JsonValueKind.String)
            {
                string val = (fnUpper.GetString() ?? string.Empty).Trim();
                if (!string.IsNullOrEmpty(val)) return val;
            }
            return string.Empty;
        }

        private static GlucoseReading ParseGraphReading(JsonElement graphRoot, JsonElement fallbackConnEl, string patientName, int validDurationDays)
        {
            var dataEl = graphRoot.GetProperty("data");
            var connectionEl = dataEl.GetProperty("connection");

            string resolvedPatientName = (patientName ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(resolvedPatientName))
                resolvedPatientName = TryReadFirstName(connectionEl);
            if (string.IsNullOrEmpty(resolvedPatientName))
                resolvedPatientName = TryReadFirstName(fallbackConnEl);
            if (string.Equals(resolvedPatientName, "Libre 2+", StringComparison.OrdinalIgnoreCase))
                resolvedPatientName = string.Empty;

            JsonElement currentEl;
            if (!connectionEl.TryGetProperty("glucoseMeasurement", out currentEl) &&
                !connectionEl.TryGetProperty("glucoseItem", out currentEl) &&
                !fallbackConnEl.TryGetProperty("glucoseMeasurement", out currentEl))
            {
                throw new InvalidOperationException(L.T("ErrWarmup"));
            }

            int valueMgDl = currentEl.GetProperty("ValueInMgPerDl").GetInt32();
            int trendArrow = currentEl.TryGetProperty("TrendArrow", out var ta) ? ta.GetInt32() : 3;
            DateTimeOffset tsUtc = ParseLluTimestamp(currentEl);

            string serial = string.Empty;
            int sensorDay = 1;
            long nowSec = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

            static long? TryReadActivationEpoch(JsonElement sEl, long nowUnixSec)
            {
                if (!sEl.TryGetProperty("a", out var actEl) || actEl.ValueKind != JsonValueKind.Number)
                    return null;
                long raw = actEl.TryGetInt64(out var i64)
                    ? i64
                    : (long)Math.Truncate(actEl.GetDouble());
                if (raw > 10_000_000_000L)
                    raw /= 1000;
                if (raw < 1_500_000_000L || raw > nowUnixSec + 86400)
                    return null;
                return raw;
            }

            long? actEpoch = null;
            if (connectionEl.TryGetProperty("sensor", out var sensorEl) && sensorEl.ValueKind == JsonValueKind.Object)
            {
                if (sensorEl.TryGetProperty("sn", out var snEl))
                    serial = snEl.GetString() ?? string.Empty;
                actEpoch = TryReadActivationEpoch(sensorEl, nowSec);
            }

            if (dataEl.TryGetProperty("activeSensors", out var activeSensorsEl) && activeSensorsEl.ValueKind == JsonValueKind.Array)
            {
                long? bestMatchingEpoch = null;
                long? newestValidEpoch = null;
                string newestSerial = string.Empty;

                foreach (var entry in activeSensorsEl.EnumerateArray())
                {
                    var sObj = entry.TryGetProperty("sensor", out var nestedSensor) && nestedSensor.ValueKind == JsonValueKind.Object
                        ? nestedSensor
                        : entry;
                    if (sObj.ValueKind != JsonValueKind.Object)
                        continue;

                    string entrySn = sObj.TryGetProperty("sn", out var entrySnEl) ? (entrySnEl.GetString() ?? string.Empty) : string.Empty;
                    long? entryEpoch = TryReadActivationEpoch(sObj, nowSec);
                    if (!entryEpoch.HasValue)
                        continue;

                    if (!string.IsNullOrEmpty(serial) && string.Equals(entrySn, serial, StringComparison.OrdinalIgnoreCase))
                    {
                        if (!bestMatchingEpoch.HasValue || entryEpoch.Value > bestMatchingEpoch.Value)
                            bestMatchingEpoch = entryEpoch.Value;
                    }

                    if (!newestValidEpoch.HasValue || entryEpoch.Value > newestValidEpoch.Value)
                    {
                        newestValidEpoch = entryEpoch.Value;
                        newestSerial = entrySn;
                    }
                }

                if (bestMatchingEpoch.HasValue && (!actEpoch.HasValue || bestMatchingEpoch.Value > actEpoch.Value))
                {
                    actEpoch = bestMatchingEpoch.Value;
                }
                else if ((!actEpoch.HasValue || (nowSec - actEpoch.Value) >= (long)validDurationDays * 86400L) && newestValidEpoch.HasValue)
                {
                    actEpoch = newestValidEpoch.Value;
                    if (!string.IsNullOrEmpty(newestSerial))
                        serial = newestSerial;
                }
            }

            if (actEpoch.HasValue)
            {
                long diffDays = Math.Max(0, nowSec - actEpoch.Value) / 86400;
                sensorDay = (int)Math.Clamp(diffDays + 1, 1, validDurationDays);
            }

            var history = new List<(DateTimeOffset, int)>();
            if (dataEl.TryGetProperty("graphData", out var graphArr) && graphArr.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in graphArr.EnumerateArray())
                {
                    if (item.TryGetProperty("ValueInMgPerDl", out var valEl))
                    {
                        history.Add((ParseLluTimestamp(item), valEl.GetInt32()));
                    }
                }
            }

            history.Sort((a, b) => a.Item1.CompareTo(b.Item1));
            var dedupHist = new List<(DateTimeOffset, int)>(history.Count + 1);
            for (int i = 0; i < history.Count; i++)
            {
                var pt = history[i];
                if (pt.Item2 <= 0) continue;
                if (dedupHist.Count > 0 && pt.Item1.ToUnixTimeSeconds() == dedupHist[^1].Item1.ToUnixTimeSeconds())
                    dedupHist[^1] = pt;
                else
                    dedupHist.Add(pt);
            }
            if (valueMgDl > 0)
            {
                if (dedupHist.Count == 0)
                {
                    dedupHist.Add((tsUtc, valueMgDl));
                }
                else
                {
                    double diffSec = (tsUtc - dedupHist[^1].Item1).TotalSeconds;
                    if (diffSec > 60.0)
                    {
                        dedupHist.Add((tsUtc, valueMgDl));
                    }
                    else if (diffSec >= -60.0)
                    {
                        if (tsUtc >= dedupHist[^1].Item1)
                            dedupHist[^1] = (tsUtc, valueMgDl);
                    }
                    else
                    {
                        dedupHist.Add((tsUtc, valueMgDl));
                        dedupHist.Sort((a, b) => a.Item1.CompareTo(b.Item1));
                    }
                }
            }
            history = dedupHist;

            var reading = new GlucoseReading
            {
                ValueMgDl = valueMgDl,
                TrendArrow = trendArrow,
                TimestampUtc = tsUtc,
                PatientName = resolvedPatientName,
                SensorSerial = serial,
                SensorDay = sensorDay,
                ActivationTimeUtc = actEpoch.HasValue ? DateTimeOffset.FromUnixTimeSeconds(actEpoch.Value) : (DateTimeOffset?)null,
                History = history
            };
            reading.UpdateDeltaFromHistory();
            reading.UpdateEffectiveTrend(TrendArrowMode.Official, 10, validDurationDays);
            return reading;
        }

        public async Task<GlucoseReading> FetchLatestAsync(string email, string password, string region, int sensorDurationDays = 15)
        {
            var batch = await DiscoverAndFetchAllAsync(email, password, region, sensorDurationDays);
            if (batch.Connections.Count == 0)
                throw new InvalidOperationException(L.T("ErrNoConn"));
            string firstId = batch.Connections[0].PatientId;
            if (batch.ReadingsByPatientId.TryGetValue(firstId, out var firstReading))
                return firstReading;
            if (batch.ErrorsByPatientId.TryGetValue(firstId, out var firstErr))
                throw firstErr;
            throw new InvalidOperationException(L.T("ErrWarmup"));
        }

        public void Dispose()
        {
            _sessionLock.Dispose();
            _http.Dispose();
        }
    }
}
`;

  const dexcomShareServiceCs = `using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public sealed class DexcomShareService : IDisposable
    {
        private const string ApplicationId = "d89443d2-327c-4a6f-89e5-496bbb0317db";
        private const string OusBaseUrl = "https://shareous1.dexcom.com/ShareWebServices/Services";
        private const string UsBaseUrl = "https://share2.dexcom.com/ShareWebServices/Services";
        private static readonly Regex DexcomDateRegex = new(@"Date\\(([-+]?\\d+)", RegexOptions.Compiled | RegexOptions.CultureInvariant);

        private readonly HttpClient _http;
        private readonly SemaphoreSlim _sessionLock = new(1, 1);
        private string _accountId = string.Empty;
        private string _sessionId = string.Empty;
        private string _lastRegion = string.Empty;
        private string _lastUsername = string.Empty;

        public DexcomShareService()
        {
            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Dexcom Share/3.0.2.11 CFNetwork/711.2.23 Darwin/14.0.0");
        }

        public sealed class DexcomAuthException : InvalidOperationException
        {
            public DexcomAuthException(string message) : base(message) { }
        }

        public sealed class DexcomRateLimitException : InvalidOperationException
        {
            public DexcomRateLimitException(string message) : base(message) { }
        }

        public sealed class DexcomSessionExpiredException : InvalidOperationException
        {
            public DexcomSessionExpiredException(string message) : base(message) { }
        }

        public sealed class DexcomNoDataException : InvalidOperationException
        {
            public DexcomNoDataException(string message) : base(message) { }
        }

        public sealed class DexcomFetchResult
        {
            public string AccountId { get; init; } = string.Empty;
            public GlucoseReading? Reading { get; init; }
            public bool NoData { get; init; }
        }

        public static string NormalizeRegion(string? region) =>
            string.Equals(region?.Trim(), "us", StringComparison.OrdinalIgnoreCase) ? "us" : "ous";

        private static string GetBaseUrl(string? region) =>
            NormalizeRegion(region) == "us" ? UsBaseUrl : OusBaseUrl;

        public void ResetSession()
        {
            _accountId = string.Empty;
            _sessionId = string.Empty;
            _lastRegion = string.Empty;
            _lastUsername = string.Empty;
        }

        private static bool IsInvalidGuid(string? val) =>
            string.IsNullOrWhiteSpace(val) ||
            string.Equals(val.Trim(), "00000000-0000-0000-0000-000000000000", StringComparison.OrdinalIgnoreCase);

        private async Task<string> PostJsonAsync(string url, string jsonBody)
        {
            using var content = new StringContent(jsonBody, Encoding.UTF8, "application/json");
            HttpResponseMessage resp;
            try
            {
                resp = await _http.PostAsync(url, content).ConfigureAwait(false);
            }
            catch (TaskCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
            }
            catch (HttpRequestException)
            {
                throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
            }

            using (resp)
            {
                string body = await resp.Content.ReadAsStringAsync().ConfigureAwait(false);
                if (resp.StatusCode == HttpStatusCode.TooManyRequests)
                    throw new DexcomRateLimitException(L.T("Err429"));

                if (!resp.IsSuccessStatusCode)
                {
                    if (body.Contains("SessionNotValid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("SessionIdNotFound", StringComparison.OrdinalIgnoreCase))
                        throw new DexcomSessionExpiredException("Session expired");

                    if (resp.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden ||
                        body.Contains("SSO_AuthenticateAccountNotFound", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("SSO_AuthenticatePasswordInvalid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("AccountPasswordInvalid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("InvalidArgument", StringComparison.OrdinalIgnoreCase))
                        throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                    throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
                }

                return body;
            }
        }

        private static string UnwrapJsonString(string raw)
        {
            string trimmed = (raw ?? string.Empty).Trim();
            if (trimmed.StartsWith("\\"", StringComparison.Ordinal))
            {
                try
                {
                    return JsonSerializer.Deserialize<string>(trimmed) ?? string.Empty;
                }
                catch
                {
                    return trimmed.Trim('"');
                }
            }
            return trimmed.Trim('"');
        }

        private async Task EnsureSessionAsync(string username, string password, string region)
        {
            string cleanRegion = NormalizeRegion(region);
            string cleanUser = (username ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(cleanUser) || string.IsNullOrWhiteSpace(password))
                throw new DexcomAuthException(L.T("ErrMissingCreds"));

            if (!IsInvalidGuid(_sessionId) &&
                string.Equals(_lastRegion, cleanRegion, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(_lastUsername, cleanUser, StringComparison.OrdinalIgnoreCase))
            {
                return;
            }

            await _sessionLock.WaitAsync().ConfigureAwait(false);
            try
            {
                if (!IsInvalidGuid(_sessionId) &&
                    string.Equals(_lastRegion, cleanRegion, StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(_lastUsername, cleanUser, StringComparison.OrdinalIgnoreCase))
                {
                    return;
                }

                string baseUrl = GetBaseUrl(cleanRegion);

                // Step 1: AuthenticatePublisherAccount -> accountId
                string authPayload = JsonSerializer.Serialize(new
                {
                    accountName = cleanUser,
                    password,
                    applicationId = ApplicationId
                });
                string authResp = await PostJsonAsync($"{baseUrl}/General/AuthenticatePublisherAccount", authPayload).ConfigureAwait(false);
                string accountId = UnwrapJsonString(authResp);
                if (IsInvalidGuid(accountId))
                    throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                // Step 2: LoginPublisherAccountById -> sessionId
                string loginPayload = JsonSerializer.Serialize(new
                {
                    accountId,
                    password,
                    applicationId = ApplicationId
                });
                string loginResp = await PostJsonAsync($"{baseUrl}/General/LoginPublisherAccountById", loginPayload).ConfigureAwait(false);
                string sessionId = UnwrapJsonString(loginResp);
                if (IsInvalidGuid(sessionId))
                    throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                _accountId = accountId;
                _sessionId = sessionId;
                _lastRegion = cleanRegion;
                _lastUsername = cleanUser;
            }
            finally
            {
                _sessionLock.Release();
            }
        }

        private static DateTimeOffset ParseDexcomTimestamp(JsonElement elem)
        {
            foreach (string field in new[] { "WT", "ST", "DT" })
            {
                if (!elem.TryGetProperty(field, out var prop) || prop.ValueKind != JsonValueKind.String)
                    continue;
                string raw = prop.GetString() ?? string.Empty;
                var m = DexcomDateRegex.Match(raw);
                if (m.Success && long.TryParse(m.Groups[1].Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out long epochMs))
                {
                    return DateTimeOffset.FromUnixTimeMilliseconds(epochMs);
                }
            }
            return DateTimeOffset.UtcNow;
        }

        private static (int DirectCode, int LegacyArrow) ParseDexcomTrend(JsonElement elem)
        {
            string trendStr = string.Empty;
            int trendNum = -1;
            if (elem.TryGetProperty("Trend", out var tProp))
            {
                if (tProp.ValueKind == JsonValueKind.String)
                    trendStr = (tProp.GetString() ?? string.Empty).Trim();
                else if (tProp.ValueKind == JsonValueKind.Number && tProp.TryGetInt32(out int num))
                    trendNum = num;
            }

            // Dexcom Share trend mapping: 1=DoubleUp(6), 2=SingleUp(5), 3=FortyFiveUp(4), 4=Flat(3), 5=FortyFiveDown(2), 6=SingleDown(1), 7=DoubleDown(0)
            int direct = trendStr.ToLowerInvariant() switch
            {
                "doubleup" => 6,
                "singleup" => 5,
                "fortyfiveup" => 4,
                "flat" => 3,
                "fortyfivedown" => 2,
                "singledown" => 1,
                "doubledown" => 0,
                _ => trendNum switch
                {
                    1 => 6,
                    2 => 5,
                    3 => 4,
                    4 => 3,
                    5 => 2,
                    6 => 1,
                    7 => 0,
                    _ => 3
                }
            };
            int legacy = Math.Clamp(direct, 1, 5);
            return (direct, legacy);
        }

        public async Task<DexcomFetchResult> FetchLatestAsync(
            string username,
            string password,
            string region,
            int minutes = 1440,
            int maxCount = 288,
            bool throwOnEmpty = false)
        {
            string cleanRegion = NormalizeRegion(region);
            for (int attempt = 0; attempt < 2; attempt++)
            {
                await EnsureSessionAsync(username, password, cleanRegion).ConfigureAwait(false);
                string baseUrl = GetBaseUrl(cleanRegion);
                string url = $"{baseUrl}/Publisher/ReadPublisherLatestGlucoseValues?sessionId={Uri.EscapeDataString(_sessionId)}&minutes={Math.Clamp(minutes, 5, 1440)}&maxCount={Math.Clamp(maxCount, 1, 288)}";
                try
                {
                    string body = await PostJsonAsync(url, "{}").ConfigureAwait(false);
                    using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "[]" : body);
                    if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() == 0)
                    {
                        if (throwOnEmpty)
                            throw new DexcomNoDataException(L.T("ErrDexcomNoData"));
                        return new DexcomFetchResult { AccountId = _accountId, Reading = null, NoData = true };
                    }

                    var history = new List<(DateTimeOffset TimeUtc, int MgDl)>();
                    GlucoseReading? latest = null;
                    DateTimeOffset latestTs = DateTimeOffset.MinValue;
                    int latestMgDl = 0;
                    int latestDirectTrend = 3;
                    int latestLegacyArrow = 3;

                    foreach (var item in doc.RootElement.EnumerateArray())
                    {
                        if (!item.TryGetProperty("Value", out var valProp)) continue;
                        int mgDl = 0;
                        if (valProp.ValueKind == JsonValueKind.Number && valProp.TryGetInt32(out int vInt))
                            mgDl = vInt;
                        else if (valProp.ValueKind == JsonValueKind.Number && valProp.TryGetDouble(out double vDbl))
                            mgDl = (int)Math.Round(vDbl);
                        if (mgDl <= 0) continue;

                        DateTimeOffset ts = ParseDexcomTimestamp(item);
                        history.Add((ts, mgDl));

                        if (ts >= latestTs)
                        {
                            latestTs = ts;
                            latestMgDl = mgDl;
                            var parsedTrend = ParseDexcomTrend(item);
                            latestDirectTrend = parsedTrend.DirectCode;
                            latestLegacyArrow = parsedTrend.LegacyArrow;
                        }
                    }

                    if (latestMgDl <= 0 || history.Count == 0)
                    {
                        if (throwOnEmpty)
                            throw new DexcomNoDataException(L.T("ErrDexcomNoData"));
                        return new DexcomFetchResult { AccountId = _accountId, Reading = null, NoData = true };
                    }

                    history.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));
                    latest = new GlucoseReading
                    {
                        ValueMgDl = latestMgDl,
                        TrendArrow = latestLegacyArrow,
                        DirectTrendCode = latestDirectTrend,
                        ProviderType = GlucoseProviderType.DexcomShare,
                        TimestampUtc = latestTs,
                        PatientName = string.Empty,
                        History = history
                    };
                    latest.UpdateDeltaFromHistory();
                    latest.UpdateEffectiveTrend(TrendArrowMode.Official, 10);

                    return new DexcomFetchResult
                    {
                        AccountId = _accountId,
                        Reading = latest,
                        NoData = false
                    };
                }
                catch (DexcomSessionExpiredException) when (attempt == 0)
                {
                    ResetSession();
                }
                catch (JsonException)
                {
                    throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
                }
            }

            throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
        }

        public void Dispose()
        {
            _sessionLock.Dispose();
            _http.Dispose();
        }
    }
}
`;

  const updateCheckerCs = `using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace LibreBar11.Services
{
    public enum UpdateCheckStatus
    {
        UpToDate,
        UpdateAvailable,
        RepoPrivateOrNoReleases,
        NetworkError
    }

    public sealed class UpdateCheckResult
    {
        public UpdateCheckStatus Status { get; init; }
        public string? LatestTag { get; init; }
        public string? LatestVersionDisplay { get; init; }
        public bool IsPrerelease { get; init; }
        public string? NewerPrereleaseTag { get; init; }
        public string? NewerPrereleaseVersionDisplay { get; init; }
        public string? ReleaseUrl { get; init; }
        public string? DownloadUrl { get; init; }
        public string? ExeAssetUrl { get; init; }
        public long ExeAssetSize { get; init; }
        public string? ExeAssetDigest { get; init; }
        public List<string> ChangeNotes { get; init; } = new();
        public string? ErrorDetail { get; init; }
    }

    public static class UpdateCheckerService
    {
        public const string RepoOwner = "frydrychjiri";
        public const string RepoName = "LibreBar11";
        private const string ReleasesApiUrl = $"https://api.github.com/repos/{RepoOwner}/{RepoName}/releases?per_page=50";

        private readonly record struct ParsedSemVer(int Major, int Minor, int Patch, int Revision, string[] PrereleaseParts);

        private static readonly Regex SemVerRegex = new(
            @"^[vV]?(\\d+)\\.(\\d+)(?:\\.(\\d+))?(?:\\.(\\d+))?(?:-([0-9A-Za-z.-]+))?(?:\\+.*)?$",
            RegexOptions.Compiled | RegexOptions.CultureInvariant);

        private static readonly HttpClient Http = CreateHttpClient();
        private static readonly HttpClient DownloadHttp = CreateDownloadHttpClient();

        private static HttpClient CreateHttpClient()
        {
            var client = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "LibreBar11-Updater/1.3.32");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/vnd.github+json");
            return client;
        }

        private static HttpClient CreateDownloadHttpClient()
        {
            var client = new HttpClient { Timeout = TimeSpan.FromMinutes(10) };
            client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "LibreBar11-Updater/1.3.32");
            return client;
        }

        public static bool IsAllowedGitHubUrl(string? url)
        {
            if (string.IsNullOrWhiteSpace(url)) return false;
            string clean = url.Trim();
            string repoUrl = $"https://github.com/{RepoOwner}/{RepoName}";
            return string.Equals(clean, repoUrl, StringComparison.OrdinalIgnoreCase) ||
                   clean.StartsWith($"{repoUrl}/", StringComparison.OrdinalIgnoreCase) ||
                   clean.StartsWith("https://objects.githubusercontent.com/", StringComparison.OrdinalIgnoreCase);
        }

        public static string CleanVersionDisplay(string? tagOrVer)
        {
            if (string.IsNullOrWhiteSpace(tagOrVer)) return string.Empty;
            return tagOrVer.Trim().TrimStart('v', 'V');
        }

        private static bool TryParseSemVer(string? tag, out ParsedSemVer semVer, out bool hasPrereleaseSuffix)
        {
            semVer = new ParsedSemVer(0, 0, 0, 0, Array.Empty<string>());
            hasPrereleaseSuffix = false;
            if (string.IsNullOrWhiteSpace(tag)) return false;

            var match = SemVerRegex.Match(tag.Trim());
            if (!match.Success) return false;

            if (!int.TryParse(match.Groups[1].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int major) ||
                !int.TryParse(match.Groups[2].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int minor))
            {
                return false;
            }

            int patch = 0;
            if (match.Groups[3].Success && !int.TryParse(match.Groups[3].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out patch))
                return false;

            int revision = 0;
            if (match.Groups[4].Success && !int.TryParse(match.Groups[4].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out revision))
                return false;

            string[] prereleaseParts = Array.Empty<string>();
            if (match.Groups[5].Success && !string.IsNullOrWhiteSpace(match.Groups[5].Value))
            {
                hasPrereleaseSuffix = true;
                prereleaseParts = match.Groups[5].Value.Split('.', StringSplitOptions.RemoveEmptyEntries);
            }

            semVer = new ParsedSemVer(major, minor, patch, revision, prereleaseParts);
            return true;
        }

        private static int ComparePrereleaseParts(string[] a, string[] b)
        {
            int max = Math.Max(a.Length, b.Length);
            for (int i = 0; i < max; i++)
            {
                if (i >= a.Length) return -1;
                if (i >= b.Length) return 1;

                string left = a[i];
                string right = b[i];
                bool leftIsNum = ulong.TryParse(left, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out ulong leftNum);
                bool rightIsNum = ulong.TryParse(right, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out ulong rightNum);

                if (leftIsNum && rightIsNum)
                {
                    int numCmp = leftNum.CompareTo(rightNum);
                    if (numCmp != 0) return numCmp;
                }
                else if (leftIsNum != rightIsNum)
                {
                    // SemVer 2.0.0: numeric identifiers always have lower precedence than non-numeric
                    return leftIsNum ? -1 : 1;
                }
                else
                {
                    int strCmp = string.Compare(left, right, StringComparison.OrdinalIgnoreCase);
                    if (strCmp != 0) return strCmp;
                }
            }
            return 0;
        }

        private static int CompareSemVer(ParsedSemVer a, bool aEffectivePre, ParsedSemVer b, bool bEffectivePre)
        {
            int cmp = a.Major.CompareTo(b.Major);
            if (cmp != 0) return cmp;
            cmp = a.Minor.CompareTo(b.Minor);
            if (cmp != 0) return cmp;
            cmp = a.Patch.CompareTo(b.Patch);
            if (cmp != 0) return cmp;
            cmp = a.Revision.CompareTo(b.Revision);
            if (cmp != 0) return cmp;

            bool aHasSuffix = a.PrereleaseParts.Length > 0;
            bool bHasSuffix = b.PrereleaseParts.Length > 0;
            if (!aHasSuffix && bHasSuffix) return 1;
            if (aHasSuffix && !bHasSuffix) return -1;
            if (aHasSuffix && bHasSuffix)
            {
                int preCmp = ComparePrereleaseParts(a.PrereleaseParts, b.PrereleaseParts);
                if (preCmp != 0) return preCmp;
            }

            if (!aEffectivePre && bEffectivePre) return 1;
            if (aEffectivePre && !bEffectivePre) return -1;
            return 0;
        }

        public static bool IsVersionNewerThan(string? candidateTagOrVer, string? baselineTagOrVer)
        {
            if (string.IsNullOrWhiteSpace(candidateTagOrVer)) return false;
            if (string.IsNullOrWhiteSpace(baselineTagOrVer)) return true;

            if (!TryParseSemVer(candidateTagOrVer, out var candVer, out bool candSuffix) ||
                !TryParseSemVer(baselineTagOrVer, out var baseVer, out bool baseSuffix))
            {
                return false;
            }

            return CompareSemVer(candVer, candSuffix || candVer.Major == 0, baseVer, baseSuffix || baseVer.Major == 0) > 0;
        }

        public static List<string> ExtractReleaseChangeBullets(string? releaseBody)
        {
            var items = new List<string>();
            if (string.IsNullOrWhiteSpace(releaseBody)) return items;

            string[] lines = releaseBody.Replace("\\r\\n", "\\n").Replace('\\r', '\\n').Split('\\n');
            int startIdx = -1;
            for (int i = 0; i < lines.Length; i++)
            {
                string trimmed = lines[i].Trim();
                if (Regex.IsMatch(trimmed, @"^(?:#{1,3}\\s*|\\*\\*)?Co\\s+se\\s+změnilo(?:\\*\\*)?\\s*:?\\s*$", RegexOptions.IgnoreCase))
                {
                    startIdx = i + 1;
                    break;
                }
            }

            bool hasSection = startIdx >= 0;
            int begin = hasSection ? startIdx : 0;

            for (int i = begin; i < lines.Length; i++)
            {
                string raw = lines[i];
                string trimmed = raw.Trim();

                if (hasSection && (trimmed.StartsWith("#") || Regex.IsMatch(trimmed, @"^\\*\\*[^*]+\\*\\*\\s*$")))
                    break;

                if (trimmed.Contains("Full Changelog", StringComparison.OrdinalIgnoreCase))
                    continue;

                var match = Regex.Match(raw, @"^([-*•]\\s+)(.+)$");
                if (!match.Success) continue;

                string text = match.Groups[2].Value.Trim();
                text = Regex.Replace(text, @"\\[([^\\]]+)\\]\\([^)]+\\)", "$1");
                text = Regex.Replace(text, @"\\*\\*(.+?)\\*\\*", "$1");
                text = Regex.Replace(text, @"__(.+?)__", "$1");
                text = text.Replace("\`", string.Empty).Trim();

                if (string.IsNullOrWhiteSpace(text)) continue;
                if (text.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                    text.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                    continue;

                items.Add(text);
            }

            return items;
        }

        public static async Task<UpdateCheckResult> CheckForUpdateAsync(string currentVersionStr, bool includeBeta, int timeoutSeconds = 12)
        {
            if (!TryParseSemVer(currentVersionStr, out var currentVer, out bool currentSuffixPre))
                currentVer = new ParsedSemVer(1, 0, 0, 0, Array.Empty<string>());
            bool currentIsPre = currentSuffixPre || currentVer.Major == 0;

            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(Math.Clamp(timeoutSeconds, 1, 30)));
                using var response = await Http.GetAsync(ReleasesApiUrl, cts.Token);
                if (response.StatusCode == HttpStatusCode.NotFound)
                {
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                if (!response.IsSuccessStatusCode)
                {
                    return new UpdateCheckResult
                    {
                        Status = UpdateCheckStatus.NetworkError,
                        ErrorDetail = $"HTTP {(int)response.StatusCode}"
                    };
                }

                string json = await response.Content.ReadAsStringAsync(cts.Token);
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                ParsedSemVer? bestVer = null;
                bool bestIsPre = false;
                string? bestTag = null;
                string? bestHtmlUrl = null;
                string? bestExeUrl = null;
                long bestExeSize = 0;
                string? bestExeDigest = null;
                string? bestBody = null;

                ParsedSemVer? bestAnyVer = null;
                bool bestAnyIsPre = false;
                string? bestAnyTag = null;

                foreach (var rel in doc.RootElement.EnumerateArray())
                {
                    if (rel.TryGetProperty("draft", out var draftEl) && draftEl.ValueKind == JsonValueKind.True)
                        continue;

                    bool isPrerelease = rel.TryGetProperty("prerelease", out var preEl) && preEl.ValueKind == JsonValueKind.True;
                    string? tag = rel.TryGetProperty("tag_name", out var tagEl) ? tagEl.GetString() : null;
                    if (!TryParseSemVer(tag, out var parsedVer, out bool tagHasSuffix))
                        continue;

                    bool effectivePre = isPrerelease || tagHasSuffix;

                    if (bestAnyVer == null || CompareSemVer(parsedVer, effectivePre, bestAnyVer.Value, bestAnyIsPre) > 0)
                    {
                        bestAnyVer = parsedVer;
                        bestAnyIsPre = effectivePre;
                        bestAnyTag = tag;
                    }

                    if (effectivePre && !includeBeta)
                        continue;

                    if (bestVer == null || CompareSemVer(parsedVer, effectivePre, bestVer.Value, bestIsPre) > 0)
                    {
                        bestVer = parsedVer;
                        bestIsPre = effectivePre;
                        bestTag = tag;
                        bestHtmlUrl = rel.TryGetProperty("html_url", out var htmlEl) ? htmlEl.GetString() : null;
                        bestBody = rel.TryGetProperty("body", out var bodyEl) ? bodyEl.GetString() : null;
                        bestExeUrl = null;
                        bestExeSize = 0;
                        bestExeDigest = null;

                        if (rel.TryGetProperty("assets", out var assetsEl) && assetsEl.ValueKind == JsonValueKind.Array)
                        {
                            foreach (var asset in assetsEl.EnumerateArray())
                            {
                                string? name = asset.TryGetProperty("name", out var nameEl) ? nameEl.GetString() : null;
                                string? dl = asset.TryGetProperty("browser_download_url", out var dlEl) ? dlEl.GetString() : null;
                                if (!string.IsNullOrWhiteSpace(name) &&
                                    name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) &&
                                    IsAllowedGitHubUrl(dl))
                                {
                                    bestExeUrl = dl;
                                    bestExeSize = asset.TryGetProperty("size", out var sizeEl) && sizeEl.TryGetInt64(out long sz) && sz > 0 ? sz : 0;
                                    bestExeDigest = asset.TryGetProperty("digest", out var digestEl) && digestEl.ValueKind == JsonValueKind.String
                                        ? digestEl.GetString()
                                        : null;
                                    if (string.Equals(name, "LibreBar11.exe", StringComparison.OrdinalIgnoreCase))
                                        break;
                                }
                            }
                        }
                    }
                }

                string? newerPrereleaseTag = (!includeBeta &&
                                              !currentIsPre &&
                                              bestAnyVer != null &&
                                              bestAnyIsPre &&
                                              !string.IsNullOrWhiteSpace(bestAnyTag) &&
                                              CompareSemVer(bestAnyVer.Value, bestAnyIsPre, currentVer, currentIsPre) > 0)
                    ? bestAnyTag
                    : null;

                if (bestVer == null || string.IsNullOrWhiteSpace(bestTag))
                {
                    if (!string.IsNullOrWhiteSpace(newerPrereleaseTag))
                    {
                        return new UpdateCheckResult
                        {
                            Status = UpdateCheckStatus.UpToDate,
                            LatestTag = currentVersionStr,
                            LatestVersionDisplay = CleanVersionDisplay(currentVersionStr),
                            IsPrerelease = currentIsPre,
                            NewerPrereleaseTag = newerPrereleaseTag,
                            NewerPrereleaseVersionDisplay = CleanVersionDisplay(newerPrereleaseTag)
                        };
                    }
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                if (CompareSemVer(bestVer.Value, bestIsPre, currentVer, currentIsPre) > 0)
                {
                    string? safeReleaseUrl = IsAllowedGitHubUrl(bestHtmlUrl) ? bestHtmlUrl : $"https://github.com/{RepoOwner}/{RepoName}/releases";
                    string? safeExeUrl = IsAllowedGitHubUrl(bestExeUrl) ? bestExeUrl : null;
                    string? safeDownloadUrl = safeExeUrl ?? safeReleaseUrl;
                    return new UpdateCheckResult
                    {
                        Status = UpdateCheckStatus.UpdateAvailable,
                        LatestTag = bestTag,
                        LatestVersionDisplay = CleanVersionDisplay(bestTag),
                        IsPrerelease = bestIsPre,
                        ReleaseUrl = safeReleaseUrl,
                        DownloadUrl = safeDownloadUrl,
                        ExeAssetUrl = safeExeUrl,
                        ExeAssetSize = safeExeUrl != null ? bestExeSize : 0,
                        ExeAssetDigest = safeExeUrl != null ? bestExeDigest : null,
                        ChangeNotes = ExtractReleaseChangeBullets(bestBody)
                    };
                }

                return new UpdateCheckResult
                {
                    Status = UpdateCheckStatus.UpToDate,
                    LatestTag = bestTag,
                    LatestVersionDisplay = CleanVersionDisplay(bestTag),
                    IsPrerelease = bestIsPre,
                    NewerPrereleaseTag = newerPrereleaseTag,
                    NewerPrereleaseVersionDisplay = CleanVersionDisplay(newerPrereleaseTag)
                };
            }
            catch (Exception ex)
            {
                return new UpdateCheckResult
                {
                    Status = UpdateCheckStatus.NetworkError,
                    ErrorDetail = ex.Message
                };
            }
        }

        public static async Task<bool> DownloadExeUpdateAsync(
            string exeUrl,
            string targetTempPath,
            long expectedSize,
            Action<int>? onProgressPercent,
            CancellationToken cancellationToken = default)
        {
            if (!IsAllowedGitHubUrl(exeUrl) || string.IsNullOrWhiteSpace(targetTempPath))
                return false;

            try
            {
                onProgressPercent?.Invoke(0);
                using var request = new HttpRequestMessage(HttpMethod.Get, exeUrl);
                using var response = await DownloadHttp.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken).ConfigureAwait(false);
                if (!response.IsSuccessStatusCode)
                    return false;

                var finalUri = response.RequestMessage?.RequestUri;
                if (finalUri != null && !string.Equals(finalUri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
                    return false;

                long totalBytes = (response.Content.Headers.ContentLength is long cl && cl > 0)
                    ? cl
                    : (expectedSize > 0 ? expectedSize : 0);
                long downloadedBytes = 0;
                int lastReportedPct = 0;

                await using (var remoteStream = await response.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false))
                await using (var fileStream = new FileStream(targetTempPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                {
                    byte[] buffer = new byte[81920];
                    int read;
                    while ((read = await remoteStream.ReadAsync(buffer, 0, buffer.Length, cancellationToken).ConfigureAwait(false)) > 0)
                    {
                        await fileStream.WriteAsync(buffer, 0, read, cancellationToken).ConfigureAwait(false);
                        downloadedBytes += read;
                        if (totalBytes > 0)
                        {
                            int pct = (int)Math.Clamp((downloadedBytes * 100L) / totalBytes, 0L, 100L);
                            if (pct != lastReportedPct)
                            {
                                lastReportedPct = pct;
                                onProgressPercent?.Invoke(pct);
                            }
                        }
                    }
                    await fileStream.FlushAsync(cancellationToken).ConfigureAwait(false);
                }

                return true;
            }
            catch
            {
                return false;
            }
        }

        public static async Task<bool> VerifyExeFileAsync(
            string targetTempPath,
            long expectedSize,
            string? expectedDigest,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(targetTempPath))
                return false;

            try
            {
                var info = new FileInfo(targetTempPath);
                if (!info.Exists || info.Length <= 0)
                    return false;

                if (expectedSize > 0 && info.Length != expectedSize)
                    return false;

                await using var verifyStream = new FileStream(
                    targetTempPath,
                    FileMode.Open,
                    FileAccess.Read,
                    FileShare.ReadWrite | FileShare.Delete,
                    81920,
                    useAsync: true);

                int b0 = verifyStream.ReadByte();
                int b1 = verifyStream.ReadByte();
                if (b0 != 0x4D || b1 != 0x5A)
                    return false;

                if (!string.IsNullOrWhiteSpace(expectedDigest))
                {
                    string trimmedDigest = expectedDigest.Trim();
                    const string shaPrefix = "sha256:";
                    if (trimmedDigest.StartsWith(shaPrefix, StringComparison.OrdinalIgnoreCase))
                    {
                        string expectedHex = trimmedDigest.Substring(shaPrefix.Length).Trim();
                        if (expectedHex.Length == 64)
                        {
                            verifyStream.Position = 0;
                            byte[] hash = await SHA256.HashDataAsync(verifyStream, cancellationToken);
                            string actualHex = Convert.ToHexString(hash);
                            if (!string.Equals(actualHex, expectedHex, StringComparison.OrdinalIgnoreCase))
                                return false;
                        }
                    }
                }

                return true;
            }
            catch
            {
                return false;
            }
        }
    }
}
`;

  const trayRendererCs = `using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Runtime.InteropServices;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public static class TrayIconRenderer
    {
        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool DestroyIcon(IntPtr hIcon);

        public static Icon RenderGlucoseIcon(
            string text,
            Color accentColor,
            TrayIconStyle style,
            bool darkTheme = true,
            bool isStale = false,
            bool alarmFlashInvert = false)
        {
            const int size = 32;
            Color effectiveAccent = (isStale && !alarmFlashInvert)
                ? (darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139))
                : accentColor;

            using var bitmap = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bitmap))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
                g.Clear(Color.Transparent);

                if (alarmFlashInvert)
                {
                    using var alertBg = new SolidBrush(effectiveAccent);
                    g.FillRectangle(alertBg, 0, 0, size, size);
                }
                else if (style == TrayIconStyle.SolidCard)
                {
                    Color cardBg = darkTheme ? Color.FromArgb(245, 24, 28, 36) : Color.FromArgb(250, 255, 255, 255);
                    using var bgBrush = new SolidBrush(cardBg);
                    using var borderPen = new Pen(effectiveAccent, 2.5f);
                    g.FillRectangle(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawRectangle(borderPen, 1, 1, size - 3, size - 3);
                }
                else if (style == TrayIconStyle.RingBadge)
                {
                    Color ringBg = darkTheme ? Color.FromArgb(230, 15, 23, 42) : Color.FromArgb(250, 248, 250, 252);
                    using var bgBrush = new SolidBrush(ringBg);
                    using var ringPen = new Pen(effectiveAccent, 3f);
                    g.FillEllipse(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawEllipse(ringPen, 2, 2, size - 4, size - 4);
                }

                float fontSize = text.Length >= 4 ? 11.5f : 14f;
                using var font = new Font("Segoe UI", fontSize, FontStyle.Bold, GraphicsUnit.Pixel);
                Color textColor;
                if (alarmFlashInvert)
                {
                    textColor = Color.FromArgb(15, 23, 42);
                }
                else if (isStale)
                {
                    textColor = darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139);
                }
                else if (style == TrayIconStyle.TransparentNumber)
                {
                    textColor = effectiveAccent;
                }
                else
                {
                    textColor = darkTheme ? Color.White : Color.FromArgb(15, 23, 42);
                }

                using var textBrush = new SolidBrush(textColor);
                using var format = new StringFormat
                {
                    Alignment = StringAlignment.Center,
                    LineAlignment = StringAlignment.Center
                };
                g.DrawString(text, font, textBrush, new RectangleF(0, 0, size, size), format);
            }

            IntPtr hIcon = bitmap.GetHicon();
            try
            {
                using var rawIcon = Icon.FromHandle(hIcon);
                return (Icon)rawIcon.Clone();
            }
            finally
            {
                DestroyIcon(hIcon);
            }
        }

        public static Icon RenderStatusDotIcon(
            Color accentColor,
            bool darkTheme = true,
            bool isStale = false,
            bool alarmFlashInvert = false)
        {
            const int size = 32;
            Color effectiveAccent = (isStale && !alarmFlashInvert)
                ? (darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139))
                : accentColor;

            using var bitmap = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bitmap))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);

                if (alarmFlashInvert)
                {
                    Color flashColor = Color.FromArgb(
                        255,
                        Math.Min(255, (effectiveAccent.R + 255) / 2),
                        Math.Min(255, (effectiveAccent.G + 255) / 2),
                        Math.Min(255, (effectiveAccent.B + 255) / 2));
                    using var flashBrush = new SolidBrush(flashColor);
                    g.FillEllipse(flashBrush, 2, 2, size - 4, size - 4);
                }
                else
                {
                    using var fillBrush = new SolidBrush(effectiveAccent);
                    g.FillEllipse(fillBrush, 2, 2, size - 4, size - 4);
                }
            }

            IntPtr hIcon = bitmap.GetHicon();
            try
            {
                using var rawIcon = Icon.FromHandle(hIcon);
                return (Icon)rawIcon.Clone();
            }
            finally
            {
                DestroyIcon(hIcon);
            }
        }
    }
}
`;

  const win32HelperCs = `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Win32;
using LibreBar11.Models;
using LibreBar11.Views;
using Forms = System.Windows.Forms;

namespace LibreBar11.Services
{
    public sealed record MonitorDisplayInfo(
        int DisplayNumber,
        string DeviceName,
        string HardwareId,
        string ModelLabel,
        bool IsInternal,
        bool IsPrimary,
        IntPtr MonitorHandle,
        IntPtr TaskbarHwnd);

    public static class Win32TaskbarHelper
    {
        private const int GWL_EXSTYLE = -20;
        private const int WS_EX_TOPMOST = 0x00000008;
        private const int WS_EX_TOOLWINDOW = 0x00000080;
        private const int WS_EX_NOACTIVATE = 0x08000000;

        private static readonly IntPtr HWND_TOPMOST = new(-1);
        private static readonly IntPtr HWND_TOP = IntPtr.Zero;
        private const uint SWP_NOSIZE = 0x0001;
        private const uint SWP_NOMOVE = 0x0002;
        private const uint SWP_NOZORDER = 0x0004;
        private const uint SWP_NOACTIVATE = 0x0010;
        private const uint SWP_SHOWWINDOW = 0x0040;
        private const uint SWP_NOOWNERZORDER = 0x0200;
        private const uint GW_HWNDPREV = 3;
        private const uint GA_ROOT = 2;
        private const int SW_SHOWNOACTIVATE = 4;
        private const uint MONITOR_DEFAULTTONEAREST = 2;
        private const int DWMWA_CLOAKED = 14;
        private const int MDT_EFFECTIVE_DPI = 0;

        private const int ERROR_SUCCESS = 0;
        private const int ERROR_INSUFFICIENT_BUFFER = 122;
        private const uint QDC_ONLY_ACTIVE_PATHS = 0x00000002;
        private const int DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME = 1;
        private const int DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME = 2;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_LVDS = 6;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_DISPLAYPORT_EMBEDDED = 11;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_INTERNAL = 0x80000000u;

        private const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
        private const uint EVENT_SYSTEM_MENUSTART = 0x0004;
        private const uint EVENT_SYSTEM_MENUEND = 0x0005;
        private const uint EVENT_SYSTEM_CAPTURESTART = 0x0008;
        private const uint EVENT_SYSTEM_CAPTUREEND = 0x0009;
        private const uint EVENT_SYSTEM_MOVESIZEEND = 0x000B;
        private const uint EVENT_SYSTEM_DIALOGEND = 0x0011;
        private const uint EVENT_SYSTEM_SWITCHEND = 0x0015;
        private const uint EVENT_SYSTEM_MINIMIZESTART = 0x0016;
        private const uint EVENT_SYSTEM_MINIMIZEEND = 0x0017;
        private const uint EVENT_OBJECT_FOCUS = 0x8005;
        private const uint EVENT_OBJECT_LOCATIONCHANGE = 0x800B;
        private const uint EVENT_OBJECT_CLOAKED = 0x8017;
        private const uint EVENT_OBJECT_UNCLOAKED = 0x8018;
        private const uint WINEVENT_OUTOFCONTEXT = 0x0000;
        private const uint WINEVENT_SKIPOWNPROCESS = 0x0002;
        private const uint WINEVENT_HOOK_FLAGS = WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS;

        public static event Action<bool>? FullscreenOrGeometryChanged;
        public static event Action? DisplayTopologyChanged;
        public static event Action? DisplaySettingsChangedImmediate;
        public static event Action<IntPtr>? ExternalInteractionDetected;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct POINT
        {
            public int X;
            public int Y;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct MONITORINFO
        {
            public int cbSize;
            public RECT rcMonitor;
            public RECT rcWork;
            public uint dwFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct LUID
        {
            public uint LowPart;
            public int HighPart;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_RATIONAL
        {
            public uint Numerator;
            public uint Denominator;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_SOURCE_INFO
        {
            public LUID adapterId;
            public uint id;
            public uint modeInfoIdx;
            public uint statusFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_TARGET_INFO
        {
            public LUID adapterId;
            public uint id;
            public uint modeInfoIdx;
            public uint outputTechnology;
            public uint rotation;
            public uint scaling;
            public DISPLAYCONFIG_RATIONAL refreshRate;
            public uint scanLineOrdering;
            [MarshalAs(UnmanagedType.Bool)]
            public bool targetAvailable;
            public uint statusFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_INFO
        {
            public DISPLAYCONFIG_PATH_SOURCE_INFO sourceInfo;
            public DISPLAYCONFIG_PATH_TARGET_INFO targetInfo;
            public uint flags;
        }

        [StructLayout(LayoutKind.Explicit, Size = 64)]
        private struct DISPLAYCONFIG_MODE_INFO
        {
            [FieldOffset(0)]
            public uint infoType;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_DEVICE_INFO_HEADER
        {
            public int type;
            public uint size;
            public LUID adapterId;
            public uint id;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct DISPLAYCONFIG_SOURCE_DEVICE_NAME
        {
            public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string viewGdiDeviceName;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct DISPLAYCONFIG_TARGET_DEVICE_NAME
        {
            public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
            public uint flags;
            public uint outputTechnology;
            public ushort edidManufactureId;
            public ushort edidProductCodeId;
            public uint connectorInstance;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)]
            public string monitorFriendlyDeviceName;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)]
            public string monitorDevicePath;
        }

        private enum QUERY_USER_NOTIFICATION_STATE
        {
            QUNS_NOT_PRESENT = 1,
            QUNS_BUSY = 2,
            QUNS_RUNNING_D3D_FULL_SCREEN = 3,
            QUNS_PRESENTATION_MODE = 4,
            QUNS_ACCEPTS_NOTIFICATIONS = 5
        }

        private delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
        private delegate void WinEventDelegate(IntPtr hWinEventHook, uint eventType, IntPtr hwnd, int idObject, int idChild, uint dwEventThread, uint dwmsEventTime);
        private static WinEventDelegate? _winEventProc;
        private static IntPtr _hookFg = IntPtr.Zero;
        private static IntPtr _hookMenuStart = IntPtr.Zero;
        private static IntPtr _hookMenu = IntPtr.Zero;
        private static IntPtr _hookCaptureStart = IntPtr.Zero;
        private static IntPtr _hookCapture = IntPtr.Zero;
        private static IntPtr _hookMoveSize = IntPtr.Zero;
        private static IntPtr _hookDialogEnd = IntPtr.Zero;
        private static IntPtr _hookSwitch = IntPtr.Zero;
        private static IntPtr _hookMinStart = IntPtr.Zero;
        private static IntPtr _hookMinEnd = IntPtr.Zero;
        private static IntPtr _hookFocus = IntPtr.Zero;
        private static IntPtr _hookFgLocation = IntPtr.Zero;
        private static IntPtr _hookCloak = IntPtr.Zero;
        private static readonly List<IntPtr> _hookTaskbarLocations = new();
        private static readonly HashSet<(uint Pid, uint Tid)> _hookedTaskbarThreads = new();
        private static IntPtr _hookedFgHwnd = IntPtr.Zero;
        private static uint _hookedFgPid;
        private static uint _hookedFgTid;

        private static readonly List<WeakReference<Window>> _trackedWidgets = new();
        private static DispatcherTimer? _reanchorTimer;
        private static DispatcherTimer? _shellWatchTimer;
        private static DispatcherTimer? _displayTopologyTimer;
        private static int _displayTopologyPass;
        private static int _reanchorPass;
        private static int _shellWatchTicks;
        private static bool _wasShellOverlayOpen;
        private static bool _forceReassertOnNextPass;
        private static readonly Dictionary<IntPtr, DateTime> _lastReshowByHwnd = new();
        private static readonly HashSet<IntPtr> _cachedTaskbarHwnds = new();
        private static readonly HashSet<IntPtr> _cachedRightAnchorHwnds = new();
        private static bool _displayEventsSubscribed;
        private static HwndSource? _widgetHwndSource;
        private static IntPtr _taskbarHookedHwnd = IntPtr.Zero;
        private static uint _taskbarCreatedMsg;
        private static bool _isEnsuringAboveTaskbar;
        [ThreadStatic]
        private static StringBuilder? _tlsClsBuf;

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindow(string lpClassName, string? lpWindowName);

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindowEx(IntPtr hwndParent, IntPtr hwndChildAfter, string? lpszClass, string? lpszWindow);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool EnumChildWindows(IntPtr hWndParent, EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern uint RegisterWindowMessage(string lpString);

        [DllImport("user32.dll")]
        private static extern uint GetDpiForWindow(IntPtr hwnd);

        [DllImport("user32.dll")]
        private static extern uint GetDpiForSystem();

        [DllImport("shcore.dll")]
        private static extern int GetDpiForMonitor(IntPtr hmonitor, int dpiType, out uint dpiX, out uint dpiY);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        private static extern IntPtr GetWindow(IntPtr hWnd, uint uCmd);

        [DllImport("user32.dll")]
        private static extern IntPtr GetAncestor(IntPtr hwnd, uint gaFlags);

        [DllImport("user32.dll")]
        private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern bool AllowSetForegroundWindow(int dwProcessId);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromPoint(POINT pt, uint dwFlags);

        [DllImport("user32.dll", CharSet = CharSet.Auto)]
        private static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern IntPtr SetWinEventHook(uint eventMin, uint eventMax, IntPtr hmodWinEventProc, WinEventDelegate lpfnWinEventProc, uint idProcess, uint idThread, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern bool UnhookWinEvent(IntPtr hWinEventHook);

        [DllImport("shell32.dll")]
        private static extern int SHQueryUserNotificationState(out QUERY_USER_NOTIFICATION_STATE pquns);

        [DllImport("dwmapi.dll")]
        private static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int pvAttribute, int cbAttribute);

        [DllImport("user32.dll")]
        private static extern int GetDisplayConfigBufferSizes(uint flags, out uint numPathArrayElements, out uint numModeInfoArrayElements);

        [DllImport("user32.dll")]
        private static extern int QueryDisplayConfig(uint flags, ref uint numPathArrayElements, [Out] DISPLAYCONFIG_PATH_INFO[] pathArray, ref uint numModeInfoArrayElements, [Out] DISPLAYCONFIG_MODE_INFO[] modeInfoArray, IntPtr currentTopologyId);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int DisplayConfigGetDeviceInfo(ref DISPLAYCONFIG_SOURCE_DEVICE_NAME deviceName);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int DisplayConfigGetDeviceInfo(ref DISPLAYCONFIG_TARGET_DEVICE_NAME deviceName);

        public static void ConfigureTaskbarOverlayStyles(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            int exStyle = GetWindowLong(handle, GWL_EXSTYLE);
            SetWindowLong(handle, GWL_EXSTYLE, exStyle | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE);
        }

        private static bool IsWindowCloaked(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            return DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out int cloaked, sizeof(int)) == 0 && cloaked != 0;
        }

        private static string GetWindowClassName(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return string.Empty;
            var buf = _tlsClsBuf ??= new StringBuilder(128);
            buf.Clear();
            int clsLen = GetClassName(hwnd, buf, buf.Capacity);
            return clsLen > 0 ? buf.ToString() : string.Empty;
        }

        private static IntPtr GetRootWindowSafe(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return IntPtr.Zero;
            IntPtr root = GetAncestor(hwnd, GA_ROOT);
            return root != IntPtr.Zero ? root : hwnd;
        }

        private static bool IsTaskbarWindowClass(string cls) =>
            string.Equals(cls, "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "Shell_SecondaryTrayWnd", StringComparison.OrdinalIgnoreCase);

        private static bool IsTaskbarOrChild(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            if (IsTaskbarWindowClass(GetWindowClassName(hwnd)))
                return true;
            IntPtr root = GetRootWindowSafe(hwnd);
            return root != hwnd && IsTaskbarWindowClass(GetWindowClassName(root));
        }

        private static bool IsShellOverlayClass(string cls) =>
            string.Equals(cls, "Windows.UI.Core.CoreWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "StartMenuSizingFrame", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "ControlCenterWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "SearchPane", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "TopLevelWindowForOverflowXamlIsland", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "XamlExplorerHostWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "LockScreenControllerProxyWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "ForegroundStaging", StringComparison.OrdinalIgnoreCase);

        private static bool IsShellOverlayWindow(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            if (IsShellOverlayClass(GetWindowClassName(hwnd)))
                return true;
            IntPtr root = GetRootWindowSafe(hwnd);
            return root != hwnd && IsShellOverlayClass(GetWindowClassName(root));
        }

        private static bool IsShellOverlayOpen()
        {
            IntPtr fgHwnd = GetForegroundWindow();
            if (fgHwnd == IntPtr.Zero || !IsWindowVisible(fgHwnd) || IsIconic(fgHwnd) || IsWindowCloaked(fgHwnd))
                return false;
            if (!IsShellOverlayWindow(fgHwnd))
                return false;
            return GetWindowRect(fgHwnd, out RECT rect) && rect.Right > rect.Left && rect.Bottom > rect.Top;
        }

        private static int ExtractDisplayNumber(string deviceName, int fallbackStart, HashSet<int> used)
        {
            if (!string.IsNullOrWhiteSpace(deviceName))
            {
                int end = deviceName.Length - 1;
                while (end >= 0 && char.IsDigit(deviceName[end]))
                    end--;
                int start = end + 1;
                if (start < deviceName.Length &&
                    int.TryParse(deviceName.AsSpan(start), out int parsed) &&
                    parsed >= 1 &&
                    !used.Contains(parsed))
                {
                    used.Add(parsed);
                    return parsed;
                }
            }

            int candidate = Math.Max(1, fallbackStart);
            while (used.Contains(candidate))
                candidate++;
            used.Add(candidate);
            return candidate;
        }

        private static List<IntPtr> EnumerateTaskbarHandles()
        {
            var result = new List<IntPtr>();
            IntPtr primary = FindWindow("Shell_TrayWnd", null);
            if (primary != IntPtr.Zero)
                result.Add(primary);

            EnumWindows((hwnd, _) =>
            {
                string cls = GetWindowClassName(hwnd);
                if (string.Equals(cls, "Shell_SecondaryTrayWnd", StringComparison.OrdinalIgnoreCase) ||
                    (string.Equals(cls, "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase) && !result.Contains(hwnd)))
                {
                    result.Add(hwnd);
                }
                return true;
            }, IntPtr.Zero);

            return result;
        }

        private static IntPtr ResolveRightAnchorHwnd(IntPtr taskbarHwnd, bool isPrimaryTaskbar)
        {
            if (taskbarHwnd == IntPtr.Zero) return IntPtr.Zero;

            if (isPrimaryTaskbar || string.Equals(GetWindowClassName(taskbarHwnd), "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase))
            {
                return FindWindowEx(taskbarHwnd, IntPtr.Zero, "TrayNotifyWnd", null);
            }

            if (!GetWindowRect(taskbarHwnd, out RECT tbRect))
                return IntPtr.Zero;

            IntPtr mon = MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);
            uint tbDpi = GetMonitorEffectiveDpi(mon, taskbarHwnd);
            double scale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;
            int minLeft = tbRect.Left + (int)Math.Round(64 * scale);

            IntPtr bestHwnd = IntPtr.Zero;
            int bestLeft = int.MaxValue;
            EnumChildWindows(taskbarHwnd, (child, _) =>
            {
                if (!IsWindowVisible(child)) return true;
                string cls = GetWindowClassName(child);
                if (!string.Equals(cls, "ClockButton", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(cls, "TrayClockWClass", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(cls, "TrayNotifyWnd", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
                if (!GetWindowRect(child, out RECT r)) return true;
                if (r.Right <= r.Left) return true;
                if (r.Left <= minLeft || r.Right > tbRect.Right + 8) return true;
                if (r.Left < bestLeft)
                {
                    bestLeft = r.Left;
                    bestHwnd = child;
                }
                return true;
            }, IntPtr.Zero);

            return bestHwnd;
        }

        private static void RefreshCachedTaskbarHandles(IEnumerable<MonitorDisplayInfo> displays)
        {
            _cachedTaskbarHwnds.Clear();
            _cachedRightAnchorHwnds.Clear();
            foreach (var d in displays)
            {
                if (d.TaskbarHwnd == IntPtr.Zero) continue;
                _cachedTaskbarHwnds.Add(d.TaskbarHwnd);
                IntPtr anchor = ResolveRightAnchorHwnd(d.TaskbarHwnd, d.IsPrimary);
                if (anchor != IntPtr.Zero)
                    _cachedRightAnchorHwnds.Add(anchor);
            }
            if (_winEventProc != null)
                RefreshTaskbarLocationHooks();
        }

        private static void RefreshTaskbarLocationHooks()
        {
            if (_winEventProc == null) return;

            var desiredThreads = new HashSet<(uint Pid, uint Tid)>();
            foreach (IntPtr tbHwnd in _cachedTaskbarHwnds)
            {
                if (tbHwnd == IntPtr.Zero) continue;
                uint tid = GetWindowThreadProcessId(tbHwnd, out uint pid);
                if (tid != 0 && pid != 0 && pid != (uint)Environment.ProcessId)
                    desiredThreads.Add((pid, tid));
            }

            if (_hookedTaskbarThreads.SetEquals(desiredThreads))
                return;

            foreach (IntPtr h in _hookTaskbarLocations)
            {
                if (h != IntPtr.Zero) UnhookWinEvent(h);
            }
            _hookTaskbarLocations.Clear();
            _hookedTaskbarThreads.Clear();

            foreach (var (pid, tid) in desiredThreads)
            {
                IntPtr hook = SetWinEventHook(
                    EVENT_OBJECT_LOCATIONCHANGE,
                    EVENT_OBJECT_LOCATIONCHANGE,
                    IntPtr.Zero,
                    _winEventProc,
                    pid,
                    tid,
                    WINEVENT_HOOK_FLAGS);
                if (hook != IntPtr.Zero)
                {
                    _hookTaskbarLocations.Add(hook);
                    _hookedTaskbarThreads.Add((pid, tid));
                }
            }
        }

        public static void RefreshForegroundLocationHook()
        {
            if (_winEventProc == null) return;

            IntPtr fg = GetForegroundWindow();
            uint nextPid = 0;
            uint nextTid = 0;
            if (fg != IntPtr.Zero)
                nextTid = GetWindowThreadProcessId(fg, out nextPid);

            bool shouldHook = fg != IntPtr.Zero &&
                              nextPid != 0 &&
                              nextTid != 0 &&
                              nextPid != (uint)Environment.ProcessId &&
                              !_hookedTaskbarThreads.Contains((nextPid, nextTid));

            if (!shouldHook)
            {
                if (_hookFgLocation != IntPtr.Zero)
                {
                    UnhookWinEvent(_hookFgLocation);
                    _hookFgLocation = IntPtr.Zero;
                }
                _hookedFgHwnd = IntPtr.Zero;
                _hookedFgPid = 0;
                _hookedFgTid = 0;
                return;
            }

            _hookedFgHwnd = fg;
            if (_hookFgLocation != IntPtr.Zero && _hookedFgPid == nextPid && _hookedFgTid == nextTid)
                return;

            if (_hookFgLocation != IntPtr.Zero)
            {
                UnhookWinEvent(_hookFgLocation);
                _hookFgLocation = IntPtr.Zero;
            }

            _hookedFgPid = nextPid;
            _hookedFgTid = nextTid;
            _hookFgLocation = SetWinEventHook(
                EVENT_OBJECT_LOCATIONCHANGE,
                EVENT_OBJECT_LOCATIONCHANGE,
                IntPtr.Zero,
                _winEventProc,
                nextPid,
                nextTid,
                WINEVENT_HOOK_FLAGS);
        }

        private sealed record ActiveDisplayConfigTarget(
            string HardwareId,
            string ModelLabel,
            bool IsInternal);

        private static bool IsInternalOutputTechnology(uint outputTechnology) =>
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_INTERNAL ||
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_DISPLAYPORT_EMBEDDED ||
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_LVDS;

        private static string ExtractPnpCodeFromDevicePath(string? devicePath)
        {
            if (string.IsNullOrWhiteSpace(devicePath)) return string.Empty;
            string[] parts = devicePath.Split('#', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 2)
            {
                string candidate = parts[1].Trim();
                if (!string.IsNullOrEmpty(candidate) &&
                    !string.Equals(candidate, "Default_Monitor", StringComparison.OrdinalIgnoreCase))
                {
                    return candidate;
                }
            }
            return string.Empty;
        }

        private static string ExtractInstancePartFromDevicePath(string? devicePath)
        {
            if (string.IsNullOrWhiteSpace(devicePath)) return string.Empty;
            string[] parts = devicePath.Split('#', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 3)
                return parts[2].Trim().ToLowerInvariant();
            return string.Empty;
        }

        private static Dictionary<string, List<ActiveDisplayConfigTarget>> QueryActiveDisplayConfigTargetsByGdi()
        {
            var map = new Dictionary<string, List<ActiveDisplayConfigTarget>>(StringComparer.OrdinalIgnoreCase);
            try
            {
                DISPLAYCONFIG_PATH_INFO[]? paths = null;
                uint pathCount = 0;
                for (int attempt = 0; attempt < 3; attempt++)
                {
                    int sizeRes = GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, out pathCount, out uint modeCount);
                    if (sizeRes != ERROR_SUCCESS || pathCount == 0)
                    {
                        paths = null;
                        break;
                    }
                    paths = new DISPLAYCONFIG_PATH_INFO[pathCount];
                    var modes = new DISPLAYCONFIG_MODE_INFO[Math.Max(1u, modeCount)];
                    uint qPaths = pathCount;
                    uint qModes = modeCount;
                    int queryRes = QueryDisplayConfig(QDC_ONLY_ACTIVE_PATHS, ref qPaths, paths, ref qModes, modes, IntPtr.Zero);
                    if (queryRes == ERROR_SUCCESS)
                    {
                        pathCount = qPaths;
                        break;
                    }
                    if (queryRes != ERROR_INSUFFICIENT_BUFFER)
                    {
                        paths = null;
                        break;
                    }
                }

                if (paths == null || pathCount == 0)
                    return map;

                var usedHardwareIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                uint sourceStructSize = (uint)Marshal.SizeOf<DISPLAYCONFIG_SOURCE_DEVICE_NAME>();
                uint targetStructSize = (uint)Marshal.SizeOf<DISPLAYCONFIG_TARGET_DEVICE_NAME>();

                for (int i = 0; i < pathCount; i++)
                {
                    var path = paths[i];
                    var srcName = new DISPLAYCONFIG_SOURCE_DEVICE_NAME
                    {
                        header = new DISPLAYCONFIG_DEVICE_INFO_HEADER
                        {
                            type = DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME,
                            size = sourceStructSize,
                            adapterId = path.sourceInfo.adapterId,
                            id = path.sourceInfo.id
                        },
                        viewGdiDeviceName = string.Empty
                    };
                    if (DisplayConfigGetDeviceInfo(ref srcName) != ERROR_SUCCESS ||
                        string.IsNullOrWhiteSpace(srcName.viewGdiDeviceName))
                    {
                        continue;
                    }

                    var tgtName = new DISPLAYCONFIG_TARGET_DEVICE_NAME
                    {
                        header = new DISPLAYCONFIG_DEVICE_INFO_HEADER
                        {
                            type = DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME,
                            size = targetStructSize,
                            adapterId = path.targetInfo.adapterId,
                            id = path.targetInfo.id
                        },
                        monitorFriendlyDeviceName = string.Empty,
                        monitorDevicePath = string.Empty
                    };
                    if (DisplayConfigGetDeviceInfo(ref tgtName) != ERROR_SUCCESS)
                        continue;

                    uint outTech = tgtName.outputTechnology != 0 ? tgtName.outputTechnology : path.targetInfo.outputTechnology;
                    bool isInternal = IsInternalOutputTechnology(outTech);
                    bool edidValid = (tgtName.flags & 0x4u) != 0;

                    string pnpCode = ExtractPnpCodeFromDevicePath(tgtName.monitorDevicePath);
                    string instPart = ExtractInstancePartFromDevicePath(tgtName.monitorDevicePath);
                    string friendly = (tgtName.monitorFriendlyDeviceName ?? string.Empty).Trim();

                    string modelLabel;
                    if (!string.IsNullOrEmpty(friendly))
                        modelLabel = friendly;
                    else if (isInternal)
                        modelLabel = L.T("MonitorInternalDefaultName");
                    else if (!string.IsNullOrEmpty(pnpCode))
                        modelLabel = pnpCode.ToUpperInvariant();
                    else if (edidValid)
                        modelLabel = $"{tgtName.edidManufactureId:X4}-{tgtName.edidProductCodeId:X4}";
                    else
                        modelLabel = L.T("MonitorGenericDefaultName");

                    string edidToken = edidValid
                        ? $"{tgtName.edidManufactureId:X4}-{tgtName.edidProductCodeId:X4}"
                        : "NOEDID";
                    string pathToken = !string.IsNullOrEmpty(instPart)
                        ? instPart
                        : (!string.IsNullOrEmpty(pnpCode)
                            ? pnpCode.ToLowerInvariant()
                            : (!string.IsNullOrWhiteSpace(tgtName.monitorDevicePath)
                                ? tgtName.monitorDevicePath.Trim().ToLowerInvariant()
                                : $"tech{outTech}_conn{tgtName.connectorInstance}"));

                    string baseHwId = $"disp:{edidToken}:{pathToken}";
                    string hwId = baseHwId;
                    if (!usedHardwareIds.Add(hwId))
                    {
                        hwId = $"{baseHwId}:conn{tgtName.connectorInstance}";
                        if (!usedHardwareIds.Add(hwId))
                            hwId = $"{baseHwId}:path{i}";
                    }

                    string gdiKey = srcName.viewGdiDeviceName.Trim();
                    if (!map.TryGetValue(gdiKey, out var list))
                    {
                        list = new List<ActiveDisplayConfigTarget>();
                        map[gdiKey] = list;
                    }
                    list.Add(new ActiveDisplayConfigTarget(hwId, modelLabel, isInternal));
                }
            }
            catch
            {
                // Fallback gracefully to Screen enumeration when QueryDisplayConfig is unavailable
            }
            return map;
        }

        public static List<MonitorDisplayInfo> GetConnectedDisplays()
        {
            var screens = Forms.Screen.AllScreens;
            var taskbars = EnumerateTaskbarHandles();
            var cfgByGdi = QueryActiveDisplayConfigTargetsByGdi();
            IntPtr primaryTb = FindWindow("Shell_TrayWnd", null);

            var tbByMonitor = new Dictionary<IntPtr, IntPtr>();
            var tbRects = new List<(IntPtr Hwnd, RECT Rect)>();
            foreach (IntPtr tb in taskbars)
            {
                IntPtr mon = MonitorFromWindow(tb, MONITOR_DEFAULTTONEAREST);
                if (mon != IntPtr.Zero && !tbByMonitor.ContainsKey(mon))
                    tbByMonitor[mon] = tb;
                if (GetWindowRect(tb, out RECT rc))
                    tbRects.Add((tb, rc));
            }

            var displays = new List<MonitorDisplayInfo>();
            var usedNumbers = new HashSet<int>();
            for (int i = 0; i < screens.Length; i++)
            {
                var scr = screens[i];
                int displayNum = ExtractDisplayNumber(scr.DeviceName, i + 1, usedNumbers);
                var center = new POINT
                {
                    X = scr.Bounds.Left + scr.Bounds.Width / 2,
                    Y = scr.Bounds.Top + scr.Bounds.Height / 2
                };
                IntPtr monHandle = MonitorFromPoint(center, MONITOR_DEFAULTTONEAREST);
                IntPtr tbHwnd = IntPtr.Zero;
                if (scr.Primary && primaryTb != IntPtr.Zero)
                {
                    tbHwnd = primaryTb;
                    IntPtr primaryMon = MonitorFromWindow(primaryTb, MONITOR_DEFAULTTONEAREST);
                    if (primaryMon != IntPtr.Zero)
                        monHandle = primaryMon;
                }
                else if (monHandle != IntPtr.Zero && tbByMonitor.TryGetValue(monHandle, out IntPtr matched))
                {
                    tbHwnd = matched;
                }
                else
                {
                    foreach (var (tb, rc) in tbRects)
                    {
                        if (tb == primaryTb && !scr.Primary) continue;
                        int cx = (rc.Left + rc.Right) / 2;
                        int cy = (rc.Top + rc.Bottom) / 2;
                        if (scr.Bounds.Contains(cx, cy))
                        {
                            tbHwnd = tb;
                            break;
                        }
                    }
                }

                string hwId;
                string modelLabel;
                bool isInternal;
                if (cfgByGdi.TryGetValue(scr.DeviceName.Trim(), out var targets) && targets.Count > 0)
                {
                    var chosen = targets[0];
                    hwId = chosen.HardwareId;
                    modelLabel = chosen.ModelLabel;
                    isInternal = chosen.IsInternal;
                }
                else
                {
                    string gdiNorm = scr.DeviceName.Trim().ToLowerInvariant();
                    hwId = $"virtual:{gdiNorm}";
                    isInternal = false;
                    modelLabel = L.T("MonitorGenericDefaultName");
                }

                displays.Add(new MonitorDisplayInfo(displayNum, scr.DeviceName, hwId, modelLabel, isInternal, scr.Primary, monHandle, tbHwnd));
            }

            displays.Sort((a, b) => a.DisplayNumber.CompareTo(b.DisplayNumber));
            RefreshCachedTaskbarHandles(displays);
            return displays;
        }

        public static uint GetMonitorEffectiveDpi(IntPtr monitorHandle, IntPtr taskbarHwnd = default)
        {
            try
            {
                if (monitorHandle != IntPtr.Zero &&
                    GetDpiForMonitor(monitorHandle, MDT_EFFECTIVE_DPI, out uint dpiX, out uint _) == 0 &&
                    dpiX > 0)
                {
                    return dpiX;
                }
            }
            catch
            {
                // Fallback to window/system DPI if GetDpiForMonitor is unavailable
            }

            if (taskbarHwnd != IntPtr.Zero)
            {
                uint tbDpi = GetDpiForWindow(taskbarHwnd);
                if (tbDpi > 0) return tbDpi;
            }

            uint sysDpi = GetDpiForSystem();
            return sysDpi > 0 ? sysDpi : 96;
        }

        public static bool IsDisplayConnected(string? hardwareId)
        {
            if (string.IsNullOrWhiteSpace(hardwareId)) return false;
            string needle = hardwareId.Trim();
            foreach (var d in GetConnectedDisplays())
            {
                if (string.Equals(d.HardwareId, needle, StringComparison.OrdinalIgnoreCase))
                    return true;
            }
            return false;
        }

        public static void MigrateLegacyMonitorTarget(AppConfig config)
        {
            if (string.IsNullOrWhiteSpace(config.TaskbarMonitorTarget))
                return;

            string legacyRaw = config.TaskbarMonitorTarget;
            config.TaskbarMonitorTarget = string.Empty;

            if (!string.IsNullOrWhiteSpace(config.PreferredDisplayId))
            {
                try { config.Save(); } catch { }
                return;
            }

            int? legacyNum = AppConfig.ParseLegacyMonitorTargetNumber(legacyRaw);
            if (legacyNum.HasValue)
            {
                var displays = GetConnectedDisplays();
                foreach (var d in displays)
                {
                    if (d.DisplayNumber == legacyNum.Value)
                    {
                        config.PreferredDisplayId = d.HardwareId;
                        config.PreferredDisplayLabel = d.ModelLabel;
                        config.TemporaryFallbackToPrimary = false;
                        break;
                    }
                }
            }

            try { config.Save(); } catch { }
        }

        public static List<MonitorDisplayInfo> ResolveTargetDisplays(AppConfig config, out bool clearedTemporaryFallback)
        {
            clearedTemporaryFallback = false;
            var displays = GetConnectedDisplays();
            var withTaskbar = new List<MonitorDisplayInfo>();
            foreach (var d in displays)
            {
                if (d.TaskbarHwnd != IntPtr.Zero)
                    withTaskbar.Add(d);
            }
            if (withTaskbar.Count == 0)
                return withTaskbar;

            string prefId = (config.PreferredDisplayId ?? string.Empty).Trim();
            if (!string.IsNullOrEmpty(prefId))
            {
                foreach (var d in withTaskbar)
                {
                    if (string.Equals(d.HardwareId, prefId, StringComparison.OrdinalIgnoreCase))
                    {
                        if (!string.IsNullOrWhiteSpace(d.ModelLabel) &&
                            !string.Equals(config.PreferredDisplayLabel, d.ModelLabel, StringComparison.Ordinal))
                        {
                            config.PreferredDisplayLabel = d.ModelLabel;
                        }
                        if (config.TemporaryFallbackToPrimary)
                        {
                            config.TemporaryFallbackToPrimary = false;
                            clearedTemporaryFallback = true;
                        }
                        return new List<MonitorDisplayInfo> { d };
                    }
                }

                // Preferred external monitor is disconnected: fallback strictly to internal laptop display (or primary), never to a foreign external display
                foreach (var d in withTaskbar)
                {
                    if (d.IsInternal)
                        return new List<MonitorDisplayInfo> { d };
                }
                foreach (var d in withTaskbar)
                {
                    if (d.IsPrimary)
                        return new List<MonitorDisplayInfo> { d };
                }
                return new List<MonitorDisplayInfo> { withTaskbar[0] };
            }

            foreach (var d in withTaskbar)
            {
                if (d.IsPrimary)
                    return new List<MonitorDisplayInfo> { d };
            }
            foreach (var d in withTaskbar)
            {
                if (d.IsInternal)
                    return new List<MonitorDisplayInfo> { d };
            }
            return new List<MonitorDisplayInfo> { withTaskbar[0] };
        }

        private static IntPtr ResolveTaskbarForWindow(Window window, IntPtr explicitTaskbarHwnd)
        {
            if (explicitTaskbarHwnd != IntPtr.Zero && GetWindowRect(explicitTaskbarHwnd, out _))
                return explicitTaskbarHwnd;

            var handle = new WindowInteropHelper(window).Handle;
            if (handle != IntPtr.Zero)
            {
                IntPtr wMon = MonitorFromWindow(handle, MONITOR_DEFAULTTONEAREST);
                if (wMon != IntPtr.Zero)
                {
                    foreach (IntPtr tb in _cachedTaskbarHwnds)
                    {
                        if (GetWindowRect(tb, out _) && MonitorFromWindow(tb, MONITOR_DEFAULTTONEAREST) == wMon)
                            return tb;
                    }
                }
            }
            return FindWindow("Shell_TrayWnd", null);
        }

        private static List<Window> GetAliveTrackedWidgets()
        {
            var result = new List<Window>();
            for (int i = _trackedWidgets.Count - 1; i >= 0; i--)
            {
                if (_trackedWidgets[i].TryGetTarget(out var w))
                    result.Add(w);
                else
                    _trackedWidgets.RemoveAt(i);
            }
            return result;
        }

        private static void TriggerReanchorSequence(bool forceFirstPass)
        {
            try
            {
                if (forceFirstPass)
                    _forceReassertOnNextPass = true;

                bool didLift = EnsureWidgetsAboveTaskbar(GetAliveTrackedWidgets(), allowReshowFallback: false);
                if ((forceFirstPass || didLift) && _reanchorTimer != null)
                {
                    _reanchorTimer.Stop();
                    _reanchorPass = 0;
                    _reanchorTimer.Interval = TimeSpan.FromMilliseconds(120);
                    _reanchorTimer.Start();
                }
            }
            catch
            {
                // Ignore transient Win32 errors during shell transitions
            }
        }

        private static void RunDisplayTopologyUpdate()
        {
            GetConnectedDisplays();
            DisplayTopologyChanged?.Invoke();
            FullscreenOrGeometryChanged?.Invoke(true);
        }

        private static void ScheduleDisplayTopologyUpdate(Dispatcher dispatcher)
        {
            if (_displayTopologyTimer == null)
            {
                _displayTopologyTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher);
                _displayTopologyTimer.Tick += (_, _) =>
                {
                    try
                    {
                        RunDisplayTopologyUpdate();
                    }
                    catch
                    {
                        // Ignore transient errors while display topology settles
                    }

                    if (_displayTopologyPass == 0 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 1;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(350);
                    }
                    else if (_displayTopologyPass == 1 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 2;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(600);
                    }
                    else if (_displayTopologyPass == 2 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 3;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(1100);
                    }
                    else
                    {
                        _displayTopologyTimer?.Stop();
                    }
                };
            }

            _displayTopologyTimer.Stop();
            _displayTopologyPass = 0;
            _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(150);
            _displayTopologyTimer.Start();
        }

        private static void OnDisplaySettingsChanged(object? sender, EventArgs e)
        {
            var dispatcher = Application.Current?.Dispatcher;
            if (dispatcher == null) return;

            dispatcher.BeginInvoke(() =>
            {
                try
                {
                    DisplaySettingsChangedImmediate?.Invoke();
                    ScheduleDisplayTopologyUpdate(dispatcher);
                }
                catch
                {
                    // Ignore transient errors while display topology settles
                }
            });
        }

        private static IntPtr OnWidgetWindowProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            try
            {
                if (_taskbarCreatedMsg != 0 && (uint)msg == _taskbarCreatedMsg)
                {
                    RunDisplayTopologyUpdate();
                    if (Application.Current?.Dispatcher is Dispatcher dispatcher)
                        ScheduleDisplayTopologyUpdate(dispatcher);
                }
            }
            catch
            {
                // Ignore transient errors when Explorer taskbar restarts
            }
            return IntPtr.Zero;
        }

        public static void EnsureDisplayEventsSubscribed()
        {
            if (!_displayEventsSubscribed)
            {
                SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
                _displayEventsSubscribed = true;
            }
        }

        public static void EnsureTaskbarCreatedHook(Window widget)
        {
            var handle = new WindowInteropHelper(widget).Handle;
            if (handle == IntPtr.Zero) return;
            if (_widgetHwndSource != null && !_widgetHwndSource.IsDisposed)
                return;
            if (_widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
            if (_taskbarCreatedMsg == 0)
                _taskbarCreatedMsg = RegisterWindowMessage("TaskbarCreated");
            _widgetHwndSource = HwndSource.FromHwnd(handle);
            if (_widgetHwndSource != null)
            {
                _widgetHwndSource.AddHook(OnWidgetWindowProc);
                _taskbarHookedHwnd = handle;
            }
        }

        public static void DetachTaskbarCreatedHook(Window widget)
        {
            var handle = new WindowInteropHelper(widget).Handle;
            if (handle != IntPtr.Zero && _taskbarHookedHwnd == handle && _widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
        }

        public static void InstallForegroundZOrderHooks(IEnumerable<Window> widgets)
        {
            _trackedWidgets.Clear();
            Window? firstWidget = null;
            foreach (var w in widgets)
            {
                _trackedWidgets.Add(new WeakReference<Window>(w));
                firstWidget ??= w;
            }

            GetConnectedDisplays();
            EnsureDisplayEventsSubscribed();

            if (firstWidget != null && (_widgetHwndSource == null || _widgetHwndSource.IsDisposed))
                EnsureTaskbarCreatedHook(firstWidget);

            var dispatcher = firstWidget?.Dispatcher ?? Application.Current?.Dispatcher;
            if (dispatcher != null && _reanchorTimer == null)
            {
                _reanchorTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher)
                {
                    Interval = TimeSpan.FromMilliseconds(80)
                };
                _reanchorTimer.Tick += (_, _) =>
                {
                    try
                    {
                        EnsureWidgetsAboveTaskbar(GetAliveTrackedWidgets(), allowReshowFallback: false);
                    }
                    catch
                    {
                        // Ignore transient Z-order errors
                    }

                    if (_reanchorPass == 0 && _reanchorTimer != null)
                    {
                        _reanchorPass = 1;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(220);
                    }
                    else if (_reanchorPass == 1 && _reanchorTimer != null)
                    {
                        _reanchorPass = 2;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(480);
                    }
                    else if (_reanchorPass == 2 && _reanchorTimer != null)
                    {
                        _reanchorPass = 3;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(950);
                    }
                    else
                    {
                        _reanchorTimer?.Stop();
                    }
                };
            }

            if (dispatcher != null && _shellWatchTimer == null)
            {
                _shellWatchTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher)
                {
                    Interval = TimeSpan.FromMilliseconds(180)
                };
                _shellWatchTimer.Tick += (_, _) =>
                {
                    try
                    {
                        _shellWatchTicks++;
                        bool shellOpen = IsShellOverlayOpen();
                        if (!shellOpen || _shellWatchTicks > 160)
                        {
                            _shellWatchTimer?.Stop();
                            _shellWatchTicks = 0;
                            bool justClosed = _wasShellOverlayOpen && !shellOpen;
                            _wasShellOverlayOpen = shellOpen;
                            if (justClosed)
                            {
                                TriggerReanchorSequence(forceFirstPass: true);
                            }
                        }
                    }
                    catch
                    {
                        _shellWatchTimer?.Stop();
                        _shellWatchTicks = 0;
                    }
                };
            }

            if (_winEventProc != null) return;

            _winEventProc = (_, eventType, hwnd, idObject, idChild, _, _) =>
            {
                try
                {
                    if (eventType == EVENT_OBJECT_LOCATIONCHANGE)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        bool isTaskbarOrTray = _cachedTaskbarHwnds.Contains(hwnd) || _cachedRightAnchorHwnds.Contains(hwnd);
                        if (!isTaskbarOrTray)
                        {
                            IntPtr fg = GetForegroundWindow();
                            if (hwnd != fg)
                                return;
                            GetWindowThreadProcessId(hwnd, out uint locPid);
                            if (locPid == (uint)Environment.ProcessId)
                                return;
                        }

                        FullscreenOrGeometryChanged?.Invoke(isTaskbarOrTray);
                        return;
                    }

                    if (ExternalInteractionDetected != null &&
                        hwnd != IntPtr.Zero &&
                        (eventType == EVENT_SYSTEM_FOREGROUND ||
                         eventType == EVENT_SYSTEM_MENUSTART ||
                         eventType == EVENT_SYSTEM_CAPTURESTART ||
                         (eventType == EVENT_OBJECT_FOCUS && idObject == 0 && idChild == 0)))
                    {
                        GetWindowThreadProcessId(hwnd, out uint extPid);
                        if (extPid != 0 && extPid != (uint)Environment.ProcessId)
                        {
                            ExternalInteractionDetected.Invoke(hwnd);
                        }
                    }

                    if (eventType == EVENT_SYSTEM_FOREGROUND)
                    {
                        RefreshForegroundLocationHook();
                    }
                    else if (eventType == EVENT_OBJECT_FOCUS)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        if (!_wasShellOverlayOpen && !IsTaskbarOrChild(hwnd))
                            return;
                    }
                    else if (eventType == EVENT_OBJECT_CLOAKED || eventType == EVENT_OBJECT_UNCLOAKED)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        IntPtr fg = GetForegroundWindow();
                        if (!_wasShellOverlayOpen && !IsShellOverlayWindow(hwnd) && hwnd != fg)
                            return;
                    }

                    FullscreenOrGeometryChanged?.Invoke(false);

                    bool anyVisible = false;
                    foreach (var w in GetAliveTrackedWidgets())
                    {
                        if (w.IsVisible)
                        {
                            anyVisible = true;
                            break;
                        }
                    }
                    if (!anyVisible)
                        return;

                    bool shellOpen = IsShellOverlayOpen();
                    if (shellOpen)
                    {
                        _wasShellOverlayOpen = true;
                        _shellWatchTicks = 0;
                        if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                            _shellWatchTimer.Start();
                        return;
                    }

                    bool justClosedShell = _wasShellOverlayOpen;
                    _wasShellOverlayOpen = false;
                    _shellWatchTimer?.Stop();
                    _shellWatchTicks = 0;

                    bool isPlainAppSwitch =
                        eventType == EVENT_SYSTEM_FOREGROUND ||
                        eventType == EVENT_SYSTEM_CAPTURESTART ||
                        eventType == EVENT_SYSTEM_CAPTUREEND;
                    if (!justClosedShell && isPlainAppSwitch && !IsTaskbarOrChild(hwnd) && !IsShellOverlayWindow(hwnd))
                    {
                        var aliveWidgets = GetAliveTrackedWidgets();
                        if (NeedsZOrderCorrection(aliveWidgets))
                            EnsureWidgetsAboveTaskbar(aliveWidgets);
                        return;
                    }

                    TriggerReanchorSequence(forceFirstPass: justClosedShell);
                }
                catch
                {
                    // Never allow WinEvent callback exceptions to terminate the WPF message loop
                }
            };

            _hookFg = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMenuStart = SetWinEventHook(EVENT_SYSTEM_MENUSTART, EVENT_SYSTEM_MENUSTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMenu = SetWinEventHook(EVENT_SYSTEM_MENUEND, EVENT_SYSTEM_MENUEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCaptureStart = SetWinEventHook(EVENT_SYSTEM_CAPTURESTART, EVENT_SYSTEM_CAPTURESTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCapture = SetWinEventHook(EVENT_SYSTEM_CAPTUREEND, EVENT_SYSTEM_CAPTUREEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMoveSize = SetWinEventHook(EVENT_SYSTEM_MOVESIZEEND, EVENT_SYSTEM_MOVESIZEEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookDialogEnd = SetWinEventHook(EVENT_SYSTEM_DIALOGEND, EVENT_SYSTEM_DIALOGEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookSwitch = SetWinEventHook(EVENT_SYSTEM_SWITCHEND, EVENT_SYSTEM_SWITCHEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMinStart = SetWinEventHook(EVENT_SYSTEM_MINIMIZESTART, EVENT_SYSTEM_MINIMIZESTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMinEnd = SetWinEventHook(EVENT_SYSTEM_MINIMIZEEND, EVENT_SYSTEM_MINIMIZEEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookFocus = SetWinEventHook(EVENT_OBJECT_FOCUS, EVENT_OBJECT_FOCUS, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCloak = SetWinEventHook(EVENT_OBJECT_CLOAKED, EVENT_OBJECT_UNCLOAKED, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            RefreshTaskbarLocationHooks();
            RefreshForegroundLocationHook();
        }

        public static void UninstallHooks()
        {
            _reanchorTimer?.Stop();
            _reanchorTimer = null;
            _shellWatchTimer?.Stop();
            _shellWatchTimer = null;
            _displayTopologyTimer?.Stop();
            _displayTopologyTimer = null;
            if (_widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
            if (_displayEventsSubscribed)
            {
                SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
                _displayEventsSubscribed = false;
            }
            FullscreenOrGeometryChanged = null;
            DisplayTopologyChanged = null;
            DisplaySettingsChangedImmediate = null;
            ExternalInteractionDetected = null;
            if (_hookFg != IntPtr.Zero) { UnhookWinEvent(_hookFg); _hookFg = IntPtr.Zero; }
            if (_hookMenuStart != IntPtr.Zero) { UnhookWinEvent(_hookMenuStart); _hookMenuStart = IntPtr.Zero; }
            if (_hookMenu != IntPtr.Zero) { UnhookWinEvent(_hookMenu); _hookMenu = IntPtr.Zero; }
            if (_hookCaptureStart != IntPtr.Zero) { UnhookWinEvent(_hookCaptureStart); _hookCaptureStart = IntPtr.Zero; }
            if (_hookCapture != IntPtr.Zero) { UnhookWinEvent(_hookCapture); _hookCapture = IntPtr.Zero; }
            if (_hookMoveSize != IntPtr.Zero) { UnhookWinEvent(_hookMoveSize); _hookMoveSize = IntPtr.Zero; }
            if (_hookDialogEnd != IntPtr.Zero) { UnhookWinEvent(_hookDialogEnd); _hookDialogEnd = IntPtr.Zero; }
            if (_hookSwitch != IntPtr.Zero) { UnhookWinEvent(_hookSwitch); _hookSwitch = IntPtr.Zero; }
            if (_hookMinStart != IntPtr.Zero) { UnhookWinEvent(_hookMinStart); _hookMinStart = IntPtr.Zero; }
            if (_hookMinEnd != IntPtr.Zero) { UnhookWinEvent(_hookMinEnd); _hookMinEnd = IntPtr.Zero; }
            if (_hookFocus != IntPtr.Zero) { UnhookWinEvent(_hookFocus); _hookFocus = IntPtr.Zero; }
            if (_hookFgLocation != IntPtr.Zero) { UnhookWinEvent(_hookFgLocation); _hookFgLocation = IntPtr.Zero; }
            if (_hookCloak != IntPtr.Zero) { UnhookWinEvent(_hookCloak); _hookCloak = IntPtr.Zero; }
            foreach (IntPtr h in _hookTaskbarLocations)
            {
                if (h != IntPtr.Zero) UnhookWinEvent(h);
            }
            _hookTaskbarLocations.Clear();
            _hookedTaskbarThreads.Clear();
            _hookedFgHwnd = IntPtr.Zero;
            _hookedFgPid = 0;
            _hookedFgTid = 0;
            _winEventProc = null;
        }

        private static bool IsTaskbarAboveWidget(IntPtr widgetHwnd, IntPtr taskbarHwnd)
        {
            IntPtr cur = widgetHwnd;
            int guard = 0;
            while (cur != IntPtr.Zero && guard++ < 4096)
            {
                cur = GetWindow(cur, GW_HWNDPREV);
                if (cur == taskbarHwnd)
                    return true;
            }
            return false;
        }

        private static bool NeedsZOrderCorrection(IEnumerable<Window> widgets)
        {
            foreach (var w in widgets)
            {
                if (w == null || !w.IsVisible) continue;
                var h = new WindowInteropHelper(w).Handle;
                if (h == IntPtr.Zero) continue;
                if (!IsWindowVisible(h)) return true;
                if ((GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0) return true;
                IntPtr tb = ResolveTaskbarForWindow(w, w is TaskbarWidgetWindow tw ? tw.TargetTaskbarHwnd : default);
                if (tb != IntPtr.Zero && IsTaskbarAboveWidget(h, tb)) return true;
            }
            return false;
        }

        public static bool EnsureWidgetsAboveTaskbar(IEnumerable<Window> widgets, bool allowReshowFallback = false)
        {
            if (_isEnsuringAboveTaskbar) return false;
            _isEnsuringAboveTaskbar = true;
            bool liftedAny = false;
            try
            {
                if (IsShellOverlayOpen())
                {
                    _wasShellOverlayOpen = true;
                    _shellWatchTicks = 0;
                    if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                        _shellWatchTimer.Start();
                    return false;
                }

                bool justClosedShell = _wasShellOverlayOpen;
                _wasShellOverlayOpen = false;
                _shellWatchTimer?.Stop();
                _shellWatchTicks = 0;

                bool forceReassert = _forceReassertOnNextPass || justClosedShell;
                _forceReassertOnNextPass = false;

                const uint flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER;
                var grouped = new Dictionary<IntPtr, List<(Window Win, IntPtr Handle, bool WasHidden)>>();
                foreach (var w in widgets)
                {
                    if (w == null || !w.IsVisible) continue;
                    var h = new WindowInteropHelper(w).Handle;
                    if (h == IntPtr.Zero) continue;
                    bool wasHidden = !IsWindowVisible(h);
                    if (wasHidden)
                    {
                        ShowWindow(h, SW_SHOWNOACTIVATE);
                        liftedAny = true;
                    }
                    IntPtr tb = ResolveTaskbarForWindow(w, w is TaskbarWidgetWindow tw ? tw.TargetTaskbarHwnd : default);
                    if (!grouped.TryGetValue(tb, out var list))
                    {
                        list = new List<(Window Win, IntPtr Handle, bool WasHidden)>();
                        grouped[tb] = list;
                    }
                    list.Add((w, h, wasHidden));
                }

                foreach (var kv in grouped)
                {
                    IntPtr tbHwnd = kv.Key;
                    var items = kv.Value;
                    bool anyNeedsLift = forceReassert;
                    if (!anyNeedsLift)
                    {
                        for (int i = 0; i < items.Count; i++)
                        {
                            IntPtr h = items[i].Handle;
                            bool lostTop = (GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                            bool belowTb = tbHwnd != IntPtr.Zero && IsTaskbarAboveWidget(h, tbHwnd);
                            if (lostTop || belowTb || items[i].WasHidden)
                            {
                                anyNeedsLift = true;
                                break;
                            }
                        }
                    }
                    if (!anyNeedsLift) continue;

                    liftedAny = true;
                    // Lift all widgets on this taskbar together in one atomic batch
                    for (int i = 0; i < items.Count; i++)
                    {
                        IntPtr h = items[i].Handle;
                        if ((GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0)
                        {
                            items[i].Win.Topmost = true;
                            ConfigureTaskbarOverlayStyles(items[i].Win);
                        }
                        uint swpFlags = flags | (IsWindowVisible(h) ? 0u : SWP_SHOWWINDOW);
                        SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, swpFlags);
                    }

                    if (tbHwnd != IntPtr.Zero)
                    {
                        bool anyStillBelow = false;
                        for (int i = 0; i < items.Count; i++)
                        {
                            if (IsTaskbarAboveWidget(items[i].Handle, tbHwnd))
                            {
                                anyStillBelow = true;
                                break;
                            }
                        }
                        if (anyStillBelow)
                        {
                            IntPtr anchorHandle = items[items.Count - 1].Handle;
                            SetWindowPos(tbHwnd, anchorHandle, 0, 0, 0, 0, flags);
                            for (int i = 0; i < items.Count; i++)
                            {
                                IntPtr h = items[i].Handle;
                                uint swpFlags = flags | (IsWindowVisible(h) ? 0u : SWP_SHOWWINDOW);
                                SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, swpFlags);
                            }
                        }
                    }
                }
            }
            catch
            {
                // Ignore transient Z-order failures if a window is closing
            }
            finally
            {
                _isEnsuringAboveTaskbar = false;
            }
            return liftedAny;
        }

        public static void EnsureWidgetAboveTaskbar(Window window, IntPtr explicitTaskbarHwnd = default, bool allowReshowFallback = true)
        {
            if (_isEnsuringAboveTaskbar) return;
            _isEnsuringAboveTaskbar = true;
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero) return;

                if (IsShellOverlayOpen())
                {
                    _wasShellOverlayOpen = true;
                    _shellWatchTicks = 0;
                    if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                        _shellWatchTimer.Start();
                    return;
                }

                bool justClosedShell = _wasShellOverlayOpen;
                _wasShellOverlayOpen = false;
                _shellWatchTimer?.Stop();
                _shellWatchTicks = 0;

                bool forceReassert = _forceReassertOnNextPass || justClosedShell;
                _forceReassertOnNextPass = false;

                if (!IsWindowVisible(handle) && window.IsVisible)
                    ShowWindow(handle, SW_SHOWNOACTIVATE);

                IntPtr taskbarHwnd = ResolveTaskbarForWindow(window, explicitTaskbarHwnd);
                bool lostTopMost = (GetWindowLong(handle, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                bool taskbarAbove = taskbarHwnd != IntPtr.Zero && IsTaskbarAboveWidget(handle, taskbarHwnd);
                if (taskbarHwnd == IntPtr.Zero || lostTopMost || taskbarAbove || forceReassert)
                {
                    const uint flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER;
                    SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                    if (taskbarHwnd != IntPtr.Zero && (forceReassert || IsTaskbarAboveWidget(handle, taskbarHwnd)))
                    {
                        SetWindowPos(taskbarHwnd, handle, 0, 0, 0, 0, flags);
                        SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                    }

                    lostTopMost = (GetWindowLong(handle, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                    if (lostTopMost || (taskbarHwnd != IntPtr.Zero && IsTaskbarAboveTaskbarCheck(handle, taskbarHwnd)))
                    {
                        window.Topmost = false;
                        window.Topmost = true;
                        ConfigureTaskbarOverlayStyles(window);
                        SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                        if (taskbarHwnd != IntPtr.Zero)
                            SetWindowPos(taskbarHwnd, handle, 0, 0, 0, 0, flags);
                    }

                    IntPtr fgRoot = GetRootWindowSafe(GetForegroundWindow());
                    _lastReshowByHwnd.TryGetValue(handle, out DateTime lastReshow);
                    if (allowReshowFallback &&
                        taskbarHwnd != IntPtr.Zero &&
                        IsTaskbarAboveWidget(handle, taskbarHwnd) &&
                        (forceReassert || fgRoot != taskbarHwnd) &&
                        (DateTime.UtcNow - lastReshow).TotalMilliseconds >= 2500)
                    {
                        _lastReshowByHwnd[handle] = DateTime.UtcNow;
                        window.Hide();
                        window.Show();
                        if (window.IsVisible && window.Opacity < 0.99)
                            window.Opacity = 1.0;
                        ConfigureTaskbarOverlayStyles(window);
                        var refreshedHandle = new WindowInteropHelper(window).Handle;
                        if (refreshedHandle != IntPtr.Zero)
                        {
                            SetWindowPos(refreshedHandle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                            SetWindowPos(taskbarHwnd, refreshedHandle, 0, 0, 0, 0, flags);
                        }
                    }
                }
            }
            catch
            {
                // Ignore transient Z-order failures if a window is closing
            }
            finally
            {
                _isEnsuringAboveTaskbar = false;
            }
        }

        private static bool IsTaskbarAboveTaskbarCheck(IntPtr widgetHwnd, IntPtr taskbarHwnd) =>
            IsTaskbarAboveWidget(widgetHwnd, taskbarHwnd);

        public static void ForceTopMostAboveTaskbar(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_SHOWWINDOW);
        }

        public static void AllowSetForegroundWindowForProcess(int processId)
        {
            try
            {
                if (processId > 0)
                    AllowSetForegroundWindow(processId);
            }
            catch
            {
                // Ignore foreground allowance failures
            }
        }

        public static void BringWindowToNormalTopNoActivate(Window window)
        {
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero) return;
                SetWindowPos(handle, HWND_TOP, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
            }
            catch
            {
                // Ignore transient Z-order failures
            }
        }

        public static bool IsWindowCoveredByForeignWindow(Window window)
        {
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero || !GetWindowRect(handle, out RECT winRect))
                    return false;

                IntPtr cur = handle;
                int guard = 0;
                while (cur != IntPtr.Zero && guard++ < 4096)
                {
                    cur = GetWindow(cur, GW_HWNDPREV);
                    if (cur == IntPtr.Zero || !IsWindowVisible(cur) || IsIconic(cur) || IsWindowCloaked(cur))
                        continue;

                    GetWindowThreadProcessId(cur, out uint pid);
                    if (pid == (uint)Environment.ProcessId)
                        continue;
                    if (_cachedTaskbarHwnds.Contains(cur) || IsTaskbarOrChild(cur))
                        continue;
                    if (!GetWindowRect(cur, out RECT r) || r.Right <= r.Left || r.Bottom <= r.Top)
                        continue;

                    if (r.Left < winRect.Right && r.Right > winRect.Left &&
                        r.Top < winRect.Bottom && r.Bottom > winRect.Top)
                    {
                        return true;
                    }
                }
            }
            catch
            {
                // Ignore transient inspection errors
            }
            return false;
        }

        public static bool IsFullscreenAppActive(IntPtr targetMonitorHandle)
        {
            if (targetMonitorHandle == IntPtr.Zero)
                return false;

            IntPtr fgHwnd = GetForegroundWindow();
            bool fgValidApp = false;
            if (fgHwnd != IntPtr.Zero && IsWindowVisible(fgHwnd) && !IsIconic(fgHwnd))
            {
                if (IsWindowCloaked(fgHwnd))
                    return false;

                GetWindowThreadProcessId(fgHwnd, out uint fgPid);
                if (fgPid == (uint)Environment.ProcessId || IsShellOverlayWindow(fgHwnd) || IsTaskbarOrChild(fgHwnd))
                    return false;

                string cls = GetWindowClassName(fgHwnd);
                string rootCls = GetWindowClassName(GetRootWindowSafe(fgHwnd));
                if (string.Equals(cls, "Progman", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(cls, "WorkerW", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(rootCls, "Progman", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(rootCls, "WorkerW", StringComparison.OrdinalIgnoreCase))
                {
                    return false;
                }
                fgValidApp = true;
            }

            IntPtr fgMon = fgHwnd != IntPtr.Zero ? MonitorFromWindow(fgHwnd, MONITOR_DEFAULTTONEAREST) : IntPtr.Zero;

            if (SHQueryUserNotificationState(out var state) == 0 &&
                (state == QUERY_USER_NOTIFICATION_STATE.QUNS_RUNNING_D3D_FULL_SCREEN ||
                 state == QUERY_USER_NOTIFICATION_STATE.QUNS_PRESENTATION_MODE))
            {
                if (fgHwnd == IntPtr.Zero || fgMon == IntPtr.Zero || fgMon == targetMonitorHandle)
                    return true;
            }

            if (!fgValidApp || fgMon != targetMonitorHandle)
                return false;

            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (GetMonitorInfo(fgMon, ref mi) && GetWindowRect(fgHwnd, out RECT fgRect))
            {
                return fgRect.Left <= mi.rcMonitor.Left + 1 &&
                       fgRect.Top <= mi.rcMonitor.Top + 1 &&
                       fgRect.Right >= mi.rcMonitor.Right - 1 &&
                       fgRect.Bottom >= mi.rcMonitor.Bottom - 1;
            }

            return false;
        }

        public static bool IsWindowsTaskbarDark()
        {
            try
            {
                using var key = Registry.CurrentUser.OpenSubKey(@"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize");
                object? val = key?.GetValue("SystemUsesLightTheme");
                if (val is int intVal) return intVal == 0;
            }
            catch { }
            return true;
        }

        private static bool TryComputeTaskbarAnchorPhysicalPosition(
            Window window,
            IntPtr taskbarHwnd,
            IntPtr targetMonitorHandle,
            TaskbarAlignment alignment,
            int leftOffsetPx,
            int rightOffsetPx,
            out int physLeft,
            out int physTop,
            out int physWidth,
            out int physHeight,
            out double tbScale,
            int siblingOffsetPhysPx = 0)
        {
            physLeft = 0;
            physTop = 0;
            physWidth = 0;
            physHeight = 0;
            tbScale = 1.0;

            if (taskbarHwnd == IntPtr.Zero || !GetWindowRect(taskbarHwnd, out RECT rect))
                return false;

            IntPtr mon = targetMonitorHandle != IntPtr.Zero
                ? targetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);
            uint dpi = GetMonitorEffectiveDpi(mon, taskbarHwnd);
            tbScale = dpi > 0 ? dpi / 96.0 : 1.0;

            double visualScaleX = tbScale;
            double visualScaleY = tbScale;
            var ps = PresentationSource.FromVisual(window);
            if (ps?.CompositionTarget != null)
            {
                var transform = ps.CompositionTarget.TransformToDevice;
                if (transform.M11 > 0.1 && double.IsFinite(transform.M11))
                    visualScaleX = transform.M11;
                if (transform.M22 > 0.1 && double.IsFinite(transform.M22))
                    visualScaleY = transform.M22;
            }

            double widgetHeightDip = !double.IsNaN(window.Height) && window.Height > 0
                ? window.Height
                : (!double.IsNaN(window.ActualHeight) && window.ActualHeight > 0 ? window.ActualHeight : 40.0);
            physHeight = Math.Max(1, (int)Math.Round(widgetHeightDip * tbScale));
            int centerHeight = Math.Abs(visualScaleY - tbScale) < 0.02
                ? physHeight
                : Math.Max(1, (int)Math.Round(widgetHeightDip * visualScaleY));

            int taskbarHeight = rect.Bottom - rect.Top;
            int innerTop = rect.Top + 1;
            int innerHeight = Math.Max(1, taskbarHeight - 1);
            physTop = innerTop + Math.Max(0, (innerHeight - centerHeight) / 2);

            double widgetWidthDip = !double.IsNaN(window.ActualWidth) && window.ActualWidth > 0
                ? window.ActualWidth
                : 0.0;
            if (widgetWidthDip <= 0)
            {
                window.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                widgetWidthDip = !double.IsNaN(window.DesiredSize.Width) && window.DesiredSize.Width > 0
                    ? window.DesiredSize.Width
                    : 140.0;
            }
            physWidth = Math.Max(1, (int)Math.Round(widgetWidthDip * visualScaleX));

            if (alignment == TaskbarAlignment.Right)
            {
                bool isPrimaryTb = string.Equals(GetWindowClassName(taskbarHwnd), "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase);
                IntPtr anchorHwnd = ResolveRightAnchorHwnd(taskbarHwnd, isPrimaryTb);
                if (anchorHwnd != IntPtr.Zero)
                    _cachedRightAnchorHwnds.Add(anchorHwnd);

                int fallbackWidthPhys = (int)Math.Round((isPrimaryTb ? 220.0 : 70.0) * tbScale);
                int anchorLeftPhys = rect.Right - fallbackWidthPhys;
                if (anchorHwnd != IntPtr.Zero &&
                    GetWindowRect(anchorHwnd, out RECT anchorRect) &&
                    anchorRect.Right > anchorRect.Left &&
                    anchorRect.Left > rect.Left + (int)Math.Round(64 * tbScale) &&
                    anchorRect.Right <= rect.Right + 8)
                {
                    anchorLeftPhys = anchorRect.Left;
                }

                int clampedRightPhys = (int)Math.Round(Math.Clamp(rightOffsetPx, 0, 7680) * tbScale);
                int minLeftPhys = rect.Left + (int)Math.Round(4.0 * tbScale);
                physLeft = Math.Max(minLeftPhys, anchorLeftPhys - clampedRightPhys - siblingOffsetPhysPx - physWidth);
            }
            else
            {
                int clampedLeftPhys = (int)Math.Round(Math.Clamp(leftOffsetPx, 0, 7680) * tbScale);
                physLeft = rect.Left + clampedLeftPhys + siblingOffsetPhysPx;
            }

            if (window is TaskbarWidgetWindow tw)
            {
                tw.TargetMonitorDpi = dpi;
                tw.AnchoredLeftDip = physLeft / tbScale;
                tw.AnchoredTopDip = physTop / tbScale;
                tw.AnchoredWidthDip = widgetWidthDip;
                tw.AnchoredHeightDip = widgetHeightDip;
                tw.AnchoredMonitorScale = tbScale;
                tw.HasAnchoredBounds = true;
            }

            return true;
        }

        public static void PrePositionForTaskbar(Window window, IntPtr taskbarHwnd, TaskbarAlignment alignment, int leftOffsetPx, int rightOffsetPx, int siblingOffsetPhysPx = 0)
        {
            if (taskbarHwnd == IntPtr.Zero)
                taskbarHwnd = FindWindow("Shell_TrayWnd", null);
            if (taskbarHwnd == IntPtr.Zero) return;

            IntPtr targetMon = window is TaskbarWidgetWindow tw && tw.TargetMonitorHandle != IntPtr.Zero
                ? tw.TargetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);

            if (TryComputeTaskbarAnchorPhysicalPosition(window, taskbarHwnd, targetMon, alignment, leftOffsetPx, rightOffsetPx, out int physLeft, out int physTop, out int physWidth, out int physHeight, out double _, siblingOffsetPhysPx))
            {
                uint sysDpi = GetDpiForSystem();
                double sysScale = sysDpi > 0 ? sysDpi / 96.0 : 1.0;
                window.Left = physLeft / sysScale;
                window.Top = physTop / sysScale;

                try
                {
                    var preHandle = new WindowInteropHelper(window).EnsureHandle();
                    if (preHandle != IntPtr.Zero)
                    {
                        SetWindowPos(preHandle, IntPtr.Zero, physLeft, physTop, physWidth, physHeight, SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                }
                catch
                {
                    // Fallback to Left/Top placement if handle pre-creation fails
                }
            }
        }

        public static void AnchorToTaskbar(Window window, IntPtr taskbarHwnd, TaskbarAlignment alignment, int leftOffsetPx, int rightOffsetPx, bool allowReshowFallback = true, int siblingOffsetPhysPx = 0)
        {
            if (taskbarHwnd == IntPtr.Zero)
                taskbarHwnd = ResolveTaskbarForWindow(window, IntPtr.Zero);
            if (taskbarHwnd == IntPtr.Zero) return;

            IntPtr targetMon = window is TaskbarWidgetWindow tw && tw.TargetMonitorHandle != IntPtr.Zero
                ? tw.TargetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);

            if (!TryComputeTaskbarAnchorPhysicalPosition(window, taskbarHwnd, targetMon, alignment, leftOffsetPx, rightOffsetPx, out int physLeft, out int physTop, out int physWidth, out int physHeight, out double _, siblingOffsetPhysPx))
                return;

            var handle = new WindowInteropHelper(window).Handle;
            if (handle != IntPtr.Zero)
            {
                bool hasRect = GetWindowRect(handle, out RECT curRect) && curRect.Right > curRect.Left && curRect.Bottom > curRect.Top;
                int curW = hasRect ? (curRect.Right - curRect.Left) : 0;
                int curH = hasRect ? (curRect.Bottom - curRect.Top) : 0;
                bool posChanged = !hasRect || Math.Abs(curRect.Left - physLeft) >= 1 || Math.Abs(curRect.Top - physTop) >= 1;
                bool heightChanged = !hasRect || Math.Abs(curH - physHeight) >= 1;
                bool widthChanged = !hasRect || Math.Abs(curW - physWidth) >= 2;

                if (posChanged || heightChanged || widthChanged)
                {
                    if (heightChanged || widthChanged)
                    {
                        int targetW = widthChanged ? physWidth : curW;
                        SetWindowPos(handle, IntPtr.Zero, physLeft, physTop, targetW, physHeight, SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                    else
                    {
                        SetWindowPos(handle, IntPtr.Zero, physLeft, physTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                }
            }

            EnsureWidgetAboveTaskbar(window, taskbarHwnd, allowReshowFallback);
        }

        public static void PositionPopupAboveSource(
            Window popup,
            Window? sourceWidget,
            IntPtr targetMonitorHandle,
            IntPtr targetTaskbarHwnd,
            TaskbarAlignment alignment,
            bool trayOnly)
        {
            if (!popup.IsVisible)
            {
                popup.Opacity = 0;
                popup.Left = -10000;
                popup.Top = -10000;
                popup.Show();
                popup.UpdateLayout();
                popup.Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
                {
                    if (!popup.IsVisible) return;
                    popup.UpdateLayout();
                    ApplyPopupPositionAboveSource(popup, sourceWidget, targetMonitorHandle, targetTaskbarHwnd, alignment, trayOnly);
                    popup.Opacity = 1;
                    popup.Activate();
                });
                return;
            }

            popup.UpdateLayout();
            ApplyPopupPositionAboveSource(popup, sourceWidget, targetMonitorHandle, targetTaskbarHwnd, alignment, trayOnly);
            popup.Opacity = 1;
            popup.Activate();
        }

        public static void ApplyPopupPositionAboveSource(
            Window popup,
            Window? sourceWidget,
            IntPtr targetMonitorHandle,
            IntPtr targetTaskbarHwnd,
            TaskbarAlignment alignment,
            bool trayOnly)
        {
            IntPtr mon = targetMonitorHandle;
            if (mon == IntPtr.Zero && sourceWidget != null)
            {
                var srcHandle = new WindowInteropHelper(sourceWidget).Handle;
                if (srcHandle != IntPtr.Zero)
                    mon = MonitorFromWindow(srcHandle, MONITOR_DEFAULTTONEAREST);
            }

            IntPtr tbHwnd = targetTaskbarHwnd;
            if (tbHwnd == IntPtr.Zero)
                tbHwnd = FindWindow("Shell_TrayWnd", null);
            if (mon == IntPtr.Zero && tbHwnd != IntPtr.Zero)
                mon = MonitorFromWindow(tbHwnd, MONITOR_DEFAULTTONEAREST);

            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (mon == IntPtr.Zero || !GetMonitorInfo(mon, ref mi))
            {
                var area = SystemParameters.WorkArea;
                double w = popup.ActualWidth > 0 ? popup.ActualWidth : (!double.IsNaN(popup.Width) && popup.Width > 0 ? popup.Width : 492);
                double h = popup.ActualHeight > 0 ? popup.ActualHeight : (!double.IsNaN(popup.Height) && popup.Height > 0 ? popup.Height : 420);
                popup.Left = Math.Max(6, area.Right - w - 6);
                popup.Top = Math.Max(6, area.Bottom - h - 4);
                return;
            }

            var popHandle = new WindowInteropHelper(popup).Handle;
            if (popHandle == IntPtr.Zero)
                return;

            for (int pass = 0; pass < 2; pass++)
            {
                uint tbDpi = GetMonitorEffectiveDpi(mon, tbHwnd);
                double tbScale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;

                var popSource = PresentationSource.FromVisual(popup);
                double rawScaleX = popSource?.CompositionTarget?.TransformToDevice.M11 ?? tbScale;
                double rawScaleY = popSource?.CompositionTarget?.TransformToDevice.M22 ?? tbScale;
                double scaleX = double.IsFinite(rawScaleX) && rawScaleX > 0.1 ? rawScaleX : tbScale;
                double scaleY = double.IsFinite(rawScaleY) && rawScaleY > 0.1 ? rawScaleY : tbScale;

                int popW = 0;
                int popH = 0;
                if (GetWindowRect(popHandle, out RECT popRect) && popRect.Right > popRect.Left && popRect.Bottom > popRect.Top)
                {
                    popW = popRect.Right - popRect.Left;
                    popH = popRect.Bottom - popRect.Top;
                }
                if (popW <= 0)
                {
                    double dipW = popup.ActualWidth > 0 ? popup.ActualWidth : (!double.IsNaN(popup.Width) ? popup.Width : 480);
                    popW = (int)Math.Round(dipW * scaleX);
                }
                if (popH <= 0)
                {
                    double dipH = popup.ActualHeight > 0 ? popup.ActualHeight : (!double.IsNaN(popup.Height) ? popup.Height : 420);
                    popH = (int)Math.Round(dipH * scaleY);
                }

                int marginX = (int)Math.Round(6 * scaleX);
                int marginY = (int)Math.Round(4 * scaleY);

                int desiredPhysLeft;
                if (trayOnly || sourceWidget == null)
                {
                    desiredPhysLeft = mi.rcWork.Right - popW - marginX;
                }
                else if (alignment == TaskbarAlignment.Right)
                {
                    desiredPhysLeft = mi.rcWork.Right - popW - marginX;
                }
                else
                {
                    // Always open flush to the far left of the target monitor regardless of which widget was clicked
                    desiredPhysLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
                }

                int minLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
                int maxLeft = Math.Max(minLeft, mi.rcWork.Right - popW - marginX);
                int finalLeft = Math.Clamp(desiredPhysLeft, minLeft, maxLeft);

                int minTop = mi.rcWork.Top + marginY;
                int finalTop = Math.Max(minTop, mi.rcWork.Bottom - popH - marginY);

                SetWindowPos(popHandle, IntPtr.Zero, finalLeft, finalTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);

                if (pass == 0)
                {
                    popup.UpdateLayout();
                    var nextSource = PresentationSource.FromVisual(popup);
                    double nextScaleX = nextSource?.CompositionTarget?.TransformToDevice.M11 ?? scaleX;
                    double nextScaleY = nextSource?.CompositionTarget?.TransformToDevice.M22 ?? scaleY;
                    if (Math.Abs(nextScaleX - scaleX) < 0.01 && Math.Abs(nextScaleY - scaleY) < 0.01)
                        break;
                }
            }
        }

        public static void RepositionPopupTopAboveTaskbar(Window popup, IntPtr targetMonitorHandle, IntPtr targetTaskbarHwnd)
        {
            var popHandle = new WindowInteropHelper(popup).Handle;
            if (popHandle == IntPtr.Zero) return;

            IntPtr mon = targetMonitorHandle;
            if (mon == IntPtr.Zero)
                mon = MonitorFromWindow(popHandle, MONITOR_DEFAULTTONEAREST);

            IntPtr tbHwnd = targetTaskbarHwnd != IntPtr.Zero ? targetTaskbarHwnd : FindWindow("Shell_TrayWnd", null);
            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (mon == IntPtr.Zero || !GetMonitorInfo(mon, ref mi))
                return;

            if (!GetWindowRect(popHandle, out RECT popRect) || popRect.Right <= popRect.Left || popRect.Bottom <= popRect.Top)
                return;

            uint tbDpi = GetMonitorEffectiveDpi(mon, tbHwnd);
            double tbScale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;
            var popSource = PresentationSource.FromVisual(popup);
            double scaleX = popSource?.CompositionTarget?.TransformToDevice.M11 ?? tbScale;
            double scaleY = popSource?.CompositionTarget?.TransformToDevice.M22 ?? tbScale;
            if (!double.IsFinite(scaleX) || scaleX <= 0.1) scaleX = tbScale;
            if (!double.IsFinite(scaleY) || scaleY <= 0.1) scaleY = tbScale;

            int popW = popRect.Right - popRect.Left;
            int popH = popRect.Bottom - popRect.Top;
            int marginX = (int)Math.Round(6 * scaleX);
            int marginY = (int)Math.Round(4 * scaleY);

            int minLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
            int maxLeft = Math.Max(minLeft, mi.rcWork.Right - popW - marginX);
            int finalLeft = Math.Clamp(popRect.Left, minLeft, maxLeft);
            int minTop = mi.rcWork.Top + marginY;
            int finalTop = Math.Max(minTop, mi.rcWork.Bottom - popH - marginY);

            if (finalLeft != popRect.Left || finalTop != popRect.Top)
            {
                SetWindowPos(popHandle, IntPtr.Zero, finalLeft, finalTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
            }
        }

        public static void SetAutoStart(bool enable)
        {
            const string runKeyPath = @"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
            using var key = Registry.CurrentUser.OpenSubKey(runKeyPath, true);
            if (key == null) return;
            if (key.GetValue("LibreTaskbar") != null)
                key.DeleteValue("LibreTaskbar", false);
            if (enable)
            {
                string? exePath = Environment.ProcessPath;
                if (!string.IsNullOrEmpty(exePath))
                {
                    string desired = $"\\"{exePath}\\"";
                    string? current = key.GetValue("LibreBar11") as string;
                    if (!string.Equals(current, desired, StringComparison.OrdinalIgnoreCase))
                        key.SetValue("LibreBar11", desired);
                }
            }
            else
            {
                if (key.GetValue("LibreBar11") != null)
                    key.DeleteValue("LibreBar11", false);
            }
        }

        public static void OpenWindowsTaskbarSettings()
        {
            try
            {
                Process.Start(new ProcessStartInfo("ms-settings:taskbar") { UseShellExecute = true });
            }
            catch
            {
                // Ignore if Windows URI handler is restricted
            }
        }
    }
}
`;

  const widgetXaml = `<Window x:Class="LibreBar11.Views.TaskbarWidgetWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        SizeToContent="Width" MinWidth="68" Height="40"
        WindowStartupLocation="Manual"
        Left="-10000"
        Top="-10000"
        Opacity="0"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        Topmost="True"
        ShowInTaskbar="False"
        ShowActivated="False"
        Focusable="False"
        ResizeMode="NoResize"
        UseLayoutRounding="True"
        SnapsToDevicePixels="False"
        TextOptions.TextFormattingMode="Display"
        MouseLeftButtonUp="OnWidgetClick">
    <Window.ContextMenu>
        <ContextMenu>
            <MenuItem x:Name="MenuOpenData" Header="Otevřít LibreBar11" Click="OnMenuOpenData"/>
            <MenuItem x:Name="MenuAckAlarm" Header="Odložit alarm" Click="OnMenuAckAlarm"/>
            <MenuItem x:Name="MenuSettings" Header="Nastavení" Click="OnMenuOpenSettings"/>
            <Separator/>
            <MenuItem x:Name="MenuRefresh" Header="Obnovit ihned" Click="OnMenuRefresh"/>
            <MenuItem x:Name="MenuExit" Header="Ukončit" Click="OnMenuExit"/>
        </ContextMenu>
    </Window.ContextMenu>
    <Border x:Name="PillBorder"
            CornerRadius="8"
            BorderThickness="1"
            Margin="1"
            Padding="10,0"
            VerticalAlignment="Stretch"
            Cursor="Hand"
            Background="#1C2128"
            BorderBrush="#3F495A">
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center" HorizontalAlignment="Center">
            <Ellipse x:Name="StatusDot" Width="8" Height="8" Fill="#10B981" VerticalAlignment="Center" Margin="0,0,7,0"/>
            <TextBlock x:Name="ProfileNameText" Text="" FontSize="10.5" FontWeight="SemiBold" LineHeight="13" LineStackingStrategy="BlockLineHeight" Foreground="#94A3B8" VerticalAlignment="Center" Margin="0,0,5,0" Visibility="Collapsed" MaxWidth="76" TextTrimming="CharacterEllipsis"/>
            <TextBlock x:Name="ValueText" Text="--.-" FontSize="15" FontWeight="Bold" LineHeight="18" LineStackingStrategy="BlockLineHeight" Padding="0" Foreground="#F8FAFC" VerticalAlignment="Center"/>
            <Grid x:Name="UnitDeltaSlot" VerticalAlignment="Center" Margin="4,0,0,0">
                <Grid.RowDefinitions>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>
                <TextBlock x:Name="DeltaText" Grid.Row="0" Text="+0,2" FontSize="10" LineHeight="10.5" LineStackingStrategy="BlockLineHeight" Padding="0" Foreground="#94A3B8" HorizontalAlignment="Left" VerticalAlignment="Top" Visibility="Collapsed"/>
                <TextBlock x:Name="UnitText" Grid.Row="1" Text="mmol/l" FontSize="10" LineHeight="12" LineStackingStrategy="BlockLineHeight" Padding="0" Foreground="#94A3B8" HorizontalAlignment="Left" VerticalAlignment="Center" Margin="0,1.5,0,0"/>
            </Grid>
            <TextBlock x:Name="TrendText" Text="→" FontSize="15" FontWeight="Bold" LineHeight="18" LineStackingStrategy="BlockLineHeight" Foreground="#10B981" VerticalAlignment="Center" Margin="5,-0.5,0,0"/>
            <TextBlock x:Name="AgeText" Text="0 m" FontSize="10" LineHeight="12" LineStackingStrategy="BlockLineHeight" Foreground="#94A3B8" VerticalAlignment="Center" Margin="5,1,0,0"/>
        </StackPanel>
    </Border>
</Window>
`;

  const widgetCs = `using System;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;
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
            if (IsVisible && !_dpiReanchorPending)
            {
                _dpiReanchorPending = true;
                Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
                {
                    _dpiReanchorPending = false;
                    if (IsVisible)
                    {
                        UpdateLayout();
                        ReanchorRequested?.Invoke(this);
                    }
                });
            }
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

        private static Brush ResolveCachedStatusBrush(Color c)
        {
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
            bool darkTheme,
            bool isStale,
            bool alarmFlashInvert,
            bool hasUnackAlarm,
            bool showAlarmBorder,
            bool isPredictiveAlarm = false,
            string profileName = "",
            bool showProfileName = false)
        {
            RefreshTranslations();

            bool compact = widgetSize == WidgetSizeMode.Compact;
            double targetHeight = compact ? 34 : 40;
            if (Math.Abs(Height - targetHeight) >= 0.5)
                Height = targetHeight;

            double borderPx = borderWidth == WidgetBorderWidthMode.Standard ? 1.5 : 1.0;
            if (Math.Abs(PillBorder.BorderThickness.Left - borderPx) >= 0.05)
                PillBorder.BorderThickness = new Thickness(borderPx);

            PillBorder.CornerRadius = new CornerRadius(compact ? 7 : 8);
            PillBorder.Padding = compact ? new Thickness(8, 0, 8, 0) : new Thickness(10, 0, 10, 0);
            StatusDot.Width = compact ? 6.5 : 8;
            StatusDot.Height = compact ? 6.5 : 8;
            StatusDot.Margin = new Thickness(0, 0, compact ? 4 : 6, 0);
            bool displayProfileName = showProfileName && !string.IsNullOrWhiteSpace(profileName);
            ProfileNameText.Text = displayProfileName ? profileName.Trim() : string.Empty;
            ProfileNameText.FontSize = compact ? 9.5 : 10.5;
            ProfileNameText.LineHeight = compact ? 11.5 : 13;
            ProfileNameText.Visibility = displayProfileName ? Visibility.Visible : Visibility.Collapsed;
            ProfileNameText.Margin = new Thickness(0, 0, compact ? 4 : 5, 0);
            ValueText.FontSize = compact ? 13.5 : 15;
            ValueText.LineHeight = compact ? 16 : 18;
            TrendText.FontSize = compact ? 13.5 : 15;
            TrendText.LineHeight = compact ? 16 : 18;
            TrendText.Margin = new Thickness(compact ? 3.5 : 5, -0.5, 0, 0);
            AgeText.FontSize = compact ? 9.5 : 10;
            AgeText.LineHeight = compact ? 11 : 12;
            AgeText.Margin = compact ? new Thickness(4, 0.5, 0, 0) : new Thickness(5, 1, 0, 0);

            bool showDeltaEffective = showDelta && !isStale && !string.IsNullOrEmpty(deltaStr);
            double smallFontSize = compact ? 9.5 : 10;

            ValueText.Text = valueStr;
            UnitText.Text = unitStr;
            DeltaText.Text = deltaStr;

            if (showUnit && showDeltaEffective)
            {
                // Case A: 2-row stack (top = delta, bottom = unit) with zero added pill height
                UnitDeltaSlot.Visibility = Visibility.Visible;
                UnitDeltaSlot.Margin = compact ? new Thickness(3, 0, 0, 0) : new Thickness(4, 0, 0, 0);
                DeltaText.Visibility = Visibility.Visible;
                DeltaText.FontSize = smallFontSize;
                DeltaText.LineHeight = compact ? 10 : 10.5;
                DeltaText.VerticalAlignment = VerticalAlignment.Top;
                DeltaText.Margin = new Thickness(0);

                UnitText.Visibility = Visibility.Visible;
                UnitText.FontSize = smallFontSize;
                UnitText.LineHeight = compact ? 10 : 10.5;
                UnitText.VerticalAlignment = VerticalAlignment.Bottom;
                UnitText.Margin = new Thickness(0, 0.5, 0, 0);
            }
            else if (showDeltaEffective)
            {
                // Case B: delta centered vertically in the unit slot
                UnitDeltaSlot.Visibility = Visibility.Visible;
                UnitDeltaSlot.Margin = compact ? new Thickness(3, 0, 0, 0) : new Thickness(4, 0, 0, 0);
                DeltaText.Visibility = Visibility.Visible;
                DeltaText.FontSize = smallFontSize;
                DeltaText.LineHeight = compact ? 11 : 12;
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
                UnitText.FontSize = smallFontSize;
                UnitText.LineHeight = compact ? 11 : 12;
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

            Brush statusBrush = ResolveCachedStatusBrush(statusColor);

            if (alarmFlashInvert)
            {
                PillBorder.Background = statusBrush;
                PillBorder.BorderBrush = WhiteBrush;
                StatusDot.Fill = InvertDarkText;
                ProfileNameText.Foreground = InvertDarkText;
                ValueText.Foreground = InvertDarkText;
                DeltaText.Foreground = InvertMutedText;
                UnitText.Foreground = InvertMutedText;
                TrendText.Foreground = InvertDarkText;
                AgeText.Foreground = InvertMutedText;
                return;
            }

            if (isStale)
            {
                Brush staleGray = darkTheme ? StaleDarkGray : StaleLightGray;
                PillBorder.Background = darkTheme ? DarkPillBg : LightPillBg;
                PillBorder.BorderBrush = darkTheme ? DarkPillBorder : LightPillBorder;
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
                PillBorder.Background = PredictivePillBg;
                PillBorder.BorderBrush = PredictivePillBorder;
                StatusDot.Fill = PredictiveValueFg;
                ProfileNameText.Foreground = PredictiveValueFg;
                ValueText.Foreground = PredictiveValueFg;
                DeltaText.Foreground = PredictiveMutedFg;
                UnitText.Foreground = PredictiveMutedFg;
                TrendText.Foreground = PredictiveValueFg;
                AgeText.Foreground = PredictiveMutedFg;
                return;
            }

            StatusDot.Fill = statusBrush;
            TrendText.Foreground = statusBrush;

            if (darkTheme)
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
`;

  const alarmMenuXaml = `<Window x:Class="LibreBar11.Views.AlarmMenuWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Width="368" SizeToContent="Height"
        WindowStartupLocation="Manual"
        Left="-10000"
        Top="-10000"
        Opacity="0"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        Topmost="True"
        ShowInTaskbar="False">
    <Window.Resources>
        <SolidColorBrush x:Key="MenuWindowBgBrush" Color="#181C24"/>
        <SolidColorBrush x:Key="MenuWindowBorderBrush" Color="#33FFFFFF"/>
        <SolidColorBrush x:Key="MenuItemBgBrush" Color="#252B36"/>
        <SolidColorBrush x:Key="MenuItemHoverBrush" Color="#303846"/>
        <SolidColorBrush x:Key="MenuItemBorderBrush" Color="#363E4D"/>
        <SolidColorBrush x:Key="MenuPrimaryTextBrush" Color="#F1F5F9"/>
        <SolidColorBrush x:Key="MenuSecondaryTextBrush" Color="#94A3B8"/>

        <Style x:Key="MenuBtn" TargetType="Button">
            <Setter Property="Background" Value="{DynamicResource MenuItemBgBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource MenuPrimaryTextBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource MenuItemBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="12,9"/>
            <Setter Property="HorizontalContentAlignment" Value="Stretch"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                CornerRadius="7"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="{DynamicResource MenuItemHoverBrush}"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.86"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <Grid>
        <Border IsHitTestVisible="False" Margin="10,11,10,9" CornerRadius="14" Background="#06000000"/>
        <Border IsHitTestVisible="False" Margin="11,12,11,10" CornerRadius="13" Background="#09000000"/>
        <Border IsHitTestVisible="False" Margin="12,13,12,11" CornerRadius="12" Background="#0D000000"/>
        <Border IsHitTestVisible="False" Margin="13,14,13,12" CornerRadius="11" Background="#14000000"/>
        <Border Background="{DynamicResource MenuWindowBgBrush}"
                BorderBrush="{DynamicResource MenuWindowBorderBrush}"
                BorderThickness="1"
                CornerRadius="10"
                Margin="14"
                Padding="12">
            <StackPanel>
                <TextBlock x:Name="HeaderText" Text="Alarm glykémie" FontSize="12.5" FontWeight="SemiBold" Foreground="#F59E0B" Margin="2,0,2,8" TextWrapping="Wrap"/>
                <TextBlock x:Name="ProfileNameText" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource MenuPrimaryTextBrush}" Margin="2,-4,2,8" TextWrapping="Wrap" Visibility="Collapsed"/>

                <Button Click="OnAckUntilNormalClick" Style="{StaticResource MenuBtn}" Margin="0,0,0,6">
                    <StackPanel>
                        <TextBlock x:Name="AckTitleText" Text="Odložit do dalšího překročení prahu alarmu" FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource MenuPrimaryTextBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="AckSubText" Text="Alarm znovu upozorní až po návratu mezi nastavené prahy alarmu a opětovném překročení prahu alarmu" FontSize="10.5" Foreground="{DynamicResource MenuSecondaryTextBrush}" Margin="0,2,0,0" TextWrapping="Wrap"/>
                    </StackPanel>
                </Button>

                <Button Click="OnSnoozeMinutesClick" Style="{StaticResource MenuBtn}" Margin="0,0,0,6">
                    <StackPanel>
                        <TextBlock x:Name="SnoozeMinutesTitle" Text="Odložit alarm na 15 min" FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource MenuPrimaryTextBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="SnoozeMinutesSub" Text="Znovu upozorní, pokud hodnota zůstane za prahem alarmu" FontSize="10.5" Foreground="{DynamicResource MenuSecondaryTextBrush}" Margin="0,2,0,0" TextWrapping="Wrap"/>
                    </StackPanel>
                </Button>

                <Button Click="OnOpenDashboardClick" Style="{StaticResource MenuBtn}">
                    <TextBlock x:Name="OpenAppTitleText" Text="Otevřít LibreBar11" FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource MenuPrimaryTextBrush}" TextWrapping="Wrap"/>
                </Button>
            </StackPanel>
        </Border>
    </Grid>
</Window>
`;

  const alarmMenuCs = `using System;
using System.Windows;
using System.Windows.Media;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class AlarmMenuWindow : Window
    {
        public event Action? AckUntilNormalRequested;
        public event Action? SnoozeMinutesRequested;
        public event Action? OpenDashboardRequested;
        public event Action? ClosedOrHidden;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;
        private bool? _lastThemeIsDark;

        public AlarmMenuWindow()
        {
            InitializeComponent();
            Deactivated += (_, _) =>
            {
                LastDeactivatedUtc = DateTime.UtcNow;
                Hide();
                ClosedOrHidden?.Invoke();
            };
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        public void ApplyTheme(bool isDark)
        {
            if (_lastThemeIsDark == isDark) return;
            _lastThemeIsDark = isDark;

            if (isDark)
            {
                Resources["MenuWindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["MenuWindowBorderBrush"] = Freeze(Color.FromArgb(51, 255, 255, 255));
                Resources["MenuItemBgBrush"] = Freeze(Color.FromRgb(37, 43, 54));
                Resources["MenuItemHoverBrush"] = Freeze(Color.FromRgb(48, 56, 70));
                Resources["MenuItemBorderBrush"] = Freeze(Color.FromRgb(54, 62, 77));
                Resources["MenuPrimaryTextBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["MenuSecondaryTextBrush"] = Freeze(Color.FromRgb(148, 163, 184));
            }
            else
            {
                Resources["MenuWindowBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["MenuWindowBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["MenuItemBgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["MenuItemHoverBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["MenuItemBorderBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["MenuPrimaryTextBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["MenuSecondaryTextBrush"] = Freeze(Color.FromRgb(100, 116, 139));
            }
        }

        public void Configure(string title, Color accentColor, int snoozeMinutes, bool isDark, string? personName = null)
        {
            ApplyTheme(isDark);
            HeaderText.Text = title;
            HeaderText.Foreground = Freeze(accentColor);
            if (!string.IsNullOrWhiteSpace(personName))
            {
                ProfileNameText.Text = L.F("AlarmPersonLabel", personName);
                ProfileNameText.Visibility = Visibility.Visible;
            }
            else
            {
                ProfileNameText.Text = string.Empty;
                ProfileNameText.Visibility = Visibility.Collapsed;
            }
            AckTitleText.Text = L.T("MenuSnoozeAlarm");
            AckSubText.Text = L.T("AlarmSnoozeUntilNormalSub");
            SnoozeMinutesTitle.Text = L.F("AlarmSnoozeMinutesTitle", snoozeMinutes);
            SnoozeMinutesSub.Text = L.T("AlarmSnoozeMinutesSub");
            OpenAppTitleText.Text = L.T("MenuOpenApp");
        }

        private void OnAckUntilNormalClick(object sender, RoutedEventArgs e)
        {
            Hide();
            AckUntilNormalRequested?.Invoke();
            ClosedOrHidden?.Invoke();
        }

        private void OnSnoozeMinutesClick(object sender, RoutedEventArgs e)
        {
            Hide();
            SnoozeMinutesRequested?.Invoke();
            ClosedOrHidden?.Invoke();
        }

        private void OnOpenDashboardClick(object sender, RoutedEventArgs e)
        {
            Hide();
            OpenDashboardRequested?.Invoke();
        }
    }
}
`;

  const disclaimerDialogXaml = `<Window x:Class="LibreBar11.Views.DisclaimerDialogWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="LibreBar11"
        Width="500"
        SizeToContent="Height"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        WindowStartupLocation="CenterScreen"
        Topmost="True"
        ShowInTaskbar="True"
        Foreground="{DynamicResource TextPrimaryBrush}">
    <Window.Resources>
        <SolidColorBrush x:Key="WindowBgBrush" Color="#181C24"/>
        <SolidColorBrush x:Key="WindowBorderBrush" Color="#30FFFFFF"/>
        <SolidColorBrush x:Key="CardBgBrush" Color="#1E232D"/>
        <SolidColorBrush x:Key="BorderSubtleBrush" Color="#2D3442"/>
        <SolidColorBrush x:Key="TextPrimaryBrush" Color="#F8FAFC"/>
        <SolidColorBrush x:Key="TextSecondaryBrush" Color="#CBD5E1"/>

        <Style x:Key="DisclaimerPrimaryButton" TargetType="Button">
            <Setter Property="Background" Value="#2D5F8B"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="BorderBrush" Value="#4782B5"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="18,10"/>
            <Setter Property="FontSize" Value="13"/>
            <Setter Property="FontWeight" Value="SemiBold"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                CornerRadius="7"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#3770A3"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#244E73"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.6"/>
                                <Setter Property="Cursor" Value="Arrow"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <Grid>
        <Border IsHitTestVisible="False" Margin="11,12,11,10" CornerRadius="17" Background="#06000000"/>
        <Border IsHitTestVisible="False" Margin="12,13,12,11" CornerRadius="16" Background="#0A000000"/>
        <Border IsHitTestVisible="False" Margin="13,14,13,12" CornerRadius="15" Background="#0E000000"/>
        <Border IsHitTestVisible="False" Margin="14,15,14,13" CornerRadius="14" Background="#14000000"/>
        <Border IsHitTestVisible="False" Margin="15,16,15,14" CornerRadius="13" Background="#1A000000"/>
        <Border Background="{DynamicResource WindowBgBrush}"
                BorderBrush="{DynamicResource WindowBorderBrush}"
                BorderThickness="1"
                CornerRadius="12"
                Margin="16">
            <StackPanel Margin="22,20,22,20">
                <Grid Margin="0,0,0,14">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="Auto"/>
                        <ColumnDefinition Width="*"/>
                    </Grid.ColumnDefinitions>
                    <Image Grid.Column="0"
                           Source="pack://application:,,,/app.ico"
                           Width="28" Height="28"
                           RenderOptions.BitmapScalingMode="HighQuality"
                           VerticalAlignment="Center"
                           Margin="0,0,12,0"/>
                    <TextBlock x:Name="TitleText"
                               Grid.Column="1"
                               Text="Důležité upozornění před prvním použitím"
                               FontSize="15"
                               FontWeight="Bold"
                               Foreground="{DynamicResource TextPrimaryBrush}"
                               TextWrapping="Wrap"
                               VerticalAlignment="Center"/>
                </Grid>

                <Border Background="{DynamicResource CardBgBrush}"
                        BorderBrush="{DynamicResource BorderSubtleBrush}"
                        BorderThickness="1"
                        CornerRadius="8"
                        Padding="16,14"
                        Margin="0,0,0,16">
                    <TextBlock x:Name="BodyText"
                               Text=""
                               FontSize="12.5"
                               Foreground="{DynamicResource TextSecondaryBrush}"
                               TextWrapping="Wrap"
                               LineHeight="20"/>
                </Border>

                <Button x:Name="AcceptButton"
                        Content="Rozumím a souhlasím"
                        Click="OnAcceptClick"
                        Style="{StaticResource DisclaimerPrimaryButton}"
                        HorizontalAlignment="Stretch"/>
            </StackPanel>
        </Border>
    </Grid>
</Window>
`;

  const disclaimerDialogCs = `using System;
using System.ComponentModel;
using System.IO;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class DisclaimerDialogWindow : Window
    {
        private readonly DispatcherTimer _countdownTimer;
        private int _countdownSeconds = 5;
        private bool _showingStartupInfo = true;
        private bool _accepted;

        public DisclaimerDialogWindow(bool isDark)
        {
            InitializeComponent();
            TryLoadWindowIcon();
            ApplyTheme(isDark);

            _countdownTimer = new DispatcherTimer
            {
                Interval = TimeSpan.FromSeconds(1)
            };
            _countdownTimer.Tick += OnCountdownTick;

            ShowStartupInfoStep();

            PreviewKeyDown += OnWindowPreviewKeyDown;
            Loaded += (_, _) => AcceptButton.Focus();
        }

        private void ShowStartupInfoStep()
        {
            _showingStartupInfo = true;
            _countdownTimer.Stop();
            Title = L.T("StartupInfoTitle");
            TitleText.Text = L.T("StartupInfoTitle");
            BodyText.Text = L.T("StartupInfoBody");
            AcceptButton.Content = L.T("StartupInfoContinueBtn");
            AcceptButton.IsEnabled = true;
        }

        private void ShowDisclaimerStep()
        {
            _showingStartupInfo = false;
            _countdownSeconds = 5;
            Title = L.T("DisclaimerModalTitle");
            TitleText.Text = L.T("DisclaimerModalTitle");
            BodyText.Text = L.T("DisclaimerModalBody");
            AcceptButton.IsEnabled = false;
            AcceptButton.Content = L.F("DisclaimerModalCountdownButton", _countdownSeconds);
            _countdownTimer.Start();
        }

        private void OnCountdownTick(object? sender, EventArgs e)
        {
            _countdownSeconds--;
            if (_countdownSeconds <= 0)
            {
                _countdownTimer.Stop();
                AcceptButton.Content = L.T("DisclaimerModalButton");
                AcceptButton.IsEnabled = true;
                AcceptButton.Focus();
            }
            else
            {
                AcceptButton.Content = L.F("DisclaimerModalCountdownButton", _countdownSeconds);
            }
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
                // Fallback to sidecar icon
            }

            try
            {
                string icoPath = Path.Combine(AppContext.BaseDirectory, "app.ico");
                if (File.Exists(icoPath))
                {
                    Icon = BitmapFrame.Create(new Uri(icoPath, UriKind.Absolute));
                }
            }
            catch
            {
                // Optional icon fallback
            }
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        private void ApplyTheme(bool isDark)
        {
            if (isDark)
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["WindowBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(45, 52, 66));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(203, 213, 225));
            }
            else
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["WindowBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(51, 65, 85));
            }
        }

        private void OnWindowPreviewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Escape || (e.Key == Key.System && e.SystemKey == Key.F4))
            {
                e.Handled = true;
            }
        }

        protected override void OnClosing(CancelEventArgs e)
        {
            if (!_accepted)
            {
                e.Cancel = true;
                return;
            }
            _countdownTimer.Stop();
            base.OnClosing(e);
        }

        private void OnAcceptClick(object sender, RoutedEventArgs e)
        {
            if (_showingStartupInfo)
            {
                ShowDisclaimerStep();
                return;
            }
            if (!AcceptButton.IsEnabled)
                return;

            _countdownTimer.Stop();
            _accepted = true;
            DialogResult = true;
            Close();
        }
    }
}
`;

  const startupSplashXaml = `<Window x:Class="LibreBar11.Views.StartupSplashWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="LibreBar11"
        SizeToContent="WidthAndHeight"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        WindowStartupLocation="CenterScreen"
        Topmost="True"
        ShowInTaskbar="False"
        ShowActivated="False"
        IsHitTestVisible="False">
    <Window.Resources>
        <SolidColorBrush x:Key="SplashBgBrush" Color="#181C24"/>
        <SolidColorBrush x:Key="SplashBorderBrush" Color="#30FFFFFF"/>
        <SolidColorBrush x:Key="SplashTextBrush" Color="#F8FAFC"/>
        <SolidColorBrush x:Key="SplashSubBrush" Color="#94A3B8"/>
    </Window.Resources>

    <Grid>
        <Border IsHitTestVisible="False" Margin="9,10,9,8" CornerRadius="15" Background="#08000000"/>
        <Border IsHitTestVisible="False" Margin="10,11,10,9" CornerRadius="14" Background="#0E000000"/>
        <Border IsHitTestVisible="False" Margin="11,12,11,10" CornerRadius="13" Background="#16000000"/>
        <Border Background="{DynamicResource SplashBgBrush}"
                BorderBrush="{DynamicResource SplashBorderBrush}"
                BorderThickness="1"
                CornerRadius="11"
                Margin="12"
                Padding="16,11">
            <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                <Image Source="pack://application:,,,/app.ico"
                       Width="22" Height="22"
                       RenderOptions.BitmapScalingMode="HighQuality"
                       VerticalAlignment="Center"
                       Margin="0,0,10,0"/>
                <StackPanel VerticalAlignment="Center">
                    <TextBlock Text="LibreBar11"
                               FontSize="12"
                               FontWeight="SemiBold"
                               Foreground="{DynamicResource SplashTextBrush}"/>
                    <StackPanel Orientation="Horizontal" Margin="0,2,0,0" VerticalAlignment="Center">
                        <Ellipse Width="6" Height="6" Fill="#2D5F8B" Margin="0,0,6,0" VerticalAlignment="Center"/>
                        <TextBlock x:Name="StatusText"
                                   Text="Spouštím aplikaci"
                                   FontSize="11.5"
                                   Foreground="{DynamicResource SplashSubBrush}"/>
                    </StackPanel>
                </StackPanel>
            </StackPanel>
        </Border>
    </Grid>
</Window>
`;

  const startupSplashCs = `using System;
using System.Windows;
using System.Windows.Media;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class StartupSplashWindow : Window
    {
        public StartupSplashWindow(bool isDark)
        {
            InitializeComponent();
            ApplyTheme(isDark);
            StatusText.Text = L.T("StartupSplashText");
            SourceInitialized += (_, _) => Win32TaskbarHelper.ConfigureTaskbarOverlayStyles(this);
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        private void ApplyTheme(bool isDark)
        {
            if (isDark)
            {
                Resources["SplashBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["SplashBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["SplashTextBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["SplashSubBrush"] = Freeze(Color.FromRgb(148, 163, 184));
            }
            else
            {
                Resources["SplashBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["SplashBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["SplashTextBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["SplashSubBrush"] = Freeze(Color.FromRgb(100, 116, 139));
            }
        }
    }
}
`;

  const flyoutXaml = `<Window x:Class="LibreBar11.Views.FlyoutWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:sys="clr-namespace:System;assembly=mscorlib"
        Title="LibreBar11"
        Width="632" Height="648"
        WindowStartupLocation="Manual"
        Left="-10000"
        Top="-10000"
        Opacity="0"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        Topmost="False"
        ShowInTaskbar="False"
        PreviewKeyDown="OnWindowPreviewKeyDown"
        Foreground="{DynamicResource TextPrimaryBrush}">
    <Window.Resources>
        <!-- Dynamic Typographic Scale (Minimalist / Larger / Largest) -->
        <sys:Double x:Key="FsChartAxis">9.5</sys:Double>
        <sys:Double x:Key="FsCaption">10.5</sys:Double>
        <sys:Double x:Key="FsLabel">11</sys:Double>
        <sys:Double x:Key="FsBody">11.5</sys:Double>
        <sys:Double x:Key="FsControl">12</sys:Double>
        <sys:Double x:Key="FsInput">12.5</sys:Double>
        <sys:Double x:Key="FsSection">13.5</sys:Double>
        <sys:Double x:Key="FsHeaderBrand">14</sys:Double>
        <sys:Double x:Key="FsModalTitle">14.5</sys:Double>
        <sys:Double x:Key="FsWizStepTitle">16</sys:Double>
        <sys:Double x:Key="FsWizWelcomeTitle">17</sys:Double>
        <sys:Double x:Key="FsAboutTitle">18</sys:Double>
        <sys:Double x:Key="FsKpiAge">18</sys:Double>
        <sys:Double x:Key="FsKpiTir">20</sys:Double>
        <sys:Double x:Key="FsKpiValue">26</sys:Double>
        <sys:Double x:Key="LhBody">17</sys:Double>
        <sys:Double x:Key="LhControl">18</sys:Double>

        <!-- Themeable Fluent Brushes (updated dynamically in ApplyTheme) -->
        <SolidColorBrush x:Key="WindowBgBrush" Color="#181C24"/>
        <SolidColorBrush x:Key="WindowBorderBrush" Color="#30FFFFFF"/>
        <SolidColorBrush x:Key="HeaderBgBrush" Color="#1E232D"/>
        <SolidColorBrush x:Key="CardBgBrush" Color="#1E232D"/>
        <SolidColorBrush x:Key="SubPanelBgBrush" Color="#141820"/>
        <SolidColorBrush x:Key="InputBgBrush" Color="#141820"/>
        <SolidColorBrush x:Key="InputBorderBrush" Color="#333C4D"/>
        <SolidColorBrush x:Key="TabStripBgBrush" Color="#12161D"/>
        <SolidColorBrush x:Key="TabActiveBgBrush" Color="#2A313D"/>
        <SolidColorBrush x:Key="BorderSubtleBrush" Color="#2D3442"/>
        <SolidColorBrush x:Key="TextPrimaryBrush" Color="#F8FAFC"/>
        <SolidColorBrush x:Key="TextSecondaryBrush" Color="#94A3B8"/>
        <SolidColorBrush x:Key="TextCheckBrush" Color="#E2E8F0"/>
        <SolidColorBrush x:Key="AccentTextBrush" Color="#60A5FA"/>
        <SolidColorBrush x:Key="ButtonBgBrush" Color="#2A313D"/>
        <SolidColorBrush x:Key="ButtonHoverBrush" Color="#363F4E"/>
        <SolidColorBrush x:Key="ButtonBorderBrush" Color="#3C4556"/>
        <SolidColorBrush x:Key="ComboItemHoverBrush" Color="#2D3544"/>
        <SolidColorBrush x:Key="ScrollThumbBrush" Color="#3B4454"/>
        <SolidColorBrush x:Key="ScrollThumbHoverBrush" Color="#55627A"/>

        <Style TargetType="CheckBox">
            <Setter Property="FontSize" Value="{DynamicResource FsControl}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="ContentTemplate">
                <Setter.Value>
                    <DataTemplate>
                        <TextBlock Text="{Binding}" TextWrapping="Wrap"/>
                    </DataTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style TargetType="RadioButton">
            <Setter Property="FontSize" Value="{DynamicResource FsControl}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="ContentTemplate">
                <Setter.Value>
                    <DataTemplate>
                        <TextBlock Text="{Binding}" TextWrapping="Wrap"/>
                    </DataTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Sleek Windows 11 Thin ScrollBar -->
        <Style TargetType="ScrollBar">
            <Setter Property="Width" Value="6"/>
            <Setter Property="MinWidth" Value="6"/>
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ScrollBar">
                        <Grid Background="Transparent" Margin="0,4,2,4">
                            <Track x:Name="PART_Track" IsDirectionReversed="True">
                                <Track.DecreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageUpCommand" Opacity="0" Focusable="False"/>
                                </Track.DecreaseRepeatButton>
                                <Track.Thumb>
                                    <Thumb>
                                        <Thumb.Template>
                                            <ControlTemplate TargetType="Thumb">
                                                <Border x:Name="ThumbBd" Background="{DynamicResource ScrollThumbBrush}" CornerRadius="3"/>
                                                <ControlTemplate.Triggers>
                                                    <Trigger Property="IsMouseOver" Value="True">
                                                        <Setter TargetName="ThumbBd" Property="Background" Value="{DynamicResource ScrollThumbHoverBrush}"/>
                                                    </Trigger>
                                                </ControlTemplate.Triggers>
                                            </ControlTemplate>
                                        </Thumb.Template>
                                    </Thumb>
                                </Track.Thumb>
                                <Track.IncreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageDownCommand" Opacity="0" Focusable="False"/>
                                </Track.IncreaseRepeatButton>
                            </Track>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11Button" TargetType="Button">
            <Setter Property="Background" Value="{DynamicResource ButtonBgBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource ButtonBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="12,7"/>
            <Setter Property="FontSize" Value="{DynamicResource FsControl}"/>
            <Setter Property="FontWeight" Value="SemiBold"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                CornerRadius="6"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="{DynamicResource ButtonHoverBrush}"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.86"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Muted calm Steel-Teal CTA button shared across Dark & Light themes -->
        <Style x:Key="Win11PrimaryButton" TargetType="Button" BasedOn="{StaticResource Win11Button}">
            <Setter Property="Background" Value="#2D5F8B"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="BorderBrush" Value="#4782B5"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="1"
                                CornerRadius="6"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#3770A3"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#244E73"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Destructive danger button shared across Dark & Light themes -->
        <Style x:Key="Win11DangerButton" TargetType="Button" BasedOn="{StaticResource Win11Button}">
            <Setter Property="Background" Value="#DC2626"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="BorderBrush" Value="#EF4444"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="1"
                                CornerRadius="6"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#B91C1C"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#991B1B"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.45"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11TextBox" TargetType="TextBox">
            <Setter Property="Background" Value="{DynamicResource InputBgBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="CaretBrush" Value="#2D5F8B"/>
            <Setter Property="BorderBrush" Value="{DynamicResource InputBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="Padding" Value="9,0"/>
            <Setter Property="FontSize" Value="{DynamicResource FsInput}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="TextBox">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                Height="{TemplateBinding Height}"
                                CornerRadius="6">
                            <ScrollViewer x:Name="PART_ContentHost" Margin="{TemplateBinding Padding}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsKeyboardFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11PasswordBox" TargetType="PasswordBox">
            <Setter Property="Background" Value="{DynamicResource InputBgBrush}"/>
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="CaretBrush" Value="#2D5F8B"/>
            <Setter Property="BorderBrush" Value="{DynamicResource InputBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="Padding" Value="9,0"/>
            <Setter Property="FontSize" Value="{DynamicResource FsInput}"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="PasswordBox">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                Height="{TemplateBinding Height}"
                                CornerRadius="6">
                            <ScrollViewer x:Name="PART_ContentHost" Margin="{TemplateBinding Padding}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsKeyboardFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11ComboBoxItem" TargetType="ComboBoxItem">
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Padding" Value="10,7"/>
            <Setter Property="FontSize" Value="{DynamicResource FsControl}"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ComboBoxItem">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="5" Margin="3,1" Padding="{TemplateBinding Padding}">
                            <ContentPresenter/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsHighlighted" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="{DynamicResource ComboItemHoverBrush}"/>
                            </Trigger>
                            <Trigger Property="IsSelected" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#2D5F8B"/>
                                <Setter Property="Foreground" Value="#F8FAFC"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11ComboBox" TargetType="ComboBox">
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="Background" Value="{DynamicResource InputBgBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource InputBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="FontSize" Value="{DynamicResource FsInput}"/>
            <Setter Property="ItemContainerStyle" Value="{StaticResource Win11ComboBoxItem}"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ComboBox">
                        <Grid Height="{TemplateBinding Height}">
                            <ToggleButton IsChecked="{Binding IsDropDownOpen, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                                          Focusable="False"
                                          ClickMode="Press">
                                <ToggleButton.Template>
                                    <ControlTemplate TargetType="ToggleButton">
                                        <Border x:Name="Bd"
                                                Background="{DynamicResource InputBgBrush}"
                                                BorderBrush="{DynamicResource InputBorderBrush}"
                                                BorderThickness="1"
                                                CornerRadius="6"
                                                Height="34"
                                                Padding="9,0">
                                            <Grid>
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="*"/>
                                                    <ColumnDefinition Width="18"/>
                                                </Grid.ColumnDefinitions>
                                                <TextBlock Grid.Column="1" Text="▾" Foreground="{DynamicResource TextSecondaryBrush}" HorizontalAlignment="Right" VerticalAlignment="Center"/>
                                            </Grid>
                                        </Border>
                                        <ControlTemplate.Triggers>
                                            <Trigger Property="IsMouseOver" Value="True">
                                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                                            </Trigger>
                                        </ControlTemplate.Triggers>
                                    </ControlTemplate>
                                </ToggleButton.Template>
                            </ToggleButton>
                            <ContentPresenter IsHitTestVisible="False"
                                              Content="{TemplateBinding SelectionBoxItem}"
                                              ContentTemplate="{TemplateBinding SelectionBoxItemTemplate}"
                                              Margin="10,0,26,0"
                                              VerticalAlignment="Center"
                                              HorizontalAlignment="Left"/>
                            <Popup x:Name="PART_Popup"
                                   Placement="Bottom"
                                   IsOpen="{TemplateBinding IsDropDownOpen}"
                                   AllowsTransparency="True"
                                   Focusable="False"
                                   PopupAnimation="None">
                                <Border MinWidth="{TemplateBinding ActualWidth}"
                                        MaxHeight="220"
                                        Margin="0,3,0,0"
                                        Background="{DynamicResource CardBgBrush}"
                                        BorderBrush="{DynamicResource InputBorderBrush}"
                                        BorderThickness="1"
                                        CornerRadius="8"
                                        Padding="2,4">
                                    <ScrollViewer SnapsToDevicePixels="True">
                                        <ItemsPresenter/>
                                    </ScrollViewer>
                                </Border>
                            </Popup>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11Expander" TargetType="Expander">
            <Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Expander">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="8">
                            <StackPanel>
                                <ToggleButton Content="{TemplateBinding Header}"
                                              ContentTemplate="{TemplateBinding HeaderTemplate}"
                                              IsChecked="{Binding IsExpanded, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                                              Cursor="Hand"
                                              Focusable="False">
                                    <ToggleButton.Template>
                                        <ControlTemplate TargetType="ToggleButton">
                                            <Border Background="Transparent" Padding="12,10">
                                                <Grid>
                                                    <Grid.ColumnDefinitions>
                                                        <ColumnDefinition Width="*"/>
                                                        <ColumnDefinition Width="Auto"/>
                                                    </Grid.ColumnDefinitions>
                                                    <ContentPresenter ContentSource="Content" VerticalAlignment="Center" HorizontalAlignment="Stretch"/>
                                                    <Path x:Name="Arrow" Grid.Column="1" Data="M 0,1 L 4.5,5.5 L 9,1" Width="10" Height="6" Stretch="Uniform" Stroke="{DynamicResource TextSecondaryBrush}" StrokeThickness="1.7" StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round" VerticalAlignment="Center"/>
                                                </Grid>
                                            </Border>
                                            <ControlTemplate.Triggers>
                                                <Trigger Property="IsChecked" Value="True">
                                                    <Setter TargetName="Arrow" Property="Data" Value="M 0,5.5 L 4.5,1 L 9,5.5"/>
                                                </Trigger>
                                            </ControlTemplate.Triggers>
                                        </ControlTemplate>
                                    </ToggleButton.Template>
                                </ToggleButton>
                                <ContentPresenter x:Name="ExpandSite" Visibility="Collapsed" Margin="12,0,12,12"/>
                            </StackPanel>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsExpanded" Value="True">
                                <Setter TargetName="ExpandSite" Property="Visibility" Value="Visible"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11HelpCircleButton" TargetType="Button">
            <Setter Property="Width" Value="18"/>
            <Setter Property="Height" Value="18"/>
            <Setter Property="FontSize" Value="{DynamicResource FsCaption}"/>
            <Setter Property="FontWeight" Value="Bold"/>
            <Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/>
            <Setter Property="Background" Value="{DynamicResource ButtonBgBrush}"/>
            <Setter Property="BorderBrush" Value="{DynamicResource ButtonBorderBrush}"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Padding" Value="0"/>
            <Setter Property="VerticalAlignment" Value="Center"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Width="{TemplateBinding Width}"
                                Height="{TemplateBinding Height}"
                                CornerRadius="9"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" Margin="0,-0.5,0,0"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#2D5F8B"/>
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                                <Setter Property="Foreground" Value="#F8FAFC"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#244E73"/>
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                                <Setter Property="Foreground" Value="#F8FAFC"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <!-- Margin 16 with soft concentric shadow layers (zero blur-shader overhead) -->
    <Grid>
        <Border IsHitTestVisible="False" Margin="11,12,11,10" CornerRadius="17" Background="#06000000"/>
        <Border IsHitTestVisible="False" Margin="12,13,12,11" CornerRadius="16" Background="#09000000"/>
        <Border IsHitTestVisible="False" Margin="13,14,13,12" CornerRadius="15" Background="#0D000000"/>
        <Border IsHitTestVisible="False" Margin="14,15,14,13" CornerRadius="14" Background="#12000000"/>
        <Border IsHitTestVisible="False" Margin="15,16,15,14" CornerRadius="13" Background="#18000000"/>
        <Border Background="{DynamicResource WindowBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}" BorderThickness="1" CornerRadius="12" Margin="16">
            <Grid>
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto" MinHeight="50"/>
                <RowDefinition Height="*"/>
            </Grid.RowDefinitions>

            <!-- Windows 11 Fluent Header + Segmented Tabs (Data | Settings | About) / Wizard Badge -->
            <Border Grid.Row="0" Background="{DynamicResource HeaderBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="0,0,0,1" CornerRadius="12,12,0,0" Padding="0,8" MouseLeftButtonDown="OnHeaderDrag">
                <Grid Margin="16,0,12,0">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="Auto"/>
                        <ColumnDefinition Width="*"/>
                        <ColumnDefinition Width="Auto"/>
                    </Grid.ColumnDefinitions>

                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                        <Image Source="pack://application:,,,/app.ico" Width="20" Height="20" RenderOptions.BitmapScalingMode="HighQuality" Margin="0,0,8,0" VerticalAlignment="Center"/>
                        <TextBlock Text="LibreBar11" FontSize="{DynamicResource FsHeaderBrand}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                        <TextBlock x:Name="HeaderSourceText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="7,1,0,0" VerticalAlignment="Center" Visibility="Collapsed"/>
                    </StackPanel>

                    <Border x:Name="HeaderTabsBorder" Grid.Column="1" HorizontalAlignment="Center" VerticalAlignment="Center" Background="{DynamicResource TabStripBgBrush}" CornerRadius="8" Padding="3" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1">
                        <StackPanel Orientation="Horizontal">
                            <Button x:Name="TabDataBtn" Content="Data" Click="OnTabDataClick" Style="{StaticResource Win11Button}" Padding="13,5" BorderThickness="0"/>
                            <Button x:Name="TabSettingsBtn" Content="Nastavení" Click="OnTabSettingsClick" Style="{StaticResource Win11Button}" Padding="13,5" BorderThickness="0" Margin="3,0,0,0"/>
                            <Button x:Name="TabAboutBtn" Content="O aplikaci" Click="OnTabAboutClick" Style="{StaticResource Win11Button}" Padding="13,5" BorderThickness="0" Margin="3,0,0,0"/>
                        </StackPanel>
                    </Border>

                    <TextBlock x:Name="WizardHeaderBadge" Grid.Column="1" Text="Průvodce prvním spuštěním" Visibility="Collapsed" FontSize="{DynamicResource FsInput}" FontWeight="SemiBold" Foreground="{DynamicResource TextSecondaryBrush}" HorizontalAlignment="Center" VerticalAlignment="Center"/>

                    <Button Grid.Column="2" Content="✕" Click="OnHideClick" Style="{StaticResource Win11Button}" Padding="10,5" Background="Transparent" BorderThickness="0"/>
                </Grid>
            </Border>

            <!-- TAB 1: DATA -->
            <Grid x:Name="DataPanel" Grid.Row="1" Margin="18,14,18,16">
                <Grid.RowDefinitions>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="*"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>

                <Border x:Name="AlarmBanner" Grid.Row="0" Visibility="Collapsed" CornerRadius="8" BorderThickness="1" Padding="12,9" Margin="0,0,0,12">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>
                        <StackPanel x:Name="AlarmBannerTextPanel" Grid.Row="0" Grid.Column="0" VerticalAlignment="Center">
                            <TextBlock x:Name="AlarmBannerTitle" FontSize="{DynamicResource FsInput}" FontWeight="Bold" TextWrapping="Wrap"/>
                            <TextBlock x:Name="AlarmBannerSub" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextCheckBrush}" Margin="0,2,0,0" TextWrapping="Wrap"/>
                        </StackPanel>
                        <WrapPanel x:Name="AlarmBannerActions" Grid.Row="0" Grid.Column="1" Grid.ColumnSpan="1" Orientation="Horizontal" HorizontalAlignment="Right" VerticalAlignment="Center" Margin="12,0,0,0">
                            <Button x:Name="SnoozeMinBtn" Content="Odložit na 15 min" Click="OnSnoozeMinutesClick" Style="{StaticResource Win11Button}" Padding="10,6" Margin="0,0,6,0"/>
                            <Button x:Name="AckAlarmBtn" Click="OnAcknowledgeAlarmClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,6">
                                <TextBlock x:Name="AckAlarmBtnText" Text="Odložit" MaxWidth="390" TextWrapping="Wrap" TextAlignment="Center"/>
                            </Button>
                            <Button x:Name="AckPredictiveBtn" Content="Odložit" Click="OnAcknowledgePredictiveClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,6" Visibility="Collapsed"/>
                        </WrapPanel>
                    </Grid>
                </Border>

                <!-- 4-Column KPI Strip -->
                <Border Grid.Row="1" Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="14,12" Margin="0,0,0,12">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="1.2*"/>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="1.25*"/>
                        </Grid.ColumnDefinitions>

                        <StackPanel Grid.Column="0" Margin="0,0,10,0">
                            <TextBlock x:Name="KpiCurrentTitleText" Text="Aktuální glykémie" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                            <StackPanel Orientation="Horizontal" Margin="0,3,0,0">
                                <TextBlock x:Name="KpiValueText" Text="--.-" FontSize="{DynamicResource FsKpiValue}" FontWeight="Bold" Foreground="#10B981"/>
                                <TextBlock x:Name="KpiUnitText" Text="mmol/l" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Bottom" Margin="4,0,0,5"/>
                                <TextBlock x:Name="KpiTrendArrowText" Text="→" FontSize="{DynamicResource FsKpiTir}" FontWeight="Bold" Foreground="#10B981" VerticalAlignment="Center" Margin="6,0,0,0"/>
                            </StackPanel>
                            <TextBlock x:Name="KpiStatusText" Text="Čekám na data" FontSize="{DynamicResource FsLabel}" FontWeight="SemiBold" Foreground="#10B981" Margin="0,2,0,0" TextWrapping="Wrap"/>
                        </StackPanel>

                        <Border Grid.Column="1" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1,0,0,0" Padding="12,0,10,0">
                            <StackPanel>
                                <TextBlock x:Name="KpiTrendDeltaTitleText" Text="Trend a změna" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="KpiTrendLabelText" Text="Stabilní" FontSize="{DynamicResource FsHeaderBrand}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Margin="0,6,0,0" TextWrapping="Wrap"/>
                                <TextBlock x:Name="KpiDeltaText" Text="Delta: --" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,0" TextWrapping="Wrap"/>
                            </StackPanel>
                        </Border>

                        <Border Grid.Column="2" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1,0,0,0" Padding="12,0,10,0">
                            <StackPanel>
                                <TextBlock x:Name="KpiTirTitleText" Text="Čas v rozmezí (12 h)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="NoWrap" TextTrimming="CharacterEllipsis"/>
                                <TextBlock x:Name="KpiTirText" Text="--" FontSize="{DynamicResource FsKpiTir}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" Margin="0,4,0,0"/>
                                <TextBlock x:Name="KpiTirSubText" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,3,0,0" TextWrapping="Wrap"><Run Text="↓ " Foreground="#10B981" FontWeight="Bold"/><Run x:Name="KpiTirLowPctRun" Text="--"/><Run Text=" · "/><Run Text="↑ " Foreground="#F59E0B" FontWeight="Bold"/><Run x:Name="KpiTirHighPctRun" Text="--"/></TextBlock>
                            </StackPanel>
                        </Border>

                        <Border Grid.Column="3" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1,0,0,0" Padding="8,0,0,0">
                            <Grid>
                                <StackPanel x:Name="KpiAgePanel">
                                    <TextBlock x:Name="KpiAgeTitleText" Text="Stáří hodnoty" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                                    <TextBlock x:Name="KpiAgeText" Text="--" FontSize="{DynamicResource FsKpiAge}" FontWeight="Bold" Foreground="#2D5F8B" Margin="0,5,0,0"/>
                                    <TextBlock x:Name="KpiStaleNoteText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,3,0,0" TextWrapping="Wrap" Visibility="Collapsed"/>
                                </StackPanel>
                                <Grid x:Name="ProfileSwitcherPanel" Visibility="Collapsed" VerticalAlignment="Center">
                                    <Border Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="8" Padding="4">
                                        <Grid x:Name="ProfileSwitcherGrid"/>
                                    </Border>
                                </Grid>
                            </Grid>
                        </Border>
                    </Grid>
                </Border>

                <!-- Dynamic Glucose Chart / Post-Update What's New View / Available Update Panel -->
                <Border Grid.Row="2" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="8,8,8,6">
                    <Grid>
                        <Canvas x:Name="TrendCanvas" HorizontalAlignment="Stretch" VerticalAlignment="Stretch" ClipToBounds="True" SnapsToDevicePixels="False" UseLayoutRounding="False" SizeChanged="OnTrendCanvasSizeChanged"/>
                        <Grid x:Name="WhatsNewPanel" Visibility="Collapsed" Margin="8,6,8,6">
                            <Grid.RowDefinitions>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="*"/>
                                <RowDefinition Height="Auto"/>
                            </Grid.RowDefinitions>
                            <StackPanel Grid.Row="0">
                                <Border Background="#202D5F8B" BorderBrush="#402D5F8B" BorderThickness="1" CornerRadius="4" Padding="8,2" HorizontalAlignment="Left">
                                    <TextBlock x:Name="WhatsNewBadgeText" Text="Novinky ve verzi v1.3.32" FontSize="{DynamicResource FsLabel}" FontWeight="SemiBold" Foreground="#60A5FA"/>
                                </Border>
                                <TextBlock x:Name="WhatsNewTitleText" Text="Přehled změn po aktualizaci" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" Margin="0,6,0,6" TextWrapping="Wrap"/>
                            </StackPanel>
                            <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,6,0" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                                <ItemsControl x:Name="WhatsNewBodyList">
                                    <ItemsControl.ItemTemplate>
                                        <DataTemplate>
                                            <StackPanel Margin="0,0,0,8">
                                                <TextBlock Text="{Binding Header}" FontSize="{DynamicResource FsBody}" FontWeight="SemiBold" Foreground="{DynamicResource AccentTextBrush}" Margin="0,0,0,4"/>
                                                <ItemsControl ItemsSource="{Binding Bullets}">
                                                    <ItemsControl.ItemTemplate>
                                                        <DataTemplate>
                                                            <Grid Margin="0,0,0,4">
                                                                <Grid.ColumnDefinitions>
                                                                    <ColumnDefinition Width="Auto"/>
                                                                    <ColumnDefinition Width="*"/>
                                                                </Grid.ColumnDefinitions>
                                                                <TextBlock Grid.Column="0" Text="•" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextCheckBrush}" VerticalAlignment="Top" Margin="0,0,6,0" LineHeight="{DynamicResource LhBody}"/>
                                                                <TextBlock Grid.Column="1" Text="{Binding}" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextCheckBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                                                            </Grid>
                                                        </DataTemplate>
                                                    </ItemsControl.ItemTemplate>
                                                </ItemsControl>
                                            </StackPanel>
                                        </DataTemplate>
                                    </ItemsControl.ItemTemplate>
                                </ItemsControl>
                            </ScrollViewer>
                            <Button x:Name="WhatsNewDismissBtn" Grid.Row="2" Content="Rozumím, zobrazit graf" Click="OnWhatsNewDismissClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,7" HorizontalAlignment="Left" Margin="0,8,0,0"/>
                        </Grid>
                        <Grid x:Name="UpdateAvailablePanel" Visibility="Collapsed" Margin="8,6,8,6">
                            <Grid.RowDefinitions>
                                <RowDefinition Height="Auto"/>
                                <RowDefinition Height="*"/>
                                <RowDefinition Height="Auto"/>
                            </Grid.RowDefinitions>
                            <StackPanel Grid.Row="0">
                                <TextBlock x:Name="UpdatePanelTitleText" Text="" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap" Margin="0,0,0,4"/>
                                <TextBlock x:Name="UpdatePanelSubText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,8"/>
                            </StackPanel>
                            <ScrollViewer Grid.Row="1" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,6,0" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                                <ItemsControl x:Name="UpdatePanelChangesList">
                                    <ItemsControl.ItemTemplate>
                                        <DataTemplate>
                                            <Grid Margin="0,0,0,5">
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="Auto"/>
                                                    <ColumnDefinition Width="*"/>
                                                </Grid.ColumnDefinitions>
                                                <TextBlock Grid.Column="0" Text="•" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextCheckBrush}" VerticalAlignment="Top" Margin="0,0,6,0" LineHeight="{DynamicResource LhBody}"/>
                                                <TextBlock Grid.Column="1" Text="{Binding}" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextCheckBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                                            </Grid>
                                        </DataTemplate>
                                    </ItemsControl.ItemTemplate>
                                </ItemsControl>
                            </ScrollViewer>
                            <StackPanel Grid.Row="2" Margin="0,8,0,0">
                                <WrapPanel Orientation="Horizontal">
                                    <Button x:Name="UpdatePanelDownloadBtn" Content="Nainstalovat" Click="OnDownloadUpdateClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,7" Margin="0,0,8,4"/>
                                    <Button x:Name="UpdatePanelLaterBtn" Content="Později" Click="OnSnoozeUpdateBannerClick" Style="{StaticResource Win11Button}" Padding="12,7" Margin="0,0,8,4"/>
                                    <Button x:Name="UpdatePanelSkipBtn" Content="Přeskočit tuto verzi" Click="OnSkipUpdateVersionClick" Style="{StaticResource Win11Button}" Background="Transparent" BorderBrush="Transparent" Foreground="{DynamicResource TextSecondaryBrush}" Padding="10,7" Margin="0,0,0,4"/>
                                </WrapPanel>
                                <TextBlock x:Name="UpdatePanelSkippedHintText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,4,0,0"/>
                                <TextBlock x:Name="UpdatePanelInstallStatusText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}" Margin="0,6,0,0" Visibility="Collapsed"/>
                                <ProgressBar x:Name="UpdatePanelProgressBar" Height="4" Minimum="0" Maximum="100" Value="0" BorderThickness="0" Foreground="#2D5F8B" Background="{DynamicResource BorderSubtleBrush}" Margin="0,6,0,0" Visibility="Collapsed"/>
                            </StackPanel>
                        </Grid>
                    </Grid>
                </Border>

                <Grid Grid.Row="3" Margin="0,10,0,0">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="*"/>
                        <ColumnDefinition Width="Auto"/>
                    </Grid.ColumnDefinitions>
                    <Grid Grid.Column="0" HorizontalAlignment="Left">
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <TextBlock x:Name="DataStatusFooter" Grid.Column="0" Text="Připraveno" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextTrimming="CharacterEllipsis"/>
                        <Button x:Name="FooterShareHelpBtn" Grid.Column="1" Content="?" Click="OnFooterShareHelpClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0" VerticalAlignment="Center" Visibility="Collapsed"/>
                    </Grid>
                    <TextBlock x:Name="DataSensorFooter" Grid.Column="1" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" HorizontalAlignment="Right" Margin="12,0,0,0" Visibility="Collapsed"/>
                </Grid>
            </Grid>

            <!-- TAB 2: NASTAVENÍ (6 sbalovacích sekcí + přichycená spodní lišta + kontextová nápověda) -->
            <Grid x:Name="SettingsPanel" Grid.Row="1" Visibility="Collapsed">
                <Grid.RowDefinitions>
                    <RowDefinition Height="*"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>
                <ScrollViewer x:Name="SettingsScrollViewer" Grid.Row="0" VerticalScrollBarVisibility="Auto" Padding="18,14,14,12" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                    <StackPanel>
                    <!-- 1. Připojené účty a sledované osoby -->
                    <Expander x:Name="ConnectionExpander" Style="{StaticResource Win11Expander}" IsExpanded="False" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0,0,0,10">
                        <Expander.Header>
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="Auto"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0" Orientation="Horizontal" VerticalAlignment="Center">
                                    <TextBlock x:Name="SecConnectionTitleText" Text="Připojené účty a sledované osoby" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                    <Button x:Name="HelpConnectionBtn" Content="?" Click="OnHelpConnectionClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                                </StackPanel>
                                <TextBlock x:Name="ConnectionStatusBadge" Grid.Column="1" Text="Nepřipojeno" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" Margin="10,0,8,0"/>
                            </Grid>
                        </Expander.Header>

                        <StackPanel>
                            <!-- Inline login form shown when no accounts are connected -->
                            <StackPanel x:Name="InlineLoginPanel" Visibility="Collapsed" Margin="0,0,0,10">
                                <Grid Margin="0,0,0,8">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="8"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <Button x:Name="InlineProviderLluBtn" Grid.Column="0" Content="FreeStyle Libre (LibreLinkUp)" Click="OnInlineProviderLluClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                                    <Button x:Name="InlineProviderDexcomBtn" Grid.Column="2" Content="Dexcom" Click="OnInlineProviderDexcomClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                                </Grid>
                                <TextBlock x:Name="InlineLoginHintText" Text="Zadejte přihlašovací údaje účtu sledujícího (LibreLinkUp). Jeden účet sledujícího může zobrazovat i více sledovaných osob najednou." FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,8"/>
                                <Grid Margin="0,0,0,8">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="1.15*"/>
                                        <ColumnDefinition Width="8"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="LblEmailText" Text="E-mail LibreLinkUp" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <TextBox x:Name="EmailBox" Style="{StaticResource Win11TextBox}" KeyDown="OnInlineLoginKeyDown"/>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="LblPasswordText" Text="Heslo" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                        <PasswordBox x:Name="PasswordBox" Style="{StaticResource Win11PasswordBox}" KeyDown="OnInlineLoginKeyDown"/>
                                    </StackPanel>
                                </Grid>
                                <StackPanel x:Name="InlineCustomNamePanel" Visibility="Collapsed" Margin="0,0,0,8">
                                    <TextBlock x:Name="InlineLblCustomNameText" Text="Vlastní název osoby" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                    <Grid>
                                        <TextBox x:Name="InlineCustomNameBox" Style="{StaticResource Win11TextBox}" TextChanged="OnInlineCustomNameChanged" GotFocus="OnInlineCustomNameFocusChanged" LostFocus="OnInlineCustomNameFocusChanged" KeyDown="OnInlineLoginKeyDown"/>
                                        <TextBlock x:Name="InlineCustomNamePlaceholder" Text="" IsHitTestVisible="False" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Opacity="0.65" VerticalAlignment="Center" Margin="11,0,10,0"/>
                                    </Grid>
                                </StackPanel>
                                <TextBlock x:Name="LblRegionText" Text="Region" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                                <ComboBox x:Name="RegionCombo" Style="{StaticResource Win11ComboBox}" Margin="0,0,0,8">
                                    <ComboBoxItem Tag="auto" Content="Automaticky (doporučeno)"/>
                                    <ComboBoxItem Tag="eu" Content="eu"/>
                                    <ComboBoxItem Tag="eu2" Content="eu2"/>
                                    <ComboBoxItem Tag="de" Content="de"/>
                                    <ComboBoxItem Tag="us" Content="us"/>
                                </ComboBox>
                                <Border x:Name="InlineDexcomDisclaimersPanel" Visibility="Collapsed" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,0,0,8">
                                    <StackPanel>
                                        <TextBlock x:Name="InlineDexcomDisclaimerOneText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,4"/>
                                        <TextBlock x:Name="InlineDexcomDisclaimerPredText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                                    </StackPanel>
                                </Border>
                                <TextBlock x:Name="InlineLoginErrorText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="#F43F5E" TextWrapping="Wrap" Margin="0,0,0,8" Visibility="Collapsed"/>
                                <UniformGrid Columns="2">
                                    <Button x:Name="InlineLoginSubmitBtn" Content="Přihlásit se" Click="OnInlineLoginSubmitClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,8" Margin="0,0,5,6"/>
                                    <Button x:Name="LaunchWizardBtn" Content="Spustit průvodce prvním spuštěním" Click="OnLaunchWizardClick" Style="{StaticResource Win11Button}" Padding="14,8" Margin="5,0,0,6"/>
                                </UniformGrid>
                            </StackPanel>

                            <StackPanel x:Name="AccountsListPanel" Margin="0,0,0,8"/>
                            <StackPanel x:Name="ProfilesListPanel" Margin="0,0,0,0" Visibility="Collapsed"/>

                            <CheckBox x:Name="ShowNameHeaderCheck" Content="Zobrazovat jméno v horním panelu" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,8"/>

                            <TextBlock x:Name="SettingsProfilesErrorText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="#F43F5E" Margin="0,0,0,6" TextWrapping="Wrap" Visibility="Collapsed"/>
                            <TextBlock x:Name="ConnectionActionNotice" Text="" FontSize="{DynamicResource FsBody}" Foreground="#10B981" Margin="0,0,0,6" TextWrapping="Wrap" Visibility="Collapsed"/>
                            <WrapPanel Orientation="Horizontal">
                                <Button x:Name="AddAccountBtn" Content="+ Přidat další účet" Click="OnAddAccountOpenClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,8" Margin="0,0,10,6"/>
                                <Button x:Name="LogoutBtn" Content="Odhlásit se" Click="OnLogoutClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,8" Margin="0,0,10,6"/>
                                <Button x:Name="ClearDataBtn" Content="Vymazat data aplikace" Click="OnClearDataClick" Style="{StaticResource Win11Button}" Padding="14,8" Margin="0,0,0,6"/>
                            </WrapPanel>
                        </StackPanel>
                    </Expander>

                    <!-- 2. Vlastnosti widgetu -->
                    <Expander x:Name="WidgetPropsExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0,0,0,10">
                        <Expander.Header>
                            <StackPanel Orientation="Horizontal">
                                <TextBlock x:Name="SecWidgetPropsText" Text="Vlastnosti widgetu" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                <Button x:Name="HelpWidgetPropsBtn" Content="?" Click="OnHelpWidgetPropsClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                            </StackPanel>
                        </Expander.Header>
                        <StackPanel>
                            <Grid Margin="0,0,0,10">
                                <Grid.RowDefinitions>
                                    <RowDefinition Height="Auto"/>
                                    <RowDefinition Height="Auto"/>
                                    <RowDefinition Height="Auto"/>
                                    <RowDefinition Height="Auto"/>
                                </Grid.RowDefinitions>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel x:Name="MonitorPanel" Grid.Row="0" Grid.Column="0" Grid.ColumnSpan="3">
                                    <TextBlock x:Name="LblMonitorText" Text="Obrazovka" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="MonitorCombo" Style="{StaticResource Win11ComboBox}"/>
                                </StackPanel>
                                <StackPanel Grid.Row="1" Grid.Column="0" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblPlacementText" Text="Zobrazení widgetu" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="PlacementCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Na liště + ikona u hodin"/>
                                        <ComboBoxItem Content="Pouze na liště"/>
                                        <ComboBoxItem Content="Pouze ikona u hodin"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel x:Name="AlignmentPanel" Grid.Row="1" Grid.Column="2" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblAlignmentText" Text="Zarovnání widgetu na liště" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="TaskbarAlignmentCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Vlevo"/>
                                        <ComboBoxItem Content="Vpravo"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel x:Name="LeftOffsetPanel" Grid.Row="2" Grid.Column="0" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblOffsetPxText" Text="Odsazení zleva (px)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="32"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="32"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="OffsetDecBtn" Grid.Column="0" Content="−" Click="OnOffsetDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="OffsetBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button x:Name="OffsetIncBtn" Grid.Column="4" Content="+" Click="OnOffsetIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                                <StackPanel x:Name="RightOffsetPanel" Grid.Row="2" Grid.Column="2" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblRightOffsetPxText" Text="Odsazení zprava (px)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="32"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="32"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="RightOffsetDecBtn" Grid.Column="0" Content="−" Click="OnRightOffsetDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="RightOffsetBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button x:Name="RightOffsetIncBtn" Grid.Column="4" Content="+" Click="OnRightOffsetIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                                <StackPanel Grid.Row="3" Grid.Column="0" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblWidgetSizeText" Text="Velikost widgetu" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="WidgetSizeCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Standardní"/>
                                        <ComboBoxItem Content="Kompaktní"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Row="3" Grid.Column="2" Margin="0,8,0,0">
                                    <TextBlock x:Name="LblBorderWidthText" Text="Okraje widgetu" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="WidgetBorderWidthCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Úzké"/>
                                        <ComboBoxItem Content="Standardní"/>
                                    </ComboBox>
                                </StackPanel>
                            </Grid>

                            <CheckBox x:Name="ShowUnitCheck" Content="Zobrazovat jednotku (mmol/l)" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,5"/>
                            <CheckBox x:Name="ShowDeltaCheck" Content="Zobrazovat deltu (změnu glykémie)" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,5"/>
                            <CheckBox x:Name="ShowAgeCheck" Content="Zobrazovat stáří hodnoty" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,5"/>
                            <CheckBox x:Name="EnableStaleGrayCheck" Content="Zešednout text při staré hodnotě" Foreground="{DynamicResource TextCheckBrush}" Checked="OnEnableStaleGrayChanged" Unchecked="OnEnableStaleGrayChanged" Margin="0,0,0,10"/>

                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel x:Name="AgeFormatPanel" Grid.Column="0">
                                    <TextBlock x:Name="LblAgeFormatText" Text="Formát stáří hodnoty" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="AgeFormatCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Po minutách (např. 0 m)"/>
                                        <ComboBoxItem Content="Po vteřinách (např. 23 s)"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <StackPanel Orientation="Horizontal" Margin="0,0,0,4">
                                        <TextBlock x:Name="LblStaleMinText" Text="Zešednutí starých dat po (min)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap"/>
                                        <Button x:Name="HelpStaleMinBtn" Content="?" Click="OnHelpStaleMinClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                                    </StackPanel>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="34"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="34"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="StaleDecBtn" Grid.Column="0" Content="−" Click="OnStaleMinDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="StaleMinutesBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button x:Name="StaleIncBtn" Grid.Column="4" Content="+" Click="OnStaleMinIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                            </Grid>
                        </StackPanel>
                    </Expander>

                    <!-- 3. Cílové rozmezí, graf a průběh glykémie -->
                    <Expander x:Name="TargetsChartExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0,0,0,10">
                        <Expander.Header>
                            <TextBlock x:Name="SecTargetsChartText" Text="Cílové rozmezí, graf a průběh glykémie" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}"/>
                        </Expander.Header>
                        <StackPanel>
                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="LblUnitsText" Text="Jednotky" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="UnitCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnUnitSelectionChanged">
                                        <ComboBoxItem Content="mmol/l"/>
                                        <ComboBoxItem Content="mg/dl"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <StackPanel Orientation="Horizontal" Margin="0,0,0,4">
                                        <TextBlock x:Name="LblPollMinText" Text="Interval obnovy (min)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap"/>
                                        <Button x:Name="HelpPollIntervalBtn" Content="?" Click="OnHelpPollIntervalClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                                    </StackPanel>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="34"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="34"/>
                                        </Grid.ColumnDefinitions>
                                        <Button Grid.Column="0" Content="−" Click="OnPollMinDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="PollMinBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button Grid.Column="4" Content="+" Click="OnPollMinIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                            </Grid>

                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="TargetLowLabel" Text="Cílové rozmezí od (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="32"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="32"/>
                                        </Grid.ColumnDefinitions>
                                        <Button Grid.Column="0" Content="−" Click="OnTargetLowDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="TargetLowBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button Grid.Column="4" Content="+" Click="OnTargetLowIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock x:Name="TargetHighLabel" Text="Cílové rozmezí do (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="32"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="32"/>
                                        </Grid.ColumnDefinitions>
                                        <Button Grid.Column="0" Content="−" Click="OnTargetHighDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="TargetHighBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button Grid.Column="4" Content="+" Click="OnTargetHighIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                                <StackPanel Grid.Column="4">
                                    <TextBlock x:Name="LblChartHoursText" Text="Délka grafu (1–24 h)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="32"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="4"/>
                                            <ColumnDefinition Width="32"/>
                                        </Grid.ColumnDefinitions>
                                        <Button Grid.Column="0" Content="−" Click="OnChartHoursDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="ChartHoursBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                        <Button Grid.Column="4" Content="+" Click="OnChartHoursIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                            </Grid>

                            <StackPanel Orientation="Horizontal" Margin="0,0,0,4">
                                <TextBlock x:Name="LblTrendArrowModeText" Text="Zobrazování trendových šipek" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap"/>
                                <Button x:Name="HelpTrendArrowModeBtn" Content="?" Click="OnHelpTrendArrowModeClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                            </StackPanel>
                            <ComboBox x:Name="TrendArrowModeCombo" Style="{StaticResource Win11ComboBox}">
                                <ComboBoxItem Content="Standardní"/>
                                <ComboBoxItem Content="Rozšířené"/>
                            </ComboBox>
                            <TextBlock x:Name="TrendArrowNoteText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,6,0,0" Visibility="Collapsed"/>
                        </StackPanel>
                    </Expander>

                    <!-- 4. Alarmy -->
                    <Expander x:Name="AlarmsExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0,0,0,10">
                        <Expander.Header>
                            <StackPanel Orientation="Horizontal">
                                <TextBlock x:Name="SecAlarmsText" Text="Alarmy" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                <Button x:Name="HelpAlarmsBtn" Content="?" Click="OnHelpAlarmsClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                            </StackPanel>
                        </Expander.Header>
                        <StackPanel>
                            <TextBlock x:Name="SettingsAlarmsSharedNote" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,8" Visibility="Collapsed"/>
                            <CheckBox x:Name="BlinkAlarmCheck" Content="Používat alarmy" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,8"/>
                            <StackPanel x:Name="AlarmSectionControlsPanel">
                                <RadioButton x:Name="AlarmModeBlinkRadio" GroupName="SettingsAlarmVisualMode" Content="Blikat při překročení prahu alarmu" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,5"/>
                                <RadioButton x:Name="AlarmModeSolidRadio" GroupName="SettingsAlarmVisualMode" Content="Rozsvítit widget při překročení prahu alarmu" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,10"/>
                                <Grid x:Name="AlarmThresholdsPanel" Margin="0,0,0,8">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="LowAlarmLabel" Text="Alarm nízké glykémie (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="32"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="32"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnLowAlarmDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="LowAlarmBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnLowAlarmIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="HighAlarmLabel" Text="Alarm vysoké glykémie (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="32"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="32"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnHighAlarmDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="HighAlarmBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnHighAlarmIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                </Grid>
                                <StackPanel x:Name="BlinkAlarmOptionsPanel">
                                    <Grid Margin="0,0,0,8">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="10"/>
                                            <ColumnDefinition Width="*"/>
                                        </Grid.ColumnDefinitions>
                                        <StackPanel Grid.Column="0">
                                            <TextBlock x:Name="LblSnoozeMinText" Text="Odložení alarmu (min)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                            <Grid Height="34">
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="32"/>
                                                    <ColumnDefinition Width="4"/>
                                                    <ColumnDefinition Width="*"/>
                                                    <ColumnDefinition Width="4"/>
                                                    <ColumnDefinition Width="32"/>
                                                </Grid.ColumnDefinitions>
                                                <Button Grid.Column="0" Content="−" Click="OnSnoozeMinDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                                <TextBox x:Name="SnoozeMinutesBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                                <Button Grid.Column="4" Content="+" Click="OnSnoozeMinIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            </Grid>
                                        </StackPanel>
                                    </Grid>
                                    <CheckBox x:Name="ShowOverFullscreenOnAlarmCheck" Content="Zobrazit blikající widget s alarmem při spuštěné aplikaci přes celou obrazovku" Foreground="{DynamicResource TextCheckBrush}" Margin="0,2,0,0"/>
                                    <CheckBox x:Name="KeepBorderOnTimedSnoozeCheck" Content="Nechat widget orámovaný v případě časového odložení alarmu" Foreground="{DynamicResource TextCheckBrush}" Margin="0,6,0,0"/>
                                </StackPanel>
                            </StackPanel>
                        </StackPanel>
                    </Expander>

                    <!-- 5. Prediktivní alarmy -->
                    <Expander x:Name="PredictiveAlarmsExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0,0,0,10">
                        <Expander.Header>
                            <StackPanel Orientation="Horizontal">
                                <TextBlock x:Name="SecPredictiveAlarmsText" Text="Prediktivní alarmy" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                <Button x:Name="HelpPredictiveAlarmsBtn" Content="?" Click="OnHelpPredictiveAlarmsClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                            </StackPanel>
                        </Expander.Header>
                        <StackPanel>
                            <TextBlock x:Name="SettingsPredSharedNote" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,8" Visibility="Collapsed"/>
                            <CheckBox x:Name="PredictiveAlarmsCheck" Content="Používat prediktivní alarmy" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,8"/>
                            <Grid x:Name="PredictiveOptionsPanel">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="LblPredictiveThresholdSourceText" Text="Spouštět prediktivní alarm podle" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="PredictiveThresholdSourceCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Prahů alarmů"/>
                                        <ComboBoxItem Content="Cílového rozmezí"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock x:Name="LblPredictiveLeadText" Text="Upozornit s předstihem" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="PredictiveLeadCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="10 min"/>
                                        <ComboBoxItem Content="15 min"/>
                                        <ComboBoxItem Content="20 min"/>
                                        <ComboBoxItem Content="30 min"/>
                                    </ComboBox>
                                </StackPanel>
                            </Grid>
                        </StackPanel>
                    </Expander>

                    <!-- 5. Obecné, motiv a jazyk -->
                    <Expander x:Name="GeneralExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnSettingsExpanderChanged" Collapsed="OnSettingsExpanderChanged" Margin="0">
                        <Expander.Header>
                            <StackPanel Orientation="Horizontal">
                                <TextBlock x:Name="SecGeneralText" Text="Obecné, motiv a jazyk" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                <Button x:Name="HelpGeneralUpdatesBtn" Content="?" Click="OnHelpGeneralUpdatesClick" Style="{StaticResource Win11HelpCircleButton}" Margin="6,0,0,0"/>
                            </StackPanel>
                        </Expander.Header>
                        <StackPanel>
                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="LblLanguageText" Text="Jazyk aplikace" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="LanguageCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnSettingsLanguageSelectionChanged"/>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock x:Name="LblThemeText" Text="Motiv aplikace" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="ThemeCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Automaticky"/>
                                        <ComboBoxItem Content="Tmavý"/>
                                        <ComboBoxItem Content="Světlý"/>
                                    </ComboBox>
                                </StackPanel>
                            </Grid>
                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="LblFontSizeText" Text="Velikost písma" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="FontSizeCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Minimalistická"/>
                                        <ComboBoxItem Content="Větší"/>
                                        <ComboBoxItem Content="Největší"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock x:Name="LblSensorDurationText" Text="Životnost senzoru" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="SensorDurationCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="15 dní (Libre 2+, Libre 3+)"/>
                                        <ComboBoxItem Content="14 dní (Libre 2, Libre 3)"/>
                                    </ComboBox>
                                </StackPanel>
                            </Grid>
                            <CheckBox x:Name="AutoStartCheck" Content="Spouštět automaticky po startu Windows 11" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,6"/>
                            <CheckBox x:Name="IncludeBetaUpdatesCheck" Content="Zahrnout testovací (beta) verze při kontrole aktualizací" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,6"/>
                            <CheckBox x:Name="ShowWhatsNewCheck" Content="Zobrazit přehled novinek po aktualizaci aplikace" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,6"/>
                            <CheckBox x:Name="CloseWindowOnlyWithXCheck" Content="Zavírat hlavní okno aplikace pouze křížkem" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,2"/>
                        </StackPanel>
                    </Expander>
                </StackPanel>
                </ScrollViewer>

                <!-- Sticky Bottom Actions (Uložit | Zahodit změny | Ukončit aplikaci) -->
                <Border Grid.Row="1" Background="{DynamicResource HeaderBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="0,1,0,0" CornerRadius="0,0,12,12" Padding="18,10">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="8"/>
                            <ColumnDefinition Width="Auto"/>
                            <ColumnDefinition Width="8"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <Button x:Name="SaveButton" Grid.Column="0" Content="Uložit a připojit" Click="OnSaveClick" IsEnabled="False" Style="{StaticResource Win11PrimaryButton}" Padding="14,9"/>
                        <Button x:Name="DiscardButton" Grid.Column="2" Content="Zahodit změny" Click="OnDiscardClick" IsEnabled="False" Style="{StaticResource Win11Button}" Padding="12,9"/>
                        <Button x:Name="ExitBtn" Grid.Column="4" Content="Ukončit aplikaci" Click="OnExitClick" Style="{StaticResource Win11Button}" Padding="14,9"/>
                    </Grid>
                </Border>

                <!-- Reusable In-Settings Contextual Help Overlay -->
                <Border x:Name="SettingsHelpOverlay" Grid.Row="0" Grid.RowSpan="2" Visibility="Collapsed" Background="{DynamicResource WindowBgBrush}" CornerRadius="0,0,12,12" Padding="18,14,14,14">
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                            <RowDefinition Height="Auto"/>
                        </Grid.RowDefinitions>
                        <StackPanel Grid.Row="0" Orientation="Horizontal" Margin="0,0,0,10">
                            <Border Width="22" Height="22" CornerRadius="11" Background="#202D5F8B" BorderBrush="#402D5F8B" BorderThickness="1" VerticalAlignment="Center" Margin="0,0,9,0">
                                <TextBlock Text="?" FontSize="{DynamicResource FsControl}" FontWeight="Bold" Foreground="#60A5FA" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                            </Border>
                            <TextBlock x:Name="SettingsHelpTitleText" Text="" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap"/>
                        </StackPanel>
                        <ScrollViewer x:Name="SettingsHelpScrollViewer" Grid.Row="1" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,6,0" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                            <StackPanel x:Name="SettingsHelpBodyHost"/>
                        </ScrollViewer>
                        <Button x:Name="SettingsHelpBackBtn" Grid.Row="2" Content="← Zpět do nastavení" Click="OnCloseSettingsHelpClick" Style="{StaticResource Win11Button}" Padding="14,8" HorizontalAlignment="Left" Margin="0,12,0,0"/>
                    </Grid>
                </Border>
            </Grid>

            <!-- TAB 3: O APLIKACI -->
            <ScrollViewer x:Name="AboutPanel" Grid.Row="1" Visibility="Collapsed" VerticalScrollBarVisibility="Auto" Padding="18,16,14,16" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                <StackPanel>
                    <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="16,14" Margin="0,0,0,12">
                        <StackPanel>
                            <Grid>
                                <Grid.RowDefinitions>
                                    <RowDefinition Height="Auto"/>
                                    <RowDefinition Height="Auto"/>
                                </Grid.RowDefinitions>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="Auto"/>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="Auto"/>
                                </Grid.ColumnDefinitions>
                                <Image Source="pack://application:,,,/app.ico" Grid.Row="0" Grid.Column="0" Width="40" Height="40" RenderOptions.BitmapScalingMode="HighQuality" Margin="0,0,12,0" VerticalAlignment="Center"/>
                                <TextBlock Grid.Row="0" Grid.Column="1" Text="LibreBar11" FontSize="{DynamicResource FsAboutTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center"/>
                                <StackPanel Grid.Row="0" Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center" Margin="10,0,0,0">
                                    <Button x:Name="VersionLinkBtn" Content="v1.3.32" Click="OnOpenChangelogClick" Style="{StaticResource Win11Button}" Padding="10,6"/>
                                    <Button x:Name="CheckUpdatesBtn" Content="Zkontrolovat aktualizace" Click="OnCheckUpdatesClick" Style="{StaticResource Win11Button}" Padding="10,6" Margin="6,0,0,0"/>
                                </StackPanel>
                                <TextBlock x:Name="AboutDescText" Grid.Row="1" Grid.Column="0" Grid.ColumnSpan="3" Text="Aktuální hodnota glykémie ze senzorů Freestyle Libre, trendové šipky a chytrá upozornění přímo na hlavní liště Windows 11." FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,10,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            </Grid>
                            <StackPanel x:Name="AboutUpdateStatusRow" Margin="0,10,0,0" Visibility="Collapsed">
                                <Grid>
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="Auto"/>
                                    </Grid.ColumnDefinitions>
                                    <TextBlock x:Name="AboutUpdateStatusText" Grid.Column="0" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                                    <Button x:Name="AboutDownloadUpdateBtn" Grid.Column="1" Content="Stáhnout a nainstalovat" Click="OnDownloadUpdateClick" Style="{StaticResource Win11PrimaryButton}" Padding="10,5" Margin="10,0,0,0" VerticalAlignment="Center" Visibility="Collapsed"/>
                                </Grid>
                                <ProgressBar x:Name="AboutUpdateProgressBar" Height="4" Minimum="0" Maximum="100" Value="0" BorderThickness="0" Foreground="#2D5F8B" Background="{DynamicResource BorderSubtleBrush}" Margin="0,6,0,0" Visibility="Collapsed"/>
                                <TextBlock x:Name="AboutUpdateBetaHintText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,4,0,0" VerticalAlignment="Center" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}" Visibility="Collapsed"/>
                            </StackPanel>
                        </StackPanel>
                    </Border>

                    <Expander x:Name="AboutHelpExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnAboutHelpExpanderChanged" Collapsed="OnAboutHelpExpanderChanged" Margin="0,0,0,12">
                        <Expander.Header>
                            <TextBlock x:Name="AboutHelpTitleText" Text="Nápověda a tipy" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}"/>
                        </Expander.Header>
                        <StackPanel>
                            <TextBlock x:Name="HelpFeaturesTitleText" Text="Chytré funkce LibreBar11:" FontSize="{DynamicResource FsBody}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Margin="0,2,0,0" TextWrapping="Wrap"/>
                            <ItemsControl x:Name="HelpFeaturesList" Margin="0,4,0,0">
                                <ItemsControl.ItemTemplate>
                                    <DataTemplate>
                                        <Grid Margin="0,0,0,4">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="Auto"/>
                                                <ColumnDefinition Width="*"/>
                                            </Grid.ColumnDefinitions>
                                            <TextBlock Grid.Column="0" Text="•" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Top" Margin="0,0,6,0" LineHeight="{DynamicResource LhBody}"/>
                                            <TextBlock Grid.Column="1" Text="{Binding}" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                                        </Grid>
                                    </DataTemplate>
                                </ItemsControl.ItemTemplate>
                            </ItemsControl>
                        </StackPanel>
                    </Expander>

                    <Expander x:Name="AboutContactExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnAboutContactExpanderChanged" Collapsed="OnAboutContactExpanderChanged" Margin="0,0,0,12">
                        <Expander.Header>
                            <TextBlock x:Name="AboutContactTitleText" Text="Kontakt a zpětná vazba" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}"/>
                        </Expander.Header>
                        <StackPanel>
                            <TextBlock FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,2,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                <Run x:Name="AboutContactBody1PreRun" Text=""/><Run x:Name="AboutContactEmailRun" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" Text="librebar11@jirifrydrych.cz"/><Run x:Name="AboutContactBody1PostRun" Text=""/>
                            </TextBlock>
                            <TextBlock x:Name="AboutContactBody2Text" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            <TextBlock x:Name="AboutContactBody3Text" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            <WrapPanel Margin="0,10,0,0" Orientation="Horizontal">
                                <Button x:Name="AboutContactCopyBtn" Content="Kopírovat e-mail" Click="OnCopyContactEmailClick" Style="{StaticResource Win11Button}" Padding="10,6" Margin="0,0,8,4"/>
                                <Button x:Name="AboutContactMailBtn" Content="Otevřít e-mailový klient" Click="OnOpenContactMailClick" Style="{StaticResource Win11Button}" Padding="10,6" Margin="0,0,0,4"/>
                            </WrapPanel>
                        </StackPanel>
                    </Expander>

                    <Expander x:Name="AboutLinksExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Expanded="OnAboutLinksExpanderChanged" Collapsed="OnAboutLinksExpanderChanged" Margin="0,0,0,12">
                        <Expander.Header>
                            <TextBlock x:Name="AboutLinksTitleText" Text="Odkazy a podpora dalšího vývoje" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}"/>
                        </Expander.Header>
                        <StackPanel>
                            <TextBlock x:Name="AboutLinksIntroText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,10" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <Button x:Name="AboutWebBtn" Grid.Column="0" Content="GitHub projektu" Click="OnOpenWebsiteClick" Style="{StaticResource Win11Button}" Padding="12,9"/>
                                <Button x:Name="AboutSupportBtn" Grid.Column="2" Content="Vydání a soubory (.exe)" Click="OnOpenSupportClick" Style="{StaticResource Win11Button}" Padding="12,9"/>
                            </Grid>
                            <TextBlock x:Name="AboutLinksSupportNote1Text" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,10,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            <TextBlock x:Name="AboutLinksSupportNote2Text" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            <TextBlock x:Name="AboutLinksThanksText" Text="" FontSize="{DynamicResource FsBody}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Margin="0,6,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>

                            <WrapPanel Margin="0,10,0,0" Orientation="Horizontal">
                                <Button x:Name="SupportRevealBtn" Content="Chci projekt podpořit" Click="OnRevealSupportClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,7" Margin="0,0,6,4" HorizontalAlignment="Left"/>
                                <Button x:Name="SupportCzkBtn" Content="Podpora v CZK" Click="OnSelectSupportCzkClick" Style="{StaticResource Win11Button}" Padding="10,7" Margin="0,0,6,4" Visibility="Collapsed"/>
                                <Button x:Name="SupportEurBtn" Content="Podpora v EUR" Click="OnSelectSupportEurClick" Style="{StaticResource Win11Button}" Padding="10,7" Margin="0,0,6,4" Visibility="Collapsed"/>
                                <Button x:Name="SupportRevolutBtn" Content="Revolut" Click="OnSelectSupportRevolutClick" Style="{StaticResource Win11Button}" Padding="10,7" Margin="0,0,0,4" Visibility="Collapsed"/>
                            </WrapPanel>

                            <Border x:Name="SupportDetailsCard" Visibility="Collapsed" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="8" Padding="12,10" Margin="0,6,0,0">
                                <StackPanel>
                                    <Grid x:Name="SupportRow1Grid" Margin="0,0,0,6">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="Auto"/>
                                        </Grid.ColumnDefinitions>
                                        <TextBlock Grid.Column="0" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                            <Run x:Name="SupportRow1LabelRun" Text=""/><Run x:Name="SupportRow1ValueRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text=""/>
                                        </TextBlock>
                                        <Button x:Name="SupportCopyRow1Btn" Grid.Column="1" Content="Kopírovat" Click="OnCopySupportRow1Click" Style="{StaticResource Win11Button}" Padding="9,4" Margin="8,0,0,0" FontSize="{DynamicResource FsLabel}" VerticalAlignment="Center"/>
                                    </Grid>
                                    <Grid x:Name="SupportRow2Grid" Margin="0,0,0,8">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="Auto"/>
                                        </Grid.ColumnDefinitions>
                                        <TextBlock Grid.Column="0" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                            <Run x:Name="SupportRow2LabelRun" Text=""/><Run x:Name="SupportRow2ValueRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text=""/>
                                        </TextBlock>
                                        <Button x:Name="SupportCopyRow2Btn" Grid.Column="1" Content="Kopírovat" Click="OnCopySupportRow2Click" Style="{StaticResource Win11Button}" Padding="9,4" Margin="8,0,0,0" FontSize="{DynamicResource FsLabel}" VerticalAlignment="Center"/>
                                    </Grid>
                                    <Border x:Name="SupportQrBorder" Visibility="Collapsed" Background="#FFFFFF" CornerRadius="8" Padding="6" HorizontalAlignment="Left" Margin="0,2,0,0">
                                        <Image x:Name="SupportQrImage" MaxWidth="196" MaxHeight="224" Stretch="Uniform" RenderOptions.BitmapScalingMode="HighQuality"/>
                                    </Border>
                                    <TextBlock x:Name="SupportQrExtraNoteText" Visibility="Collapsed" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,8,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                                </StackPanel>
                            </Border>

                            <Border x:Name="SupportOperatorCard" Visibility="Collapsed" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,8,0,0">
                                <TextBlock x:Name="SupportOperatorInfoText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}"/>
                            </Border>
                        </StackPanel>
                    </Expander>

                    <Border Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="16,14">
                        <StackPanel>
                            <TextBlock x:Name="AboutNoticeTitleText" Text="Právní upozornění, ochrana soukromí a vyloučení odpovědnosti" FontSize="{DynamicResource FsSection}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                            <TextBlock FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,8,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                <Run x:Name="LegalMedicalLeadRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text="Zdravotní upozornění: "/><Run x:Name="LegalMedicalBodyRun" Text=""/>
                            </TextBlock>
                            <TextBlock FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                <Run x:Name="LegalPrivacyLeadRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text="Ochrana soukromí a zabezpečení dat: "/><Run x:Name="LegalPrivacyBodyRun" Text=""/>
                            </TextBlock>
                            <TextBlock FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                <Run x:Name="LegalTrademarksLeadRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text="Ochranné známky: "/><Run x:Name="LegalTrademarksBodyRun" Text=""/>
                            </TextBlock>
                            <TextBlock FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,7,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}">
                                <Run x:Name="LegalAiLeadRun" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" Text="Transparentnost využití umělé inteligence (AI Act): "/><Run x:Name="LegalAiBodyRun" Text=""/>
                            </TextBlock>
                        </StackPanel>
                    </Border>
                </StackPanel>
            </ScrollViewer>

            <!-- FIRST-RUN WIZARD PANEL -->
            <ScrollViewer x:Name="WizardPanel" Grid.Row="1" Visibility="Collapsed" VerticalScrollBarVisibility="Auto" Padding="20,16,16,18" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                <StackPanel>
                    <!-- STEP 1: Language + Theme + Units + Autostart -->
                    <StackPanel x:Name="WizStep1Panel" Visibility="Visible">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep1TitleText" Text="Vítejte v LibreBar11" FontSize="{DynamicResource FsWizWelcomeTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep1SubText" Text="Nejprve vyberte jazyk, vzhled lišty, jednotky a zda se má aplikace spouštět s Windows." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,16" TextWrapping="Wrap"/>

                                <TextBlock x:Name="WizLblLanguageText" Text="Jazyk aplikace" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,6" TextWrapping="Wrap"/>
                                <WrapPanel x:Name="WizPrimaryLanguagesPanel" Margin="0,0,0,4"/>
                                <Expander x:Name="WizMoreLanguagesExpander" Style="{StaticResource Win11Expander}" IsExpanded="False" Margin="0,0,0,8">
                                    <Expander.Header>
                                        <TextBlock x:Name="WizMoreLanguagesText" Text="Další jazyky" FontSize="{DynamicResource FsBody}" FontWeight="SemiBold" Foreground="{DynamicResource TextSecondaryBrush}"/>
                                    </Expander.Header>
                                    <WrapPanel x:Name="WizMoreLanguagesPanel" Margin="0,2,0,-6"/>
                                </Expander>
                                <TextBlock x:Name="WizAiLangDisclaimerText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,12" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>

                                <Grid Margin="0,0,0,12">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="WizLblThemeText" Text="Motiv aplikace" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizThemeCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizThemeSelectionChanged">
                                            <ComboBoxItem Content="Automaticky"/>
                                            <ComboBoxItem Content="Tmavý"/>
                                            <ComboBoxItem Content="Světlý"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="WizLblUnitsText" Text="Jednotky" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizUnitCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizUnitSelectionChanged">
                                            <ComboBoxItem Content="mmol/l"/>
                                            <ComboBoxItem Content="mg/dl"/>
                                        </ComboBox>
                                    </StackPanel>
                                </Grid>

                                <StackPanel Margin="0,0,0,12">
                                    <TextBlock x:Name="WizLblSensorDurationText" Text="Životnost senzoru" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="WizSensorDurationCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizSensorDurationSelectionChanged">
                                        <ComboBoxItem Content="15 dní (Libre 2+, Libre 3+)"/>
                                        <ComboBoxItem Content="14 dní (Libre 2, Libre 3)"/>
                                    </ComboBox>
                                </StackPanel>

                                <CheckBox x:Name="WizAutoStartCheck" Content="Spouštět automaticky po startu Windows 11" Foreground="{DynamicResource TextCheckBrush}" Margin="0,2,0,0"/>
                            </StackPanel>
                        </Border>
                        <Button x:Name="WizStep1Btn" Content="Pokračovat k přihlášení" Click="OnWizStep1NextClick" Style="{StaticResource Win11PrimaryButton}" Padding="16,10" HorizontalAlignment="Right"/>
                    </StackPanel>

                    <!-- STEP 2: Multi-Provider Account Connect & Discovery -->
                    <StackPanel x:Name="WizStep2Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep2TitleText" Text="Připojení k LibreLinkUp" FontSize="{DynamicResource FsWizStepTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>

                                <StackPanel x:Name="WizDiscoveredHost" Visibility="Collapsed" Margin="0,10,0,0">
                                    <Border Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="8" Padding="10,8">
                                        <StackPanel>
                                            <TextBlock x:Name="WizDiscoveredTitleText" Text="" FontSize="{DynamicResource FsBody}" FontWeight="SemiBold" Foreground="#10B981" Margin="0,0,0,6"/>
                                            <StackPanel x:Name="WizDiscoveredProfilesPanel"/>
                                        </StackPanel>
                                    </Border>
                                    <Button x:Name="WizAddAnotherAccountBtn" Content="+ Přidat další účet" Click="OnWizAddAnotherAccountClick" Style="{StaticResource Win11Button}" Padding="10,6" HorizontalAlignment="Left" Margin="0,8,0,0"/>
                                </StackPanel>

                                <Border x:Name="WizNewAccountDivider" Height="1" Background="{DynamicResource BorderSubtleBrush}" Margin="0,12,0,12" Visibility="Collapsed"/>

                                <StackPanel x:Name="WizNewAccountFormPanel">
                                    <TextBlock x:Name="WizLblProviderText" Text="Služba" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,10,0,4" TextWrapping="Wrap"/>
                                    <Grid Margin="0,0,0,8">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="8"/>
                                            <ColumnDefinition Width="*"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="WizProviderLluBtn" Grid.Column="0" Content="FreeStyle Libre (LibreLinkUp)" Click="OnWizProviderLluClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                                        <Button x:Name="WizProviderDexcomBtn" Grid.Column="2" Content="Dexcom" Click="OnWizProviderDexcomClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                                    </Grid>

                                    <TextBlock x:Name="WizStep2SubText" Text="Zadejte přihlašovací údaje účtu sledujícího (LibreLinkUp). Jeden účet sledujícího může zobrazovat i více sledovaných osob najednou." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,12" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>

                                    <TextBlock x:Name="WizLblEmailText" Text="E-mail LibreLinkUp" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <TextBox x:Name="WizEmailBox" Style="{StaticResource Win11TextBox}" Margin="0,0,0,10" TextChanged="OnWizCredsChanged" KeyDown="OnWizLoginKeyDown"/>

                                    <TextBlock x:Name="WizLblPasswordText" Text="Heslo" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <PasswordBox x:Name="WizPasswordBox" Style="{StaticResource Win11PasswordBox}" Margin="0,0,0,10" PasswordChanged="OnWizCredsChanged" KeyDown="OnWizLoginKeyDown"/>

                                    <StackPanel x:Name="WizCustomNamePanel" Visibility="Collapsed" Margin="0,0,0,10">
                                        <TextBlock x:Name="WizLblCustomNameText" Text="Vlastní název osoby" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid>
                                            <TextBox x:Name="WizCustomNameBox" Style="{StaticResource Win11TextBox}" TextChanged="OnWizCustomNameChanged" GotFocus="OnWizCustomNameFocusChanged" LostFocus="OnWizCustomNameFocusChanged" KeyDown="OnWizLoginKeyDown"/>
                                            <TextBlock x:Name="WizCustomNamePlaceholder" Text="" IsHitTestVisible="False" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Opacity="0.65" VerticalAlignment="Center" Margin="11,0,10,0"/>
                                        </Grid>
                                    </StackPanel>

                                    <TextBlock x:Name="WizLblRegionText" Text="Region" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <ComboBox x:Name="WizRegionCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Tag="auto" Content="Automaticky (doporučeno)"/>
                                        <ComboBoxItem Tag="eu" Content="eu"/>
                                        <ComboBoxItem Tag="eu2" Content="eu2"/>
                                        <ComboBoxItem Tag="de" Content="de"/>
                                        <ComboBoxItem Tag="us" Content="us"/>
                                    </ComboBox>
                                    <TextBlock x:Name="WizRegionNoteText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,8,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                    <Border x:Name="WizDexcomDisclaimersPanel" Visibility="Collapsed" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,8,0,0">
                                        <StackPanel>
                                            <TextBlock x:Name="WizDexcomDisclaimerOneText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,4"/>
                                            <TextBlock x:Name="WizDexcomDisclaimerPredText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                                        </StackPanel>
                                    </Border>

                                    <TextBlock x:Name="WizErrorText" Text="" FontSize="{DynamicResource FsBody}" Foreground="#F43F5E" Margin="0,10,0,0" TextWrapping="Wrap" Visibility="Collapsed"/>
                                </StackPanel>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack2Btn" Content="Zpět" Click="OnWizBack2Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <StackPanel Orientation="Horizontal" HorizontalAlignment="Right">
                                <Button x:Name="WizConnectBtn" Content="Připojit a zobrazit hodnotu" Click="OnWizConnectClick" Style="{StaticResource Win11PrimaryButton}" Padding="16,10"/>
                                <Button x:Name="WizContinue2Btn" Content="Pokračovat" Click="OnWizContinue2Click" Style="{StaticResource Win11PrimaryButton}" Padding="16,10" Margin="8,0,0,0" Visibility="Collapsed"/>
                            </StackPanel>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 3: Success & Choice -->
                    <StackPanel x:Name="WizStep3Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="20,18" Margin="0,0,0,14">
                            <StackPanel>
                                <WrapPanel x:Name="WizStep3ReadingsPanel" Margin="0,0,0,8"/>
                                <TextBlock x:Name="WizStep3TitleText" Text="Skvělé! Glykémii už vidíte na liště" FontSize="{DynamicResource FsWizWelcomeTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep3SubText" Text="Aplikace již běží na hlavní liště Windows 11. Chcete si nyní ve 4 krátkých krocích projít vlastnosti widgetu, alarmy, prediktivní alarmy a graf, nebo ji začít rovnou používat?" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,8,0,4" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Grid.ColumnDefinitions>
                                <ColumnDefinition Width="*"/>
                                <ColumnDefinition Width="10"/>
                                <ColumnDefinition Width="*"/>
                            </Grid.ColumnDefinitions>
                            <Button x:Name="WizStep3DoneBtn" Grid.Column="0" Content="Dokončit a začít používat" Click="OnWizFinishImmediateClick" Style="{StaticResource Win11Button}" Padding="14,10"/>
                            <Button x:Name="WizStep3TourBtn" Grid.Column="2" Content="Projít nastavení (4 kroky)" Click="OnWizStartTourClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,10"/>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 4: Guided Tour 1/4 - Widget Properties (live preview!) -->
                    <StackPanel x:Name="WizStep4Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep4TitleText" Text="Krok 1/4 · Vlastnosti widgetu" FontSize="{DynamicResource FsWizStepTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep4SubText" Text="Změny se okamžitě projeví na liště – vyzkoušejte velikost Kompaktní vs. Standardní." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,14" TextWrapping="Wrap"/>

                                <Grid Margin="0,0,0,10">
                                    <Grid.RowDefinitions>
                                        <RowDefinition Height="Auto"/>
                                        <RowDefinition Height="Auto"/>
                                        <RowDefinition Height="Auto"/>
                                    </Grid.RowDefinitions>
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel x:Name="WizPlacementPanel" Grid.Row="0" Grid.Column="0">
                                        <TextBlock x:Name="WizLblPlacementText" Text="Zobrazení widgetu" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizPlacementCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizLiveWidgetChanged">
                                            <ComboBoxItem Content="Na liště + ikona u hodin"/>
                                            <ComboBoxItem Content="Pouze na liště"/>
                                            <ComboBoxItem Content="Pouze ikona u hodin"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel x:Name="WizMonitorPanel" Grid.Row="0" Grid.Column="2" Visibility="Collapsed">
                                        <TextBlock x:Name="WizLblMonitorText" Text="Obrazovka" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizMonitorCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizLiveWidgetChanged"/>
                                    </StackPanel>
                                    <StackPanel x:Name="WizAlignmentPanel" Grid.Row="1" Grid.Column="0" Margin="0,8,0,0">
                                        <TextBlock x:Name="WizLblAlignmentText" Text="Zarovnání widgetu na liště" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizTaskbarAlignmentCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizLiveWidgetChanged">
                                            <ComboBoxItem Content="Vlevo"/>
                                            <ComboBoxItem Content="Vpravo"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel x:Name="WizWidgetSizePanel" Grid.Row="1" Grid.Column="2" Margin="0,8,0,0">
                                        <TextBlock x:Name="WizLblWidgetSizeText" Text="Velikost widgetu" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizWidgetSizeCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizLiveWidgetChanged">
                                            <ComboBoxItem Content="Standardní"/>
                                            <ComboBoxItem Content="Kompaktní"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel x:Name="WizLeftOffsetPanel" Grid.Row="2" Grid.Column="0" Margin="0,8,0,0">
                                        <TextBlock x:Name="WizLblOffsetPxText" Text="Odsazení zleva (px)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="32"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="32"/>
                                            </Grid.ColumnDefinitions>
                                            <Button x:Name="WizOffsetDecBtn" Grid.Column="0" Content="−" Click="OnWizOffsetDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizOffsetBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0" TextChanged="OnWizLiveOffsetTextChanged"/>
                                            <Button x:Name="WizOffsetIncBtn" Grid.Column="4" Content="+" Click="OnWizOffsetIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                    <StackPanel x:Name="WizRightOffsetPanel" Grid.Row="2" Grid.Column="2" Margin="0,8,0,0">
                                        <TextBlock x:Name="WizLblRightOffsetPxText" Text="Odsazení zprava (px)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="32"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="4"/>
                                                <ColumnDefinition Width="32"/>
                                            </Grid.ColumnDefinitions>
                                            <Button x:Name="WizRightOffsetDecBtn" Grid.Column="0" Content="−" Click="OnWizRightOffsetDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizRightOffsetBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0" TextChanged="OnWizLiveOffsetTextChanged"/>
                                            <Button x:Name="WizRightOffsetIncBtn" Grid.Column="4" Content="+" Click="OnWizRightOffsetIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                </Grid>

                                <CheckBox x:Name="WizShowUnitCheck" Content="Zobrazovat jednotku (mmol/l)" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizLiveWidgetChanged" Unchecked="OnWizLiveWidgetChanged" Margin="0,2,0,5"/>
                                <CheckBox x:Name="WizShowAgeCheck" Content="Zobrazovat stáří hodnoty" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizLiveWidgetChanged" Unchecked="OnWizLiveWidgetChanged" Margin="0,0,0,5"/>
                                <CheckBox x:Name="WizEnableStaleGrayCheck" Content="Zešednout text při staré hodnotě" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizLiveWidgetChanged" Unchecked="OnWizLiveWidgetChanged"/>
                                <StackPanel x:Name="WizStaleMinutesPanel" Margin="20,6,0,2">
                                    <TextBlock x:Name="WizLblStaleMinText" Text="Zešednutí starých dat po (min)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                    <Grid Height="34" Width="168" HorizontalAlignment="Left">
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="34"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="*"/>
                                            <ColumnDefinition Width="6"/>
                                            <ColumnDefinition Width="34"/>
                                        </Grid.ColumnDefinitions>
                                        <Button x:Name="WizStaleDecBtn" Grid.Column="0" Content="−" Click="OnWizStaleMinDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        <TextBox x:Name="WizStaleMinutesBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0" TextChanged="OnWizLiveStaleMinutesChanged"/>
                                        <Button x:Name="WizStaleIncBtn" Grid.Column="4" Content="+" Click="OnWizStaleMinIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                    </Grid>
                                </StackPanel>
                                <TextBlock x:Name="WizStaleGrayNoteText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="20,4,0,0" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                <Border Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,10,0,0">
                                    <StackPanel>
                                        <TextBlock x:Name="WizTaskbarAlignNoteText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                        <Button x:Name="WizOpenTaskbarSettingsBtn" Content="Otevřít nastavení hlavního panelu Windows" Click="OnWizOpenTaskbarSettingsClick" Style="{StaticResource Win11Button}" Padding="10,5" Margin="0,7,0,0" HorizontalAlignment="Left"/>
                                    </StackPanel>
                                </Border>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack4Btn" Content="Zpět" Click="OnWizBack4Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <Button x:Name="WizNext4Btn" Content="Další" Click="OnWizNext4Click" Style="{StaticResource Win11PrimaryButton}" Padding="16,9" HorizontalAlignment="Right"/>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 5: Guided Tour 2/4 - Targets & Alarms -->
                    <StackPanel x:Name="WizStep5Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep5TitleText" Text="Krok 2/4 · Cílové rozmezí a alarmy" FontSize="{DynamicResource FsWizStepTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep5SubText" Text="Cílové rozmezí slouží pro výpočet TIR (% času v cílovém rozmezí) a vizuální odlišení v grafu; alarmy spouštějí blikání widgetu na liště." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,14" TextWrapping="Wrap"/>

                                <Grid Margin="0,0,0,10">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="WizTargetLowLabel" Text="Cílové rozmezí od (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizTargetLowDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizTargetLowBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizTargetLowIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="WizTargetHighLabel" Text="Cílové rozmezí do (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizTargetHighDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizTargetHighBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizTargetHighIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                </Grid>

                                <Grid Margin="0,0,0,10">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="WizLowAlarmLabel" Text="Alarm nízké glykémie (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizLowAlarmDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizLowAlarmBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizLowAlarmIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="WizHighAlarmLabel" Text="Alarm vysoké glykémie (mmol/l)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizHighAlarmDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizHighAlarmBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizHighAlarmIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                </Grid>

                                <CheckBox x:Name="WizBlinkAlarmCheck" Content="Používat alarmy" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizBlinkAlarmCheckChanged" Unchecked="OnWizBlinkAlarmCheckChanged" Margin="0,0,0,8"/>
                                <StackPanel x:Name="WizAlarmModePanel" Margin="20,0,0,0">
                                    <RadioButton x:Name="WizAlarmModeBlinkRadio" GroupName="WizAlarmVisualMode" Content="Blikat při překročení prahu alarmu" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizAlarmModeRadioChanged" Margin="0,0,0,5"/>
                                    <RadioButton x:Name="WizAlarmModeSolidRadio" GroupName="WizAlarmVisualMode" Content="Rozsvítit widget při překročení prahu alarmu" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizAlarmModeRadioChanged"/>
                                </StackPanel>
                                <Border x:Name="WizStep5ProviderNoticeBorder" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,12,0,0" Visibility="Collapsed">
                                    <TextBlock x:Name="WizStep5ProviderNoticeText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                </Border>
                                <Border x:Name="WizStep5MultiNoticeBorder" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,8,0,0" Visibility="Collapsed">
                                    <TextBlock x:Name="WizStep5MultiNoticeText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                </Border>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack5Btn" Content="Zpět" Click="OnWizBack5Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <Button x:Name="WizNext5Btn" Content="Další" Click="OnWizNext5Click" Style="{StaticResource Win11PrimaryButton}" Padding="16,9" HorizontalAlignment="Right"/>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 6: Guided Tour 3/4 - Predictive Alarms -->
                    <StackPanel x:Name="WizStep6Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <StackPanel Orientation="Horizontal">
                                    <TextBlock x:Name="WizStep6TitleText" Text="Krok 3/4 · Prediktivní alarmy" FontSize="{DynamicResource FsWizStepTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap" VerticalAlignment="Center"/>
                                    <Button x:Name="WizHelpPredictiveAlarmsBtn" Content="?" Click="OnWizHelpPredictiveAlarmsClick" Style="{StaticResource Win11HelpCircleButton}" Margin="8,0,0,0"/>
                                </StackPanel>
                                <TextBlock x:Name="WizStep6SubText" Text="LibreBar11 dokáže z aktuálního trendu odhadnout blížící se překročení hranice ještě předtím, než k němu dojde. Zvolte, zda chcete predikci v grafu a předběžná upozornění používat, a nastavte jejich předstih." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,14" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>

                                <CheckBox x:Name="WizPredictiveAlarmsCheck" Content="Používat prediktivní alarmy" Foreground="{DynamicResource TextCheckBrush}" Margin="0,0,0,10" Checked="OnWizPredictiveChanged" Unchecked="OnWizPredictiveChanged"/>

                                <Grid x:Name="WizPredictiveOptionsPanel" Margin="0,0,0,2">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="WizLblPredictiveThresholdSourceText" Text="Spouštět prediktivní alarm podle" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizPredictiveThresholdSourceCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizPredictiveChanged">
                                            <ComboBoxItem Content="Prahů alarmů"/>
                                            <ComboBoxItem Content="Cílového rozmezí"/>
                                        </ComboBox>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="WizLblPredictiveLeadText" Text="Upozornit s předstihem" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <ComboBox x:Name="WizPredictiveLeadCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnWizPredictiveChanged">
                                            <ComboBoxItem Content="10 min"/>
                                            <ComboBoxItem Content="15 min"/>
                                            <ComboBoxItem Content="20 min"/>
                                            <ComboBoxItem Content="30 min"/>
                                        </ComboBox>
                                    </StackPanel>
                                </Grid>
                                <Border x:Name="WizStep6MultiNoticeBorder" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,12,0,0" Visibility="Collapsed">
                                    <TextBlock x:Name="WizStep6MultiNoticeText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                </Border>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack6Btn" Content="Zpět" Click="OnWizBack6Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <Button x:Name="WizNext6Btn" Content="Další" Click="OnWizNext6Click" Style="{StaticResource Win11PrimaryButton}" Padding="16,9" HorizontalAlignment="Right"/>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 7: Guided Tour 4/4 - Chart & Refresh -->
                    <StackPanel x:Name="WizStep7Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="18,16" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep7TitleText" Text="Krok 4/4 · Graf a obnovování" FontSize="{DynamicResource FsWizStepTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep7SubText" Text="Dolaďte délku grafu, interval obnovy a zobrazování jména v horním panelu." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,6,0,14" TextWrapping="Wrap"/>

                                <Grid Margin="0,0,0,12">
                                    <Grid.ColumnDefinitions>
                                        <ColumnDefinition Width="*"/>
                                        <ColumnDefinition Width="10"/>
                                        <ColumnDefinition Width="*"/>
                                    </Grid.ColumnDefinitions>
                                    <StackPanel Grid.Column="0">
                                        <TextBlock x:Name="WizLblChartHoursText" Text="Délka grafu (1–24 h)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizChartHoursDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizChartHoursBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizChartHoursIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                    <StackPanel Grid.Column="2">
                                        <TextBlock x:Name="WizLblPollMinText" Text="Interval obnovy (min)" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4" TextWrapping="Wrap"/>
                                        <Grid Height="34">
                                            <Grid.ColumnDefinitions>
                                                <ColumnDefinition Width="34"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="*"/>
                                                <ColumnDefinition Width="6"/>
                                                <ColumnDefinition Width="34"/>
                                            </Grid.ColumnDefinitions>
                                            <Button Grid.Column="0" Content="−" Click="OnWizPollMinDecClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                            <TextBox x:Name="WizPollMinBox" Grid.Column="2" Style="{StaticResource Win11TextBox}" TextAlignment="Center" Padding="4,0"/>
                                            <Button Grid.Column="4" Content="+" Click="OnWizPollMinIncClick" Style="{StaticResource Win11Button}" Padding="0" Height="34"/>
                                        </Grid>
                                    </StackPanel>
                                </Grid>

                                <TextBlock x:Name="WizPollIntervalNoteText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,12" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>

                                <CheckBox x:Name="WizShowNameHeaderCheck" Content="Zobrazovat jméno v horním panelu" Foreground="{DynamicResource TextCheckBrush}" Checked="OnWizShowNameHeaderChanged" Unchecked="OnWizShowNameHeaderChanged" Margin="0,0,0,6"/>
                                <CheckBox x:Name="WizShowWhatsNewCheck" Content="Zobrazit přehled novinek po aktualizaci aplikace" Foreground="{DynamicResource TextCheckBrush}"/>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack7Btn" Content="Zpět" Click="OnWizBack7Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <Button x:Name="WizNext7Btn" Content="Další" Click="OnWizNext7Click" Style="{StaticResource Win11PrimaryButton}" Padding="16,9" HorizontalAlignment="Right"/>
                        </Grid>
                    </StackPanel>

                    <!-- STEP 8: Tour Confirmation & Settings Hint -->
                    <StackPanel x:Name="WizStep8Panel" Visibility="Collapsed">
                        <Border Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="10" Padding="20,18" Margin="0,0,0,14">
                            <StackPanel>
                                <TextBlock x:Name="WizStep8TitleText" Text="Vše je připraveno!" FontSize="{DynamicResource FsWizWelcomeTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                                <TextBlock x:Name="WizStep8SubText" Text="Váš widget i upozornění jsou nyní nastavené. Kdykoliv se můžete vrátit a jakoukoliv hodnotu v klidu doladit." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,8,0,12" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                <Border Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8">
                                    <TextBlock x:Name="WizFinalSettingsNoteText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}"/>
                                </Border>
                            </StackPanel>
                        </Border>
                        <Grid>
                            <Button x:Name="WizBack8Btn" Content="Zpět" Click="OnWizBack8Click" Style="{StaticResource Win11Button}" Padding="14,9" HorizontalAlignment="Left"/>
                            <Button x:Name="WizFinishBtn" Content="Uložit a začít používat" Click="OnWizFinishTourClick" Style="{StaticResource Win11PrimaryButton}" Padding="16,9" HorizontalAlignment="Right"/>
                        </Grid>
                    </StackPanel>
                </StackPanel>
            </ScrollViewer>

            <!-- Reusable In-Wizard Contextual Help Overlay -->
            <Border x:Name="WizHelpOverlay" Grid.Row="1" Visibility="Collapsed" Background="{DynamicResource WindowBgBrush}" CornerRadius="0,0,12,12" Padding="18,14,14,14">
                <Grid>
                    <Grid.RowDefinitions>
                        <RowDefinition Height="Auto"/>
                        <RowDefinition Height="*"/>
                        <RowDefinition Height="Auto"/>
                    </Grid.RowDefinitions>
                    <StackPanel Grid.Row="0" Orientation="Horizontal" Margin="0,0,0,10">
                        <Border Width="22" Height="22" CornerRadius="11" Background="#202D5F8B" BorderBrush="#402D5F8B" BorderThickness="1" VerticalAlignment="Center" Margin="0,0,9,0">
                            <TextBlock Text="?" FontSize="{DynamicResource FsControl}" FontWeight="Bold" Foreground="#60A5FA" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <TextBlock x:Name="WizHelpTitleText" Text="" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" VerticalAlignment="Center" TextWrapping="Wrap"/>
                    </StackPanel>
                    <ScrollViewer x:Name="WizHelpScrollViewer" Grid.Row="1" VerticalScrollBarVisibility="Auto" HorizontalScrollBarVisibility="Disabled" Padding="0,0,6,0" PreviewMouseWheel="OnScrollViewerPreviewMouseWheel">
                        <StackPanel x:Name="WizHelpBodyHost"/>
                    </ScrollViewer>
                    <Button x:Name="WizHelpBackBtn" Grid.Row="2" Content="← Zpět" Click="OnCloseWizHelpClick" Style="{StaticResource Win11Button}" Padding="14,8" HorizontalAlignment="Left" Margin="0,12,0,0"/>
                </Grid>
            </Border>

            <!-- In-Window Exit Confirmation Modal -->
            <Grid x:Name="ExitConfirmOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnExitOverlayBackdropClick">
                <Border Width="372" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="ExitConfirmTitleText" Text="Ukončit LibreBar11?" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="ExitConfirmBodyText" Text="Aplikace přestane zobrazovat glykémii na hlavní liště i v oznamovací oblasti. Opravdu ji chcete ukončit?" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,8,0,14"/>
                        <UniformGrid Columns="2">
                            <Button x:Name="ExitConfirmNoBtn" Content="Zůstat" Click="OnExitConfirmNoClick" Style="{StaticResource Win11Button}" Padding="12,8" Margin="0,0,5,0"/>
                            <Button x:Name="ExitConfirmYesBtn" Content="Ukončit aplikaci" Click="OnExitConfirmYesClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,8" Margin="5,0,0,0"/>
                        </UniformGrid>
                    </StackPanel>
                </Border>
            </Grid>

            <!-- In-Window Logout Confirmation Modal -->
            <Grid x:Name="LogoutConfirmOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnLogoutOverlayBackdropClick">
                <Border Width="408" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="LogoutConfirmTitleText" Text="Odhlásit se z účtu" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="LogoutConfirmBody1Text" Text="Opravdu se chcete odhlásit ze svého účtu LibreLinkUp?" FontSize="{DynamicResource FsControl}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,10,0,6"/>
                        <TextBlock x:Name="LogoutConfirmBody2Text" Text="Uložené přihlašovací údaje budou odstraněny, ale vaše nastavení vzhledu a alarmů zůstane zachováno." FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,0,0,16"/>
                        <UniformGrid Columns="2">
                            <Button x:Name="LogoutConfirmCancelBtn" Content="Zrušit" Click="OnLogoutConfirmCancelClick" Style="{StaticResource Win11Button}" Padding="12,8" Margin="0,0,5,0"/>
                            <Button x:Name="LogoutConfirmYesBtn" Content="Odhlásit se" Click="OnLogoutConfirmYesClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,8" Margin="5,0,0,0"/>
                        </UniformGrid>
                    </StackPanel>
                </Border>
            </Grid>

            <!-- In-Window Clear App Data Confirmation Modal -->
            <Grid x:Name="ClearDataConfirmOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnClearDataOverlayBackdropClick">
                <Border Width="444" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="ClearDataConfirmTitleText" Text="Vymazat data aplikace" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="ClearDataConfirmBody1Text" Text="Opravdu chcete vymazat všechna uložená data aplikace LibreBar11?" FontSize="{DynamicResource FsControl}" FontWeight="SemiBold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,10,0,6"/>
                        <TextBlock x:Name="ClearDataConfirmBody2Text" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,0,0,16"/>
                        <Button x:Name="ClearDataConfirmYesBtn" Content="Vymazat data a ukončit" Click="OnClearDataConfirmYesClick" Style="{StaticResource Win11DangerButton}" Padding="14,9" Margin="0,0,0,8" HorizontalAlignment="Stretch"/>
                        <UniformGrid Columns="2">
                            <Button x:Name="ClearDataOpenFolderBtn" Content="Otevřít složku se souborem" Click="OnClearDataOpenFolderClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,8" Margin="0,0,5,0"/>
                            <Button x:Name="ClearDataConfirmCancelBtn" Content="Zrušit" Click="OnClearDataConfirmCancelClick" Style="{StaticResource Win11Button}" Padding="12,8" Margin="5,0,0,0"/>
                        </UniformGrid>
                    </StackPanel>
                </Border>
            </Grid>

            <!-- In-Window Add Account Modal -->
            <Grid x:Name="AddAccountOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnAddAccountOverlayBackdropClick">
                <Border Width="472" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="AddAccountModalTitleText" Text="Přidat další účet" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="AddAccountLblProviderText" Text="Služba" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,10,0,4"/>
                        <Grid Margin="0,0,0,8">
                            <Grid.ColumnDefinitions>
                                <ColumnDefinition Width="*"/>
                                <ColumnDefinition Width="8"/>
                                <ColumnDefinition Width="*"/>
                            </Grid.ColumnDefinitions>
                            <Button x:Name="AddAccountProviderLluBtn" Grid.Column="0" Content="FreeStyle Libre (LibreLinkUp)" Click="OnAddAccountProviderLluClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                            <Button x:Name="AddAccountProviderDexcomBtn" Grid.Column="2" Content="Dexcom" Click="OnAddAccountProviderDexcomClick" Style="{StaticResource Win11Button}" Padding="10,7" HorizontalContentAlignment="Center"/>
                        </Grid>
                        <TextBlock x:Name="AddAccountHintText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,0,0,10"/>

                        <TextBlock x:Name="AddAccountLblEmailText" Text="E-mail LibreLinkUp" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                        <TextBox x:Name="AddAccountEmailBox" Style="{StaticResource Win11TextBox}" Margin="0,0,0,8" KeyDown="OnAddAccountLoginKeyDown"/>

                        <TextBlock x:Name="AddAccountLblPasswordText" Text="Heslo" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                        <PasswordBox x:Name="AddAccountPasswordBox" Style="{StaticResource Win11PasswordBox}" Margin="0,0,0,8" KeyDown="OnAddAccountLoginKeyDown"/>

                        <StackPanel x:Name="AddAccountCustomNamePanel" Visibility="Collapsed" Margin="0,0,0,8">
                            <TextBlock x:Name="AddAccountLblCustomNameText" Text="Vlastní název osoby" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                            <Grid>
                                <TextBox x:Name="AddAccountCustomNameBox" Style="{StaticResource Win11TextBox}" TextChanged="OnAddAccountCustomNameChanged" GotFocus="OnAddAccountCustomNameFocusChanged" LostFocus="OnAddAccountCustomNameFocusChanged" KeyDown="OnAddAccountLoginKeyDown"/>
                                <TextBlock x:Name="AddAccountCustomNamePlaceholder" Text="" IsHitTestVisible="False" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" Opacity="0.65" VerticalAlignment="Center" Margin="11,0,10,0"/>
                            </Grid>
                        </StackPanel>

                        <TextBlock x:Name="AddAccountLblRegionText" Text="Region" FontSize="{DynamicResource FsLabel}" Foreground="{DynamicResource TextSecondaryBrush}" Margin="0,0,0,4"/>
                        <ComboBox x:Name="AddAccountRegionCombo" Style="{StaticResource Win11ComboBox}" Margin="0,0,0,10">
                            <ComboBoxItem Tag="auto" Content="Automaticky (doporučeno)"/>
                            <ComboBoxItem Tag="eu" Content="eu"/>
                            <ComboBoxItem Tag="eu2" Content="eu2"/>
                            <ComboBoxItem Tag="de" Content="de"/>
                            <ComboBoxItem Tag="us" Content="us"/>
                        </ComboBox>

                        <Border x:Name="AddAccountDexcomDisclaimersPanel" Visibility="Collapsed" Background="{DynamicResource SubPanelBgBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1" CornerRadius="6" Padding="10,8" Margin="0,0,0,10">
                            <StackPanel>
                                <TextBlock x:Name="AddAccountDexcomDisclaimerOneText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" Margin="0,0,0,4"/>
                                <TextBlock x:Name="AddAccountDexcomDisclaimerPredText" Text="" FontSize="{DynamicResource FsCaption}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap"/>
                            </StackPanel>
                        </Border>

                        <TextBlock x:Name="AddAccountErrorText" Text="" FontSize="{DynamicResource FsBody}" Foreground="#F43F5E" Margin="0,0,0,8" TextWrapping="Wrap" Visibility="Collapsed"/>
                        <UniformGrid Columns="2">
                            <Button x:Name="AddAccountCancelBtn" Content="Zrušit" Click="OnAddAccountCancelClick" Style="{StaticResource Win11Button}" Padding="12,8" Margin="0,0,5,0"/>
                            <Button x:Name="AddAccountSubmitBtn" Content="Připojit účet" Click="OnAddAccountSubmitClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,8" Margin="5,0,0,0"/>
                        </UniformGrid>
                    </StackPanel>
                </Border>
            </Grid>

            <!-- In-Window Dexcom Share Help Modal -->
            <Grid x:Name="ShareHelpOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnShareHelpOverlayBackdropClick">
                <Border Width="408" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="ShareHelpTitleText" Text="" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap" Margin="0,0,0,8"/>
                        <TextBlock x:Name="ShareHelpBodyText" Text="" FontSize="{DynamicResource FsBody}" Foreground="{DynamicResource TextCheckBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhBody}" Margin="0,0,0,14"/>
                        <Button x:Name="ShareHelpCloseBtn" Content="Zavřít" Click="OnShareHelpCloseClick" Style="{StaticResource Win11PrimaryButton}" Padding="14,8" HorizontalAlignment="Right"/>
                    </StackPanel>
                </Border>
            </Grid>

            <!-- In-Window Remove Account Confirmation Modal -->
            <Grid x:Name="RemoveAccountConfirmOverlay" Grid.RowSpan="2" Visibility="Collapsed" Background="#8C0B0F17" MouseLeftButtonDown="OnRemoveAccountOverlayBackdropClick">
                <Border Width="408" VerticalAlignment="Center" HorizontalAlignment="Center"
                        Background="{DynamicResource CardBgBrush}" BorderBrush="{DynamicResource WindowBorderBrush}"
                        BorderThickness="1" CornerRadius="10" Padding="18,16"
                        MouseLeftButtonDown="OnExitOverlayCardClick">
                    <StackPanel>
                        <TextBlock x:Name="RemoveAccountConfirmTitleText" Text="Odebrat účet?" FontSize="{DynamicResource FsModalTitle}" FontWeight="Bold" Foreground="{DynamicResource TextPrimaryBrush}" TextWrapping="Wrap"/>
                        <TextBlock x:Name="RemoveAccountConfirmBodyText" Text="" FontSize="{DynamicResource FsControl}" Foreground="{DynamicResource TextSecondaryBrush}" TextWrapping="Wrap" LineHeight="{DynamicResource LhControl}" Margin="0,10,0,16"/>
                        <UniformGrid Columns="2">
                            <Button x:Name="RemoveAccountConfirmCancelBtn" Content="Zrušit" Click="OnRemoveAccountConfirmCancelClick" Style="{StaticResource Win11Button}" Padding="12,8" Margin="0,0,5,0"/>
                            <Button x:Name="RemoveAccountConfirmYesBtn" Content="Odebrat účet" Click="OnRemoveAccountConfirmYesClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,8" Margin="5,0,0,0"/>
                        </UniformGrid>
                    </StackPanel>
                </Border>
            </Grid>
        </Grid>
        </Border>
    </Grid>
</Window>
`;

  const flyoutCs = `using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using LibreBar11.Models;
using LibreBar11.Services;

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
        public const string AppVersionLabel = "v1.3.32";
        public static string CurrentBaseVersionString => L.NormalizeBaseVersion(AppVersionLabel);

        public static bool ShouldShowWhatsNew(string? lastSeenVersion)
        {
            return !string.IsNullOrWhiteSpace(lastSeenVersion) &&
                   L.TryParseBaseVersion(lastSeenVersion, out _, out _, out _) &&
                   L.CompareBaseVersion(CurrentBaseVersionString, lastSeenVersion) > 0 &&
                   L.GetWhatsNewEntriesSince(lastSeenVersion, AppVersionLabel).Count > 0;
        }
        private const int WM_DISPLAYCHANGE = 0x007E;
        private const string ChangelogUrl = "https://github.com/frydrychjiri/LibreBar11/blob/main/CHANGELOG.md";
        private const string WebsiteUrl = "https://github.com/frydrychjiri/LibreBar11";
        private const string ReleasesUrl = "https://github.com/frydrychjiri/LibreBar11/releases";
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
        private static readonly Brush ActiveAgeBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush StaleDarkBrush = Freeze(Color.FromRgb(148, 163, 184));
        private static readonly Brush StaleLightBrush = Freeze(Color.FromRgb(100, 116, 139));
        private static readonly Brush ChartGridDarkBrush = Freeze(Color.FromArgb(40, 148, 163, 184));
        private static readonly Brush ChartGridLightBrush = Freeze(Color.FromArgb(46, 100, 116, 139));
        private static readonly Brush ChartAxisDarkBrush = Freeze(Color.FromRgb(148, 163, 184));
        private static readonly Brush ChartAxisLightBrush = Freeze(Color.FromRgb(100, 116, 139));
        private static readonly Brush ChartLineDarkBrush = Freeze(Color.FromRgb(96, 165, 250));
        private static readonly Brush ChartLineLightBrush = Freeze(Color.FromRgb(30, 64, 118));
        private static readonly Brush ChartBandBrush = Freeze(Color.FromArgb(26, 16, 185, 129));
        private static readonly Brush ChartTargetHighBrush = Freeze(Color.FromArgb(165, 245, 158, 11));
        private static readonly Brush ChartTargetLowBrush = Freeze(Color.FromArgb(165, 244, 63, 94));
        private static readonly Brush AlarmLowBgBrush = Freeze(Color.FromArgb(32, 244, 63, 94));
        private static readonly Brush AlarmHighBgBrush = Freeze(Color.FromArgb(32, 245, 158, 11));
        private static readonly Brush PredictiveAccentDarkBrush = Freeze(Color.FromRgb(96, 165, 250));
        private static readonly Brush PredictiveAccentLightBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush PredictiveBorderBrush = Freeze(Color.FromRgb(71, 130, 181));
        private static readonly Brush PredictiveBannerBgBrush = Freeze(Color.FromArgb(32, 45, 95, 139));
        private static readonly Brush ChartPredDarkBrush = Freeze(Color.FromRgb(6, 182, 212));
        private static readonly Brush ChartPredLightBrush = Freeze(Color.FromRgb(139, 92, 246));
        private static readonly DoubleCollection ChartGridDash = CreateFrozenDash(2, 3);
        private static readonly DoubleCollection ChartTargetDash = CreateFrozenDash(4, 4);
        private static readonly DoubleCollection ChartPredDash = CreateFrozenDash(3, 3);
        private static readonly Brush ActiveLangBgBrush = Freeze(Color.FromRgb(45, 95, 139));
        private static readonly Brush ActiveLangHoverBrush = Freeze(Color.FromRgb(55, 112, 163));
        private static readonly Brush ActiveLangBorderBrush = Freeze(Color.FromRgb(71, 130, 181));
        private static readonly Brush ActiveLangFgBrush = Freeze(Color.FromRgb(248, 250, 252));
        private static readonly Brush TransparentBrush = Freeze(Colors.Transparent);

        private readonly AppConfig _config;
        private readonly AppConfig _savedSnapshot;
        private readonly List<Button> _wizLanguageButtons = new();
        private readonly DispatcherTimer _saveFeedbackTimer;
        private readonly DispatcherTimer _copyFeedbackTimer;
        private Button? _copyFeedbackBtn;
        private bool _supportRevealed;
        private string? _selectedSupportMethod;
        private Button? _wizAutoLangButton;
        private bool _isInitializing = true;
        private bool _isAccountConnected;
        private bool _showingSavedFeedback;
        private bool _isDarkTheme = true;
        private bool _hasAppliedTheme;
        private bool _isWhatsNewPending;
        private string _whatsNewSinceVersion = string.Empty;
        private bool _isUpdateBannerPending;
        private bool _snoozedUpdateBannerForCurrentOpen;
        private bool _isWizardActive;
        private bool _isWizardConnecting;
        private bool _isCheckingUpdates;
        private bool _isDownloadingUpdate;
        private string _updateInstallStatusMessage = string.Empty;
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

        private enum SettingsHelpTopic { None, Connection, WidgetProps, TrendArrowMode, PollInterval, StaleMinutes, Alarms, PredictiveAlarms, GeneralUpdates }
        private SettingsHelpTopic _activeHelpTopic = SettingsHelpTopic.None;
        private SettingsHelpTopic _activeWizHelpTopic = SettingsHelpTopic.None;

        private bool _dismissOnExternalInteraction;
        private DateTime _shownWithoutActivationUtc = DateTime.MinValue;
        private DateTime _keepOpenOnExplorerLaunchUntilUtc = DateTime.MinValue;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;

        public bool IsDataTabVisible => _activeTabIndex == 0 && !_isWizardActive;
        public bool IsWizardActive => _isWizardActive;
        public bool IsUpdateBannerPending => _isUpdateBannerPending;
        public bool IsDownloadingUpdate => _isDownloadingUpdate;
        public bool CurrentIncludeBetaPreference => IncludeBetaUpdatesCheck.IsChecked == true;

        public event Action<bool>? ConfigSaved;
        public event Action? SettingsLivePreviewRequested;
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
            ApplyTheme(ResolveIsDarkTheme());
            ShowDataTab();

            IsVisibleChanged += (_, e) =>
            {
                if (e.NewValue is bool visible && !visible)
                    HandleWindowHideOrMinimizeCleanup();
            };

            StateChanged += (_, _) =>
            {
                if (WindowState == WindowState.Minimized)
                    HandleWindowHideOrMinimizeCleanup();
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
                if (_isWizardActive || _isDownloadingUpdate || _config.CloseWindowOnlyWithX || DateTime.UtcNow < _keepOpenOnExplorerLaunchUntilUtc || IsCredentialInputFocused())
                    return; // Keep wizard, update handoff, Explorer launch guard, credential inputs, or X-close-only window open on focus loss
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

        private void OnExternalInteractionDetected(IntPtr _)
        {
            if (!Dispatcher.CheckAccess())
            {
                Dispatcher.BeginInvoke(() => OnExternalInteractionDetected(IntPtr.Zero));
                return;
            }
            if (!_dismissOnExternalInteraction) return;
            if (!IsVisible || Opacity < 0.99 || IsActive || _isWizardActive || _isDownloadingUpdate || _config.CloseWindowOnlyWithX || DateTime.UtcNow < _keepOpenOnExplorerLaunchUntilUtc || IsCredentialInputFocused())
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

        private void PrepareOffscreenHide()
        {
            SetExternalDismissWatch(false);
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

        private bool ResolveIsDarkTheme() => _config.Theme switch
        {
            TaskbarThemeMode.Dark => true,
            TaskbarThemeMode.Light => false,
            _ => Win32TaskbarHelper.IsWindowsTaskbarDark()
        };

        public bool ApplyTheme(bool isDark)
        {
            if (_hasAppliedTheme && _isDarkTheme == isDark) return false;
            _hasAppliedTheme = true;
            _isDarkTheme = isDark;
            if (isDark)
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["WindowBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["HeaderBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["SubPanelBgBrush"] = Freeze(Color.FromRgb(20, 24, 32));
                Resources["InputBgBrush"] = Freeze(Color.FromRgb(20, 24, 32));
                Resources["InputBorderBrush"] = Freeze(Color.FromRgb(51, 60, 77));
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
                Resources["ComboItemHoverBrush"] = Freeze(Color.FromRgb(45, 53, 68));
                Resources["ScrollThumbBrush"] = Freeze(Color.FromRgb(59, 68, 84));
                Resources["ScrollThumbHoverBrush"] = Freeze(Color.FromRgb(85, 98, 122));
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
                Resources["ComboItemHoverBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["ScrollThumbBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["ScrollThumbHoverBrush"] = Freeze(Color.FromRgb(148, 163, 184));
            }
            UpdateTabButtons();
            UpdateWizardLanguageButtonsState();
            _lastChartSignature = string.Empty;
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
            foreach (string line in raw.Split(new[] { "\\r\\n", "\\n" }, StringSplitOptions.RemoveEmptyEntries))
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
                GeneralExpander.IsExpanded = _config.ExpandGeneralSection;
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
            if (_isUpdateBannerPending && !_snoozedUpdateBannerForCurrentOpen && _pendingUpdateDownload != null)
            {
                WhatsNewPanel.Visibility = Visibility.Collapsed;
                UpdateAvailablePanel.Visibility = Visibility.Visible;
                TrendCanvas.Visibility = Visibility.Collapsed;
            }
            else if (_isWhatsNewPending)
            {
                WhatsNewPanel.Visibility = Visibility.Visible;
                UpdateAvailablePanel.Visibility = Visibility.Collapsed;
                TrendCanvas.Visibility = Visibility.Collapsed;
            }
            else
            {
                WhatsNewPanel.Visibility = Visibility.Collapsed;
                UpdateAvailablePanel.Visibility = Visibility.Collapsed;
                TrendCanvas.Visibility = Visibility.Visible;
                if (_lastChartHistory != null)
                {
                    _lastChartSignature = string.Empty;
                    DrawChart(_lastChartHistory, _lastChartWindowStart, _lastChartWindowEnd, _lastChartHours, _lastChartUseMmol, _lastChartPredAvailable, _lastChartPredCurve);
                }
            }
        }

        public void SetWhatsNewPending(bool pending, string? sinceVersion = null)
        {
            _isWhatsNewPending = pending;
            if (pending)
            {
                if (!string.IsNullOrWhiteSpace(sinceVersion))
                    _whatsNewSinceVersion = sinceVersion.Trim();
                else if (!string.IsNullOrWhiteSpace(_config.LastSeenWhatsNewVersion))
                    _whatsNewSinceVersion = _config.LastSeenWhatsNewVersion.Trim();
                WhatsNewBodyList.ItemsSource = L.GetWhatsNewEntriesSince(_whatsNewSinceVersion, AppVersionLabel);
            }
            else
            {
                _whatsNewSinceVersion = string.Empty;
                WhatsNewBodyList.ItemsSource = null;
            }
            SyncDataOverlayVisibility();
        }

        private void OnWhatsNewDismissClick(object sender, RoutedEventArgs e)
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
            SetWhatsNewPending(false);
        }

        private void OnScrollViewerPreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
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
            _config.ExpandGeneralSection = GeneralExpander.IsExpanded;
            _savedSnapshot.ExpandConnectionSection = _config.ExpandConnectionSection;
            _savedSnapshot.ExpandWidgetSection = _config.ExpandWidgetSection;
            _savedSnapshot.ExpandTargetChartSection = _config.ExpandTargetChartSection;
            _savedSnapshot.ExpandAlarmsSection = _config.ExpandAlarmsSection;
            _savedSnapshot.ExpandPredictiveAlarmsSection = _config.ExpandPredictiveAlarmsSection;
            _savedSnapshot.ExpandGeneralSection = _config.ExpandGeneralSection;
            _savedSnapshot.Save();
        }

        private void OnAboutHelpExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutHelpSection = AboutHelpExpander.IsExpanded;
            _savedSnapshot.ExpandAboutHelpSection = _config.ExpandAboutHelpSection;
            _savedSnapshot.Save();
        }

        private void OnAboutContactExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutContactSection = AboutContactExpander.IsExpanded;
            _savedSnapshot.ExpandAboutContactSection = _config.ExpandAboutContactSection;
            _savedSnapshot.Save();
        }

        private void OnAboutLinksExpanderChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing) return;
            _config.ExpandAboutLinksSection = AboutLinksExpander.IsExpanded;
            _savedSnapshot.ExpandAboutLinksSection = _config.ExpandAboutLinksSection;
            _savedSnapshot.Save();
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
            KeepBorderOnTimedSnoozeCheck.Checked += onNonVisualCheck;
            KeepBorderOnTimedSnoozeCheck.Unchecked += onNonVisualCheck;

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
            if (_draftProfiles.Count > 0)
            {
                _config.Profiles = _draftProfiles.Select(p => p.Clone()).ToList();
            }

            UpdateHeaderPatientVisibility();
            ApplyTheme(ResolveIsDarkTheme());
            ApplyFontScale(_config.FontSize);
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
            if ((BlinkAlarmCheck.IsChecked == true) != _savedSnapshot.BlinkOnAlarm) return true;
            var selAlarmVisualMode = AlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;
            if (selAlarmVisualMode != _savedSnapshot.AlarmVisualMode) return true;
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
            if ((ShowWhatsNewCheck.IsChecked == true) != _savedSnapshot.ShowWhatsNewAfterUpdate) return true;
            if ((CloseWindowOnlyWithXCheck.IsChecked == true) != _savedSnapshot.CloseWindowOnlyWithX) return true;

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
                HelpGeneralUpdatesBtn.ToolTip = helpTip;
                WizHelpPredictiveAlarmsBtn.ToolTip = helpTip;
                SettingsHelpBackBtn.Content = L.T("BtnBackToSettings");
                WizHelpBackBtn.Content = "← " + L.T("WizBack");

                SecAlarmsText.Text = L.T("SecAlarms");
                SecPredictiveAlarmsText.Text = L.T("SecPredictiveAlarms");
                LblSnoozeMinText.Text = L.T("LblSnoozeMin");
                BlinkAlarmCheck.Content = L.T("ChkBlinkAlarm");
                AlarmModeBlinkRadio.Content = L.T("RadAlarmModeBlink");
                AlarmModeSolidRadio.Content = L.T("RadAlarmModeSolid");
                PredictiveAlarmsCheck.Content = L.T("ChkPredictiveAlarms");
                LblPredictiveThresholdSourceText.Text = L.T("LblPredictiveThresholdSource");
                SetComboItemText(PredictiveThresholdSourceCombo, 0, L.T("PredSourceAlarms"));
                SetComboItemText(PredictiveThresholdSourceCombo, 1, L.T("PredSourceTarget"));
                SetComboItemText(PredictiveLeadCombo, 0, L.F("PredictiveLeadOptionFmt", 10));
                SetComboItemText(PredictiveLeadCombo, 1, L.F("PredictiveLeadOptionFmt", 15));
                SetComboItemText(PredictiveLeadCombo, 2, L.F("PredictiveLeadOptionFmt", 20));
                SetComboItemText(PredictiveLeadCombo, 3, L.F("PredictiveLeadOptionFmt", 30));
                ShowOverFullscreenOnAlarmCheck.Content = L.T(AlarmModeSolidRadio.IsChecked == true ? "ChkShowOverFullscreenOnAlarmSolid" : "ChkShowOverFullscreenOnAlarm");
                KeepBorderOnTimedSnoozeCheck.Content = L.T("ChkKeepBorderOnTimedSnooze");

                SecGeneralText.Text = L.T("SecGeneral");
                LblLanguageText.Text = L.T("LblLanguage");
                LblThemeText.Text = L.T("LblTheme");
                SetComboItemText(ThemeCombo, 0, L.T("ThemeAuto"));
                SetComboItemText(ThemeCombo, 1, L.T("ThemeDark"));
                SetComboItemText(ThemeCombo, 2, L.T("ThemeLight"));
                LblFontSizeText.Text = L.T("LblFontSize");
                SetComboItemText(FontSizeCombo, 0, L.T("FontSizeMinimalist"));
                SetComboItemText(FontSizeCombo, 1, L.T("FontSizeLarger"));
                SetComboItemText(FontSizeCombo, 2, L.T("FontSizeLargest"));
                LblSensorDurationText.Text = L.T("LblSensorDuration");
                SetComboItemText(SensorDurationCombo, 0, L.T("SensorDuration15"));
                SetComboItemText(SensorDurationCombo, 1, L.T("SensorDuration14"));
                AutoStartCheck.Content = L.T("ChkAutoStart");
                IncludeBetaUpdatesCheck.Content = L.T("ChkIncludeBeta");
                ShowWhatsNewCheck.Content = L.T("ChkShowWhatsNew");
                CloseWindowOnlyWithXCheck.Content = L.T("ChkCloseWindowOnlyWithX");
                CloseWindowOnlyWithXCheck.ToolTip = L.T("ChkCloseWindowOnlyWithXTip");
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
                    WhatsNewBodyList.ItemsSource = L.GetWhatsNewEntriesSince(sinceVer, AppVersionLabel);
                }
                WhatsNewDismissBtn.Content = L.T("WhatsNewDismissBtn");
                if (_updateInstallStatusIsError)
                    _updateInstallStatusMessage = L.T("UpdateInstallError");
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
                SetComboItemText(WizThemeCombo, 0, L.T("ThemeAuto"));
                SetComboItemText(WizThemeCombo, 1, L.T("ThemeDark"));
                SetComboItemText(WizThemeCombo, 2, L.T("ThemeLight"));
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
                WizBlinkAlarmCheck.Content = L.T("ChkBlinkAlarm");
                WizAlarmModeBlinkRadio.Content = L.T("RadAlarmModeBlink");
                WizAlarmModeSolidRadio.Content = L.T("RadAlarmModeSolid");
                WizBack5Btn.Content = L.T("WizBack");
                WizNext5Btn.Content = L.T("WizNext");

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
                if (LanguageCombo.Items.Count > 0 && LanguageCombo.Items[0] is ComboBoxItem autoItem && autoItem.Content is StackPanel sp && sp.Children.Count > 1 && sp.Children[1] is TextBlock tb)
                    tb.Text = autoText;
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

            if (!string.IsNullOrEmpty(targetTab) && !_isWizardActive)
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

            int seq = ++_showSequence;
            SyncWindowTopmost();
            Opacity = 0;
            Left = -10000;
            Top = -10000;
            if (!IsVisible)
                Show();
            UpdateLayout();

            Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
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
            TabChanged?.Invoke();
        }

        public void ShowSettingsTab()
        {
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
            TabChanged?.Invoke();
        }

        public void ShowAboutTab()
        {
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
            CloseSettingsHelp();
            CloseWizHelp();
            SetWizardActive(true);
            _isWizardConnecting = false;
            _wizardAddAccountMode = false;
            _wizardHasPendingNameEdit = false;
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
            _wizardStep = Math.Clamp(step, 1, 8);
            WizStep1Panel.Visibility = _wizardStep == 1 ? Visibility.Visible : Visibility.Collapsed;
            WizStep2Panel.Visibility = _wizardStep == 2 ? Visibility.Visible : Visibility.Collapsed;
            WizStep3Panel.Visibility = _wizardStep == 3 ? Visibility.Visible : Visibility.Collapsed;
            WizStep4Panel.Visibility = _wizardStep == 4 ? Visibility.Visible : Visibility.Collapsed;
            WizStep5Panel.Visibility = _wizardStep == 5 ? Visibility.Visible : Visibility.Collapsed;
            WizStep6Panel.Visibility = _wizardStep == 6 ? Visibility.Visible : Visibility.Collapsed;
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
            WizardPanel.ScrollToTop();
            if (_wizardStep == 5 && WizBlinkAlarmCheck.IsChecked == true)
                WizardAlarmDemoRequested?.Invoke(GetSelectedWizAlarmVisualMode());
            else
                WizardAlarmDemoStopped?.Invoke();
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
                Foreground = Freeze(Color.FromRgb(0x10, 0xB9, 0x81)),
                TextWrapping = TextWrapping.Wrap
            };
            tb.SetResourceReference(TextBlock.FontSizeProperty, "FsSection");
            return new Border
            {
                Background = Freeze(Color.FromArgb(0x1A, 0x10, 0xB9, 0x81)),
                BorderBrush = Freeze(Color.FromArgb(0x4D, 0x10, 0xB9, 0x81)),
                BorderThickness = new Thickness(1),
                CornerRadius = new CornerRadius(8),
                Padding = new Thickness(12, 8, 12, 8),
                Margin = new Thickness(0, 0, 8, 6),
                Child = tb
            };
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
                    Cursor = Cursors.Hand,
                    Margin = new Thickness(2),
                    Padding = count <= 2 ? new Thickness(8, 6, 8, 6) : new Thickness(6, 5, 6, 5),
                    BorderThickness = new Thickness(1),
                    HorizontalAlignment = HorizontalAlignment.Stretch,
                    HorizontalContentAlignment = HorizontalAlignment.Left,
                    ToolTip = sum != null && !string.IsNullOrEmpty(sum.ValueText) ? $"{label} · {sum.ValueText}" : label
                };
                btn.SetResourceReference(Button.BackgroundProperty, isActive ? "TabActiveBgBrush" : "TransparentBrush");
                btn.SetResourceReference(Button.BorderBrushProperty, isActive ? "BorderSubtleBrush" : "TransparentBrush");
                if (!isActive)
                    btn.Background = TransparentBrush;

                var row = new Grid();
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
                row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });

                Color dotColor = Colors.SlateGray;
                try { dotColor = (Color)ColorConverter.ConvertFromString(dotHex); } catch { }
                var dot = new Ellipse
                {
                    Width = count <= 2 ? 8 : 7,
                    Height = count <= 2 ? 8 : 7,
                    Fill = Freeze(dotColor),
                    VerticalAlignment = VerticalAlignment.Center,
                    Margin = new Thickness(0, 0, count <= 2 ? 6 : 5, 0)
                };
                Grid.SetColumn(dot, 0);
                row.Children.Add(dot);

                var txt = new TextBlock
                {
                    Text = label,
                    FontSize = count <= 2 ? 12.5 : 11.5,
                    FontWeight = isActive ? FontWeights.SemiBold : FontWeights.Normal,
                    TextTrimming = TextTrimming.CharacterEllipsis,
                    VerticalAlignment = VerticalAlignment.Center
                };
                txt.SetResourceReference(TextBlock.ForegroundProperty, isActive ? "TextPrimaryBrush" : "TextSecondaryBrush");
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
                else if (count == 3 && idx == 2)
                {
                    Grid.SetRow(btn, 1);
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
                BlinkAlarmCheck.IsChecked = _config.BlinkOnAlarm;
                AlarmModeBlinkRadio.IsChecked = _config.AlarmVisualMode != AlarmVisualMode.Solid;
                AlarmModeSolidRadio.IsChecked = _config.AlarmVisualMode == AlarmVisualMode.Solid;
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
                ShowWhatsNewCheck.IsChecked = _config.ShowWhatsNewAfterUpdate;
                CloseWindowOnlyWithXCheck.IsChecked = _config.CloseWindowOnlyWithX;
                SyncWindowTopmost();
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
                WizMoreLanguagesExpander.IsExpanded = _config.Language is AppLanguage.De or AppLanguage.Es or AppLanguage.Pl;
                WizThemeCombo.SelectedIndex = _config.Theme switch
                {
                    TaskbarThemeMode.Auto => 0,
                    TaskbarThemeMode.Dark => 1,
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
                WizBlinkAlarmCheck.IsChecked = _config.BlinkOnAlarm;
                WizAlarmModeBlinkRadio.IsChecked = _config.AlarmVisualMode != AlarmVisualMode.Solid;
                WizAlarmModeSolidRadio.IsChecked = _config.AlarmVisualMode == AlarmVisualMode.Solid;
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
            WizAlarmModePanel.IsEnabled = alarmsEnabled;
            WizAlarmModePanel.Opacity = alarmsEnabled ? 1.0 : 0.45;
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
            bool solidMode = AlarmModeSolidRadio.IsChecked == true;
            bool predEnabled = PredictiveAlarmsCheck.IsChecked == true;

            AlarmSectionControlsPanel.IsEnabled = alarmsEnabled;
            AlarmSectionControlsPanel.Opacity = alarmsEnabled ? 1.0 : 0.45;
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
                ("pl", "pl", "Polski")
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
                _ => "auto"
            };

            foreach (var btn in _wizLanguageButtons)
            {
                bool isActive = string.Equals(btn.Tag as string, activeCode, StringComparison.Ordinal);
                if (isActive)
                {
                    btn.Background = ActiveLangBgBrush;
                    btn.BorderBrush = ActiveLangBorderBrush;
                    btn.Foreground = ActiveLangFgBrush;
                    btn.Resources["ButtonHoverBrush"] = ActiveLangHoverBrush;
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
                _ => TaskbarThemeMode.Light
            };
            ApplyTheme(ResolveIsDarkTheme());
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
            _config.SensorDurationDays = WizSensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
            WizardLivePreviewRequested?.Invoke();
        }

        private void OnWizStep1NextClick(object sender, RoutedEventArgs e)
        {
            _config.SensorDurationDays = WizSensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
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
            _config.SensorDurationDays = WizSensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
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
            _config.BlinkOnAlarm = WizBlinkAlarmCheck.IsChecked == true;
            _config.AlarmVisualMode = GetSelectedWizAlarmVisualMode();
        }

        private AlarmVisualMode GetSelectedWizAlarmVisualMode() =>
            WizAlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;

        private void OnWizBlinkAlarmCheckChanged(object sender, RoutedEventArgs e)
        {
            SyncWizardAlarmControls();
            if (_isInitializing || _wizardStep != 5) return;
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
            if (WizBlinkAlarmCheck.IsChecked == true)
                WizardAlarmDemoRequested?.Invoke(GetSelectedWizAlarmVisualMode());
            else
                WizardAlarmDemoStopped?.Invoke();
        }

        private void OnWizAlarmModeRadioChanged(object sender, RoutedEventArgs e)
        {
            if (_isInitializing || _wizardStep != 5) return;
            ApplyWizStep5ToConfig();
            WizardLivePreviewRequested?.Invoke();
            if (WizBlinkAlarmCheck.IsChecked == true)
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
            SetWizardStep(7);
        }

        private void OnWizBack7Click(object sender, RoutedEventArgs e) => SetWizardStep(6);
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
            _config.SensorDurationDays = WizSensorDurationCombo.SelectedIndex == 1 ? 14 : 15;
            _config.ShowPatientNameInHeader = WizShowNameHeaderCheck.IsChecked == true;
            _config.ShowWhatsNewAfterUpdate = WizShowWhatsNewCheck.IsChecked == true;
            _config.StartWithWindows = WizAutoStartCheck.IsChecked == true;
            _config.HasCompletedOnboarding = true;
            _config.LastSeenWhatsNewVersion = CurrentBaseVersionString;
            _config.LastSeenChangelogVersion = AppVersionLabel;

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

            ApplyTheme(ResolveIsDarkTheme());
            bool multiProfile = _config.Profiles != null && _config.Profiles.Count >= 2;
            if (isShareDataMissing)
            {
                DataStatusFooter.Text = L.T("ShareMissingFooter");
                FooterShareHelpBtn.Visibility = Visibility.Visible;
                DataStatusFooter.Foreground = AmberAccent;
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
                    DataStatusFooter.Foreground = isAuthError ? RoseAccent : AmberAccent;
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
            bool isStale = _config.EnableStaleGrayout && reading.AgeMinutes >= _config.StaleMinutes;
            bool suppressVisual = isStale || isExpired;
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
                ? (_isDarkTheme ? StaleDarkBrush : StaleLightBrush)
                : showLowColor
                    ? RoseAccent
                    : showHighColor
                        ? AmberAccent
                        : GreenAccent;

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
                AlarmBanner.BorderBrush = isAlarmLow ? RoseAccent : AmberAccent;
                AlarmBanner.Background = isAlarmLow ? AlarmLowBgBrush : AlarmHighBgBrush;
                AlarmBannerTitle.Foreground = isAlarmLow ? RoseAccent : AmberAccent;
                AlarmBannerTitle.Text = isAlarmLow
                    ? L.F("AlarmBannerLow", valStr, unitStr)
                    : L.F("AlarmBannerHigh", valStr, unitStr);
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
                    AlarmBannerSub.Text = L.T(_config.AlarmVisualMode == AlarmVisualMode.Solid ? "AlarmBannerSolidSub" : "AlarmBannerBlinkingSub");
                    SnoozeMinBtn.Content = L.F("BtnSnoozeMinutesShort", _config.SnoozeMinutes);
                    SnoozeMinBtn.Visibility = Visibility.Visible;
                    AckAlarmBtn.Visibility = Visibility.Visible;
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
                AlarmBanner.BorderBrush = _isDarkTheme ? PredictiveAccentDarkBrush : PredictiveBorderBrush;
                AlarmBanner.Background = PredictiveBannerBgBrush;
                AlarmBannerTitle.Foreground = _isDarkTheme ? PredictiveAccentDarkBrush : PredictiveAccentLightBrush;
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
            bool isExpired = reading.IsSensorExpired(_config.SensorDurationDays);
            bool isStale = _config.EnableStaleGrayout && reading.AgeMinutes >= _config.StaleMinutes;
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
            bool suppressVisual = isStale || isExpired;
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
                ? (_isDarkTheme ? StaleDarkBrush : StaleLightBrush)
                : ActiveAgeBrush;
            if (!ReferenceEquals(KpiAgeText.Foreground, targetAgeBrush))
                KpiAgeText.Foreground = targetAgeBrush;

            if (isStale)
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
            string chartSig = $"{(int)Math.Round(w)}x{(int)Math.Round(h)}|{_isDarkTheme}|{useMmol}|{chartHours}|{_config.TargetLowMgDl}|{_config.TargetHighMgDl}|{_config.LowThresholdMgDl}|{_config.HighThresholdMgDl}|{windowStart.ToUnixTimeSeconds() / 60}|{windowEnd.ToUnixTimeSeconds() / 60}|{history.Count}|{ptsHash}|{axisFs:0.0}|{showFutureZone}|{nowLbl}|{predAvailable}|{predHash}";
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

            Brush gridBrush = _isDarkTheme ? ChartGridDarkBrush : ChartGridLightBrush;
            Brush axisTextBrush = _isDarkTheme ? ChartAxisDarkBrush : ChartAxisLightBrush;
            Brush polyStroke = _isDarkTheme ? ChartLineDarkBrush : ChartLineLightBrush;

            if (showFutureZone && futurePlotW > 4.0)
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
                Fill = ChartBandBrush
            };
            Canvas.SetLeft(band, padLeft);
            Canvas.SetTop(band, targetHighY);
            TrendCanvas.Children.Add(band);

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
                    Stroke = ChartTargetHighBrush,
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
                    Stroke = ChartTargetLowBrush,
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
                    Brush predStrokeBrush = _isDarkTheme ? ChartPredDarkBrush : ChartPredLightBrush;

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

            bool prevUiBeta = IncludeBetaUpdatesCheck.IsChecked == true;
            _config.CopyFrom(_savedSnapshot);
            L.SetLanguage(_config.Language);
            _saveFeedbackTimer.Stop();
            _showingSavedFeedback = false;
            ConnectionActionNotice.Visibility = Visibility.Collapsed;
            LoadFromConfig();
            ApplyTheme(ResolveIsDarkTheme());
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
                            tb.Foreground = _isDarkTheme ? ChartLineDarkBrush : ActiveAgeBrush;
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
            }
            else if (topic == SettingsHelpTopic.PredictiveAlarms)
            {
                titleBlock.Text = L.T("HelpPredictiveTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveMainLead"), L.T("HelpPredictiveMainBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveSourceLead"), L.T("HelpPredictiveSourceBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpPredictiveLeadLead"), L.T("HelpPredictiveLeadBody")));
            }
            else if (topic == SettingsHelpTopic.GeneralUpdates)
            {
                titleBlock.Text = L.T("HelpGeneralUpdatesTitle");
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpBetaLead").TrimEnd(':', ' '), L.T("HelpBetaBody")));
                bodyHost.Children.Add(MakeInfoCard(L.T("HelpUpdatesLead").TrimEnd(':', ' '), L.T("HelpUpdatesBody")));
            }
        }

        private void HandleWindowHideOrMinimizeCleanup()
        {
            WizardAlarmDemoStopped?.Invoke();
            CloseSettingsHelp();
            CloseWizHelp();
            ResetSupportSectionState();
            ResetAboutUpdateStatusState();
            if (_snoozedUpdateBannerForCurrentOpen)
            {
                _snoozedUpdateBannerForCurrentOpen = false;
                SyncDataOverlayVisibility();
            }
            DiscardUnsavedSettings(onlyIfDirty: true);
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

            _config.BlinkOnAlarm = BlinkAlarmCheck.IsChecked == true;
            _config.AlarmVisualMode = AlarmModeSolidRadio.IsChecked == true ? AlarmVisualMode.Solid : AlarmVisualMode.Blink;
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
            _config.ShowWhatsNewAfterUpdate = ShowWhatsNewCheck.IsChecked == true;
            _config.CloseWindowOnlyWithX = CloseWindowOnlyWithXCheck.IsChecked == true;
            SyncWindowTopmost();
            _config.ExpandConnectionSection = ConnectionExpander.IsExpanded;
            _config.ExpandWidgetSection = WidgetPropsExpander.IsExpanded;
            _config.ExpandTargetChartSection = TargetsChartExpander.IsExpanded;
            _config.ExpandAlarmsSection = AlarmsExpander.IsExpanded;
            _config.ExpandPredictiveAlarmsSection = PredictiveAlarmsExpander.IsExpanded;
            _config.ExpandGeneralSection = GeneralExpander.IsExpanded;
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
            _config.Save();
            _savedSnapshot.CopyFrom(_config);
            LoadFromConfig();
            ApplyTheme(ResolveIsDarkTheme());
            RefreshTranslations();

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
            _updateInstallStatusMessage = L.T("UpdateInstallError");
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
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            if (result != null && result.Status == UpdateCheckStatus.UpdateAvailable)
            {
                string prevTag = _pendingUpdateDownload?.LatestTag ?? string.Empty;
                _pendingUpdateDownload = result;
                if (showDataPanel && !string.Equals(prevTag, result.LatestTag ?? string.Empty, StringComparison.OrdinalIgnoreCase))
                    _snoozedUpdateBannerForCurrentOpen = false;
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
                    ? RoseAccent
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
                UpdatePanelChangesList.ItemsSource = null;
                return;
            }

            string verDisplay = !string.IsNullOrWhiteSpace(_pendingUpdateDownload.LatestVersionDisplay)
                ? _pendingUpdateDownload.LatestVersionDisplay
                : UpdateCheckerService.CleanVersionDisplay(_pendingUpdateDownload.LatestTag ?? AppVersionLabel);
            UpdatePanelTitleText.Text = L.F("UpdatePanelHeadline", verDisplay);
            UpdatePanelSubText.Text = L.T("UpdatePanelChangesIntro");

            var notes = _pendingUpdateDownload.ChangeNotes != null && _pendingUpdateDownload.ChangeNotes.Count > 0
                ? _pendingUpdateDownload.ChangeNotes
                : new List<string> { L.T("UpdatePanelFallbackNote") };
            UpdatePanelChangesList.ItemsSource = notes;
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
                        ? RoseAccent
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
                            ? RoseAccent
                            : (Brush)Resources["TextSecondaryBrush"];
                    }
                    else
                    {
                        string tag = _lastManualCheckResult.LatestTag ?? AppVersionLabel;
                        AboutUpdateStatusText.Text = L.F("UpdateAvailable", tag);
                        AboutUpdateStatusText.Foreground = GreenAccent;
                    }
                    AboutDownloadUpdateBtn.Visibility = Visibility.Visible;
                    break;
                }
                case UpdateCheckStatus.UpToDate:
                    if (!string.IsNullOrWhiteSpace(_lastManualCheckResult.NewerPrereleaseTag))
                    {
                        AboutUpdateStatusText.Text = L.F("UpdateUpToDateMainOnly", AppVersionLabel);
                        AboutUpdateStatusText.Foreground = GreenAccent;
                        AboutUpdateBetaHintText.Text = L.F("UpdateBetaAvailableHint", _lastManualCheckResult.NewerPrereleaseTag);
                        AboutUpdateBetaHintText.Visibility = Visibility.Visible;
                    }
                    else
                    {
                        AboutUpdateStatusText.Text = L.F("UpdateUpToDate", AppVersionLabel);
                        AboutUpdateStatusText.Foreground = GreenAccent;
                    }
                    break;
                case UpdateCheckStatus.RepoPrivateOrNoReleases:
                    AboutUpdateStatusText.Text = L.T("UpdateRepoPrivate");
                    AboutUpdateStatusText.Foreground = (Brush)Resources["TextSecondaryBrush"];
                    break;
                default:
                    AboutUpdateStatusText.Text = L.F("UpdateCheckError", _lastManualCheckResult.ErrorDetail ?? "Error");
                    AboutUpdateStatusText.Foreground = RoseAccent;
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
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            else if (_updateInstallStatusIsError)
            {
                _updateInstallStatusMessage = string.Empty;
                _updateInstallStatusIsError = false;
                _updateProgressVisible = false;
                _updateProgressIndeterminate = false;
            }
            RenderUpdatePanelTexts();
            RenderUpdateStatus();
        }

        private void OnHideClick(object sender, RoutedEventArgs e)
        {
            CollapseConfirmOverlays();
            HandleWindowHideOrMinimizeCleanup();
            if (_config.HasCompletedOnboarding)
                SetWizardActive(false);
            PrepareOffscreenHide();
            Hide();
            Win32TaskbarHelper.RefreshForegroundLocationHook();
            ClosedOrHidden?.Invoke();
        }

        public void HideForDisplayChange()
        {
            if (!IsVisible) return;
            CollapseConfirmOverlays();
            HandleWindowHideOrMinimizeCleanup();
            if (_config.HasCompletedOnboarding)
                SetWizardActive(false);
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
                    string args = $"/select,\\"{exePath}\\"";
                    Process.Start(new ProcessStartInfo("explorer.exe", args) { UseShellExecute = true });
                }
                else
                {
                    string dir = AppConfig.AppDataDirectory;
                    if (Directory.Exists(dir))
                        Process.Start(new ProcessStartInfo("explorer.exe", $"\\"{dir}\\"") { UseShellExecute = true });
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
`;

  const appXaml = `<Application x:Class="LibreBar11.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             ShutdownMode="OnExplicitShutdown">
</Application>
`;

  const appCs = `using System;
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
        private enum AlarmKind { None, Low, CriticalLow, High }
        private enum PredictiveDirection { None = 0, Low = -1, High = 1 }

        private const string AppUserModelId = "LibreBar11.App";
        private const string SingleInstanceMutexName = "Local\\\\LibreBar11_SingleInstance";
        private const string ActivateInstanceEventName = "Local\\\\LibreBar11_ActivateEvent";
        private const string UpdateHandoffReadyEventName = "Local\\\\LibreBar11_UpdateReadyEvent";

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
            public PredictiveDirection ActivePredictiveDirection { get; set; } = PredictiveDirection.None;
            public double ActivePredictiveMgDl { get; set; }
            public int ActivePredictiveMinutesToCross { get; set; }
            public DateTimeOffset? PredictiveCooldownUntilUtc { get; set; }
            public bool LastFetchFailed { get; set; }
            public bool LastFetchAuthError { get; set; }
            public bool ShareDataMissing { get; set; }
            public int ConsecutiveFetchFailures { get; set; }
            public bool LastVisualSuppressed { get; set; }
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
        private DispatcherTimer _pollTimer = null!;
        private DispatcherTimer _dexcomPollTimer = null!;
        private DispatcherTimer _ageTimer = null!;
        private DispatcherTimer _blinkTimer = null!;
        private DispatcherTimer _dailyUpdateTimer = null!;
        private DispatcherTimer _wizardDemoTimer = null!;
        private bool _wizardDemoActive;
        private AlarmVisualMode _wizardDemoMode = AlarmVisualMode.Blink;

        private bool _isShuttingDown;
        private bool _isSyncingWidgets;
        private bool _isUpdatingTaskbarPosition;
        private bool _pendingPositionForceAnchor;

        private GlucoseReading? _latestReading;
        private string _lastStatusNote = string.Empty;
        private AlarmKind _activeAlarmKind = AlarmKind.None;
        private int _lastEvaluatedLowThresholdMgDl;
        private int _lastEvaluatedHighThresholdMgDl;
        private bool _isLowAlarmSnoozedUntilNextCross;
        private bool _isHighAlarmSnoozedUntilNextCross;
        private DateTimeOffset? _snoozeUntilUtc;
        private PredictiveDirection _activePredictiveDirection = PredictiveDirection.None;
        private double _activePredictiveMgDl;
        private int _activePredictiveMinutesToCross;
        private DateTimeOffset? _predictiveCooldownUntilUtc;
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

        private static void LogLocalError(string source, Exception? ex)
        {
            if (ex == null) return;
            try
            {
                string dir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "LibreBar11");
                Directory.CreateDirectory(dir);
                string logPath = Path.Combine(dir, "last-error.log");
                string entry = $"[{DateTimeOffset.UtcNow:O}] {source}{Environment.NewLine}{ex}{Environment.NewLine}---{Environment.NewLine}";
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

        private static bool IsLowAlarmKind(AlarmKind kind) => kind is AlarmKind.Low or AlarmKind.CriticalLow;

        private bool IsCurrentAlarmSnoozedUntilNextCross() => _activeAlarmKind switch
        {
            AlarmKind.CriticalLow or AlarmKind.Low => _isLowAlarmSnoozedUntilNextCross,
            AlarmKind.High => _isHighAlarmSnoozedUntilNextCross,
            _ => false
        };

        private void ResetAllAlarmSnoozes()
        {
            _isLowAlarmSnoozedUntilNextCross = false;
            _isHighAlarmSnoozedUntilNextCross = false;
            _snoozeUntilUtc = null;
        }

        private void ResetAllPredictiveAcks(bool clearCooldown = false)
        {
            _activePredictiveDirection = PredictiveDirection.None;
            _activePredictiveMgDl = 0;
            _activePredictiveMinutesToCross = 0;
            if (clearCooldown)
                _predictiveCooldownUntilUtc = null;
        }

        private bool IsPredictiveAlarmActive =>
            !IsAlarmSuppressed(_latestReading) &&
            _activeAlarmKind == AlarmKind.None &&
            _config.EnablePredictiveAlarms &&
            (!_predictiveCooldownUntilUtc.HasValue || DateTimeOffset.UtcNow >= _predictiveCooldownUntilUtc.Value) &&
            _activePredictiveDirection != PredictiveDirection.None;

        private void AcknowledgePredictiveAlarm()
        {
            var st = GetActiveProfileState();
            if (st == null || st.LatestReading == null || IsAlarmSuppressed(st.LatestReading) || st.ActiveAlarmKind != AlarmKind.None || !IsProfilePredictiveAlarmActive(st))
                return;

            st.PredictiveCooldownUntilUtc = DateTimeOffset.UtcNow.AddMinutes(30);
            st.ActivePredictiveDirection = PredictiveDirection.None;
            st.ActivePredictiveMgDl = 0;
            st.ActivePredictiveMinutesToCross = 0;

            SyncActiveStateToLegacyFields();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            RenderVisualState();
        }

        private bool IsAlarmSuppressed(GlucoseReading? reading)
        {
            if (reading == null) return true;
            if (_config.EnableStaleGrayout && reading.AgeMinutes >= _config.StaleMinutes)
                return true;
            if (reading.IsSensorExpired(_config.SensorDurationDays))
                return true;
            return false;
        }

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
                _activePredictiveDirection = PredictiveDirection.None;
                _activePredictiveMgDl = 0;
                _activePredictiveMinutesToCross = 0;
                _predictiveCooldownUntilUtc = null;
                _lastFetchFailed = false;
                _lastFetchAuthError = false;
                _lastShareDataMissing = false;
                _lastVisualSuppressed = true;
                return;
            }
            _latestReading = st.LatestReading;
            _lastStatusNote = st.LastStatusNote;
            _activeAlarmKind = st.ActiveAlarmKind;
            _lastEvaluatedLowThresholdMgDl = st.LastEvaluatedLowThresholdMgDl;
            _lastEvaluatedHighThresholdMgDl = st.LastEvaluatedHighThresholdMgDl;
            _isLowAlarmSnoozedUntilNextCross = st.IsLowAlarmSnoozedUntilNextCross;
            _isHighAlarmSnoozedUntilNextCross = st.IsHighAlarmSnoozedUntilNextCross;
            _snoozeUntilUtc = st.SnoozeUntilUtc;
            _activePredictiveDirection = st.ActivePredictiveDirection;
            _activePredictiveMgDl = st.ActivePredictiveMgDl;
            _activePredictiveMinutesToCross = st.ActivePredictiveMinutesToCross;
            _predictiveCooldownUntilUtc = st.PredictiveCooldownUntilUtc;
            _lastFetchFailed = st.LastFetchFailed;
            _lastFetchAuthError = st.LastFetchAuthError;
            _lastShareDataMissing = st.ShareDataMissing;
            _lastVisualSuppressed = st.LastVisualSuppressed;
        }

        private static bool IsProfileAlarmSnoozedUntilNextCross(ProfileRuntimeState st) => st.ActiveAlarmKind switch
        {
            AlarmKind.CriticalLow or AlarmKind.Low => st.IsLowAlarmSnoozedUntilNextCross,
            AlarmKind.High => st.IsHighAlarmSnoozedUntilNextCross,
            _ => false
        };

        private bool IsProfileAlarmVisualAlertActive(ProfileRuntimeState st) =>
            !IsAlarmSuppressed(st.LatestReading) &&
            st.ActiveAlarmKind != AlarmKind.None &&
            !IsProfileAlarmSnoozedUntilNextCross(st) &&
            (!st.SnoozeUntilUtc.HasValue || DateTimeOffset.UtcNow >= st.SnoozeUntilUtc.Value) &&
            _config.BlinkOnAlarm;

        private bool IsProfilePredictiveAlarmActive(ProfileRuntimeState st) =>
            !IsAlarmSuppressed(st.LatestReading) &&
            st.ActiveAlarmKind == AlarmKind.None &&
            _config.EnablePredictiveAlarms &&
            (!st.PredictiveCooldownUntilUtc.HasValue || DateTimeOffset.UtcNow >= st.PredictiveCooldownUntilUtc.Value) &&
            st.ActivePredictiveDirection != PredictiveDirection.None;

        private bool IsAnyVisibleProfileAlarmVisualAlertActive()
        {
            if (!_config.BlinkOnAlarm) return false;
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
            if (st.LatestReading == null)
            {
                st.ActiveAlarmKind = AlarmKind.None;
                st.IsLowAlarmSnoozedUntilNextCross = false;
                st.IsHighAlarmSnoozedUntilNextCross = false;
                st.SnoozeUntilUtc = null;
                return;
            }
            if (IsAlarmSuppressed(st.LatestReading))
            {
                st.IsLowAlarmSnoozedUntilNextCross = false;
                st.IsHighAlarmSnoozedUntilNextCross = false;
                st.SnoozeUntilUtc = null;
                st.ActiveAlarmKind = AlarmKind.None;
                return;
            }
            AlarmKind newAlarm = EvaluateAlarm(st.LatestReading.ValueMgDl);
            if (!IsLowAlarmKind(newAlarm)) st.IsLowAlarmSnoozedUntilNextCross = false;
            if (newAlarm != AlarmKind.High) st.IsHighAlarmSnoozedUntilNextCross = false;
            if (newAlarm == AlarmKind.None) st.SnoozeUntilUtc = null;
            st.ActiveAlarmKind = newAlarm;
        }

        private void UpdatePredictiveStateForProfile(ProfileRuntimeState st)
        {
            if (st.LatestReading == null ||
                IsAlarmSuppressed(st.LatestReading) ||
                st.ActiveAlarmKind != AlarmKind.None ||
                !_config.EnablePredictiveAlarms)
            {
                st.ActivePredictiveDirection = PredictiveDirection.None;
                st.ActivePredictiveMgDl = 0;
                st.ActivePredictiveMinutesToCross = 0;
                st.PredictiveCooldownUntilUtc = null;
                return;
            }
            if (st.PredictiveCooldownUntilUtc.HasValue)
            {
                if (DateTimeOffset.UtcNow < st.PredictiveCooldownUntilUtc.Value)
                {
                    st.ActivePredictiveDirection = PredictiveDirection.None;
                    st.ActivePredictiveMgDl = 0;
                    st.ActivePredictiveMinutesToCross = 0;
                    return;
                }
                st.PredictiveCooldownUntilUtc = null;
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
                st.ActivePredictiveDirection = direction < 0 ? PredictiveDirection.Low : PredictiveDirection.High;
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
                bool isExpired = r != null && r.IsSensorExpired(_config.SensorDurationDays);
                bool isStale = r != null && _config.EnableStaleGrayout && r.AgeMinutes >= _config.StaleMinutes;
                bool suppressed = r == null || isExpired || isStale;
                bool hasAlarm = !suppressed && _config.BlinkOnAlarm && st.ActiveAlarmKind != AlarmKind.None;
                bool isLowAlarm = hasAlarm && IsLowAlarmKind(st.ActiveAlarmKind);
                bool isHighAlarm = hasAlarm && st.ActiveAlarmKind == AlarmKind.High;
                bool showLow = isLowAlarm || (!isHighAlarm && r != null && r.ValueMgDl < _config.TargetLowMgDl);
                bool showHigh = !isLowAlarm && (isHighAlarm || (r != null && r.ValueMgDl > _config.TargetHighMgDl));
                string dotHex = suppressed
                    ? "#94A3B8"
                    : showLow
                        ? "#F43F5E"
                        : showHigh
                            ? "#F59E0B"
                            : "#10B981";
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
            !IsAlarmSuppressed(_latestReading) &&
            _activeAlarmKind != AlarmKind.None &&
            !IsCurrentAlarmSnoozedUntilNextCross() &&
            (!_snoozeUntilUtc.HasValue || DateTimeOffset.UtcNow >= _snoozeUntilUtc.Value) &&
            _config.BlinkOnAlarm;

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

        private bool ResolveIsDarkTheme() => _config.Theme switch
        {
            TaskbarThemeMode.Dark => true,
            TaskbarThemeMode.Light => false,
            _ => Win32TaskbarHelper.IsWindowsTaskbarDark()
        };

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
            bool darkTheme = ResolveIsDarkTheme();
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
                Media.Color nullColor = _wizardDemoActive ? Media.Color.FromRgb(245, 158, 11) : Media.Color.FromRgb(148, 163, 184);
                widget.UpdateDisplay(
                    "--",
                    unitStr,
                    string.Empty,
                    "·",
                    "0 m",
                    nullColor,
                    _config.WidgetSize,
                    _config.WidgetBorderWidth,
                    _config.ShowUnitInTaskbar,
                    false,
                    _config.ShowAgeInTaskbar,
                    darkTheme,
                    !_wizardDemoActive,
                    demoInvertNull,
                    _wizardDemoActive,
                    _wizardDemoActive,
                    false,
                    profileName,
                    showProfileName);
                return;
            }

            string valueStr = reading.FormatValue(useMmol);
            var age = reading.FormatAge(_config.AgeFormat);
            bool isGrayed = !_wizardDemoActive && IsAlarmSuppressed(reading);
            bool showDelta = _config.ShowDeltaInTaskbar && reading.HasDelta && !isGrayed;
            string deltaStr = showDelta ? reading.FormatDeltaWidget(useMmol) : string.Empty;
            AlarmKind pAlarm = st?.ActiveAlarmKind ?? _activeAlarmKind;
            bool pSnoozed = st != null ? IsProfileAlarmSnoozedUntilNextCross(st) : IsCurrentAlarmSnoozedUntilNextCross();
            DateTimeOffset? pSnoozeUntil = st != null ? st.SnoozeUntilUtc : _snoozeUntilUtc;
            bool pVisualAlert = st != null ? IsProfileAlarmVisualAlertActive(st) : IsAlarmVisualAlertActive;
            bool pPred = st != null ? IsProfilePredictiveAlarmActive(st) : IsPredictiveAlarmActive;

            bool hasExceedingAlarm = !isGrayed && _config.BlinkOnAlarm && pAlarm != AlarmKind.None;
            bool hasUnackAlarm = hasExceedingAlarm && !pSnoozed;
            bool isAlarmLow = hasExceedingAlarm && IsLowAlarmKind(pAlarm);
            bool isAlarmHigh = hasExceedingAlarm && pAlarm == AlarmKind.High;
            bool showLowColor = isAlarmLow || (!isAlarmHigh && reading.ValueMgDl < _config.TargetLowMgDl);
            bool showHighColor = !isAlarmLow && (isAlarmHigh || reading.ValueMgDl > _config.TargetHighMgDl);
            bool isTimedSnoozed = hasUnackAlarm && pSnoozeUntil.HasValue && pSnoozeUntil.Value > DateTimeOffset.UtcNow;
            bool showAlarmBorder = _wizardDemoActive || (hasUnackAlarm && (!isTimedSnoozed || _config.KeepBorderOnTimedSnooze));
            bool flashInvert = _wizardDemoActive
                ? (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase)
                : (pVisualAlert && (_config.AlarmVisualMode == AlarmVisualMode.Solid || _blinkPhase));
            bool isPredictiveAlarm = !_wizardDemoActive && pPred;

            Media.Color wpfColor = _wizardDemoActive
                ? (showLowColor ? Media.Color.FromRgb(244, 63, 94) : Media.Color.FromRgb(245, 158, 11))
                : (showLowColor
                    ? Media.Color.FromRgb(244, 63, 94)
                    : showHighColor
                        ? Media.Color.FromRgb(245, 158, 11)
                        : Media.Color.FromRgb(16, 185, 129));

            string trendSymbol = reading.FormatTrendSymbol();

            widget.UpdateDisplay(
                valueStr,
                unitStr,
                deltaStr,
                trendSymbol,
                age.Compact,
                wpfColor,
                _config.WidgetSize,
                _config.WidgetBorderWidth,
                _config.ShowUnitInTaskbar,
                showDelta,
                _config.ShowAgeInTaskbar,
                darkTheme,
                isGrayed,
                flashInvert,
                _wizardDemoActive || hasUnackAlarm,
                showAlarmBorder,
                isPredictiveAlarm,
                profileName,
                showProfileName);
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
            TryCleanupOldExecutable(true);
            return true;
        }

        protected override void OnStartup(StartupEventArgs e)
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
                    _singleInstanceMutex.Dispose();
                    _singleInstanceMutex = null;
                    Shutdown();
                    return;
                }

                _ownsSingleInstanceMutex = true;
                TryCleanupOldExecutable(afterUpdate);
                RegisterActivateInstanceEvent();
            }

            _config = AppConfig.Load();
            L.SetLanguage(_config.Language);
            Win32TaskbarHelper.MigrateLegacyMonitorTarget(_config);

            if (!_config.DisclaimerAccepted)
            {
                if (!CompleteUpdateHandoffIfNeeded())
                    return;
                var disclaimerDialog = new DisclaimerDialogWindow(ResolveIsDarkTheme());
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

            if (!afterUpdate)
            {
                try
                {
                    _startupSplash = new StartupSplashWindow(ResolveIsDarkTheme());
                    _startupSplashShownUtc = DateTime.UtcNow;
                    _startupSplash.Show();
                    Dispatcher.Invoke(() => { }, DispatcherPriority.Render);
                }
                catch
                {
                    CloseStartupSplash(forceImmediate: true);
                }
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
            new System.Windows.Interop.WindowInteropHelper(_flyout).EnsureHandle();
            Win32TaskbarHelper.EnsureTaskbarCreatedHook(_flyout);
            _lastEvaluatedLowThresholdMgDl = _config.LowThresholdMgDl;
            _lastEvaluatedHighThresholdMgDl = _config.HighThresholdMgDl;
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
                RenderVisualState();
                UpdateTaskbarPosition(forceAnchor: true);
            };
            _flyout.WizardAlarmDemoRequested += StartWizardAlarmDemo;
            _flyout.WizardAlarmDemoStopped += StopWizardAlarmDemo;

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

            bool startupDarkTheme = ResolveIsDarkTheme();
            _lastTraySignature = $"--|--|{_config.TrayStyle}|{startupDarkTheme}";
            _trayIcon = new Forms.NotifyIcon
            {
                Visible = _ownsSingleInstanceMutex,
                Text = Truncate63(L.T("TrayWaiting")),
                Icon = TrayIconRenderer.RenderGlucoseIcon("--", Drawing.Color.SlateGray, _config.TrayStyle, startupDarkTheme, true, false)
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
            _menuAckItem = new Forms.ToolStripMenuItem(L.T("MenuSnoozeAlarm"), null, (_, _) => Dispatcher.Invoke(AcknowledgeUntilNormal))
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
                    Dispatcher.BeginInvoke(DispatcherPriority.Loaded, openStartupFlyout);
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
                    FlyoutWindow.ShouldShowWhatsNew(_config.LastSeenWhatsNewVersion);
                if (shouldOpenWhatsNew)
                    _flyout.SetWhatsNewPending(true, _config.LastSeenWhatsNewVersion);

                if (shouldOpenWhatsNew || afterUpdate)
                {
                    _flyout.ShowDataTab();
                    var activeWidget = _widgets.Find(w => w.IsVisible);
                    if (activeWidget != null)
                        activeWidget.RunWhenRevealed(openStartupFlyout);
                    else
                        Dispatcher.BeginInvoke(DispatcherPriority.Loaded, openStartupFlyout);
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
                            Dispatcher.BeginInvoke(DispatcherPriority.ApplicationIdle, () => CloseStartupSplash());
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

            bool darkTheme = ResolveIsDarkTheme();
            foreach (var w in _widgets.ToArray())
                ApplyCurrentStateToWidget(w);

            var oldIcon = _trayIcon.Icon;
            _trayIcon.Icon = TrayIconRenderer.RenderGlucoseIcon("--", Drawing.Color.SlateGray, _config.TrayStyle, darkTheme, true, false);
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
            _dailyUpdateTimer?.Stop();
            try
            {
                Win32TaskbarHelper.SetAutoStart(false);
            }
            catch { }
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
            bool hasAlarm = _config.BlinkOnAlarm && st != null && st.ActiveAlarmKind != AlarmKind.None;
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
            if (!_config.BlinkOnAlarm) return false;
            if (!string.IsNullOrWhiteSpace(w.ProfileId) && _profileStates.TryGetValue(w.ProfileId, out var st))
                return IsProfileAlarmVisualAlertActive(st);
            return _config.Profiles.Count <= 1 && IsAlarmVisualAlertActive;
        }

        private void UpdateSingleWidgetPosition(TaskbarWidgetWindow w, bool forceAnchor, int siblingOffsetPhysPx = 0)
        {
            if (_isShuttingDown) return;
            if (_anchoringWidgets.Contains(w)) return;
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
                        Win32TaskbarHelper.PrePositionForTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, siblingOffsetPhysPx);
                        w.Show();
                        w.UpdateLayout();
                        Win32TaskbarHelper.AnchorToTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, allowReshowFallback: false, siblingOffsetPhysPx: siblingOffsetPhysPx);
                        w.RevealAfterAnchor();
                    }
                    else
                    {
                        if (forceAnchor)
                        {
                            w.UpdateLayout();
                            Win32TaskbarHelper.AnchorToTaskbar(w, w.TargetTaskbarHwnd, _config.TaskbarAlignment, _config.LeftOffsetPx, _config.RightOffsetPx, allowReshowFallback: false, siblingOffsetPhysPx: siblingOffsetPhysPx);
                        }
                        if (w.Opacity < 0.99 && !w.IsRevealInProgress)
                            w.RevealAfterAnchor();
                    }
                }
                else if (w.IsVisible)
                {
                    w.HidePrepared();
                }
            }
            catch (Exception ex)
            {
                LogLocalError("UpdateSingleWidgetPosition", ex);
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
                    if (_widgets.Count == 0 && _config.Placement != PlacementMode.TrayOnly)
                    {
                        SyncWidgetInstances();
                    }

                    const int siblingGapPhysPx = 2;
                    var groups = _widgets.ToArray().GroupBy(x => x.TargetTaskbarHwnd);
                    foreach (var grp in groups)
                    {
                        int cumulativeOffsetPhysPx = 0;
                        foreach (var w in grp)
                        {
                            UpdateSingleWidgetPosition(w, nextForce, cumulativeOffsetPhysPx);
                            if (w.IsVisible)
                            {
                                double dpiScale = w.TargetMonitorDpi > 0 ? w.TargetMonitorDpi / 96.0 : 1.0;
                                double logicalW = w.ActualWidth > 1 ? w.ActualWidth : (w.DesiredSize.Width > 1 ? w.DesiredSize.Width : 96.0);
                                int physW = (int)Math.Ceiling(logicalW * dpiScale);
                                cumulativeOffsetPhysPx += physW + siblingGapPhysPx;
                            }
                        }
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

        private AlarmKind EvaluateAlarm(int mgdl)
        {
            if (!_config.BlinkOnAlarm) return AlarmKind.None;
            if (mgdl < 54) return AlarmKind.CriticalLow;
            if (mgdl <= _config.LowThresholdMgDl) return AlarmKind.Low;
            if (mgdl >= _config.HighThresholdMgDl) return AlarmKind.High;
            return AlarmKind.None;
        }

        private void AcknowledgeUntilNormalForWidget(TaskbarWidgetWindow? sourceWidget)
        {
            ProfileRuntimeState? st = (sourceWidget != null && !string.IsNullOrWhiteSpace(sourceWidget.ProfileId) && _profileStates.TryGetValue(sourceWidget.ProfileId, out var found))
                ? found
                : GetActiveProfileState();
            if (st == null || st.ActiveAlarmKind == AlarmKind.None || IsAlarmSuppressed(st.LatestReading)) return;
            if (IsLowAlarmKind(st.ActiveAlarmKind))
                st.IsLowAlarmSnoozedUntilNextCross = true;
            else if (st.ActiveAlarmKind == AlarmKind.High)
                st.IsHighAlarmSnoozedUntilNextCross = true;
            st.SnoozeUntilUtc = null;
            SyncActiveStateToLegacyFields();
            _blinkPhase = false;
            SyncBlinkTimerState();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderVisualState();
            UpdateTaskbarPosition();
        }

        private void AcknowledgeUntilNormal() => AcknowledgeUntilNormalForWidget(null);

        private void SnoozeForConfiguredMinutes()
        {
            var st = GetActiveProfileState();
            if (st == null || st.ActiveAlarmKind == AlarmKind.None || IsAlarmSuppressed(st.LatestReading)) return;
            if (IsLowAlarmKind(st.ActiveAlarmKind))
                st.IsLowAlarmSnoozedUntilNextCross = false;
            else if (st.ActiveAlarmKind == AlarmKind.High)
                st.IsHighAlarmSnoozedUntilNextCross = false;
            st.SnoozeUntilUtc = DateTimeOffset.UtcNow.AddMinutes(Math.Max(1, _config.SnoozeMinutes));
            SyncActiveStateToLegacyFields();
            _blinkPhase = false;
            SyncBlinkTimerState();
            _lastWidgetSignature = string.Empty;
            _lastTraySignature = string.Empty;
            UpdateAgeTimerInterval();
            RenderVisualState();
            UpdateTaskbarPosition();
        }

        private TimeSpan ComputePollInterval(int baseSeconds, bool isRateLimited)
        {
            if (_consecutiveFetchFailures <= 1 || isRateLimited)
                return TimeSpan.FromSeconds(baseSeconds);
            int backoffSec = Math.Clamp(baseSeconds * Math.Min(_consecutiveFetchFailures, 2), baseSeconds, 120);
            return TimeSpan.FromSeconds(backoffSec);
        }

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
                _lastFetchFailed = false;
                _lastFetchAuthError = false;
                _lastShareDataMissing = false;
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
                    bool isAuth = res.Error is LibreLinkUpClient.LibreLinkUpAuthException;
                    bool isRate = res.Error is LibreLinkUpClient.LibreLinkUpRateLimitException;
                    if (isAuth)
                    {
                        anyAuthError = true;
                        // Stop blind background retries on status 2 (invalid credentials) or status 4 (MFA/TOU)
                        _authBlockedAccountIds.Add(acc.AccountId);
                    }
                    if (isRate)
                    {
                        anyRateLimited = true;
                        int rlFails = _lluRateLimitFailuresByAccount.TryGetValue(acc.AccountId, out var prevRl) ? prevRl + 1 : 1;
                        _lluRateLimitFailuresByAccount[acc.AccountId] = Math.Min(rlFails, 5);
                        int cooldownSec = Math.Clamp(180 * (1 << Math.Min(rlFails - 1, 2)), 180, 600);
                        _lluNextPollUtcByAccount[acc.AccountId] = DateTimeOffset.UtcNow.AddSeconds(cooldownSec);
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
                            st.IsLowAlarmSnoozedUntilNextCross = false;
                            st.IsHighAlarmSnoozedUntilNextCross = false;
                            st.SnoozeUntilUtc = null;
                            st.ActiveAlarmKind = AlarmKind.None;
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
                    bool isRate = dRes.Error is DexcomShareService.DexcomRateLimitException;
                    if (isAuth)
                    {
                        anyAuthError = true;
                        _authBlockedAccountIds.Add(acc.AccountId);
                    }
                    if (isRate) anyRateLimited = true;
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
                _lastFetchFailed = true;
                _lastFetchAuthError = anyAuthError;
                _consecutiveFetchFailures = Math.Min(_consecutiveFetchFailures + 1, 10);
                if (!onlyDueDexcom)
                    _pollTimer.Interval = ComputePollInterval(baseSeconds, anyRateLimited);
                if (anyAuthError)
                    _flyout.SetConnectionState(false, L.T("ConnAuthErrShort"), isTransientError: false);
                else
                    _flyout.SetConnectionState(false, L.T("ConnErrShort"), isTransientError: true);
                _lastStatusNote = L.F("DataFooterError", firstErrorMsg ?? L.T("ConnErrShort"));
                _flyout.UpdateProfilesUi(BuildProfileSummaries());
                bool hasAlarm = _config.BlinkOnAlarm && !IsAlarmSuppressed(_latestReading) && _activeAlarmKind != AlarmKind.None;
                bool isAck = hasAlarm && IsCurrentAlarmSnoozedUntilNextCross();
                int predDir = IsPredictiveAlarmActive ? (int)_activePredictiveDirection : 0;
                int predEta = IsPredictiveAlarmActive ? _activePredictiveMinutesToCross : 0;
                _flyout.RenderReading(_latestReading, _lastStatusNote, hasAlarm, isAck, _snoozeUntilUtc, predDir, _activePredictiveMgDl, predEta, isFetchError: true, isAuthError: anyAuthError, isShareDataMissing: _lastShareDataMissing);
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
            if (updatedAcc == null || string.IsNullOrWhiteSpace(updatedAcc.AccountId)) return;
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
            if (updatedProf == null || string.IsNullOrWhiteSpace(updatedProf.ProfileId)) return;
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
                    }));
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

                var installOutcome = await Task.Run(async () =>
                {
                    bool verified = await UpdateCheckerService.VerifyExeFileAsync(
                        newExePath,
                        chosen.ExeAssetSize,
                        chosen.ExeAssetDigest).ConfigureAwait(false);
                    if (!verified)
                        return (Ok: false, RenamedOld: false, Started: false);

                    bool movedOld = false;
                    try
                    {
                        if (File.Exists(oldExePath))
                            await RetryFileOperationAsync(() => File.Delete(oldExePath)).ConfigureAwait(false);

                        await RetryFileOperationAsync(() => File.Move(currentExePath, oldExePath)).ConfigureAwait(false);
                        movedOld = true;

                        await RetryFileOperationAsync(() => File.Move(newExePath, currentExePath)).ConfigureAwait(false);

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

                        var psi = new ProcessStartInfo
                        {
                            FileName = currentExePath,
                            Arguments = "--after-update",
                            WorkingDirectory = Path.GetDirectoryName(currentExePath) ?? string.Empty,
                            UseShellExecute = false
                        };
                        using var startedProc = Process.Start(psi);
                        if (startedProc != null)
                            Win32TaskbarHelper.AllowSetForegroundWindowForProcess(startedProc.Id);

                        return (Ok: true, RenamedOld: true, Started: true);
                    }
                    catch
                    {
                        return (Ok: false, RenamedOld: movedOld, Started: false);
                    }
                });

                renamedCurrentToOld = installOutcome.RenamedOld;
                startedNewProcess = installOutcome.Started;

                if (!installOutcome.Ok || _isShuttingDown)
                {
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
                            _flyout.SetUpdateInstallError();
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
                    _ = Task.Run(() =>
                    {
                        try
                        {
                            readyEvent.WaitOne(TimeSpan.FromSeconds(45));
                        }
                        catch { }

                        if (!_isShuttingDown)
                        {
                            try
                            {
                                Dispatcher.BeginInvoke(() =>
                                {
                                    if (!_isShuttingDown)
                                        ShutdownApp();
                                });
                            }
                            catch { }
                        }
                    });
                }
                else
                {
                    ShutdownApp();
                }
            }
            catch
            {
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
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.PredictiveCooldownUntilUtc.HasValue && nowUtc >= st.PredictiveCooldownUntilUtc.Value)
                {
                    st.PredictiveCooldownUntilUtc = null;
                    timerExpired = true;
                    stateChanged = true;
                    if (isActive) activeProfileChanged = true;
                }

                if (st.LatestReading == null)
                    continue;

                bool nowSuppressed = IsAlarmSuppressed(st.LatestReading);
                if (nowSuppressed)
                {
                    st.IsLowAlarmSnoozedUntilNextCross = false;
                    st.IsHighAlarmSnoozedUntilNextCross = false;
                    st.SnoozeUntilUtc = null;
                    st.ActiveAlarmKind = AlarmKind.None;
                    st.ActivePredictiveDirection = PredictiveDirection.None;
                    st.ActivePredictiveMgDl = 0;
                    st.ActivePredictiveMinutesToCross = 0;
                    st.PredictiveCooldownUntilUtc = null;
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

            bool flyoutThemeChanged = _flyout.IsVisible && _flyout.ApplyTheme(ResolveIsDarkTheme());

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
            UpdateAgeTimerInterval();
            RenderTaskbarAndTrayOnly();
        }

        private void RenderVisualState()
        {
            foreach (var st in _profileStates.Values)
            {
                st.LatestReading?.UpdateEffectiveTrend(_config.TrendArrowMode, _config.StaleMinutes, _config.SensorDurationDays);
                st.LastVisualSuppressed = IsAlarmSuppressed(st.LatestReading);
                if (st.LastVisualSuppressed)
                {
                    st.IsLowAlarmSnoozedUntilNextCross = false;
                    st.IsHighAlarmSnoozedUntilNextCross = false;
                    st.SnoozeUntilUtc = null;
                    st.ActiveAlarmKind = AlarmKind.None;
                    st.ActivePredictiveDirection = PredictiveDirection.None;
                    st.ActivePredictiveMgDl = 0;
                    st.ActivePredictiveMinutesToCross = 0;
                }
                UpdateAlarmStateForProfile(st);
                UpdatePredictiveStateForProfile(st);
            }
            SyncActiveStateToLegacyFields();
            SyncBlinkTimerState();

            UpdateAgeTimerInterval();
            int predDir = IsPredictiveAlarmActive ? (int)_activePredictiveDirection : 0;
            int predEta = IsPredictiveAlarmActive ? _activePredictiveMinutesToCross : 0;
            _flyout.UpdateProfilesUi(BuildProfileSummaries());
            _flyout.RenderReading(_latestReading, _lastStatusNote, _config.BlinkOnAlarm && _activeAlarmKind != AlarmKind.None && !_lastVisualSuppressed, _config.BlinkOnAlarm && _activeAlarmKind != AlarmKind.None && !_lastVisualSuppressed && IsCurrentAlarmSnoozedUntilNextCross(), _snoozeUntilUtc, predDir, _activePredictiveMgDl, predEta, isFetchError: _lastFetchFailed, isAuthError: _lastFetchAuthError, isShareDataMissing: _lastShareDataMissing);
            RenderTaskbarAndTrayOnly();
        }

        private void RenderTaskbarAndTrayOnly()
        {
            bool darkTheme = ResolveIsDarkTheme();
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";

            if (_config.Placement != PlacementMode.TrayOnly && _widgets.Count > 0)
            {
                var sigBuilder = new StringBuilder();
                sigBuilder.Append(darkTheme).Append('|').Append(useMmol).Append('|')
                    .Append(_config.WidgetSize).Append('|').Append(_config.WidgetBorderWidth).Append('|')
                    .Append(_config.ShowUnitInTaskbar).Append('|').Append(_config.ShowDeltaInTaskbar).Append('|')
                    .Append(_config.ShowAgeInTaskbar).Append('|')
                    .Append(_config.AlarmVisualMode).Append('|').Append(_wizardDemoActive).Append('|')
                    .Append(_wizardDemoMode).Append('|').Append(_blinkPhase).Append('|').Append(_widgets.Count);
                foreach (var w in _widgets.ToArray())
                {
                    ProfileRuntimeState? pst = !string.IsNullOrWhiteSpace(w.ProfileId) && _profileStates.TryGetValue(w.ProfileId, out var foundSt) ? foundSt : GetActiveProfileState();
                    var pr = pst?.LatestReading;
                    var pProf = _config.Profiles.FirstOrDefault(p => string.Equals(p.ProfileId, w.ProfileId, StringComparison.OrdinalIgnoreCase));
                    sigBuilder.Append(';').Append(w.ProfileId).Append(':')
                        .Append(pr?.ValueMgDl ?? -1).Append(':')
                        .Append(pr?.EffectiveTrendCode ?? 0).Append(':')
                        .Append(pr != null ? pr.FormatAge(_config.AgeFormat).Compact : "").Append(':')
                        .Append(pst?.ActiveAlarmKind ?? AlarmKind.None).Append(':')
                        .Append(pst != null && IsProfileAlarmVisualAlertActive(pst)).Append(':')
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
                    UpdateTaskbarPosition(forceAnchor: false);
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
                    string traySig = $"--|--|{_config.TrayStyle}|{darkTheme}|{multiAccountTray}|{_wizardDemoActive}|{_wizardDemoMode}|{demoInvertNull}";
                    if (traySig != _lastTraySignature)
                    {
                        _lastTraySignature = traySig;
                        Drawing.Color trayDemoColor = _wizardDemoActive ? Drawing.Color.FromArgb(245, 158, 11) : Drawing.Color.SlateGray;
                        var oldIcon = _trayIcon.Icon;
                        _trayIcon.Icon = multiAccountTray
                            ? TrayIconRenderer.RenderStatusDotIcon(trayDemoColor, darkTheme, !_wizardDemoActive, demoInvertNull)
                            : TrayIconRenderer.RenderGlucoseIcon("--", trayDemoColor, _config.TrayStyle, darkTheme, !_wizardDemoActive, demoInvertNull);
                        oldIcon?.Dispose();
                    }
                }
                return;
            }

            string valueStr = trayReading.FormatValue(useMmol);
            var age = trayReading.FormatAge(_config.AgeFormat);
            bool isGrayed = !_wizardDemoActive && IsAlarmSuppressed(trayReading);
            bool hasExceedingAlarm = !isGrayed && _config.BlinkOnAlarm && (prioState?.ActiveAlarmKind ?? _activeAlarmKind) != AlarmKind.None;
            bool prioSnoozed = prioState != null ? IsProfileAlarmSnoozedUntilNextCross(prioState) : IsCurrentAlarmSnoozedUntilNextCross();
            bool hasUnackAlarm = hasExceedingAlarm && !prioSnoozed;
            if (_menuAckItem != null) _menuAckItem.Enabled = hasUnackAlarm;
            bool prioVisualAlert = prioState != null ? IsProfileAlarmVisualAlertActive(prioState) : IsAlarmVisualAlertActive;
            bool flashInvert = _wizardDemoActive
                ? (_wizardDemoMode == AlarmVisualMode.Solid || _blinkPhase)
                : (prioVisualAlert && (_config.AlarmVisualMode == AlarmVisualMode.Solid || _blinkPhase));
            string trayTrendSymbol = trayReading.FormatTrendSymbol();

            Drawing.Color trayColor;
            char colorCode;
            if (_wizardDemoActive)
            {
                bool demoLow = prioRank == 0;
                trayColor = demoLow ? Drawing.Color.FromArgb(244, 63, 94) : Drawing.Color.FromArgb(245, 158, 11);
                colorCode = demoLow ? 'L' : 'H';
            }
            else
            {
                switch (prioRank)
                {
                    case 0:
                        trayColor = Drawing.Color.FromArgb(244, 63, 94);   // Red (low)
                        colorCode = 'L';
                        break;
                    case 1:
                        trayColor = Drawing.Color.FromArgb(14, 165, 233);  // Blue (predictive)
                        colorCode = 'P';
                        break;
                    case 2:
                        trayColor = Drawing.Color.FromArgb(245, 158, 11);  // Orange (high)
                        colorCode = 'H';
                        break;
                    case 3:
                        trayColor = Drawing.Color.FromArgb(16, 185, 129);  // Green (normal)
                        colorCode = 'N';
                        break;
                    default:
                        trayColor = Drawing.Color.SlateGray;
                        colorCode = 'S';
                        break;
                }
            }

            if (_config.Placement != PlacementMode.TaskbarLeftOnly)
            {
                string traySig = $"{valueStr}|{colorCode}|{multiAccountTray}|{_config.TrayStyle}|{_config.AlarmVisualMode}|{_wizardDemoActive}|{_wizardDemoMode}|{darkTheme}|{isGrayed}|{flashInvert}";
                if (traySig != _lastTraySignature)
                {
                    _lastTraySignature = traySig;
                    var oldIcon = _trayIcon.Icon;
                    _trayIcon.Icon = multiAccountTray
                        ? TrayIconRenderer.RenderStatusDotIcon(trayColor, darkTheme, isGrayed, flashInvert)
                        : TrayIconRenderer.RenderGlucoseIcon(valueStr, trayColor, _config.TrayStyle, darkTheme, isGrayed, flashInvert);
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
            Media.Color color = isLow ? Media.Color.FromRgb(244, 63, 94) : Media.Color.FromRgb(245, 158, 11);
            string prefix = isLow ? L.T("AlarmLowPrefix") : L.T("AlarmHighPrefix");

            string? personName = null;
            if (sourceWidget == null && _config.Profiles.Count > 1)
            {
                var activeProf = _config.GetActiveProfile();
                var activeAcc = activeProf != null ? _config.GetAccountForProfile(activeProf) : null;
                personName = activeProf?.GetDisplayName(activeAcc?.Username);
            }

            _alarmMenu.Configure($"{prefix} · {val} {unit}", color, _config.SnoozeMinutes, ResolveIsDarkTheme(), personName);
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
            _flyout.ApplyTheme(ResolveIsDarkTheme());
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
            _client?.Dispose();
            Shutdown();
        }

        protected override void OnExit(ExitEventArgs e)
        {
            CloseStartupSplash();
            try { _updateHandoffWaitEvent?.Dispose(); } catch { }
            _updateHandoffWaitEvent = null;
            ReleaseSingleInstanceResources();
            base.OnExit(e);
        }
    }
}
`;

  const buildBat = `@echo off
chcp 65001 >nul
echo ====================================================
echo   LibreBar11 - Kompilace samostatneho .EXE souboru
echo ====================================================
where dotnet >nul 2>nul
if %errorlevel% neq 0 (
    echo [CHYBA] Nenalezen .NET 8 SDK.
    echo Nainstalujte jej v Terminalu Windows prikazem:
    echo   winget install Microsoft.DotNet.SDK.8
    echo nebo stahnete z https://dotnet.microsoft.com/download/dotnet/8.0
    pause
    exit /b 1
)

echo Kompiluji samostatny win-x64 EXE soubor...
dotnet publish LibreBar11.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o .\\dist-exe

if %errorlevel% neq 0 (
    echo [CHYBA] Kompilace selhala.
    pause
    exit /b 1
)

echo.
echo [HOTOVO] Soubor byl uspesne vytvoren zde:
echo   %cd%\\dist-exe\\LibreBar11.exe
echo.
pause
`;

  const readmeTxt = `LibreBar11 — Návod k vytvoření funkčního .EXE na Windows 11
============================================================

1. PŘÍPRAVA ÚČTU LIBRELINKUP (POVINNÉ)
   - LibreLinkUp API používá účet sledujícího (Follower), ne přímý upload z LibreView.
   - V mobilní aplikaci FreeStyle LibreLink otevřete Menu -> Sdílení / Propojené aplikace -> LibreLinkUp.
   - Pozvěte svůj sekundární e-mail (nebo účet vytvořený v mobilní aplikaci LibreLinkUp).
   - Otevřete mobilní aplikaci LibreLinkUp, potvrďte pozvánku a přijměte podmínky použití.

2. IKONA APLIKACE (.ICO)
   - Projekt již obsahuje převedenou vícerozlišenou ikonu "app.ico" (16×16 až 256×256 px),
     napojenou v LibreBar11.csproj jako ApplicationIcon i vestavěný WPF Resource.
   - Budete-li chtít ikonu v budoucnu změnit, stačí přepsat soubor "app.ico" a spustit build-exe.bat.

3. KOMPILACE DO SAMOSTATNÉHO .EXE SOUBORU
   - Na Windows 11 otevřete Terminál (Win+X -> Terminál) a nainstalujte .NET 8 SDK:
       winget install Microsoft.DotNet.SDK.8
   - Rozbalte tento ZIP archiv do libovolné složky.
   - Dvakrát klikněte na soubor: build-exe.bat
   - Za cca 20–40 sekund vznikne ve složce "dist-exe" jediný spustitelný soubor:
       LibreBar11.exe

4. FUNKCE APLIKACE (v1.3.32)
   - Stabilnější widget na hlavním panelu bez problikávání při běžném přepínání oken, spolehlivější alarmy a jména napříč všemi připojenými účty, srozumitelnější HTTP chyby serveru, bezpečnější přihlašování bez možnosti přepnout službu během odesílání, ochrana proti souběžnému dvojitému přihlášení, sjednocené minimum zešednutí pro Dexcom (11 min) a jednotná desetinná tečka i v nápovědě k trendovým šipkám.
   - Rychlá oprava vykreslení grafu a predikce po startu/aktualizaci (plynulé napojení predikční čáry přímo na poslední skutečný bod bez odtržené vodorovné čárky, bezpečné skrytí predikce při nedostatku souvislých dat a přesnější umístění hodinových popisků osy X), spolehlivé načítání a okamžitá synchronizace jména osoby ze serveru LibreLinkUp (místo e-mailu nebo „Ze serveru (Osoba)“) a skrytí nápovědy o pozdější aktualizaci během probíhajícího stahování a instalace nové verze.
   - Přehlednější vstupní formuláře a přidávání dalších účtů v Průvodci (nápovědný text zmizí ihned po kliknutí do pole, klávesa Enter potvrzuje pouze přihlášení uvnitř formuláře, konkrétní chybová hláška podle vybrané služby a automatické smazání při přepnutí, sjednocené odpojené upozornění v patičce, okamžité skrytí štítku #2 po odebrání druhého účtu, oddělený formulář pro další účet pod seznamem připojených účtů, uložení dodatečného vlastního názvu Dexcom bez ukládání nápovědného textu, zobrazení všech připojených profilů v kroku 3 Průvodce, výchozí čas zešednutí 10 min pro LibreLinkUp a 11 min pro Dexcom Share, přepracované rozložení přepínače 2/3/4 osob na kartě Data, jednořádkový popisek „Čas v rozmezí (12 h)“ a tlumené popisky „+30 m“ a „+1 h“ v grafu).
   - Stabilizovaná šířka všech dynamických CTA tlačítek napříč 6 jazyky (tlačítka při změně textu, např. „Zkontrolovat aktualizace“ → „Kontroluji“, „Kopírovat“ → „✓ Zkopírováno“, „Uložit“ → „✓ Uloženo“, „Přihlásit se“ → „Připojuji se…“ či odložení alarmu, již neposkakují a neřezají text), bezpečné uložení obnovovacího tokenu a regionálního serveru LibreLinkUp přes Windows DPAPI (rychlý start a přechod po aktualizaci bez zbytečného opakovaného přihlašování) a automatické rychlé opakování úvodního dotazu po startu (5 s / 10 s) místo dlouhého čekání na plný interval.
   - Opravy a vylepšení chování oken, widgetů a oznamovací oblasti (okno se na hlavním panelu vlevo otevírá vždy zcela vlevo na monitoru, přepínání mezi widgety jediným kliknutím bez zavření, opravené chování volby „Zavírat okno pouze křížkem“, atomické udržování všech widgetů nad lištou po otevření Startu/tray/šipky skrytých ikon, zobrazení jen zasaženého widgetu nad fullscreen aplikací při alarmu, minimální doba zobrazení úvodní obrazovky ~1,35 s, barevný kruh v tray bez čísla při 2+ účtech s víceřádkovým tooltipem, nabídkou osob v kontextovém menu a prioritním řazením červená → modrá → oranžová → zelená), přepracovaná správa účtů a sledovaných osob v Nastavení i Průvodci (seskupení pod účtem, podmíněné tlačítko „Odebrat účet“ vs „Odhlásit se“, volba zobrazení jména ve widgetu samostatně u každé osoby, změna pořadí osob tlačítky ▲/▼, přísný Settings Draft Pattern bez okamžitého zápisu na disk a přenos rozpracovaných údajů do Průvodce), zvětšený přepínač osob na kartě Data, jednotný formát patičky „Aktualizováno HH:mm | Stáří hodnoty: před X min“, sjednocená šířka párových tlačítek v dialozích, přerušení čáry grafu při výpadku senzoru delším než 20 minut a konzervativnější tlumená predikce glykémie.
   - Plná podpora účtů Dexcom (G6, G7, ONE+) přes Dexcom Share (dvoukrokové přihlášení, servery Mimo USA / USA, adaptivní 5minutové dotazování, nativní 7stupňové šipky včetně ⇈ / ⇊, automatické skrytí řádku stáří senzoru, minimum zešednutí 10 min a upozornění při chybějících datech ze Share).
   - Plná podpora více sledovaných osob a více přihlašovacích účtů (jeden účet LibreLinkUp s více navázanými pacienty i kombinace samostatných účtů) s architektonickým základem pro budoucí přidání Dexcomu („V přípravě“): samostatné widgety na hlavním panelu s přesnou 2px mezerou, přepínač osob na kartě Data se stavovými tečkami a přesunem stáří hodnoty do patičky, izolované alarmy i potvrzení na úrovni každé osoby, paralelní dotazování účtů na pozadí (1 volání /llu/connections na účet) a přepracovaná sekce „Připojené účty a sledované osoby“ v Nastavení i Průvodci včetně úpravy zobrazovaných jmen a upozornění na sdílené prahy.
   - Přirozenější 60minutová predikce glykémie pomocí váženého trendu z posledních 12–15 minut s plynulým exponenciálním útlumem rychlosti v čase (včasná reakce v prvních 15–20 minutách bez přehnaného úletu na konci 1hodinové zóny), jednotné vyhodnocení času překročení prahu pro horní banner přesně podle vykreslené křivky a opravený výpočet času v rozmezí (TIR) vážený skutečným časem s lineární interpolací přechodů, vyloučením výpadků senzoru nad 20 minut a zobrazením „--“ při nedostatku dat.
   - Zpřehledněné Nastavení (rozdělení sekcí „Alarmy“ a „Prediktivní alarmy“ s vlastními nápovědami ?, sloučení volby trendových šipek do sekce „Cílové rozmezí, graf a průběh glykémie“, úprava záhlaví „Připojení LibreLinkUp“ s kontextovou nápovědou ? vlevo a stavovým štítkem vpravo bez tečky, přesun výběru obrazovky přes celou šířku a automatické zašednutí formátu stáří při jeho skrytí), nový režim „Rozsvítit widget při překročení prahu alarmu“ (trvalé podbarvení widgetu bez blikání) včetně živé 2,5s ukázky v Průvodci prvním spuštěním, jednotné barevné zvýraznění hodnoty, šipky i stavu při překročení prahu alarmu na kartě Data i ve widgetu po celou dobu překročení a kompaktní horní banner alarmu.
   - Čitelnější časové popisky predikce v grafu („+30 m“ a „+1 h“ bez vzájemného překrývání či kolize s dělicí čárou aktuálního času), okamžité přepnutí stavu aktualizace po stažení na „Připravuji spuštění nové verze“ bez zastavení na 100 %, zjednodušený popisek předstihu predikce („Upozornit s předstihem“) a přepracovaná sekce účtu v Nastavení s oddělenými tlačítky „Odhlásit se“ a „Vymazat data aplikace“ včetně vlastních potvrzovacích dialogů a rychlého otevření složky s LibreBar11.exe.
   - Přehlednější banner aktualizace nad grafem s tlačítky „Nainstalovat“, „Později“ (skrytí do dalšího otevření okna) a „Přeskočit tuto verzi“ (trvalé přeskočení konkrétní verze s připomenutím možnosti pozdější instalace na kartě O aplikaci), klidnější stavová hláška při navazování spojení bez trojteček v průběhových textech, zvednuté výchozí dno osy Y grafu na 3,0 mmol/l (54 mg/dl) s kompaktním horním okrajem, lokalizovaná volba regionu „Automaticky (doporučeno)“, přirozený název displeje notebooku a zkrácené popisky obrazovek, přesun vysvětlivek beta aktualizací do nápovědy (?) v sekci Obecné, vyčištění nápovědy na kartě O aplikaci a nový závěrečný krok 8 v Průvodci prvním spuštěním.
   - Vyhlazená predikce glykémie z posledních 15–20 minut (po vzoru xDripu), rozdělená osa X grafu (85 % historie / 15 % budoucnost za čarou „Teď“) s 60minutovou křivkou predikce a jejím kompletním skrytím při vypnutí prediktivních alarmů, výběr spouštění predikce podle prahů alarmů nebo cílového rozmezí s předstihem 10–30 min, 30minutové odložení prediktivního alarmu tlačítkem „Odložit“, přímé otevření grafu po kliknutí na modrý prediktivní widget a nový krok Průvodce prvním spuštěním věnovaný prediktivním alarmům.
   - Plynulé posouvání na přesném touchpadu Windows (PreviewMouseWheel v Nastavení, nápovědě, Novinkách i kartě O aplikaci), zkrácená volba odložení „Odložit“ s novým vysvětlením v nápovědě, absolutní priorita standardních prahových alarmů nad predikcí, informační krok o fungování aplikace na hlavním panelu před právním upozorněním s 5s odpočtem, kompaktní banner predikce (△ / ▽), výraznější predikční křivka (#06B6D4 / #8B5CF6) bez koncového bodu, přesnější 5minutová delta a spolehlivý průběh aktualizace s tenkým indikátorem průběhu a krokem ověření.
   - Přesné vykreslení horní oranžové a dolní červené přerušované čáry v grafu podle skutečně nastavených prahů alarmů (s korektním oříznutím mimo rozsah osy Y v mmol/l i mg/dl) a spolehlivá hardwarová identifikace připojených monitorů přes Win32 QueryDisplayConfig (včetně podpory režimu „Pouze druhá obrazovka“ a ochrany uloženého preferovaného monitoru při připojení cizí obrazovky nebo televize).
   - Plynulé předání okna po aktualizaci (okno se zprávou „Spouštím aktualizovanou aplikaci.“ zůstává viditelné až do otevření nové verze), lehký mini-splash „Spouštím aplikaci“ při běžném spuštění a spolehlivé zavření okna novinek klikem mimo něj i bez aktivního fokusu po spuštění.
   - Jednotné AppUserModelID při startu procesu (připnutá ikona na hlavním panelu Windows 11 zůstává společná napříč aktualizacemi), aktivace existujícího hlavního okna při opakovaném spuštění, ručně spouštěná aktualizace portable EXE jedním kliknutím s ověřením velikosti, SHA-256 a MZ hlavičky a automatické otevření hlavního okna po dokončení aktualizace.
   - Rychlejší načtení čerstvých dat po probuzení ze spánku či hibernace (až 3 pokusy během prvních vteřin), postupný backoff při opakovaných výpadcích sítě nebo HTTP 429, spolehlivé odlišení dočasného výpadku připojení od chyby přihlášení se zachováním uloženého účtu a ochrana aktivního odložení alarmu či potvrzené predikce při procházení Nastavení před uložením.
   - Odolnější ukládání konfigurace, automatická kontrola cesty pro spouštění s Windows po přesunu souboru, přesné zaokrouhlení procent v pásmu (součet 100 %), spolehlivější obnova po zavření přes Alt+F4 a okamžité přepnutí vzhledu i před prvním měřením nebo při změně motivu Windows.
   - Volitelné zobrazení delty (změny glykémie) přímo ve widgetu na hlavním panelu bez navýšení výšky pilulky a nová kontextová nápověda (?) v záhlaví sekce Vlastnosti widgetu.
   - Prediktivní alarmy v předstihu před překročením prahu alarmu (výchozí horizont 20 min, rozsah 5–30 min po 5 min): akcentní modré podbarvení widgetu na liště a modrý banner v okně Data s tlačítkem Potvrdit, které upozornění utlumí do pominutí predikce, plus přerušovaná predikční křivka v grafu s dutým kroužkem.
   - Sjednocené barvy alarmů u widgetu i ikony u hodin, skrytí alarmového banneru v hlavním okně i zneaktivnění všech souvisejících voleb v sekci Alarmy při vypnutí blikání, okamžité přepočítání viditelnosti widgetu nad celoobrazovkovými aplikacemi při odložení/vypršení alarmu a ochrana aktivního odložení před neuloženými úpravami v Nastavení.
   - Automatické stažení aktuální hodnoty a přepočet pozice po probuzení počítače ze spánku, zachování stavu Průvodce prvním spuštěním při změně monitoru, tiché obnovení vypršené relace LibreLinkUp bez výmazů uložených přihlašovacích údajů, uchování chybové hlášky tray ikony při výpadku sítě, respektování 14/15denního senzoru od začátku jeho aktivace a konzistentní dvojité šipky (↑↑ / ↓↓).
   - Sjednocená velikost písma vysvětlivek napříč celým Průvodcem prvním spuštěním a nový závěrečný informační tip na posledním kroku Průvodce s doporučením projít později podrobné volby a vysvětlivky v Nastavení.
   - Opravené odložení alarmů „Odložit do dalšího překročení prahu alarmu“: po odložení zůstává alarm ztišený i při kolísání hodnot nebo při stejné hodnotě za prahem a znovu upozorní až po návratu do bezpečné oblasti a následném novém překročení prahu; při výpadku dat či zešednutí widgetu se odložení z bezpečnostních důvodů automaticky zruší.
   - Zpřehledněná sekce Nastavení „Alarmy“: volba blikání je nahoře a při jejím vypnutí se prahy alarmů automaticky zašedí, zatímco časové odložení zůstává aktivní; k nadpisu sekce přibyla kontextová nápověda (?) s vysvětlením rozdílu mezi Cílovým rozmezím, Prahy alarmů a logikou odložení.
   - Přehled novinek po aktualizaci zobrazuje výhradně změny z verzí novějších než předchozí nainstalovaná verze uživatele (rozčleněné podle čísla verze od nejnovější po nejstarší) a zůstává viditelný až do výslovného potvrzení tlačítkem přímo v panelu.
   - Volba „Zavírat hlavní okno aplikace pouze křížkem“ v sekci Obecné v Nastavení: při zapnutí se hlavní okno při kliknutí mimo něj nezavře, přirozeně klesne do běžné vrstvy oken pod aktivní aplikaci, opětovným kliknutím na widget nebo ikonu u hodin se přenese do popředí a při změně monitorů či rozlišení se bezpečně zavře.
   - Čisté otevírání hlavního okna i nabídky alarmu přímo nad hlavním panelem bez krátkého probliknutí v levém horním rohu obrazovky při kliknutí na widget, během aktivního alarmu nebo při přepínání z kontextové nabídky ikony u hodin.
   - Přesnější výpočet rozšířených trendových šipek (↑↑ / ↓↓) podle metodiky xDrip+ sjednocený mezi grafem, widgetem na liště a tooltipem ikony u hodin, modré zvýraznění řádků ↑↑ / ↓↓ v tabulce nápovědy trendových šipek, přísné porovnávání verzí při kontrole aktualizací a samostatné tlačítko „Stáhnout novou verzi“ vedle výsledku kontroly v záložce O aplikaci s kompletním vymazáním stavu po zavření okna.
   - Volba životnosti senzoru (15 dní pro Libre 2+/3+ nebo 14 dní pro Libre 2/3) v Nastavení i Průvodci, přesný odpočet posledního dne v hodinách a minutách, stav „Senzor: skončil“ se zešednutím a potlačením alarmů, potlačení alarmů u zastaralých dat (např. po probuzení PC), zobrazení data u starší aktualizace, provázání minima zešednutí s intervalem obnovy (Interval obnovy + 1 min), ochrana Průvodce před nechtěným zavřením, lokalizované síťové chyby LibreLinkUp a vylepšení tlačítka Uložit i tooltipu ikony u hodin (včetně ↑↑ / ↓↓).
   - Sbalovací sekce Nastavení „Průběh glykémie“ s volbou zobrazování trendových šipek (Standardní 5stupňové vs. Rozšířené 7stupňové se šipkami ↑↑ / ↓↓), integrovanou kontextovou nápovědou (?) přímo v Nastavení a zpřehledněným výsledkem ruční kontroly aktualizací v záložce O aplikaci.
   - Zúžený interval obnovy dat na 1–5 minut pro spolehlivější reakci na rychlé výkyvy glykémie a včasné alarmy.
   - Výběr konkrétní obrazovky ve Windows 11 (Obrazovka 1, Obrazovka 2… přesně podle číslování v Nastavení Windows), se zachováním uložené volby odpojeného monitoru (s dočasným vykreslením na hlavní obrazovce a automatickým návratem po znovupřipojení) a přesným vertikálním vystředěním i na monitorech s různým měřítkem (DPI).
   - Nezávislé skrývání widgetu při celoobrazovkových aplikacích a videích na aktivním monitoru a spolehlivé otevírání přehledu, grafu, přehledu novinek i menu alarmu přímo nad aktivním widgetem v rámci příslušné obrazovky a DPI.
   - Nativní zarovnání widgetu na hlavní liště Windows 11 vlevo nebo vpravo (těsně nalevo od oznamovací oblasti s dynamickým sledováním šířky tray ikon) a posun až 0–7680 px pro širokoúhlé a 8K monitory.
   - Zpřehledněné volby Zobrazení widgetu a vzájemné aktivování/zašednutí polí Odsazení zleva (px) a Odsazení zprava (px) v Nastavení i Průvodci.
   - Automatické zahození neuložených změn v Nastavení po zavření nebo minimalizaci okna aplikace (bez kliknutí na „Uložit“ se aplikace, widget na liště i ikona u hodin vrátí k poslednímu uloženému stavu).
   - Jednotná velikost písma v záložce O aplikaci a volba „Velikost písma“ (Minimalistická / Větší / Největší) v Nastavení pro celé otevřené okno aplikace (bez ovlivnění widgetu na liště ani ikony u hodin).
   - Automatické sbalení a resetování údajů dobrovolné podpory po zavření nebo minimalizaci okna aplikace a rychlé tlačítko „Otevřít e-mailový klient“ v sekci Kontakt a zpětná vazba.
   - Návrat na naposledy prohlíženou záložku a pozici při návratu po kliknutí na externí odkaz nebo e-mail.
   - Okamžité skrytí widgetu při přepnutí videa či aplikace na celou obrazovku bez prodlevy, odstranění pravidelného 1,5s dotazování pro nulovou zátěž CPU v klidu, čistý start widgetu přímo na liště bez probliknutí v levém horním rohu a zpřesněná kontrola stáří senzoru.
   - Spolehlivé udržení widgetu nad hlavní lištou Windows 11, živý náhled úprav v Nastavení, tlačítko „Zahodit změny“, potvrzení před ukončením aplikace, 24h cache historie, volitelné okraje widgetu (1,0 / 1,5 px) a 6 jazyků ve světlém i tmavém režimu Windows 11.
`;

  const iconBytes = getAppIconBytes();
  const qrCzkBytes = getQrCzkBytes();
  const qrRevolutBytes = getQrRevolutBytes();

  return [
    {
      path: 'LibreBar11.csproj',
      language: 'xml',
      description: 'Projektový soubor .NET 8 WPF + WinForms pro sestavení LibreBar11.exe s PerMonitorV2 DPI a vestavěnou ikonou app.ico',
      content: csproj,
    },
    {
      path: 'app.manifest',
      language: 'xml',
      description: 'Manifest aplikace LibreBar11 (DPI se řídí přes ApplicationHighDpiMode bez varování WFAC010)',
      content: manifest,
    },
    {
      path: 'app.ico',
      language: 'binary',
      description: `Vícerozlišená Windows 11 ikona aplikace (16×16 až 256×256 px · ${(iconBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor ikony Windows (.ico) · ${iconBytes.byteLength} bajtů]\nObsahuje 7 čtvercových velikostí RGBA (256×256, 128×128, 64×64, 48×48, 32×32, 24×24, 16×16) převedených z nahraného PNG.\nJe automaticky zapojena do LibreBar11.exe i WPF zdrojů (pack://application:,,,/app.ico).`,
      binaryContent: iconBytes,
    },
    {
      path: 'Assets/qr-czk.jpg',
      language: 'binary',
      description: `QR kód pro dobrovolnou podporu v CZK (${(qrCzkBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor QR obrázku (.jpg) · ${qrCzkBytes.byteLength} bajtů]`,
      binaryContent: qrCzkBytes,
    },
    {
      path: 'Assets/qr-revolut.jpg',
      language: 'binary',
      description: `QR kód pro dobrovolnou podporu přes Revolut (${(qrRevolutBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor QR obrázku (.jpg) · ${qrRevolutBytes.byteLength} bajtů]`,
      binaryContent: qrRevolutBytes,
    },
    {
      path: 'App.xaml',
      language: 'xml',
      description: 'Vstupní XAML aplikace s režimem běhu na pozadí (OnExplicitShutdown)',
      content: appXaml,
    },
    {
      path: 'App.xaml.cs',
      language: 'csharp',
      description: 'Řízení stavu, odhlášení, 24h cache historie, lokalizace, velikosti widgetu a spuštění průvodce prvního spuštění',
      content: appCs,
    },
    {
      path: 'Models/AppConfig.cs',
      language: 'csharp',
      description: 'Konfigurace včetně stavu sbalovacích sekcí, mezí rozmezí/alarmů, 1–5 min intervalu a DPAPI šifrování',
      content: appConfigCs,
    },
    {
      path: 'Services/LocalizationService.cs',
      language: 'csharp',
      description: '6jazyčný slovník (cs, sk, pl, en, de, es), autodetekce Windows UI jazyka a vektorové vlaječky států',
      content: localizationServiceCs,
    },
    {
      path: 'Services/LibreLinkUpClient.cs',
      language: 'csharp',
      description: 'Klient LibreLinkUp API v5.2.0 s UTC časem FactoryTimestamp a lokalizovaným hlášením chyb',
      content: lluClientCs,
    },
    {
      path: 'Services/DexcomShareService.cs',
      language: 'csharp',
      description: 'Klient Dexcom Share API pro Dexcom G6, G7 a ONE+ (dvoukrokové přihlášení, OUS/US servery, obnova session, nativní 7stupňové šipky)',
      content: dexcomShareServiceCs,
    },
    {
      path: 'Services/UpdateCheckerService.cs',
      language: 'csharp',
      description: 'Kontrola aktualizací z GitHub Releases (frydrychjiri/LibreBar11) vč. podpory beta kanálu a bezpečného ošetření soukromého repozitáře',
      content: updateCheckerCs,
    },
    {
      path: 'Services/TrayIconRenderer.cs',
      language: 'csharp',
      description: 'Generátor dynamické GDI+ ikony do oznamovací oblasti pro světlý/tmavý motiv i zešedlé staré hodnoty',
      content: trayRendererCs,
    },
    {
      path: 'Services/Win32TaskbarHelper.cs',
      language: 'csharp',
      description: 'Win32 SetWinEventHook + Z-order kontrola a autostart pod klíčem LibreBar11',
      content: win32HelperCs,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml',
      language: 'xml',
      description: 'Plovoucí widget pro levou část lišty s kontextovým menu',
      content: widgetXaml,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml.cs',
      language: 'csharp',
      description: 'Optimalizovaná aktualizace widgetu se zmrazenými štětci, zešednutím starých dat a blikáním',
      content: widgetCs,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml',
      language: 'xml',
      description: 'Rozšířené vyskakovací menu alarmu se zalamovaným textem a podporou světlého i tmavého motivu',
      content: alarmMenuXaml,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml.cs',
      language: 'csharp',
      description: 'Logika výběru akce a přepínání světlého/tmavého motivu v AlarmMenuWindow',
      content: alarmMenuCs,
    },
    {
      path: 'Views/DisclaimerDialogWindow.xaml',
      language: 'xml',
      description: 'Modální dialog prvního spuštění s povinným potvrzením právního a zdravotního upozornění (bez zavření křížkem ani ESC)',
      content: disclaimerDialogXaml,
    },
    {
      path: 'Views/DisclaimerDialogWindow.xaml.cs',
      language: 'csharp',
      description: 'Kód na pozadí modálního dialogu prvního spuštění s blokováním zavření bez souhlasu a podporou světlého/tmavého motivu',
      content: disclaimerDialogCs,
    },
    {
      path: 'Views/StartupSplashWindow.xaml',
      language: 'xml',
      description: 'Kompaktní úvodní štítek při startu aplikace bez krádeže fokusu',
      content: startupSplashXaml,
    },
    {
      path: 'Views/StartupSplashWindow.xaml.cs',
      language: 'csharp',
      description: 'Kód na pozadí úvodního štítku s podporou 6 jazyků i světlého/tmavého motivu',
      content: startupSplashCs,
    },
    {
      path: 'Views/FlyoutWindow.xaml',
      language: 'xml',
      description: 'Plně tematické Fluent okno (Data, Nastavení se 6 sbalovacími sekcemi a steppery, O aplikaci) s dynamickým světlým i tmavým vzhledem',
      content: flyoutXaml,
    },
    {
      path: 'Views/FlyoutWindow.xaml.cs',
      language: 'csharp',
      description: 'Dynamický graf 1–24 h, krokování a validace hodnot, sbalovací sekce, odhlášení a průvodce prvního spuštění',
      content: flyoutCs,
    },
    {
      path: 'build-exe.bat',
      language: 'batch',
      description: 'Jednoklikací skript pro vytvoření samostatného LibreBar11.exe',
      content: buildBat,
    },
    {
      path: 'NASTAVENI_A_BUILD.txt',
      language: 'text',
      description: 'Kompletní postup nastavení LibreLinkUp, vlastní ikony app.ico a kompilace na Windows 11',
      content: readmeTxt,
    },
  ];
}

export async function downloadWindowsProjectZip(config: WindowsAppConfig): Promise<void> {
  const files = generateWindowsProjectFiles(config);
  const zip = new JSZip();
  const folder = zip.folder('LibreBar11-Win11');
  if (!folder) return;

  for (const file of files) {
    if (file.binaryContent) {
      folder.file(file.path, file.binaryContent);
    } else {
      folder.file(file.path, file.content);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LibreBar11-Win11-Project.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
