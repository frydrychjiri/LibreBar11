export type GlucoseUnit = 'mmol' | 'mgdl';

export type TrendCode = 1 | 2 | 3 | 4 | 5;

export type EffectiveTrendCode = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type TrendArrowMode = 'official' | 'extended';

export type GlycemicStatus = 'critical_low' | 'low' | 'in_range' | 'high' | 'critical_high';

export type AlarmDirection = 'none' | 'low' | 'critical_low' | 'high';

export type PredictiveDirection = 'none' | 'low' | 'high';

export type PredictiveThresholdSource = 'alarm_thresholds' | 'target_range';

export type AlarmVisualMode = 'blink' | 'solid';

export type SimulationPreset = 'stable' | 'rising' | 'dropping' | 'high';

export type PlacementMode = 'both' | 'taskbar_left' | 'tray_only';

export type WidgetTaskbarSide = 'left' | 'right';

export type TrayStyle = 'solid_card' | 'transparent_number' | 'ring_badge';

export type AgeDisplayMode = 'minutes' | 'seconds';

export type WidgetSizeMode = 'standard' | 'compact';

export type WidgetBorderWidthMode = 'thin' | 'standard';

export type AppFontSizeMode = 'minimalist' | 'larger' | 'largest';

export type AppLanguage = 'auto' | 'cs' | 'sk' | 'pl' | 'en' | 'de' | 'es' | 'uk';

export interface GlucosePoint {
  timestamp: number;
  mgdl: number;
  trend?: TrendCode;
}

export interface LibreSession {
  baseUrl: string;
  token: string;
  userId: string;
  expires: number;
  userName: string;
  patientId: string;
  patientName: string;
  connections: Array<{ patientId: string; name: string }>;
}

export type GlucoseProviderType = 'librelinkup' | 'dexcom_share';

export type ProfileNameMode = 'from_server' | 'custom';

export interface GlucoseAccount {
  accountId: string;
  providerType: GlucoseProviderType;
  username: string;
  region: string;
}

export interface GlucoseProfile {
  profileId: string;
  accountId: string;
  externalPatientId: string;
  remoteName: string;
  nameMode: ProfileNameMode;
  customName: string;
  showOnTaskbar: boolean;
}

export interface SensorMeta {
  serial: string;
  daysActive: number;
  daysTotal: number;
  activationTimeMs?: number;
  lastUpdatedAt: number;
  sourceLabel: string;
}

export interface WindowsAppConfig {
  unit: GlucoseUnit;
  placementMode: PlacementMode;
  widgetTaskbarSide: WidgetTaskbarSide;
  taskbarMonitorTarget: string;
  trayStyle: TrayStyle;
  widgetSize: WidgetSizeMode;
  widgetBorderWidth: WidgetBorderWidthMode;
  targetLowMgDl: number;
  targetHighMgDl: number;
  lowThresholdMgDl: number;
  highThresholdMgDl: number;
  pollIntervalSec: number;
  snoozeMinutes: number;
  enableStaleGrayout: boolean;
  staleMinutes: number;
  sensorDurationDays: 14 | 15;
  chartHours: number;
  ageDisplayMode: AgeDisplayMode;
  region: string;
  taskbarTheme: 'auto' | 'dark' | 'light' | 'oled';
  language: AppLanguage;
  fontSize: AppFontSizeMode;
  leftOffsetPx: number;
  rightOffsetPx: number;
  showUnitInTaskbar: boolean;
  showDeltaInTaskbar: boolean;
  showAgeInTaskbar: boolean;
  showPatientNameInHeader: boolean;
  showProfileNameInWidget?: boolean;
  blinkOnAlarm: boolean;
  alarmVisualMode: AlarmVisualMode;
  enablePredictiveAlarms: boolean;
  predictiveThresholdSource: PredictiveThresholdSource;
  predictiveLeadMinutes: number;
  showOverFullscreenOnAlarm: boolean;
  keepBorderOnTimedSnooze: boolean;
  startWithWindows: boolean;
  includeBetaUpdates: boolean;
  showWhatsNewAfterUpdate: boolean;
  closeWindowOnlyWithX: boolean;
  enableSeasonalThemes: boolean;
  oledPixelShift?: boolean;
  trendArrowMode: TrendArrowMode;
  expandConnectionSection: boolean;
  expandWidgetSection: boolean;
  expandTargetChartSection: boolean;
  expandAlarmsSection: boolean;
  expandPredictiveAlarmsSection: boolean;
  expandGeneralSection: boolean;
  expandAboutCommunitySection: boolean;
  expandAboutHelpSection: boolean;
  expandAboutContactSection: boolean;
  expandAboutLinksSection: boolean;
}
