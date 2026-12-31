import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, ChevronDown, ChevronUp, ExternalLink, Monitor, Search, Volume2, Wifi } from 'lucide-react';
import type { AlarmDirection, AlarmVisualMode, AppFontSizeMode, AppLanguage, GlucosePoint, PredictiveDirection, TrendArrowMode, TrendCode, WidgetBorderWidthMode, WidgetSizeMode, WidgetTaskbarSide, WindowsAppConfig } from '../types/glucose';
import {
  buildSmoothChartPath,
  clampPollMinutes,
  clampPredictiveLeadMinutes,
  clampStaleMinutes,
  PREDICTIVE_CHART_PROJECTION_MINUTES,
  clampThresholdHighMgDl,
  clampThresholdLowMgDl,
  classifyGlycemia,
  computeEffectiveTrendCode,
  computeGlucosePrediction,
  computeGlucoseYAxis,
  computeTimeInRange,
  filterPointsByHours,
  formatDeltaValue,
  formatGlucoseValue,
  formatReadingAge,
  formatWidgetDeltaValue,
  getTrendInfo,
  isSensorExpired,
  mgdlToMmol,
  mmolToMgdl,
  unitLabel,
} from '../utils/glucoseHelpers';
import {
  formatSensorStatus,
  getAppStrings,
  getNativeLanguageName,
  getWhatsNewEntriesSince,
  LANGUAGE_OPTIONS,
  MORE_WIZARD_LANGUAGE_CODES,
  PRIMARY_WIZARD_LANGUAGE_CODES,
  resolveWebLanguage,
} from '../utils/appTranslations';
import { CountryFlagIcon } from './CountryFlagIcon';
import { NumericStepperInput } from './NumericStepperInput';
import {
  getActiveSeasonalTheme,
  getUpcomingNewYear,
  resolveNewYearBurstColor,
  resolveSeasonalGlycemicTone,
  type SeasonalThemePreview,
} from '../utils/seasonalTheme';

interface Win11TaskbarSimulatorProps {
  currentMgDl: number;
  hasNoReading?: boolean;
  trendCode: TrendCode;
  deltaMgDl: number;
  hasDelta?: boolean;
  lastUpdatedAt: number;
  sensorActivationTimeMs?: number;
  sensorDaysActive?: number;
  sensorDaysTotal?: number;
  sensorSerial?: string;
  patientName?: string;
  nowMs: number;
  points: GlucosePoint[];
  config: WindowsAppConfig;
  activeAlarm: AlarmDirection;
  isAlarmAcknowledged: boolean;
  snoozeUntilMs: number | null;
  predictiveCooldownUntilMs?: number | null;
  onSnoozePredictive?: () => void;
  onAcknowledgeAlarm: () => void;
  onSnoozeForMinutes: () => void;
  onResetAlarmSnoozeOnStale?: () => void;
  onConfigChange: (patch: Partial<WindowsAppConfig>) => void;
}

function pickSettingsSnapshot(cfg: WindowsAppConfig): string {
  return JSON.stringify({
    unit: cfg.unit,
    placementMode: cfg.placementMode,
    taskbarMonitorTarget: cfg.taskbarMonitorTarget,
    widgetTaskbarSide: cfg.widgetTaskbarSide,
    trayStyle: cfg.trayStyle,
    widgetSize: cfg.widgetSize,
    widgetBorderWidth: cfg.widgetBorderWidth,
    targetLowMgDl: cfg.targetLowMgDl,
    targetHighMgDl: cfg.targetHighMgDl,
    lowThresholdMgDl: cfg.lowThresholdMgDl,
    highThresholdMgDl: cfg.highThresholdMgDl,
    pollIntervalSec: cfg.pollIntervalSec,
    snoozeMinutes: cfg.snoozeMinutes,
    enableStaleGrayout: cfg.enableStaleGrayout,
    staleMinutes: cfg.staleMinutes,
    sensorDurationDays: cfg.sensorDurationDays,
    chartHours: cfg.chartHours,
    trendArrowMode: cfg.trendArrowMode,
    ageDisplayMode: cfg.ageDisplayMode,
    region: cfg.region,
    taskbarTheme: cfg.taskbarTheme,
    language: cfg.language,
    fontSize: cfg.fontSize,
    leftOffsetPx: cfg.leftOffsetPx,
    rightOffsetPx: cfg.rightOffsetPx,
    showUnitInTaskbar: cfg.showUnitInTaskbar,
    showDeltaInTaskbar: cfg.showDeltaInTaskbar,
    showAgeInTaskbar: cfg.showAgeInTaskbar,
    showPatientNameInHeader: cfg.showPatientNameInHeader,
    blinkOnAlarm: cfg.blinkOnAlarm,
    alarmVisualMode: cfg.alarmVisualMode,
    enablePredictiveAlarms: cfg.enablePredictiveAlarms,
    predictiveThresholdSource: cfg.predictiveThresholdSource,
    predictiveLeadMinutes: cfg.predictiveLeadMinutes,
    showOverFullscreenOnAlarm: cfg.showOverFullscreenOnAlarm,
    keepBorderOnTimedSnooze: cfg.keepBorderOnTimedSnooze,
    startWithWindows: cfg.startWithWindows,
    includeBetaUpdates: cfg.includeBetaUpdates,
    showWhatsNewAfterUpdate: cfg.showWhatsNewAfterUpdate,
    closeWindowOnlyWithX: cfg.closeWindowOnlyWithX,
    enableSeasonalThemes: cfg.enableSeasonalThemes !== false,
    oledPixelShift: cfg.oledPixelShift !== false,
  });
}

function formatFooterTimestamp(tsMs: number, refNowMs: number): string {
  const d = new Date(tsMs);
  const n = new Date(refNowMs);
  const timeStr = d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
  if (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  ) {
    return timeStr;
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()} ${timeStr}`;
}

function truncateDisplayLabel(text: string, maxLen = 28): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export const Win11TaskbarSimulator: React.FC<Win11TaskbarSimulatorProps> = ({
  currentMgDl,
  hasNoReading = false,
  trendCode,
  deltaMgDl,
  hasDelta = true,
  lastUpdatedAt,
  sensorActivationTimeMs,
  sensorDaysActive = 6,
  sensorDaysTotal = 15,
  sensorSerial = '3MH00DEMO2P',
  patientName,
  nowMs,
  points,
  config,
  activeAlarm,
  isAlarmAcknowledged,
  snoozeUntilMs,
  predictiveCooldownUntilMs = null,
  onSnoozePredictive,
  onAcknowledgeAlarm,
  onSnoozeForMinutes,
  onResetAlarmSnoozeOnStale,
  onConfigChange,
}) => {
  const [flyoutOpen, setFlyoutOpen] = useState(true);
  const [alarmMenuOpen, setAlarmMenuOpen] = useState(false);
  const [flyoutTab, setFlyoutTab] = useState<'data' | 'settings' | 'about'>('data');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);
  const [simDisclaimerStep, setSimDisclaimerStep] = useState<'info' | 'legal'>('info');
  const [simDisclaimerCountdown, setSimDisclaimerCountdown] = useState(5);
  const [wizMoreLangOpen, setWizMoreLangOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>(1);
  const [wizHelpTopic, setWizHelpTopic] = useState<'none' | 'predictiveAlarms'>('none');
  const [wizDemoActive, setWizDemoActive] = useState(false);
  const [wizDemoMode, setWizDemoMode] = useState<AlarmVisualMode>('blink');
  const wizDemoTimerRef = useRef<number | null>(null);
  const [simAccountConnected, setSimAccountConnected] = useState(true);
  const [simStaleDemo, setSimStaleDemo] = useState(false);
  const [simSensorDemoMode, setSimSensorDemoMode] = useState<'default' | 'lastHours' | 'lastMinutes' | 'expired'>('default');
  const [connectionFeedback, setConnectionFeedback] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const saveFeedbackTimerRef = useRef<number | null>(null);
  const [savedSettingsSnapshot, setSavedSettingsSnapshot] = useState<string>(() => pickSettingsSnapshot(config));
  const [aboutUpdateChecked, setAboutUpdateChecked] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [clearDataConfirmOpen, setClearDataConfirmOpen] = useState(false);
  const [clearDataHintVisible, setClearDataHintVisible] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [simPrevWhatsNewVer, setSimPrevWhatsNewVer] = useState<'1.3.32' | '1.3.31' | '1.3.30' | '1.3.29' | '1.3.28' | '1.3.27' | '1.3.26' | '1.3.25' | '1.3.24' | '1.3.23' | '1.3.22' | '1.3.21' | '1.3.20' | '1.3.19' | '1.3.18' | '1.3.17' | '1.3.16' | '1.3.15' | '1.3.14' | '1.3.13' | '1.3.12' | '1.3.11' | '1.3.10' | '1.3.9' | '1.3.8' | '1.3.7' | '1.3.6' | '1.0.0'>('1.3.32');
  const [simProfileCount, setSimProfileCount] = useState<1 | 2 | 3>(1);
  const [simActiveProfileIdx, setSimActiveProfileIdx] = useState<number>(0);
  const [simProfileNames, setSimProfileNames] = useState<string[]>(['Michael', 'Nikolka', 'Lucie']);
  const [simProfileVisible, setSimProfileVisible] = useState<boolean[]>([true, true, true]);
  const [simProfileError, setSimProfileError] = useState<string>('');
  const [simProviderMode, setSimProviderMode] = useState<'libre' | 'dexcom' | 'mixed'>('libre');
  const [simShareDataMissing, setSimShareDataMissing] = useState(false);
  const [shareHelpOpen, setShareHelpOpen] = useState(false);
  const [simInlineProvider, setSimInlineProvider] = useState<'libre' | 'dexcom'>('libre');
  const [simWizProvider, setSimWizProvider] = useState<'libre' | 'dexcom'>('libre');
  const [simDexcomRegion, setSimDexcomRegion] = useState<'ous' | 'us'>('ous');
  const [simDexcomCustomName, setSimDexcomCustomName] = useState('');
  const [simUpdateAvailable, setSimUpdateAvailable] = useState(false);
  const [simUpdateSnoozedThisOpen, setSimUpdateSnoozedThisOpen] = useState(false);
  const [simSkippedUpdateVersion, setSimSkippedUpdateVersion] = useState('');
  const [simShowSkippedUpdateHint, setSimShowSkippedUpdateHint] = useState(false);
  const [simUpdateStage, setSimUpdateStage] = useState<'idle' | 'downloading' | 'verifying' | 'restarting'>('idle');
  const [simDownloadPct, setSimDownloadPct] = useState(0);
  const simDownloadTimerRef = useRef<number | null>(null);
  const simRestartTimerRef = useRef<number | null>(null);
  const [wizTaskbarToastOpen, setWizTaskbarToastOpen] = useState(false);
  const [supportRevealed, setSupportRevealed] = useState(false);
  const [supportMethod, setSupportMethod] = useState<'czk' | 'eur' | 'revolut' | null>(null);
  const [copiedKey, setCopiedKey] = useState<'email' | 'row1' | 'row2' | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [simSeasonalPreview, setSimSeasonalPreview] = useState<SeasonalThemePreview>('auto');
  const [simFireworks, setSimFireworks] = useState<
    Array<{
      id: number;
      x: number;
      startY: number;
      targetY: number;
      color: string;
      phase: 'rocket' | 'burst';
      elapsed: number;
      rocketDur: number;
      burstDur: number;
      baseAngle: number;
    }>
  >([]);
  const fireworkIdRef = useRef(0);
  const nextAutoRocketRef = useRef(1.8);
  const resumeTabOnNextOpenRef = useRef(false);
  const prevFlyoutOpenRef = useRef(flyoutOpen);

  useEffect(() => {
    if (!disclaimerOpen || simDisclaimerStep !== 'legal') return;
    setSimDisclaimerCountdown(5);
    const timer = window.setInterval(() => {
      setSimDisclaimerCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [disclaimerOpen, simDisclaimerStep]);

  useEffect(() => {
    return () => {
      if (simDownloadTimerRef.current != null) window.clearInterval(simDownloadTimerRef.current);
      if (simRestartTimerRef.current != null) window.clearTimeout(simRestartTimerRef.current);
    };
  }, []);

  const startSimUpdateInstall = useCallback(() => {
    if (simUpdateStage !== 'idle') return;
    if (simDownloadTimerRef.current != null) {
      window.clearInterval(simDownloadTimerRef.current);
      simDownloadTimerRef.current = null;
    }
    if (simRestartTimerRef.current != null) {
      window.clearTimeout(simRestartTimerRef.current);
      simRestartTimerRef.current = null;
    }
    setSimUpdateStage('downloading');
    setSimDownloadPct(0);
    let pct = 0;
    simDownloadTimerRef.current = window.setInterval(() => {
      pct += 20;
      if (pct < 100) {
        setSimDownloadPct(pct);
      } else {
        setSimDownloadPct(100);
        if (simDownloadTimerRef.current != null) {
          window.clearInterval(simDownloadTimerRef.current);
          simDownloadTimerRef.current = null;
        }
        setSimUpdateStage('verifying');
        simRestartTimerRef.current = window.setTimeout(() => {
          setSimUpdateStage('restarting');
          simRestartTimerRef.current = window.setTimeout(() => {
            simRestartTimerRef.current = null;
            setSimUpdateStage('idle');
            setSimDownloadPct(0);
            setSimUpdateAvailable(false);
            setSimUpdateSnoozedThisOpen(false);
            setSimShowSkippedUpdateHint(false);
            setAboutUpdateChecked(false);
            setFlyoutTab('data');
            setWhatsNewOpen(true);
          }, 700);
        }, 550);
      }
    }, 180);
  }, [simUpdateStage]);
  const [dpiScale, setDpiScale] = useState<'100' | '125' | '150'>('100');
  const [simMonitorCount, setSimMonitorCount] = useState<1 | 2>(2);
  const [blinkPhase, setBlinkPhase] = useState(false);
  const [settingsHelpTopic, setSettingsHelpTopic] = useState<
    'none' | 'connection' | 'widgetProps' | 'trendArrowMode' | 'pollInterval' | 'staleMinutes' | 'alarms' | 'predictiveAlarms' | 'generalUpdates'
  >('none');

  const stopWizAlarmDemo = useCallback(() => {
    if (wizDemoTimerRef.current !== null) {
      window.clearTimeout(wizDemoTimerRef.current);
      wizDemoTimerRef.current = null;
    }
    setWizDemoActive(false);
    setBlinkPhase(false);
  }, []);

  const triggerWizAlarmDemo = useCallback((mode: AlarmVisualMode) => {
    if (wizDemoTimerRef.current !== null) {
      window.clearTimeout(wizDemoTimerRef.current);
    }
    setWizDemoMode(mode);
    setWizDemoActive(true);
    setBlinkPhase(true);
    wizDemoTimerRef.current = window.setTimeout(() => {
      wizDemoTimerRef.current = null;
      setWizDemoActive(false);
      setBlinkPhase(false);
    }, 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (wizDemoTimerRef.current !== null) {
        window.clearTimeout(wizDemoTimerRef.current);
      }
    };
  }, []);

  const canvas16Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas24Ref = useRef<HTMLCanvasElement | null>(null);
  const canvasZoomRef = useRef<HTMLCanvasElement | null>(null);

  const s = getAppStrings(config.language);
  const resolvedLang = resolveWebLanguage(config.language);
  const autoDetectedLang = resolveWebLanguage('auto');
  const autoLangLabel = s.langAutoFmt(getNativeLanguageName(autoDetectedLang));

  const fs = useMemo(() => {
    const mode: AppFontSizeMode = config.fontSize ?? 'minimalist';
    if (mode === 'largest') {
      return {
        axis: 'text-[12px]',
        caption: 'text-[13px]',
        body: 'text-[14px]',
        control: 'text-[15px]',
        brand: 'text-[15px]',
        section: 'text-[16px]',
        wizTitle: 'text-[18px]',
        kpiSmall: 'text-[18px]',
        kpiVal: 'text-[24px]',
      };
    }
    if (mode === 'larger') {
      return {
        axis: 'text-[10.5px]',
        caption: 'text-[11.5px]',
        body: 'text-[12.5px]',
        control: 'text-[13.5px]',
        brand: 'text-[13.5px]',
        section: 'text-[14.5px]',
        wizTitle: 'text-base',
        kpiSmall: 'text-base',
        kpiVal: 'text-[22px]',
      };
    }
    return {
      axis: 'text-[9px]',
      caption: 'text-[10px]',
      body: 'text-[11px]',
      control: 'text-xs',
      brand: 'text-xs',
      section: 'text-[13px]',
      wizTitle: 'text-sm',
      kpiSmall: 'text-sm',
      kpiVal: 'text-xl',
    };
  }, [config.fontSize]);

  const effectiveTimestamp = simStaleDemo
    ? nowMs - (Math.max(1, config.staleMinutes) + 2) * 60_000
    : lastUpdatedAt;

  const durationDays = config.sensorDurationDays === 14 ? 14 : 15;
  const effectiveDurationDays = durationDays;
  const effectiveActivationTimeMs =
    simSensorDemoMode === 'lastHours'
      ? nowMs - effectiveDurationDays * 86_400_000 + 5 * 3_600_000
      : simSensorDemoMode === 'lastMinutes'
        ? nowMs - effectiveDurationDays * 86_400_000 + 18 * 60_000
        : simSensorDemoMode === 'expired'
          ? nowMs - effectiveDurationDays * 86_400_000 - 15 * 60_000
          : sensorActivationTimeMs;
  const simHasDexcom = simProviderMode === 'dexcom' || simProviderMode === 'mixed';
  const simDexcomOnly = simProviderMode === 'dexcom';
  const simMinStaleMinutes = simHasDexcom
    ? Math.max(11, clampPollMinutes(config.pollIntervalSec / 60) + 1)
    : clampPollMinutes(config.pollIntervalSec / 60) + 1;
  const sensorExpired = simDexcomOnly
    ? false
    : isSensorExpired(effectiveActivationTimeMs, effectiveDurationDays, nowMs);

  const valStr = hasNoReading ? '--' : formatGlucoseValue(currentMgDl, config.unit);
  const unitStr = unitLabel(config.unit);
  const glycemia = classifyGlycemia(currentMgDl, config.targetLowMgDl, config.targetHighMgDl);
  const age = formatReadingAge(effectiveTimestamp, nowMs, config.ageDisplayMode);
  const isStale = hasNoReading || age.minutes >= config.staleMinutes;
  const suppressVisual = hasNoReading || (isStale && (config.enableStaleGrayout || sensorExpired));

  useEffect(() => {
    if (suppressVisual) {
      onResetAlarmSnoozeOnStale?.();
    }
  }, [suppressVisual, onResetAlarmSnoozeOnStale]);
  const effectiveTrendCode = computeEffectiveTrendCode({
    officialTrend: trendCode,
    currentMgDl,
    currentTimestampMs: points[points.length - 1]?.timestamp ?? lastUpdatedAt,
    history: points,
    staleMinutes: config.staleMinutes,
    ageMinutes: age.minutes,
    mode: simDexcomOnly ? 'extended' : config.trendArrowMode,
    sensorExpired,
  });
  const isExtendedTrend = simDexcomOnly || config.trendArrowMode === 'extended';
  const trend = getTrendInfo(effectiveTrendCode, isExtendedTrend);
  const displayArrow = simDexcomOnly
    ? effectiveTrendCode === 6
      ? '⇈'
      : effectiveTrendCode === 0
        ? '⇊'
        : trend.arrow
    : trend.arrow;
  const localizedTrendLabel =
    effectiveTrendCode === 0
      ? s.trendExtDownFast
      : effectiveTrendCode === 1
        ? isExtendedTrend
          ? s.trendExtDown
          : s.trend1
        : effectiveTrendCode === 2
          ? s.trend2
          : effectiveTrendCode === 4
            ? s.trend4
            : effectiveTrendCode === 5
              ? isExtendedTrend
                ? s.trendExtUp
                : s.trend5
              : effectiveTrendCode === 6
                ? s.trendExtUpFast
                : s.trend3;

  const isOledTheme = config.taskbarTheme === 'oled';
  const isDarkTaskbar = config.taskbarTheme !== 'light';
  const staleColorHex = isOledTheme ? '#525252' : isDarkTaskbar ? '#94A3B8' : '#64748B';

  const effectiveActiveAlarm: AlarmDirection = suppressVisual || !config.blinkOnAlarm ? 'none' : activeAlarm;
  const isAlarmLowDir = effectiveActiveAlarm === 'low' || effectiveActiveAlarm === 'critical_low';
  const isAlarmSnoozed =
    effectiveActiveAlarm !== 'none' && !isAlarmAcknowledged && snoozeUntilMs !== null && nowMs < snoozeUntilMs;
  const hasUnackAlarm = effectiveActiveAlarm !== 'none' && !isAlarmAcknowledged;
  const isAlarmVisualAlertActive = hasUnackAlarm && !isAlarmSnoozed && config.blinkOnAlarm;
  const showAlarmBorder = hasUnackAlarm && (!isAlarmSnoozed || config.keepBorderOnTimedSnooze);

  const simPrediction = useMemo(
    () =>
      computeGlucosePrediction({
        currentMgDl,
        currentTimestampMs: points[points.length - 1]?.timestamp ?? lastUpdatedAt,
        history: points,
        leadMinutes: config.predictiveLeadMinutes,
        thresholdSource: config.predictiveThresholdSource,
        lowThresholdMgDl: config.lowThresholdMgDl,
        highThresholdMgDl: config.highThresholdMgDl,
        targetLowMgDl: config.targetLowMgDl,
        targetHighMgDl: config.targetHighMgDl,
        enablePredictiveAlarms: config.enablePredictiveAlarms,
        isSuppressed: suppressVisual,
        hasActiveStandardAlarm: effectiveActiveAlarm !== 'none',
        trendCode: effectiveTrendCode,
      }),
    [
      currentMgDl,
      points,
      lastUpdatedAt,
      config.predictiveLeadMinutes,
      config.predictiveThresholdSource,
      config.lowThresholdMgDl,
      config.highThresholdMgDl,
      config.targetLowMgDl,
      config.targetHighMgDl,
      config.enablePredictiveAlarms,
      suppressVisual,
      effectiveActiveAlarm,
      effectiveTrendCode,
    ],
  );

  const isPredictiveSnoozed = predictiveCooldownUntilMs !== null && nowMs < predictiveCooldownUntilMs;

  const activePredictiveDirection: PredictiveDirection =
    !suppressVisual &&
    effectiveActiveAlarm === 'none' &&
    config.enablePredictiveAlarms &&
    !isPredictiveSnoozed &&
    simPrediction.direction !== 'none'
      ? simPrediction.direction
      : 'none';
  const isPredictiveAlarmActive = activePredictiveDirection !== 'none';

  const shouldBlinkTimerRun = wizDemoActive
    ? wizDemoMode !== 'solid'
    : isAlarmVisualAlertActive && config.alarmVisualMode !== 'solid';

  useEffect(() => {
    if (!isAlarmVisualAlertActive) {
      setAlarmMenuOpen(false);
    }
  }, [isAlarmVisualAlertActive]);

  useEffect(() => {
    if (!shouldBlinkTimerRun) {
      if (!wizDemoActive) {
        setBlinkPhase(false);
      }
      return;
    }
    const timer = window.setInterval(() => {
      setBlinkPhase((p) => !p);
    }, 600);
    return () => window.clearInterval(timer);
  }, [shouldBlinkTimerRun, wizDemoActive]);

  useEffect(() => {
    if (!flyoutOpen || !wizardOpen || wizardStep !== 5 || !config.blinkOnAlarm) {
      stopWizAlarmDemo();
    }
  }, [flyoutOpen, wizardOpen, wizardStep, config.blinkOnAlarm, stopWizAlarmDemo]);

  const flashInvert = wizDemoActive
    ? wizDemoMode === 'solid' || blinkPhase
    : isAlarmVisualAlertActive && (config.alarmVisualMode === 'solid' || blinkPhase);
  const alarmAccentHex = isAlarmLowDir
    ? (isOledTheme ? '#C94A4A' : '#F43F5E')
    : (isOledTheme ? '#C98A2E' : '#F59E0B');
  const baseDisplayAccentHex = effectiveActiveAlarm !== 'none'
    ? alarmAccentHex
    : isOledTheme
      ? (glycemia.accentHex === '#10B981' ? '#3BA55C' : glycemia.accentHex === '#F59E0B' ? '#C98A2E' : '#C94A4A')
      : glycemia.accentHex;
  const pillFlashAccentHex = wizDemoActive && effectiveActiveAlarm === 'none'
    ? (isOledTheme ? '#C98A2E' : '#F59E0B')
    : baseDisplayAccentHex;
  const effectiveAccentHex = suppressVisual && !flashInvert ? staleColorHex : baseDisplayAccentHex;

  useEffect(() => {
    const drawTrayIcon = (canvas: HTMLCanvasElement | null, size: number) => {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, size, size);

      if (flashInvert) {
        ctx.fillStyle = pillFlashAccentHex;
        ctx.fillRect(0, 0, size, size);
      } else if (config.trayStyle === 'solid_card') {
        ctx.fillStyle = isDarkTaskbar ? '#181C24' : '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = effectiveAccentHex;
        ctx.lineWidth = Math.max(1, Math.round(size / 16));
        ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
      } else if (config.trayStyle === 'ring_badge') {
        ctx.fillStyle = isDarkTaskbar ? '#0F172A' : '#F8FAFC';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = effectiveAccentHex;
        ctx.lineWidth = Math.max(1.5, size / 10);
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2 - 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      const len = valStr.length;
      const fontSize = size === 16 ? (len >= 4 ? 7.5 : 9) : len >= 4 ? 11 : 13;

      ctx.font = `700 ${fontSize}px "Segoe UI", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = flashInvert
        ? '#0F172A'
        : suppressVisual
          ? staleColorHex
          : config.trayStyle === 'transparent_number'
            ? effectiveAccentHex
            : isDarkTaskbar
              ? '#FFFFFF'
              : '#0F172A';

      ctx.fillText(valStr, size / 2, size / 2 + 0.5);
    };

    drawTrayIcon(canvas16Ref.current, 16);
    drawTrayIcon(canvas24Ref.current, 24);

    if (canvas16Ref.current && canvasZoomRef.current) {
      const zCtx = canvasZoomRef.current.getContext('2d');
      if (zCtx) {
        zCtx.imageSmoothingEnabled = false;
        zCtx.clearRect(0, 0, 96, 96);
        zCtx.drawImage(canvas16Ref.current, 0, 0, 96, 96);
      }
    }
  }, [valStr, config.trayStyle, pillFlashAccentHex, effectiveAccentHex, isDarkTaskbar, flashInvert, suppressVisual, staleColorHex]);

  const visibleSeries = useMemo(
    () => filterPointsByHours(points, config.chartHours, nowMs),
    [points, config.chartHours, nowMs],
  );

  const tir = useMemo(() => {
    const latestVisibleTs =
      visibleSeries.length > 0 ? visibleSeries[visibleSeries.length - 1].timestamp : nowMs;
    const windowEnd = Math.max(nowMs, latestVisibleTs);
    const clampedHours = Math.max(1, Math.min(24, Math.round(config.chartHours)));
    const windowStart = windowEnd - clampedHours * 3600_000;
    const lastMeasuredTs =
      points.length > 0 ? Math.max(lastUpdatedAt, points[points.length - 1].timestamp) : nowMs;
    return computeTimeInRange(
      points,
      config.targetLowMgDl,
      config.targetHighMgDl,
      windowStart,
      lastMeasuredTs,
    );
  }, [points, visibleSeries, lastUpdatedAt, config.chartHours, config.targetLowMgDl, config.targetHighMgDl, nowMs]);

  const miniChart = useMemo(() => {
    const w = 480;
    const h = 156;
    const padL = 30;
    const padR = 8;
    const padT = 8;
    const padB = 20;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const showFutureZone = Boolean(config.enablePredictiveAlarms);
    const histPlotW = showFutureZone ? plotW * 0.85 : plotW;
    const futurePlotW = showFutureZone ? plotW - histPlotW : 0;
    const dividerX = padL + histPlotW;

    const predAvailable = Boolean(showFutureZone && !suppressVisual && visibleSeries.length >= 2 && simPrediction.available);

    const { minMg, maxMg, yTicks: rawTicks } = computeGlucoseYAxis({
      dataValuesMgDl: visibleSeries.map((p) => p.mgdl),
      predictionValuesMgDl: predAvailable ? simPrediction.curvePoints.map((p) => p.mgdl) : undefined,
      unit: config.unit,
      targetLowMgDl: config.targetLowMgDl,
      targetHighMgDl: config.targetHighMgDl,
      lowThresholdMgDl: config.lowThresholdMgDl,
      highThresholdMgDl: config.highThresholdMgDl,
    });

    const lastTs = visibleSeries.length > 0 ? visibleSeries[visibleSeries.length - 1].timestamp : nowMs;
    const endTs = Math.max(nowMs, lastTs);
    const startTs = endTs - config.chartHours * 3600_000;

    const unclampedYFor = (mg: number) =>
      padT + plotH - ((mg - minMg) / Math.max(1, maxMg - minMg)) * plotH;
    const yFor = (mg: number) =>
      padT + plotH - ((Math.max(minMg, Math.min(maxMg, mg)) - minMg) / Math.max(1, maxMg - minMg)) * plotH;
    const xFor = (ts: number) =>
      padL + Math.max(0, Math.min(1, (ts - startTs) / Math.max(1, endTs - startTs))) * histPlotW;
    const xForFutureMin = (mins: number) =>
      dividerX + Math.max(0, Math.min(1, mins / PREDICTIVE_CHART_PROJECTION_MINUTES)) * futurePlotW;

    const sortedPoints = [...visibleSeries]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((p) => ({
        x: xFor(p.timestamp),
        y: yFor(p.mgdl),
        mgdl: p.mgdl,
        timestampMs: p.timestamp,
      }));
    const path = buildSmoothChartPath(sortedPoints, histPlotW, padT, padT + plotH);

    const lastSorted = sortedPoints.length > 0 ? sortedPoints[sortedPoints.length - 1] : null;
    let predictionPath = '';
    if (predAvailable && lastSorted && futurePlotW > 4 && simPrediction.curvePoints.length >= 2) {
      const screenPts = simPrediction.curvePoints.map((pt, idx) => ({
        x: idx === 0 ? lastSorted.x : xForFutureMin(pt.minutes),
        y: unclampedYFor(idx === 0 ? lastSorted.mgdl : pt.mgdl),
      }));
      const yMinPlot = padT;
      const yMaxPlot = padT + plotH;
      const parts: string[] = [];
      let activeChain = false;
      let prevX = 0;
      let prevY = 0;

      for (let i = 1; i < screenPts.length; i++) {
        const p1 = screenPts[i - 1];
        const p2 = screenPts[i];
        let t0 = 0;
        let t1 = 1;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        if (Math.abs(dy) < 1e-6) {
          if (p1.y < yMinPlot || p1.y > yMaxPlot) t1 = -1;
        } else {
          const ta = (yMinPlot - p1.y) / dy;
          const tb = (yMaxPlot - p1.y) / dy;
          t0 = Math.max(t0, Math.min(ta, tb));
          t1 = Math.min(t1, Math.max(ta, tb));
        }
        if (t1 <= t0) {
          activeChain = false;
          continue;
        }
        const cx1 = p1.x + t0 * dx;
        const cy1 = p1.y + t0 * dy;
        const cx2 = p1.x + t1 * dx;
        const cy2 = p1.y + t1 * dy;
        if (!activeChain || Math.abs(cx1 - prevX) > 0.5 || Math.abs(cy1 - prevY) > 0.5) {
          parts.push(`M ${cx1.toFixed(2)} ${cy1.toFixed(2)}`);
        }
        parts.push(`L ${cx2.toFixed(2)} ${cy2.toFixed(2)}`);
        prevX = cx2;
        prevY = cy2;
        activeChain = t1 >= 1 - 1e-6;
      }
      predictionPath = parts.join(' ');
    }

    const hours: Array<{ x: number; label: string; showLabel: boolean }> = [];
    const d = new Date(startTs);
    d.setMinutes(0, 0, 0);
    if (d.getTime() < startTs) d.setHours(d.getHours() + 1);
    const step = config.chartHours <= 7 ? 1 : config.chartHours <= 14 ? 2 : 3;
    let idx = 0;
    for (let cur = d.getTime(); cur <= endTs; cur += 3600_000) {
      const hx = xFor(cur);
      const tooCloseToNow = showFutureZone && Math.abs(hx - dividerX) < 32;
      hours.push({
        x: hx,
        label: new Date(cur).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }),
        showLabel: idx % step === 0 && !tooCloseToNow,
      });
      idx += 1;
    }

    const highAlarmY =
      config.highThresholdMgDl >= minMg && config.highThresholdMgDl <= maxMg
        ? Math.max(padT, Math.min(padT + plotH, unclampedYFor(config.highThresholdMgDl)))
        : null;
    const lowAlarmY =
      config.lowThresholdMgDl >= minMg && config.lowThresholdMgDl <= maxMg
        ? Math.max(padT, Math.min(padT + plotH, unclampedYFor(config.lowThresholdMgDl)))
        : null;

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      showFutureZone,
      futurePlotW,
      dividerX,
      x30: xForFutureMin(30),
      x60: xForFutureMin(60),
      path,
      predictionPath,
      targetLowY: yFor(config.targetLowMgDl),
      targetHighY: yFor(config.targetHighMgDl),
      highAlarmY,
      lowAlarmY,
      yTicks: rawTicks.map((t) => ({ y: yFor(t.mg), label: t.label })),
      hours,
    };
  }, [
    visibleSeries,
    config.chartHours,
    config.targetLowMgDl,
    config.targetHighMgDl,
    config.lowThresholdMgDl,
    config.highThresholdMgDl,
    config.enablePredictiveAlarms,
    config.unit,
    nowMs,
    suppressVisual,
    simPrediction,
  ]);

  const isSettingsDirty = pickSettingsSnapshot(config) !== savedSettingsSnapshot;

  const activeSeasonalTheme = useMemo(() => {
    if (simSeasonalPreview !== 'auto') return simSeasonalPreview;
    return config.enableSeasonalThemes !== false ? getActiveSeasonalTheme(new Date(nowMs)) : 'none';
  }, [simSeasonalPreview, config.enableSeasonalThemes, nowMs]);
  const seasonalNewYear = useMemo(() => getUpcomingNewYear(new Date(nowMs)), [nowMs]);
  const seasonalGlycemicTone = useMemo(
    () =>
      resolveSeasonalGlycemicTone({
        suppressVisual,
        mgDl: currentMgDl,
        targetLowMgDl: config.targetLowMgDl,
        targetHighMgDl: config.targetHighMgDl,
        lowThresholdMgDl: config.lowThresholdMgDl,
        highThresholdMgDl: config.highThresholdMgDl,
        hasActiveAlarm: hasUnackAlarm,
      }),
    [
      suppressVisual,
      currentMgDl,
      config.targetLowMgDl,
      config.targetHighMgDl,
      config.lowThresholdMgDl,
      config.highThresholdMgDl,
      hasUnackAlarm,
    ],
  );
  const newYearBurstColor = useMemo(
    () =>
      resolveNewYearBurstColor(
        seasonalGlycemicTone,
        isOledTheme ? 'oled' : isDarkTaskbar ? 'dark' : 'light',
      ),
    [seasonalGlycemicTone, isOledTheme, isDarkTaskbar],
  );
  const newYearBurstColorRef = useRef(newYearBurstColor);
  newYearBurstColorRef.current = newYearBurstColor;

  const isSeasonalOverlayVisible =
    activeSeasonalTheme !== 'none' && flyoutOpen && flyoutTab === 'data' && !wizardOpen;

  const spawnSimFirework = useCallback(() => {
    fireworkIdRef.current += 1;
    const id = fireworkIdRef.current;
    const leftSide = id % 2 === 1;
    const x = leftSide ? 36 + Math.random() * 68 : 316 + Math.random() * 68;
    const startY = 152 + Math.random() * 14;
    const targetY = 26 + Math.random() * 34;
    setSimFireworks((prev) => [
      ...prev.slice(-3),
      {
        id,
        x,
        startY,
        targetY,
        color: newYearBurstColorRef.current,
        phase: 'rocket',
        elapsed: 0,
        rocketDur: 0.56 + Math.random() * 0.16,
        burstDur: 0.92 + Math.random() * 0.25,
        baseAngle: Math.random() * Math.PI * 0.5,
      },
    ]);
  }, []);

  useEffect(() => {
    if (activeSeasonalTheme !== 'new_year' || !isSeasonalOverlayVisible) {
      setSimFireworks((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    nextAutoRocketRef.current = 1.6 + Math.random() * 1.2;
    const dt = 0.04;
    const timerId = window.setInterval(() => {
      nextAutoRocketRef.current -= dt;
      if (nextAutoRocketRef.current <= 0) {
        spawnSimFirework();
        nextAutoRocketRef.current = 3.2 + Math.random() * 2.6;
      }
      setSimFireworks((prev) => {
        if (prev.length === 0) return prev;
        const next: typeof prev = [];
        for (const fw of prev) {
          const e = fw.elapsed + dt;
          if (fw.phase === 'rocket') {
            if (e >= fw.rocketDur) {
              next.push({ ...fw, phase: 'burst', elapsed: 0 });
            } else {
              next.push({ ...fw, elapsed: e });
            }
          } else if (e < fw.burstDur) {
            next.push({ ...fw, elapsed: e });
          }
        }
        return next;
      });
    }, 40);
    return () => window.clearInterval(timerId);
  }, [activeSeasonalTheme, isSeasonalOverlayVisible, spawnSimFirework]);

  const seasonalParticles = useMemo(
    () =>
      Array.from({ length: activeSeasonalTheme === 'new_year' ? 16 : 22 }, (_, i) => {
        const seed = (i * 37 + 13) % 100;
        const xPct = (i * (activeSeasonalTheme === 'new_year' ? 6.1 : 4.55) + (seed % 7) * 0.6) % 98 + 1;
        const size = activeSeasonalTheme === 'new_year'
          ? 1.5 + ((i * 7) % 10) * 0.2
          : 4.0 + ((i * 7) % 10) * 0.34;
        const dur = 7.5 + ((i * 11) % 7) * 1.1;
        const delay = -((i * 1.37) % dur);
        const drift = (i % 2 === 0 ? 1 : -1) * (3.2 + (i % 4) * 1.4);
        const opacity = activeSeasonalTheme === 'new_year'
          ? 0.13 + ((i * 5) % 10) * 0.013
          : 0.24 + ((i * 5) % 10) * 0.02;
        const isGold = i % 3 !== 0;
        const detailed = i % 2 === 0;
        const rotDir = i % 2 === 0 ? 1 : -1;
        const rotDur = 9 + (i % 5) * 2.5;
        return { id: i, xPct, size, dur, delay, drift, opacity, isGold, detailed, rotDir, rotDur };
      }),
    [activeSeasonalTheme],
  );
  const newYearSparklers = useMemo(
    () => [
      { id: 0, cx: 34, cy: 26, r: 5.0, dur: 3.1, begin: 0.0 },
      { id: 1, cx: 64, cy: 76, r: 3.8, dur: 2.6, begin: -0.9 },
      { id: 2, cx: 382, cy: 30, r: 4.8, dur: 3.4, begin: -1.4 },
      { id: 3, cx: 352, cy: 66, r: 4.0, dur: 2.8, begin: -0.5 },
      { id: 4, cx: 390, cy: 118, r: 3.6, dur: 3.2, begin: -2.0 },
    ],
    [],
  );

  useEffect(() => {
    if (isSettingsDirty && savedFeedback) {
      setSavedFeedback(false);
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
        saveFeedbackTimerRef.current = null;
      }
    }
  }, [isSettingsDirty, savedFeedback]);

  useEffect(() => {
    return () => {
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyText = (key: 'email' | 'row1' | 'row2', value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(value);
      }
    } catch {
      // Ignore clipboard permission errors in sandboxed iframes
    }
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 2000);
  };

  useEffect(() => {
    if (!exitConfirmOpen && !logoutConfirmOpen && !clearDataConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExitConfirmOpen(false);
        setLogoutConfirmOpen(false);
        setClearDataConfirmOpen(false);
        setClearDataHintVisible(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitConfirmOpen, logoutConfirmOpen, clearDataConfirmOpen]);

  useEffect(() => {
    const wasOpen = prevFlyoutOpenRef.current;
    prevFlyoutOpenRef.current = flyoutOpen;

    if (!flyoutOpen) {
      if (wasOpen) {
        setSupportRevealed(false);
        setSupportMethod(null);
        setCopiedKey(null);
        setAboutUpdateChecked(false);
        setSettingsHelpTopic('none');
        setSimUpdateSnoozedThisOpen(false);
        setSimShowSkippedUpdateHint(false);
        setLogoutConfirmOpen(false);
        setClearDataConfirmOpen(false);
        setClearDataHintVisible(false);
        if (!wizardOpen && isSettingsDirty) {
          try {
            const prev = JSON.parse(savedSettingsSnapshot) as Partial<WindowsAppConfig>;
            onConfigChange(prev);
          } catch {
            // Ignore malformed snapshot
          }
          setSavedFeedback(false);
          setConnectionFeedback(null);
        }
      } else {
        setSavedSettingsSnapshot(pickSettingsSnapshot(config));
      }
    }
  }, [flyoutOpen, wizardOpen, isSettingsDirty, savedSettingsSnapshot, config, onConfigChange]);

  const rawPatientName = patientName?.trim() || 'Jan Novák';
  const truncatedPatientName = rawPatientName.length > 20 ? `${rawPatientName.slice(0, 20)}...` : rawPatientName;
  const showHeaderPatient = config.showPatientNameInHeader && simAccountConnected && (!wizardOpen || wizardStep >= 3);

  const handlePrimaryOverlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (wizardOpen) {
      setAlarmMenuOpen(false);
      setFlyoutOpen(true);
      return;
    }
    if (isAlarmVisualAlertActive) {
      setFlyoutOpen(false);
      setAlarmMenuOpen((v) => !v);
      return;
    }
    setAlarmMenuOpen(false);
    if (isPredictiveAlarmActive) {
      if (flyoutOpen && flyoutTab === 'data') {
        if (!config.closeWindowOnlyWithX) {
          setFlyoutOpen(false);
        }
      } else {
        setFlyoutTab('data');
        setFlyoutOpen(true);
      }
      return;
    }
    if (flyoutOpen) {
      if (!config.closeWindowOnlyWithX) {
        setFlyoutOpen(false);
      }
    } else {
      if (resumeTabOnNextOpenRef.current) {
        resumeTabOnNextOpenRef.current = false;
      } else {
        setFlyoutTab('data');
      }
      setFlyoutOpen(true);
    }
  };

  const openFlyoutTab = (tab: 'data' | 'settings' | 'about') => {
    resumeTabOnNextOpenRef.current = false;
    setWizardOpen(false);
    setWizHelpTopic('none');
    setSettingsHelpTopic('none');
    setFlyoutTab(tab);
    setSavedFeedback(false);
    if (tab === 'settings' && !simAccountConnected) {
      onConfigChange({ expandConnectionSection: true });
    }
    setAlarmMenuOpen(false);
    setFlyoutOpen(true);
  };

  const openWizard = (step: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 = 1) => {
    setWizardStep(step);
    setWizHelpTopic('none');
    setWizMoreLangOpen(MORE_WIZARD_LANGUAGE_CODES.includes(config.language));
    setSettingsHelpTopic('none');
    setWizardOpen(true);
    setAlarmMenuOpen(false);
    setFlyoutOpen(true);
  };

  const snoozeRemainingMin =
    isAlarmSnoozed && snoozeUntilMs ? Math.max(1, Math.ceil((snoozeUntilMs - nowMs) / 60_000)) : 0;
  const snoozeUntilStr =
    isAlarmSnoozed && snoozeUntilMs
      ? new Date(snoozeUntilMs).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
      : '';

  const simProfilesList = Array.from({ length: simAccountConnected ? simProfileCount : 1 }, (_, idx) => {
    const name = simProfileNames[idx] || `Osoba ${idx + 1}`;
    const isPrimary = idx === 0;
    const pMgdl = isPrimary ? currentMgDl : idx === 1 ? 214 : 112;
    const pNoData = !simAccountConnected || (isPrimary && hasNoReading);
    const pArrow = pNoData
      ? ''
      : isPrimary
        ? displayArrow
        : idx === 1
          ? simProviderMode === 'mixed'
            ? '⇈'
            : '↗'
          : '→';
    const pAlarmLow = pNoData ? false : isPrimary ? (effectiveActiveAlarm !== 'none' && isAlarmLowDir) : false;
    const pAlarmHigh = pNoData ? false : isPrimary ? (effectiveActiveAlarm !== 'none' && !isAlarmLowDir) : (idx === 1 && config.blinkOnAlarm && pMgdl >= config.highThresholdMgDl);
    const pHasAlarm = pAlarmLow || pAlarmHigh;
    const pStale = pNoData ? true : isPrimary ? suppressVisual : false;
    const pDotHex = pStale
      ? (isOledTheme ? '#525252' : '#94A3B8')
      : pAlarmLow
        ? (isOledTheme ? '#C94A4A' : '#F43F5E')
        : pAlarmHigh
          ? (isOledTheme ? '#C98A2E' : '#F59E0B')
          : pMgdl < config.targetLowMgDl
            ? (isOledTheme ? '#C94A4A' : '#F43F5E')
            : pMgdl > config.targetHighMgDl
              ? (isOledTheme ? '#C98A2E' : '#F59E0B')
              : (isOledTheme ? '#3BA55C' : '#10B981');
    const pVal = pNoData ? '--' : config.unit === 'mmol' ? (pMgdl / 18.0182).toFixed(1) : String(Math.round(pMgdl));
    const pAge = pNoData ? '' : isPrimary ? age.compact : simProviderMode === 'dexcom' || (simProviderMode === 'mixed' && idx === 1) ? '5 m' : idx === 1 ? '1 m' : '2 m';
    const pFlash = pNoData ? false : isPrimary ? flashInvert : (pHasAlarm && !pStale && (config.alarmVisualMode === 'solid' || blinkPhase));
    return { idx, name, pMgdl, pArrow, pAlarmLow, pAlarmHigh, pHasAlarm, pStale, pDotHex, pVal, pAge, pFlash, visible: simProfileVisible[idx] !== false };
  });

  const renderTaskbarWidget = (side: WidgetTaskbarSide) => {
    const visibleProfiles = simProfilesList.filter((p) => p.visible);
    const showName = (config.showProfileNameInWidget !== false) && visibleProfiles.length >= 2;
    const showPredictivePillBase = !suppressVisual && isPredictiveAlarmActive;
    const showDeltaEffective = config.showDeltaInTaskbar && hasDelta && !suppressVisual;
    const widgetDeltaStr = showDeltaEffective ? formatWidgetDeltaValue(deltaMgDl, config.unit) : '';

    return (
      <div
        className="flex items-center gap-[2px] shrink-0"
        style={{
          marginLeft:
            side === 'left' ? `${Math.min(180, Math.max(0, Math.round((config.leftOffsetPx - 56) / 6)))}px` : undefined,
          marginRight:
            side === 'right' ? `${Math.min(96, Math.max(0, Math.round(config.rightOffsetPx / 2)))}px` : undefined,
          transform: dpiScale === '150' ? 'scale(1.06)' : dpiScale === '125' ? 'scale(1.03)' : 'none',
        }}
      >
        {(visibleProfiles.length > 0 ? visibleProfiles : [simProfilesList[0]]).map((prof) => {
          const isPrimary = prof.idx === 0;
          const pFlash = prof.pFlash;
          const pShowPred = isPrimary && !pFlash && showPredictivePillBase;
          const pAccent = prof.pDotHex;
          const pSecondaryClass = pFlash
            ? 'text-slate-900'
            : pShowPred
              ? 'text-[#E2E8F0]'
              : isDarkTaskbar
                ? 'text-slate-400'
                : 'text-slate-500';
          return (
            <button
              key={prof.idx}
              type="button"
              onClick={(e) => {
                setSimActiveProfileIdx(prof.idx);
                handlePrimaryOverlayClick(e);
              }}
              style={{
                borderWidth:
                  isOledTheme && !pFlash && !pShowPred && !(prof.pHasAlarm && !prof.pStale)
                    ? '0px'
                    : config.widgetBorderWidth === 'standard'
                      ? '1.5px'
                      : '1px',
                backgroundColor: pFlash
                  ? (prof.pAlarmLow ? (isOledTheme ? '#C94A4A' : '#F43F5E') : (isOledTheme ? '#C98A2E' : '#F59E0B'))
                  : pShowPred
                    ? (isOledTheme ? '#2B5B9E' : '#2D5F8B')
                    : isOledTheme
                      ? 'transparent'
                      : undefined,
                borderColor: pFlash
                  ? (isOledTheme ? '#D4D4D4' : '#FFFFFF')
                  : pShowPred
                    ? (isOledTheme ? '#3F78C9' : '#4782B5')
                    : prof.pHasAlarm && !prof.pStale
                      ? pAccent
                      : isOledTheme
                        ? 'transparent'
                        : undefined,
              }}
              className={`flex items-center justify-center rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                config.widgetSize === 'compact' ? 'h-8 gap-1 px-2 py-0' : 'h-[38px] gap-1.5 px-2.5 py-0'
              } ${
                pFlash
                  ? 'text-slate-950'
                  : pShowPred
                    ? isOledTheme ? 'text-[#E0E0E0] hover:brightness-110' : 'text-[#F8FAFC] hover:brightness-110'
                    : isOledTheme
                      ? prof.pStale
                        ? 'bg-transparent border-transparent text-[#525252]'
                        : 'bg-transparent border-transparent text-[#D4D4D4]'
                      : prof.pStale
                        ? isDarkTaskbar
                          ? 'bg-[#262B35] border-[#454D5E] hover:bg-[#2F3542] text-slate-400'
                          : 'bg-[#FFFFFF] border-[#CBD5E1] hover:bg-slate-50 text-slate-500 shadow-xs'
                        : isDarkTaskbar
                          ? 'bg-[#262B35] border-[#454D5E] hover:bg-[#2F3542] text-white'
                          : 'bg-[#FFFFFF] border-[#CBD5E1] hover:bg-slate-50 text-slate-900 shadow-xs'
              }`}
              title={
                wizardOpen
                  ? s.wizActiveTooltip
                  : `${prof.name} · ${prof.pVal} ${unitStr}`
              }
            >
              {showName ? (
                <span
                  className={`${config.widgetSize === 'compact' ? 'text-[9.5px]' : 'text-[10.5px]'} font-semibold leading-none`}
                  style={{ color: pFlash ? '#0F172A' : pShowPred ? '#F8FAFC' : pAccent }}
                >
                  {prof.name}
                </span>
              ) : (
                <span
                  className={`${config.widgetSize === 'compact' ? 'text-[9px]' : 'text-[10.5px]'} font-bold leading-none`}
                  style={{ color: pFlash ? '#0F172A' : pShowPred ? '#F8FAFC' : pAccent }}
                  aria-hidden="true"
                >
                  ●
                </span>
              )}
              <span
                className={`font-mono tabular-nums font-bold leading-none ${
                  config.widgetSize === 'compact' ? 'text-[13px]' : 'text-[15px]'
                }`}
              >
                {prof.pVal}
              </span>
              {isPrimary && config.showUnitInTaskbar && showDeltaEffective ? (
                <span className="inline-flex flex-col items-start justify-center gap-[1px] leading-none">
                  <span
                    className={`${config.widgetSize === 'compact' ? 'text-[8.5px]' : 'text-[9.5px]'} font-mono tabular-nums leading-none ${pSecondaryClass}`}
                  >
                    {widgetDeltaStr}
                  </span>
                  <span
                    className={`${config.widgetSize === 'compact' ? 'text-[8.5px]' : 'text-[9.5px]'} font-mono leading-none ${pSecondaryClass}`}
                  >
                    {unitStr}
                  </span>
                </span>
              ) : isPrimary && showDeltaEffective ? (
                <span
                  className={`${config.widgetSize === 'compact' ? 'text-[9px]' : 'text-[10px]'} font-mono tabular-nums leading-none ${pSecondaryClass}`}
                >
                  {widgetDeltaStr}
                </span>
              ) : config.showUnitInTaskbar ? (
                <span
                  className={`${config.widgetSize === 'compact' ? 'text-[9px]' : 'text-[10px]'} font-mono leading-none ${pSecondaryClass}`}
                >
                  {unitStr}
                </span>
              ) : null}
              <span
                className={`font-bold leading-none ${
                  config.widgetSize === 'compact' ? 'text-[13px]' : 'text-[15px]'
                }`}
                style={{ color: pFlash ? '#0F172A' : pShowPred ? '#F8FAFC' : pAccent }}
              >
                {prof.pArrow}
              </span>
              {config.showAgeInTaskbar && (
                <span
                  className={`${config.widgetSize === 'compact' ? 'text-[9.5px]' : 'text-[10px]'} font-mono tabular-nums leading-none ${pSecondaryClass}`}
                >
                  {prof.pAge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Control bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Simulátor lišty Windows 11, motivu aplikace a odložení alarmu
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Světlý i tmavý motiv nyní mění celou aplikaci (widget, dashboard, nastavení, O aplikaci i menu alarmu).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setWizardOpen(false);
                setFlyoutTab('data');
                setFlyoutOpen(true);
                setSimUpdateAvailable(false);
                setWhatsNewOpen((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                whatsNewOpen
                  ? 'border-[#4782B5] bg-[#2D5F8B] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {s.whatsNewBadge('v1.3.33')}
            </button>
            <button
              type="button"
              onClick={() => {
                setWizardOpen(false);
                setFlyoutTab('data');
                setFlyoutOpen(true);
                setWhatsNewOpen(false);
                setSimUpdateSnoozedThisOpen(false);
                setSimSkippedUpdateVersion('');
                setSimShowSkippedUpdateHint(false);
                setSimUpdateAvailable((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                simUpdateAvailable
                  ? 'border-[#4782B5] bg-[#2D5F8B] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {s.btnDownloadNewVersion}
            </button>
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={simStaleDemo}
                onChange={(e) => setSimStaleDemo(e.target.checked)}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Simulovat starou hodnotu (&gt; {config.staleMinutes} min)</span>
            </label>
            <select
              aria-label="Simulace stavu senzoru"
              value={simSensorDemoMode}
              disabled={simDexcomOnly}
              onChange={(e) =>
                setSimSensorDemoMode(e.target.value as 'default' | 'lastHours' | 'lastMinutes' | 'expired')
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer disabled:opacity-50"
            >
              <option value="default">Senzor: běžný běh</option>
              <option value="lastHours">Senzor: zbývá 5 hod</option>
              <option value="lastMinutes">Senzor: zbývá 18 min</option>
              <option value="expired">Senzor: skončil</option>
            </select>
            <select
              aria-label="Náhled sezónního motivu"
              value={simSeasonalPreview}
              onChange={(e) => setSimSeasonalPreview(e.target.value as SeasonalThemePreview)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 cursor-pointer"
            >
              <option value="auto">Motiv: Auto</option>
              <option value="none">Motiv: None</option>
              <option value="christmas">Motiv: Christmas</option>
              <option value="new_year">Motiv: NewYear</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setWizardOpen(false);
                setFlyoutTab('data');
                setFlyoutOpen(true);
                if (activeSeasonalTheme !== 'new_year') {
                  setSimSeasonalPreview('new_year');
                }
                spawnSimFirework();
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              Test ohňostroje
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {([
                { id: 'libre', label: 'LibreLinkUp' },
                { id: 'dexcom', label: 'Dexcom Share' },
                { id: 'mixed', label: 'Libre + Dexcom' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSimProviderMode(opt.id);
                    if (opt.id !== 'libre' && config.staleMinutes < 11) {
                      onConfigChange({ staleMinutes: 11 });
                    }
                    if (opt.id === 'mixed' && simProfileCount < 2) {
                      setSimProfileCount(2);
                    }
                    if (opt.id === 'libre') {
                      setSimShareDataMissing(false);
                      setShareHelpOpen(false);
                    }
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    simProviderMode === opt.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {simHasDexcom && (
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simShareDataMissing}
                  onChange={(e) => {
                    setSimShareDataMissing(e.target.checked);
                    if (!e.target.checked) setShareHelpOpen(false);
                  }}
                  className="rounded border-amber-400 accent-amber-600"
                />
                <span>{s.shareMissingFooter}</span>
              </label>
            )}

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  if (simMonitorCount !== 1) {
                    setFlyoutOpen(false);
                    setAlarmMenuOpen(false);
                    setExitConfirmOpen(false);
                    setLogoutConfirmOpen(false);
                    setClearDataConfirmOpen(false);
                    setClearDataHintVisible(false);
                  }
                  setSimMonitorCount(1);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simMonitorCount === 1 ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1 monitor
              </button>
              <button
                type="button"
                onClick={() => {
                  if (simMonitorCount !== 2) {
                    setFlyoutOpen(false);
                    setAlarmMenuOpen(false);
                    setExitConfirmOpen(false);
                    setLogoutConfirmOpen(false);
                    setClearDataConfirmOpen(false);
                    setClearDataHintVisible(false);
                  }
                  setSimMonitorCount(2);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  simMonitorCount === 2 ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                2 monitory
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setSimProfileCount(cnt);
                    if (simActiveProfileIdx >= cnt) setSimActiveProfileIdx(0);
                    setSimProfileError('');
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    simProfileCount === cnt ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cnt === 1 ? '1 osoba' : `${cnt} osoby`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onConfigChange({ taskbarTheme: 'dark' })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDarkTaskbar && !isOledTheme ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tmavý režim Win11
              </button>
              <button
                type="button"
                onClick={() => onConfigChange({ taskbarTheme: 'light' })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !isDarkTaskbar ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Světlý režim Win11
              </button>
              <button
                type="button"
                onClick={() => onConfigChange({ taskbarTheme: 'oled' })}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isOledTheme ? 'bg-black text-[#D4D4D4] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.themeOled}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Zobrazení widgetu</label>
            <select
              value={config.placementMode}
              onChange={(e) => onConfigChange({ placementMode: e.target.value as WindowsAppConfig['placementMode'] })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B]"
            >
              <option value="both">Na liště + ikona u hodin</option>
              <option value="taskbar_left">Pouze na liště</option>
              <option value="tray_only">Pouze ikona u hodin</option>
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' ? 'opacity-45' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Obrazovka</label>
            <select
              disabled={config.placementMode === 'tray_only'}
              value={config.taskbarMonitorTarget}
              onChange={(e) => onConfigChange({ taskbarMonitorTarget: e.target.value })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B] disabled:cursor-not-allowed"
            >
              <option value="display:1">{s.monitorModelWithNumberFmt(truncateDisplayLabel(s.monitorInternalDefaultName), 1)}</option>
              {(simMonitorCount === 2 || config.taskbarMonitorTarget === 'display:2') && (
                <option value="display:2">
                  {simMonitorCount === 2
                    ? s.monitorModelWithNumberFmt(truncateDisplayLabel('LG UltraWide'), 2)
                    : s.monitorModelDisconnectedFmt(truncateDisplayLabel('LG UltraWide', 24))}
                </option>
              )}
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' ? 'opacity-45' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Zarovnání widgetu na liště</label>
            <select
              disabled={config.placementMode === 'tray_only'}
              value={config.widgetTaskbarSide}
              onChange={(e) => onConfigChange({ widgetTaskbarSide: e.target.value as WidgetTaskbarSide })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B] disabled:cursor-not-allowed"
            >
              <option value="left">Vlevo</option>
              <option value="right">Vpravo</option>
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right' ? 'opacity-45' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Odsazení zleva (px)</label>
            <NumericStepperInput
              heightClass="h-9.5"
              fontSizeClass="text-sm"
              ariaLabel="Odsazení zleva (px)"
              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'}
              value={config.leftOffsetPx}
              step={4}
              min={0}
              max={7680}
              onCommit={(v) => onConfigChange({ leftOffsetPx: v })}
            />
          </div>

          <div className={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right' ? 'opacity-45' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Odsazení zprava (px)</label>
            <NumericStepperInput
              heightClass="h-9.5"
              fontSizeClass="text-sm"
              ariaLabel="Odsazení zprava (px)"
              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'}
              value={config.rightOffsetPx}
              step={2}
              min={0}
              max={7680}
              onCommit={(v) => onConfigChange({ rightOffsetPx: v })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Velikost widgetu</label>
            <select
              value={config.widgetSize}
              onChange={(e) => onConfigChange({ widgetSize: e.target.value as WidgetSizeMode })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B]"
            >
              <option value="standard">Standardní (vyvážený bez mezery)</option>
              <option value="compact">Kompaktní (menší odsazení)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Okraje widgetu</label>
            <select
              value={config.widgetBorderWidth}
              onChange={(e) => onConfigChange({ widgetBorderWidth: e.target.value as WidgetBorderWidthMode })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B]"
            >
              <option value="thin">Úzké (1,0 px)</option>
              <option value="standard">Standardní (1,5 px)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Styl ikony u hodin (Tray)</label>
            <select
              value={config.trayStyle}
              onChange={(e) => onConfigChange({ trayStyle: e.target.value as WindowsAppConfig['trayStyle'] })}
              className="w-full h-9.5 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2D5F8B]"
            >
              <option value="solid_card">Kontrastní destička s rámem</option>
              <option value="transparent_number">Průhledná (jen číslo)</option>
              <option value="ring_badge">Kruhový prstenec</option>
            </select>
          </div>

          <div className="flex flex-col justify-between">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Režim náhledu</label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setDisclaimerOpen(false);
                  setSimAccountConnected(true);
                  setWizardOpen(false);
                }}
                className={`flex-1 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  simAccountConnected && !wizardOpen && !disclaimerOpen
                    ? 'bg-white text-slate-900 shadow-sm font-medium'
                    : 'text-slate-600'
                }`}
              >
                Běžný běh
              </button>
              <button
                type="button"
                onClick={() => {
                  setWizardOpen(false);
                  setFlyoutOpen(false);
                  setAlarmMenuOpen(false);
                  setSimDisclaimerStep('info');
                  setDisclaimerOpen(true);
                }}
                className={`flex-1 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  disclaimerOpen ? 'bg-white text-slate-900 shadow-sm font-medium' : 'text-slate-600'
                }`}
              >
                Disclaimer
              </button>
              <button
                type="button"
                onClick={() => {
                  setDisclaimerOpen(false);
                  setSimAccountConnected(false);
                  openWizard(1);
                }}
                className={`flex-1 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  wizardOpen && !disclaimerOpen ? 'bg-white text-slate-900 shadow-sm font-medium' : 'text-slate-600'
                }`}
              >
                Průvodce
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Realistic Windows 11 Desktop & Taskbar Viewport */}
      <div className="border border-slate-300 rounded-xl overflow-hidden bg-slate-900">
        <div
          onClick={() => {
            if (!wizardOpen && !disclaimerOpen && !config.closeWindowOnlyWithX) setFlyoutOpen(false);
            setAlarmMenuOpen(false);
          }}
          className="relative min-h-[490px] flex flex-col justify-end p-4 overflow-hidden"
          style={{
            background: isDarkTaskbar
              ? 'radial-gradient(circle at 25% 25%, #164E63 0%, #0F172A 55%, #020617 100%)'
              : 'radial-gradient(circle at 25% 25%, #BAE6FD 0%, #E0F2FE 50%, #F1F5F9 100%)',
          }}
        >
          {/* Non-dismissible First-Run Legal Disclaimer Modal Preview */}
          {disclaimerOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="sim-disclaimer-title"
              className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
            >
              <div
                className={`w-full max-w-[440px] rounded-xl border p-5 shadow-2xl space-y-4 ${
                  isDarkTaskbar
                    ? 'bg-[#181C24] border-white/20 text-slate-100'
                    : 'bg-[#F8FAFC] border-slate-300 text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/aistudio/LibreBar11_f499fedd.png"
                    alt="LibreBar11"
                    className="w-7 h-7 rounded-md shrink-0"
                  />
                  <h3 id="sim-disclaimer-title" className="text-sm font-bold leading-snug">
                    {simDisclaimerStep === 'info' ? s.startupInfoTitle : s.disclaimerModalTitle}
                  </h3>
                </div>
                <div
                  className={`rounded-lg border p-3.5 text-xs leading-relaxed whitespace-pre-line ${
                    isDarkTaskbar
                      ? 'bg-[#1E232D] border-[#2D3442] text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {simDisclaimerStep === 'info' ? s.startupInfoBody : s.disclaimerModalBody}
                </div>
                {simDisclaimerStep === 'info' ? (
                  <button
                    type="button"
                    onClick={() => setSimDisclaimerStep('legal')}
                    className="w-full py-2.5 px-4 rounded-lg border border-[#4782B5] bg-[#2D5F8B] hover:bg-[#244E73] text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {s.startupInfoContinueBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={simDisclaimerCountdown > 0}
                    onClick={() => {
                      setDisclaimerOpen(false);
                      setSimAccountConnected(false);
                      openWizard(1);
                    }}
                    className="w-full py-2.5 px-4 rounded-lg border border-[#4782B5] bg-[#2D5F8B] hover:bg-[#244E73] disabled:opacity-60 disabled:cursor-not-allowed text-[#F8FAFC] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {simDisclaimerCountdown > 0
                      ? s.disclaimerModalCountdownButton(simDisclaimerCountdown)
                      : s.disclaimerModalButton}
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <div
              className={`text-xs font-mono ${isDarkTaskbar ? 'text-slate-300/80' : 'text-slate-700'}`}
            >
              Náhled plochy Windows 11 · Měřítko {dpiScale}% · Stáří hodnoty: {age.long}
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-black/20 rounded-md" onClick={(e) => e.stopPropagation()}>
              {(['100', '125', '150'] as const).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setDpiScale(scale)}
                  className={`px-2 py-0.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                    dpiScale === scale ? 'bg-white text-slate-900' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {scale}%
                </button>
              ))}
            </div>
          </div>

          {/* Alarm Action Menu (widened & wrapped, Dark & Light theme) */}
          {alarmMenuOpen && isAlarmVisualAlertActive && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                marginLeft:
                  config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'
                    ? 'auto'
                    : `${Math.min(config.leftOffsetPx, 120)}px`,
                marginRight:
                  config.placementMode !== 'tray_only' && config.widgetTaskbarSide === 'right'
                    ? `${Math.min(64, Math.round(config.rightOffsetPx / 4))}px`
                    : undefined,
              }}
              className={`w-[360px] max-w-full rounded-xl border p-3 mb-1.5 shadow-xl space-y-1.5 ${
                isDarkTaskbar
                  ? 'bg-[#181C24]/95 border-white/15 text-slate-100'
                  : 'bg-white/95 border-slate-300 text-slate-900'
              }`}
            >
              <div className="text-xs font-semibold px-0.5 pb-1" style={{ color: alarmAccentHex }}>
                {isAlarmLowDir ? s.alarmLowTitle : s.alarmHighTitle} ·{' '}
                {valStr} {unitStr}
              </div>

              <button
                type="button"
                onClick={() => {
                  onAcknowledgeAlarm();
                  setAlarmMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  isDarkTaskbar
                    ? 'bg-[#252B36] border-[#363E4D] hover:bg-[#303846]'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold">{s.snoozeAlarm}</div>
                <div className={`text-[11px] leading-snug ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                  {s.snoozeUntilNormalSub}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSnoozeForMinutes();
                  setAlarmMenuOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  isDarkTaskbar
                    ? 'bg-[#252B36] border-[#363E4D] hover:bg-[#303846]'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold">{s.snoozeForMin(config.snoozeMinutes)}</div>
                <div className={`text-[11px] leading-snug ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                  {s.snoozeForMinSub}
                </div>
              </button>

              <button
                type="button"
                onClick={() => openFlyoutTab('data')}
                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  isDarkTaskbar
                    ? 'bg-[#252B36] border-[#363E4D] hover:bg-[#303846]'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-semibold">{s.openApp}</div>
              </button>
            </div>
          )}

          {/* Windows 11 Fluent Flyout Panel (Data | Settings | About | First-Run Wizard) */}
          {flyoutOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-[540px] rounded-xl border overflow-hidden mb-1 ${
                isOledTheme
                  ? 'border-[#1F1F1F] bg-black text-[#D4D4D4] shadow-none'
                  : isDarkTaskbar
                    ? 'border-white/15 bg-[#181C24]/95 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.28)]'
                    : 'border-slate-300/90 bg-[#F8FAFC]/95 text-slate-900 shadow-[0_12px_32px_rgba(0,0,0,0.28)]'
              }`}
              style={{
                marginLeft:
                  config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'
                    ? 'auto'
                    : `${Math.min(config.leftOffsetPx, 120)}px`,
                marginRight:
                  config.placementMode !== 'tray_only' && config.widgetTaskbarSide === 'right'
                    ? `${Math.min(64, Math.round(config.rightOffsetPx / 4))}px`
                    : undefined,
              }}
            >
              {/* Fluent Header */}
              <div
                className={`h-11 px-4 border-b flex items-center justify-between gap-2 ${
                  isOledTheme
                    ? 'bg-black border-[#1F1F1F]'
                    : isDarkTaskbar
                      ? 'bg-[#1E232D] border-white/10'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <img
                    src="/assets/aistudio/LibreBar11_f499fedd.png"
                    alt="LibreBar11"
                    className="w-4 h-4 rounded-[3px] shrink-0"
                  />
                  <span className={`${fs.brand} font-bold whitespace-nowrap`}>LibreBar11</span>
                  {showHeaderPatient && (
                    <span className={`${fs.brand} truncate ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                      · {truncatedPatientName}
                    </span>
                  )}
                </div>

                {wizardOpen ? (
                  <div className={`${fs.control} font-semibold ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                    {s.wizTitle}
                  </div>
                ) : (
                  <div
                    className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
                      isDarkTaskbar ? 'bg-[#12161D] border-white/10' : 'bg-slate-100 border-slate-200'
                    }`}
                  >
                    {(
                      [
                        { id: 'data', label: s.tabData },
                        { id: 'settings', label: s.tabSettings },
                        { id: 'about', label: s.tabAbout },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openFlyoutTab(t.id)}
                        className={`px-2.5 py-1 ${fs.control} font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          flyoutTab === t.id
                            ? isDarkTaskbar
                              ? 'bg-[#2A313D] text-white'
                              : 'bg-white text-slate-900 shadow-xs'
                            : isDarkTaskbar
                              ? 'text-slate-400 hover:text-white'
                              : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setWizardOpen(false);
                    setFlyoutOpen(false);
                  }}
                  className={`${fs.control} px-2 py-1 rounded-md cursor-pointer ${
                    isDarkTaskbar ? 'text-slate-300 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  ✕
                </button>
              </div>

              {wizardOpen ? (
                <div className={`p-4 space-y-3 ${fs.control}`}>
                  {wizardStep === 1 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-3 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep1Title}</div>
                          <div className={`${fs.body} mt-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep1Sub}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className={`${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                            {s.languageLabel}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {LANGUAGE_OPTIONS.filter((opt) => PRIMARY_WIZARD_LANGUAGE_CODES.includes(opt.code)).map((opt) => {
                              const active = config.language === opt.code;
                              const flagCode = opt.code === 'auto' ? autoDetectedLang : opt.code;
                              const label = opt.code === 'auto' ? autoLangLabel : opt.nativeName;
                              return (
                                <button
                                  key={opt.code}
                                  type="button"
                                  onClick={() => onConfigChange({ language: opt.code })}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border ${fs.body} font-medium cursor-pointer ${
                                    active
                                      ? 'border-[#4782B5] bg-[#2D5F8B] text-white'
                                      : isDarkTaskbar
                                        ? 'border-[#333C4D] bg-[#141820] text-slate-200 hover:bg-[#252B36]'
                                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                  }`}
                                >
                                  <CountryFlagIcon code={flagCode} />
                                  <span>{label}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div
                            className={`rounded-md border ${
                              isDarkTaskbar ? 'border-[#2D3442] bg-[#181C24]' : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setWizMoreLangOpen((v) => !v)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 ${fs.body} font-semibold cursor-pointer ${
                                isDarkTaskbar ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <span>{s.wizMoreLanguages}</span>
                              {wizMoreLangOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                            {wizMoreLangOpen && (
                              <div className="px-2.5 pb-2.5 pt-0.5 flex flex-wrap gap-1.5">
                                {LANGUAGE_OPTIONS.filter((opt) => MORE_WIZARD_LANGUAGE_CODES.includes(opt.code)).map((opt) => {
                                  const active = config.language === opt.code;
                                  return (
                                    <button
                                      key={opt.code}
                                      type="button"
                                      onClick={() => onConfigChange({ language: opt.code })}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border ${fs.body} font-medium cursor-pointer ${
                                        active
                                          ? 'border-[#4782B5] bg-[#2D5F8B] text-white'
                                          : isDarkTaskbar
                                            ? 'border-[#333C4D] bg-[#141820] text-slate-200 hover:bg-[#252B36]'
                                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                                      }`}
                                    >
                                      <CountryFlagIcon code={opt.code} />
                                      <span>{opt.nativeName}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                          <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizAiLangDisclaimer}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.themeLabel}
                            </div>
                            <select
                              value={config.taskbarTheme}
                              onChange={(e) =>
                                onConfigChange({ taskbarTheme: e.target.value as WindowsAppConfig['taskbarTheme'] })
                              }
                              className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="auto">{s.themeAuto}</option>
                              <option value="dark">{s.themeDark}</option>
                              <option value="light">{s.themeLight}</option>
                              <option value="oled">{s.themeOled}</option>
                            </select>
                          </div>
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.units}
                            </div>
                            <select
                              value={config.unit}
                              onChange={(e) => onConfigChange({ unit: e.target.value as WindowsAppConfig['unit'] })}
                              className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="mmol">mmol/l</option>
                              <option value="mgdl">mg/dl</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                            {s.lblSensorDuration}
                          </div>
                          <select
                            value={config.sensorDurationDays}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (v === 14 || v === 15) {
                                onConfigChange({ sensorDurationDays: v });
                              }
                            }}
                            className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                              isDarkTaskbar
                                ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                : 'bg-white border-slate-200 text-slate-900'
                            }`}
                          >
                            <option value={15}>{s.sensorDuration15}</option>
                            <option value={14}>{s.sensorDuration14}</option>
                            <option value={10}>{s.sensorDuration10Dexcom}</option>
                          </select>
                        </div>

                        <label className="flex items-center gap-2 pt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.startWithWindows}
                            onChange={(e) => onConfigChange({ startWithWindows: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.startWithWindows}</span>
                        </label>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setWizardStep(2)}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                        >
                          {s.wizContinueLogin}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 2 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep2Title}</div>
                          <div className={`${fs.body} mt-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep2Sub}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSimWizProvider('libre')}
                            className={`py-1.5 px-2.5 rounded-md border ${fs.control} font-semibold cursor-pointer transition-colors ${
                              simWizProvider === 'libre'
                                ? 'bg-[#2D5F8B] border-[#4782B5] text-white'
                                : isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {s.providerLibreLinkUp}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSimWizProvider('dexcom')}
                            className={`py-1.5 px-2.5 rounded-md border ${fs.control} font-semibold cursor-pointer transition-colors ${
                              simWizProvider === 'dexcom'
                                ? 'bg-[#2D5F8B] border-[#4782B5] text-white'
                                : isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {s.providerDexcom}
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            defaultValue={simWizProvider === 'dexcom' ? '' : 'sledujici@example.cz'}
                            placeholder={simWizProvider === 'dexcom' ? s.lblDexcomUsername : 'sledujici@example.cz'}
                            aria-label={simWizProvider === 'dexcom' ? s.lblDexcomUsername : s.email}
                            className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                              isDarkTaskbar
                                ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                          <input
                            type="password"
                            defaultValue="••••••••"
                            aria-label={s.password}
                            className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                              isDarkTaskbar
                                ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                          {simWizProvider === 'dexcom' ? (
                            <select
                              value={simDexcomRegion}
                              onChange={(e) => setSimDexcomRegion(e.target.value as 'ous' | 'us')}
                              className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="ous">{s.regionDexcomOus}</option>
                              <option value="us">{s.regionDexcomUs}</option>
                            </select>
                          ) : (
                            <select
                              value={config.region}
                              onChange={(e) => onConfigChange({ region: e.target.value })}
                              className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="auto">{s.regionAuto}</option>
                              <option value="eu">eu</option>
                              <option value="eu2">eu2</option>
                              <option value="de">de</option>
                              <option value="us">us</option>
                            </select>
                          )}
                        </div>
                        {simWizProvider === 'dexcom' && (
                          <div className="space-y-1">
                            <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.lblCustomNameDexcom}
                            </div>
                            <input
                              type="text"
                              value={simDexcomCustomName}
                              onChange={(e) => setSimDexcomCustomName(e.target.value)}
                              placeholder={s.nameCustomPlaceholder}
                              className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            />
                          </div>
                        )}
                        <div
                          className={`rounded-md border p-2.5 space-y-1 ${
                            isDarkTaskbar ? 'bg-[#141820] border-white/10' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          {simWizProvider === 'dexcom' ? (
                            <>
                              <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-700'}`}>
                                {s.providerHintDexcom}
                              </div>
                              <div className={`${fs.caption} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                • {s.dexcomDisclaimerOne}
                              </div>
                              <div className={`${fs.caption} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                • {s.dexcomDisclaimerPrediction}
                              </div>
                            </>
                          ) : (
                            <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.wizRegionNote}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setWizardStep(1)}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizBack}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSimAccountConnected(true);
                            setWizardStep(3);
                          }}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                        >
                          {s.wizConnectBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 3 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-4 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 text-emerald-500 font-mono font-bold">
                          ✓ {valStr} {unitStr} {displayArrow}
                        </div>
                        <div className={`${fs.wizTitle} font-bold`}>{s.wizStep3Title}</div>
                        <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                          {s.wizStep3Sub}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSavedSettingsSnapshot(pickSettingsSnapshot(config));
                            openFlyoutTab('data');
                          }}
                          className={`py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizFinishNowBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setWizardStep(4)}
                          className={`py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                        >
                          {s.wizStartTourBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 4 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep4Title}</div>
                          <div className={`${fs.body} mt-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep4Sub}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className={simMonitorCount === 2 ? '' : 'col-span-2'}>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.placement}</div>
                            <select
                              value={config.placementMode}
                              onChange={(e) =>
                                onConfigChange({ placementMode: e.target.value as WindowsAppConfig['placementMode'] })
                              }
                              className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="both">{s.placeBoth}</option>
                              <option value="taskbar_left">{s.placeLeft}</option>
                              <option value="tray_only">{s.placeTray}</option>
                            </select>
                          </div>
                          {simMonitorCount === 2 && (
                            <div className={config.placementMode === 'tray_only' ? 'opacity-45' : ''}>
                              <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                {s.monitorTargetLabel}
                              </div>
                              <select
                                disabled={config.placementMode === 'tray_only'}
                                value={config.taskbarMonitorTarget}
                                onChange={(e) => onConfigChange({ taskbarMonitorTarget: e.target.value })}
                                className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                  isDarkTaskbar
                                    ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                    : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              >
                                <option value="display:1">{s.monitorModelWithNumberFmt(truncateDisplayLabel(s.monitorInternalDefaultName), 1)}</option>
                                <option value="display:2">{s.monitorModelWithNumberFmt(truncateDisplayLabel('LG UltraWide'), 2)}</option>
                              </select>
                            </div>
                          )}
                          <div className={config.placementMode === 'tray_only' ? 'opacity-45' : ''}>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.taskbarAlignmentLabel}
                            </div>
                            <select
                              disabled={config.placementMode === 'tray_only'}
                              value={config.widgetTaskbarSide}
                              onChange={(e) =>
                                onConfigChange({ widgetTaskbarSide: e.target.value as WidgetTaskbarSide })
                              }
                              className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="left">{s.alignLeft}</option>
                              <option value="right">{s.alignRight}</option>
                            </select>
                          </div>
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.widgetSize}</div>
                            <select
                              value={config.widgetSize}
                              onChange={(e) => onConfigChange({ widgetSize: e.target.value as WidgetSizeMode })}
                              className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                isDarkTaskbar
                                  ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="standard">{s.sizeStandard}</option>
                              <option value="compact">{s.sizeCompact}</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div
                            className={
                              config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'
                                ? 'opacity-45'
                                : ''
                            }
                          >
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.leftOffsetPx}</div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'}
                              fontSizeClass={fs.control}
                              ariaLabel={s.leftOffsetPx}
                              value={config.leftOffsetPx}
                              step={4}
                              min={0}
                              max={7680}
                              onCommit={(v) => onConfigChange({ leftOffsetPx: v })}
                            />
                          </div>
                          <div
                            className={
                              config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'
                                ? 'opacity-45'
                                : ''
                            }
                          >
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.rightOffsetPx}</div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'}
                              fontSizeClass={fs.control}
                              ariaLabel={s.rightOffsetPx}
                              value={config.rightOffsetPx}
                              step={2}
                              min={0}
                              max={7680}
                              onCommit={(v) => onConfigChange({ rightOffsetPx: v })}
                            />
                          </div>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.showUnitInTaskbar}
                            onChange={(e) => onConfigChange({ showUnitInTaskbar: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.showUnitLabel(unitStr)}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.showAgeInTaskbar}
                            onChange={(e) => onConfigChange({ showAgeInTaskbar: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.showAgeLabel(age.compact)}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.enableStaleGrayout}
                            onChange={(e) => onConfigChange({ enableStaleGrayout: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.enableStaleGrayout}</span>
                        </label>
                        <div className={`pl-5 space-y-1 max-w-[200px] ${!config.enableStaleGrayout ? 'opacity-55' : ''}`}>
                          <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                            {s.staleMinutesLabel}
                          </div>
                          <NumericStepperInput
                            dark={isDarkTaskbar}
                            fontSizeClass={fs.control}
                            ariaLabel={s.staleMinutesLabel}
                            disabled={!config.enableStaleGrayout}
                            value={config.staleMinutes}
                            step={1}
                            min={simMinStaleMinutes}
                            max={180}
                            onCommit={(v) =>
                              onConfigChange({
                                staleMinutes: Math.max(
                                  simMinStaleMinutes,
                                  clampStaleMinutes(v, clampPollMinutes(config.pollIntervalSec / 60)),
                                ),
                              })
                            }
                          />
                        </div>
                        <div className={`${fs.body} leading-relaxed pl-5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                          {s.wizStaleGrayNote}
                        </div>
                        <div
                          className={`rounded-md border p-2.5 space-y-2 ${
                            isDarkTaskbar ? 'bg-[#141820] border-white/10' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                            {s.wizTaskbarAlignNote}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setWizTaskbarToastOpen(true)}
                              className={`px-2.5 py-1 rounded-md border ${fs.body} font-semibold cursor-pointer ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                              }`}
                            >
                              {s.wizOpenTaskbarSettingsBtn}
                            </button>
                            {wizTaskbarToastOpen && (
                              <span className={`${fs.body} font-mono text-sky-400`}>
                                ms-settings:taskbar
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setWizardStep(3)}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizBack}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWizardStep(5);
                            if (config.blinkOnAlarm) {
                              triggerWizAlarmDemo(config.alarmVisualMode);
                            }
                          }}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] cursor-pointer`}
                        >
                          {s.wizNext}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 5 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep5Title}</div>
                          <div className={`${fs.body} mt-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep5Sub}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.targetFrom(unitStr)}
                            </div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.targetFrom(unitStr)}
                              commitOnType={false}
                              value={config.unit === 'mmol' ? mgdlToMmol(config.targetLowMgDl) : config.targetLowMgDl}
                              step={config.unit === 'mmol' ? 0.1 : 5}
                              min={config.unit === 'mmol' ? 1.0 : 18}
                              max={config.unit === 'mmol' ? 14.5 : 261}
                              decimals={config.unit === 'mmol' ? 1 : 0}
                              onCommit={(v) => {
                                const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                                onConfigChange({ targetLowMgDl: mgdl });
                              }}
                            />
                          </div>
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.targetTo(unitStr)}
                            </div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.targetTo(unitStr)}
                              commitOnType={false}
                              value={config.unit === 'mmol' ? mgdlToMmol(config.targetHighMgDl) : config.targetHighMgDl}
                              step={config.unit === 'mmol' ? 0.1 : 5}
                              min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.targetLowMgDl) + 0.5) * 10) / 10) : Math.max(27, config.targetLowMgDl + 9)}
                              max={config.unit === 'mmol' ? 15.0 : 270}
                              decimals={config.unit === 'mmol' ? 1 : 0}
                              onCommit={(v) => {
                                const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.targetLowMgDl);
                                onConfigChange({ targetHighMgDl: mgdl });
                              }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.alarmLowLabel(unitStr)}
                            </div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.alarmLowLabel(unitStr)}
                              commitOnType={false}
                              value={config.unit === 'mmol' ? mgdlToMmol(config.lowThresholdMgDl) : config.lowThresholdMgDl}
                              step={config.unit === 'mmol' ? 0.1 : 5}
                              min={config.unit === 'mmol' ? 1.0 : 18}
                              max={config.unit === 'mmol' ? 14.5 : 261}
                              decimals={config.unit === 'mmol' ? 1 : 0}
                              onCommit={(v) => {
                                const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                                onConfigChange({ lowThresholdMgDl: mgdl });
                              }}
                            />
                          </div>
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.alarmHighLabel(unitStr)}
                            </div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.alarmHighLabel(unitStr)}
                              commitOnType={false}
                              value={config.unit === 'mmol' ? mgdlToMmol(config.highThresholdMgDl) : config.highThresholdMgDl}
                              step={config.unit === 'mmol' ? 0.1 : 5}
                              min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.lowThresholdMgDl) + 0.5) * 10) / 10) : Math.max(27, config.lowThresholdMgDl + 9)}
                              max={config.unit === 'mmol' ? 15.0 : 270}
                              decimals={config.unit === 'mmol' ? 1 : 0}
                              onCommit={(v) => {
                                const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.lowThresholdMgDl);
                                onConfigChange({ highThresholdMgDl: mgdl });
                              }}
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.blinkOnAlarm}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              onConfigChange({ blinkOnAlarm: checked });
                              if (checked) {
                                triggerWizAlarmDemo(config.alarmVisualMode);
                              } else {
                                stopWizAlarmDemo();
                              }
                            }}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.blinkOnAlarmLabel}</span>
                        </label>
                        <div className={`pl-5 space-y-1.5 ${!config.blinkOnAlarm ? 'opacity-45 pointer-events-none' : ''}`}>
                          <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                            <input
                              type="radio"
                              name="wizAlarmVisualMode"
                              disabled={!config.blinkOnAlarm}
                              checked={config.alarmVisualMode !== 'solid'}
                              onChange={() => {
                                onConfigChange({ alarmVisualMode: 'blink' });
                                if (config.blinkOnAlarm) triggerWizAlarmDemo('blink');
                              }}
                              className="accent-[#2D5F8B]"
                            />
                            <span>{s.radAlarmModeBlink}</span>
                          </label>
                          <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                            <input
                              type="radio"
                              name="wizAlarmVisualMode"
                              disabled={!config.blinkOnAlarm}
                              checked={config.alarmVisualMode === 'solid'}
                              onChange={() => {
                                onConfigChange({ alarmVisualMode: 'solid' });
                                if (config.blinkOnAlarm) triggerWizAlarmDemo('solid');
                              }}
                              className="accent-[#2D5F8B]"
                            />
                            <span>{s.radAlarmModeSolid}</span>
                          </label>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            stopWizAlarmDemo();
                            setWizardStep(4);
                          }}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizBack}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            stopWizAlarmDemo();
                            setWizardStep(6);
                          }}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] cursor-pointer`}
                        >
                          {s.wizNext}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 6 && (
                    <div className="space-y-3">
                      {wizHelpTopic !== 'none' ? (
                        <div className="space-y-3">
                          <div className={`${fs.wizTitle} font-bold`}>{s.helpPredictiveTitle}</div>
                          <div
                            className={`rounded-lg border p-3 space-y-1 ${
                              isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className={`${fs.control} font-semibold`}>{s.helpPredictiveMainLead}</div>
                            <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {s.helpPredictiveMainBody}
                            </div>
                          </div>
                          <div
                            className={`rounded-lg border p-3 space-y-1 ${
                              isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className={`${fs.control} font-semibold`}>{s.helpPredictiveSourceLead}</div>
                            <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {s.helpPredictiveSourceBody}
                            </div>
                          </div>
                          <div
                            className={`rounded-lg border p-3 space-y-1 ${
                              isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className={`${fs.control} font-semibold`}>{s.helpPredictiveLeadLead}</div>
                            <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {s.helpPredictiveLeadBody}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setWizHelpTopic('none')}
                            className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                              isDarkTaskbar
                                ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                                : 'bg-slate-100 border-slate-300 text-slate-700'
                            }`}
                          >
                            {s.btnBackToSettings}
                          </button>
                        </div>
                      ) : (
                        <>
                          <div
                            className={`rounded-lg border p-3.5 space-y-2.5 ${
                              isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <div className={`${fs.wizTitle} font-bold`}>{s.wizStep6Title}</div>
                                <button
                                  type="button"
                                  title={s.helpTopicTooltip}
                                  aria-label={`${s.secPredictiveAlarms} — ${s.helpTopicTooltip}`}
                                  onClick={() => setWizHelpTopic('predictiveAlarms')}
                                  className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    isDarkTaskbar
                                      ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                      : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                                  }`}
                                >
                                  ?
                                </button>
                              </div>
                              <div className={`${fs.body} mt-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                {s.wizStep6Sub}
                              </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.enablePredictiveAlarms}
                                onChange={(e) => onConfigChange({ enablePredictiveAlarms: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.predictiveAlarmsLabel}</span>
                            </label>

                            <div
                              className={`grid grid-cols-2 gap-2.5 ${
                                !config.enablePredictiveAlarms ? 'opacity-45 pointer-events-none' : ''
                              }`}
                            >
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.predictiveThresholdSourceLabel}
                                </div>
                                <select
                                  disabled={!config.enablePredictiveAlarms}
                                  value={config.predictiveThresholdSource}
                                  onChange={(e) =>
                                    onConfigChange({
                                      predictiveThresholdSource:
                                        e.target.value === 'target_range' ? 'target_range' : 'alarm_thresholds',
                                    })
                                  }
                                  className={`w-full h-8.5 px-2.5 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="alarm_thresholds">{s.predSourceAlarms}</option>
                                  <option value="target_range">{s.predSourceTarget}</option>
                                </select>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.predictiveLeadLabel}
                                </div>
                                <select
                                  disabled={!config.enablePredictiveAlarms}
                                  value={clampPredictiveLeadMinutes(config.predictiveLeadMinutes)}
                                  onChange={(e) =>
                                    onConfigChange({
                                      predictiveLeadMinutes: clampPredictiveLeadMinutes(Number(e.target.value)),
                                    })
                                  }
                                  className={`w-full h-8.5 px-2.5 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  {([10, 15, 20, 30] as const).map((m) => (
                                    <option key={m} value={m}>
                                      {s.predictiveLeadOptionFmt(m)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                setWizHelpTopic('none');
                                setWizardStep(5);
                                if (config.blinkOnAlarm) {
                                  triggerWizAlarmDemo(config.alarmVisualMode);
                                }
                              }}
                              className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                                  : 'bg-slate-100 border-slate-300 text-slate-700'
                              }`}
                            >
                              {s.wizBack}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWizHelpTopic('none');
                                setWizardStep(7);
                              }}
                              className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] cursor-pointer`}
                            >
                              {s.wizNext}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {wizardStep === 7 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep7Title}</div>
                          <div className={`${fs.body} mt-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep7Sub}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.chartLength}</div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.chartLength}
                              value={config.chartHours}
                              step={1}
                              min={1}
                              max={24}
                              onCommit={(v) => onConfigChange({ chartHours: v })}
                            />
                          </div>
                          <div>
                            <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.pollInterval}</div>
                            <NumericStepperInput
                              dark={isDarkTaskbar}
                              fontSizeClass={fs.control}
                              ariaLabel={s.pollInterval}
                              value={clampPollMinutes(config.pollIntervalSec / 60)}
                              step={1}
                              min={1}
                              max={5}
                              onCommit={(m) => onConfigChange({ pollIntervalSec: clampPollMinutes(m) * 60 })}
                            />
                          </div>
                        </div>
                        <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                          {s.wizPollIntervalNote}
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.showPatientNameInHeader}
                            onChange={(e) => onConfigChange({ showPatientNameInHeader: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.showNameInHeader}</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.showWhatsNewAfterUpdate}
                            onChange={(e) => onConfigChange({ showWhatsNewAfterUpdate: e.target.checked })}
                            className="accent-[#2D5F8B]"
                          />
                          <span>{s.showWhatsNewLabel}</span>
                        </label>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setWizardStep(6)}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizBack}
                        </button>
                        <button
                          type="button"
                          onClick={() => setWizardStep(8)}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] cursor-pointer`}
                        >
                          {s.wizNext}
                        </button>
                      </div>
                    </div>
                  )}

                  {wizardStep === 8 && (
                    <div className="space-y-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2.5 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.wizTitle} font-bold`}>{s.wizStep8Title}</div>
                          <div className={`${fs.body} mt-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.wizStep8Sub}
                          </div>
                        </div>
                        <div
                          className={`rounded-md border p-2.5 ${
                            isDarkTaskbar ? 'bg-[#141820] border-white/10' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                            {s.wizFinalSettingsNote}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setWizardStep(7)}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {s.wizBack}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSavedSettingsSnapshot(pickSettingsSnapshot(config));
                            openFlyoutTab('data');
                          }}
                          className={`px-4 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] cursor-pointer`}
                        >
                          {s.wizStep8FinishBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {flyoutTab === 'data' && (
                    <div className="p-4 space-y-3">
                      {!simAccountConnected ? null : effectiveActiveAlarm !== 'none' ? (
                        <div
                          className={`relative overflow-visible rounded-lg border py-2 pr-3 flex flex-col gap-2 ${
                            activeSeasonalTheme === 'christmas' && isAlarmLowDir ? 'pl-8' : 'pl-3'
                          }`}
                          style={{
                            borderColor: alarmAccentHex,
                            backgroundColor: `${alarmAccentHex}1F`,
                          }}
                        >
                          {activeSeasonalTheme !== 'none' && (
                            isAlarmLowDir && activeSeasonalTheme === 'christmas' ? (
                              <svg
                                className="pointer-events-none absolute -left-1.5 -top-2.5 w-8 h-[calc(100%+12px)] overflow-visible"
                                viewBox="0 0 32 76"
                                preserveAspectRatio="xMinYMin meet"
                                aria-hidden="true"
                              >
                                <defs>
                                  <pattern id="simCandyCaneStripes" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                    <rect width="5" height="10" fill="#E11D48" />
                                    <rect x="5" width="5" height="10" fill="#F8FAFC" />
                                  </pattern>
                                </defs>
                                <path
                                  d="M 8 70 L 8 15 A 7.5 8 0 0 1 23 16 L 23 21.5"
                                  fill="none"
                                  stroke={isDarkTaskbar ? 'rgba(15,23,42,0.65)' : 'rgba(136,19,55,0.4)'}
                                  strokeWidth="9.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M 8 70 L 8 15 A 7.5 8 0 0 1 23 16 L 23 21.5"
                                  fill="none"
                                  stroke="url(#simCandyCaneStripes)"
                                  strokeWidth="7.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  d="M 6.2 69 L 6.2 15 A 7.4 7.8 0 0 1 21 15.5"
                                  fill="none"
                                  stroke="rgba(255,255,255,0.48)"
                                  strokeWidth="1.6"
                                  strokeLinecap="round"
                                />
                              </svg>
                            ) : (
                              <svg
                                className="pointer-events-none absolute inset-0 w-full h-full"
                                viewBox="0 0 420 68"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                {isAlarmLowDir ? (
                                  <rect x="0" y="0" width="4" height="68" fill="#D4AF37" opacity="0.75" />
                                ) : activeSeasonalTheme === 'christmas' ? (
                                  <g opacity="0.65">
                                    <path d="M352 0 Q384 16 420 6" fill="none" stroke="#B8860B" strokeWidth="0.9" />
                                    <circle cx="366" cy="9" r="2.2" fill="#FBBF24" />
                                    <circle cx="386" cy="11" r="2.4" fill="#FDE68A" />
                                    <circle cx="406" cy="9" r="2.1" fill="#F59E0B" />
                                  </g>
                                ) : (
                                  <g opacity="0.7">
                                    <polygon points="392,7 394,12 399,14 394,16 392,21 390,16 385,14 390,12" fill="#EAB308" />
                                    <circle cx="406" cy="10" r="1.6" fill="#FDE68A" />
                                    <circle cx="378" cy="16" r="1.4" fill="#D4AF37" />
                                    <rect x="410" y="20" width="3.2" height="1.8" transform="rotate(-24 410 20)" fill="#FBBF24" />
                                  </g>
                                )}
                              </svg>
                            )
                          )}
                          <div className={`relative z-10 ${fs.control} w-full space-y-0.5`}>
                            <div className="font-semibold" style={{ color: alarmAccentHex }}>
                              {isAlarmLowDir ? `▼ ${s.alarmLowTitle}` : `▲ ${s.alarmHighTitle}`} ({valStr} {unitStr})
                            </div>
                            <div className={`${fs.body} ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {isAlarmAcknowledged
                                ? s.alarmSnoozedUntilNormalBanner
                                : isAlarmSnoozed
                                  ? s.alarmSnoozedTimedBanner(snoozeUntilStr, snoozeRemainingMin)
                                  : config.alarmVisualMode === 'solid'
                                    ? s.alarmBannerSolidSub
                                    : s.alarmBlinkingBanner}
                            </div>
                          </div>
                          {!isAlarmAcknowledged && !isAlarmSnoozed && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={onSnoozeForMinutes}
                                className={`px-2.5 py-1.5 rounded-md ${fs.control} font-medium border whitespace-nowrap cursor-pointer ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                }`}
                              >
                                {s.btnSnoozeMinutesShort(config.snoozeMinutes)}
                              </button>
                              <button
                                type="button"
                                onClick={onAcknowledgeAlarm}
                                className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold bg-[#2D5F8B] hover:bg-[#244E73] text-white whitespace-nowrap text-center cursor-pointer`}
                              >
                                {s.snoozeAlarm}
                              </button>
                            </div>
                          )}
                        </div>
                      ) : isPredictiveAlarmActive ? (
                        <div
                          className="relative overflow-hidden rounded-lg border px-3 py-2 flex items-center justify-between gap-3"
                          style={{
                            borderColor: isDarkTaskbar ? '#60A5FA' : '#4782B5',
                            backgroundColor: 'rgba(45, 95, 139, 0.125)',
                          }}
                        >
                          {activeSeasonalTheme !== 'none' && (
                            <svg
                              className="pointer-events-none absolute inset-0 w-full h-full"
                              viewBox="0 0 420 60"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                            >
                              {activeSeasonalTheme === 'christmas' ? (
                                <g opacity={isDarkTaskbar ? 0.55 : 0.48}>
                                  <path d="M18 0 L22 9 L26 0 M52 0 L55 7 L58 0 M96 0 L100 10 L104 0 M148 0 L151 6 L154 0 M210 0 L214 8 L218 0 M272 0 L276 10 L280 0 M332 0 L335 7 L338 0 M376 0 L380 11 L384 0" fill={isDarkTaskbar ? '#BAE6FD' : '#60A5FA'} />
                                  <g stroke={isDarkTaskbar ? '#E0F2FE' : '#60A5FA'} strokeWidth="1" transform="translate(394,14)">
                                    <line x1="-5" y1="0" x2="5" y2="0" />
                                    <line x1="0" y1="-5" x2="0" y2="5" />
                                    <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" />
                                    <line x1="-3.5" y1="3.5" x2="3.5" y2="-3.5" />
                                  </g>
                                </g>
                              ) : (
                                <g opacity={isDarkTaskbar ? 0.65 : 0.55}>
                                  <polygon points="368,6 370,11 375,13 370,15 368,20 366,15 361,13 366,11" fill={isDarkTaskbar ? '#BAE6FD' : '#60A5FA'} />
                                  <polygon points="398,10 399.5,13.5 403,15 399.5,16.5 398,20 396.5,16.5 393,15 396.5,13.5" fill={isDarkTaskbar ? '#CBD5E1' : '#94A3B8'} />
                                  <circle cx="384" cy="10" r="1.3" fill={isDarkTaskbar ? '#E2E8F0' : '#60A5FA'} />
                                </g>
                              )}
                            </svg>
                          )}
                          <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
                            <div
                              className={`${fs.control} font-semibold`}
                              style={{ color: isDarkTaskbar ? '#60A5FA' : '#2D5F8B' }}
                            >
                              {activePredictiveDirection === 'low'
                                ? s.predictiveBannerLow(
                                    formatGlucoseValue(simPrediction.predictedMgDl, config.unit),
                                    unitStr,
                                    simPrediction.minutesToCross ?? clampPredictiveLeadMinutes(config.predictiveLeadMinutes),
                                  )
                                : s.predictiveBannerHigh(
                                    formatGlucoseValue(simPrediction.predictedMgDl, config.unit),
                                    unitStr,
                                    simPrediction.minutesToCross ?? clampPredictiveLeadMinutes(config.predictiveLeadMinutes),
                                  )}
                            </div>
                            <div className={`${fs.body} ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {s.predictiveBannerSub}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSnoozePredictive?.()}
                            className={`relative z-10 px-3 py-1.5 rounded-md ${fs.control} font-semibold bg-[#2D5F8B] hover:bg-[#244E73] text-white whitespace-nowrap shrink-0 self-center cursor-pointer`}
                          >
                            {s.snoozeAlarm}
                          </button>
                        </div>
                      ) : null}

                      <div
                        className={`grid grid-cols-4 gap-2 rounded-lg border p-3 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div>
                          <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.current}
                          </div>
                          {simAccountConnected && (
                            <>
                              <div className="flex items-baseline gap-1 mt-0.5">
                                <span
                                  className={`${fs.kpiVal} font-bold font-mono tabular-nums`}
                                  style={{ color: effectiveAccentHex }}
                                >
                                  {valStr}
                                </span>
                                {!hasNoReading && (
                                  <span
                                    className={`${fs.kpiSmall} font-bold`}
                                    style={{ color: effectiveAccentHex }}
                                  >
                                    {displayArrow}
                                  </span>
                                )}
                              </div>
                              <div
                                className={`${fs.caption}`}
                                style={{ color: effectiveAccentHex }}
                              >
                                {hasNoReading
                                  ? s.liveNoDataLabel
                                  : effectiveActiveAlarm !== 'none'
                                    ? isAlarmLowDir
                                      ? s.belowTargetRange
                                      : s.aboveTargetRange
                                    : glycemia.status === 'in_range'
                                      ? s.inTargetRange
                                      : glycemia.status === 'high'
                                        ? s.aboveTargetRange
                                        : s.belowTargetRange}
                              </div>
                            </>
                          )}
                        </div>
                        <div className={`border-l pl-2 ${isDarkTaskbar ? 'border-white/10' : 'border-slate-200'}`}>
                          <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.change}
                          </div>
                          {simAccountConnected && (
                            <>
                              <div className={`${fs.control} font-semibold mt-1`}>
                                {hasNoReading ? '--' : localizedTrendLabel}
                              </div>
                              <div className={`${fs.body} font-mono mt-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                {hasNoReading ? '--' : formatDeltaValue(deltaMgDl, config.unit)}
                              </div>
                            </>
                          )}
                        </div>
                        <div className={`border-l pl-2 ${isDarkTaskbar ? 'border-white/10' : 'border-slate-200'}`}>
                          <div className={`${fs.caption} whitespace-nowrap truncate ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                            {s.inRangeTitle} ({config.chartHours} h)
                          </div>
                          {simAccountConnected && (
                            <>
                              <div className={`${fs.kpiSmall} font-bold font-mono mt-1`}>
                                {tir.hasData ? `${tir.inRangePct} %` : '--'}
                              </div>
                              <div className={`${fs.caption} font-mono mt-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                <span className="font-bold text-emerald-500">↓</span> {tir.hasData ? `${tir.lowPct} %` : '--'} ·{' '}
                                <span className="font-bold text-amber-500">↑</span> {tir.hasData ? `${tir.highPct} %` : '--'}
                              </div>
                            </>
                          )}
                        </div>
                        <div className={`border-l pl-2 flex flex-col justify-center ${isDarkTaskbar ? 'border-white/10' : 'border-slate-200'}`}>
                          {simAccountConnected && simProfileCount >= 2 ? (
                            <div
                              className={`rounded-lg border p-0.5 grid ${
                                simProfileCount === 2 ? 'grid-cols-1' : 'grid-cols-2'
                              } gap-0.5 ${
                                isDarkTaskbar ? 'bg-[#141820] border-white/10' : 'bg-slate-100 border-slate-200'
                              }`}
                            >
                              {simProfilesList.map((prof) => {
                                const isActive = simActiveProfileIdx === prof.idx;
                                const spanFull = simProfileCount === 3 && prof.idx === 2;
                                return (
                                  <button
                                    key={prof.idx}
                                    type="button"
                                    onClick={() => setSimActiveProfileIdx(prof.idx)}
                                    className={`flex items-center gap-1 rounded-md border text-left transition-colors cursor-pointer min-w-0 ${
                                      spanFull ? 'col-span-2 ' : ''
                                    }${
                                      simProfileCount === 2 ? 'px-1.5 py-1 text-[11px]' : 'px-1 py-0.5 text-[10px]'
                                    } ${
                                      isActive
                                        ? isDarkTaskbar
                                          ? 'bg-[#2A313D] border-[#3C4556] text-slate-100 font-semibold'
                                          : 'bg-white border-slate-300 text-slate-900 font-semibold shadow-xs'
                                        : isDarkTaskbar
                                          ? 'bg-transparent border-transparent text-slate-400 hover:text-slate-200'
                                          : 'bg-transparent border-transparent text-slate-600 hover:text-slate-900'
                                    }`}
                                    title={`${prof.name} · ${prof.pVal} ${unitStr}`}
                                  >
                                    <span
                                      className="rounded-full shrink-0"
                                      style={{
                                        width: simProfileCount <= 2 ? 7 : 6,
                                        height: simProfileCount <= 2 ? 7 : 6,
                                        backgroundColor: prof.pDotHex,
                                      }}
                                    />
                                    <span className="truncate">{prof.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <>
                              <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                {s.readingAge}
                              </div>
                              {simAccountConnected && (
                                <>
                                  <div
                                    className={`${fs.kpiSmall} font-bold font-mono mt-1 ${
                                      suppressVisual ? 'text-slate-400' : isDarkTaskbar ? 'text-sky-400' : 'text-[#2D5F8B]'
                                    }`}
                                  >
                                    {age.noPrefixLong}
                                  </div>
                                  {isStale && (
                                    <div className={`${fs.caption} text-slate-400 mt-0.5`}>
                                      {s.olderThanMin(config.staleMinutes)}
                                    </div>
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      <div
                        className={`relative overflow-hidden rounded-lg p-2 border min-h-[162px] flex flex-col justify-center ${
                          isDarkTaskbar ? 'bg-[#141820] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        {activeSeasonalTheme !== 'none' && flyoutOpen && flyoutTab === 'data' && !wizardOpen && (
                          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10" aria-hidden="true">
                            <svg
                              className="w-full h-full"
                              viewBox="0 0 420 170"
                              preserveAspectRatio="xMidYMid slice"
                            >
                              {seasonalParticles.map((p) => {
                                const cx = (p.xPct / 100) * 420;
                                const isSnow = activeSeasonalTheme === 'christmas';
                                const fill = isSnow
                                  ? isDarkTaskbar
                                    ? '#E2E8F0'
                                    : '#3B82F6'
                                  : p.isGold
                                    ? '#D4AF37'
                                    : isDarkTaskbar
                                      ? '#CBD5E1'
                                      : '#94A3B8';
                                if (!isSnow) {
                                  return (
                                    <g key={p.id} opacity={p.opacity}>
                                      <circle cx={cx} cy={176} r={p.size} fill={fill}>
                                        <animate
                                          attributeName="cy"
                                          from={176}
                                          to={-6}
                                          dur={`${p.dur}s`}
                                          begin={`${p.delay}s`}
                                          repeatCount="indefinite"
                                        />
                                        <animate
                                          attributeName="cx"
                                          values={`${cx};${cx + p.drift};${cx}`}
                                          dur={`${Math.max(4, p.dur * 0.6)}s`}
                                          begin={`${p.delay}s`}
                                          repeatCount="indefinite"
                                        />
                                      </circle>
                                    </g>
                                  );
                                }
                                const r = p.size;
                                const bp = r * (p.detailed ? 0.6 : 0.62);
                                const bl = r * (p.detailed ? 0.34 : 0.26);
                                const ba = p.detailed ? 0.72 : 0.78;
                                const arms = [0, 1, 2, 3, 4, 5].map((k) => {
                                  const ang = (k * Math.PI) / 3;
                                  const ex = Math.cos(ang) * r;
                                  const ey = Math.sin(ang) * r;
                                  const bx = Math.cos(ang) * bp;
                                  const by = Math.sin(ang) * bp;
                                  return (
                                    <g key={k}>
                                      <line x1={0} y1={0} x2={ex} y2={ey} />
                                      <line x1={bx} y1={by} x2={bx + Math.cos(ang + ba) * bl} y2={by + Math.sin(ang + ba) * bl} />
                                      <line x1={bx} y1={by} x2={bx + Math.cos(ang - ba) * bl} y2={by + Math.sin(ang - ba) * bl} />
                                    </g>
                                  );
                                });
                                return (
                                  <g key={p.id} opacity={p.opacity} stroke={fill} strokeWidth={p.detailed ? 0.9 : 0.75} strokeLinecap="round">
                                    <g>
                                      <animateTransform
                                        attributeName="transform"
                                        type="translate"
                                        values={`${cx} -10;${cx + p.drift} 85;${cx} 180`}
                                        dur={`${p.dur}s`}
                                        begin={`${p.delay}s`}
                                        repeatCount="indefinite"
                                      />
                                      <g>
                                        <animateTransform
                                          attributeName="transform"
                                          type="rotate"
                                          from={0}
                                          to={360 * p.rotDir}
                                          dur={`${p.rotDur}s`}
                                          begin={`${p.delay}s`}
                                          repeatCount="indefinite"
                                        />
                                        {arms}
                                      </g>
                                    </g>
                                  </g>
                                );
                              })}
                              {activeSeasonalTheme === 'new_year' &&
                                newYearSparklers.map((sp) => {
                                  const inner = sp.r * 0.24;
                                  const pts = `${sp.cx},${sp.cy - sp.r} ${sp.cx + inner},${sp.cy - inner} ${sp.cx + sp.r},${sp.cy} ${sp.cx + inner},${sp.cy + inner} ${sp.cx},${sp.cy + sp.r} ${sp.cx - inner},${sp.cy + inner} ${sp.cx - sp.r},${sp.cy} ${sp.cx - inner},${sp.cy - inner}`;
                                  return (
                                    <polygon
                                      key={`spk-${sp.id}`}
                                      points={pts}
                                      fill={isDarkTaskbar ? '#FDE047' : '#B4780A'}
                                      opacity={0}
                                    >
                                      <animate
                                        attributeName="opacity"
                                        values={`0;0;${isDarkTaskbar ? 0.36 : 0.28};0;0`}
                                        keyTimes="0;0.35;0.5;0.65;1"
                                        dur={`${sp.dur}s`}
                                        begin={`${sp.begin}s`}
                                        repeatCount="indefinite"
                                      />
                                    </polygon>
                                  );
                                })}
                              {activeSeasonalTheme === 'new_year' &&
                                simFireworks.map((fw) => {
                                  if (fw.phase === 'rocket') {
                                    const t = Math.min(1, fw.elapsed / fw.rocketDur);
                                    const eased = 1 - Math.pow(1 - t, 2);
                                    const y = fw.startY + (fw.targetY - fw.startY) * eased;
                                    return (
                                      <g key={`fw-${fw.id}`}>
                                        <line
                                          x1={fw.x}
                                          x2={fw.x}
                                          y1={y}
                                          y2={y + 15 * (1 - t * 0.45)}
                                          stroke={fw.color}
                                          strokeWidth={1.1}
                                          strokeLinecap="round"
                                          opacity={isDarkTaskbar ? 0.38 : 0.30}
                                        />
                                        <circle
                                          cx={fw.x}
                                          cy={y}
                                          r={1.7}
                                          fill={fw.color}
                                          opacity={isDarkTaskbar ? 0.58 : 0.45}
                                        />
                                      </g>
                                    );
                                  }
                                  const t = Math.min(1, fw.elapsed / fw.burstDur);
                                  const peak = isOledTheme ? 0.42 : isDarkTaskbar ? 0.50 : 0.36;
                                  const op = peak * Math.pow(1 - t, 1.55);
                                  const spread = 24 * (1 - Math.pow(1 - t, 2));
                                  const drop = 11 * t * t;
                                  return (
                                    <g key={`fw-${fw.id}`} opacity={op}>
                                      {Array.from({ length: 10 }, (_, k) => {
                                        const ang = (k * Math.PI * 2) / 10 + fw.baseAngle;
                                        const dist = spread * (0.78 + (k % 3) * 0.14);
                                        return (
                                          <circle
                                            key={k}
                                            cx={fw.x + Math.cos(ang) * dist}
                                            cy={fw.targetY + Math.sin(ang) * dist + drop}
                                            r={1.25 + (k % 2) * 0.45}
                                            fill={fw.color}
                                          />
                                        );
                                      })}
                                      {Array.from({ length: 4 }, (_, k) => {
                                        const ang = fw.baseAngle + k * (Math.PI / 2);
                                        const r0 = spread * 0.35;
                                        const r1 = r0 + 7.5 * (1 - t * 0.35);
                                        return (
                                          <line
                                            key={`ray-${k}`}
                                            x1={fw.x + Math.cos(ang) * r0}
                                            y1={fw.targetY + Math.sin(ang) * r0 + drop * 0.35}
                                            x2={fw.x + Math.cos(ang) * r1}
                                            y2={fw.targetY + Math.sin(ang) * r1 + drop * 0.35}
                                            stroke={fw.color}
                                            strokeWidth={0.95}
                                            strokeLinecap="round"
                                          />
                                        );
                                      })}
                                    </g>
                                  );
                                })}
                            </svg>
                            <svg
                              className="absolute top-0 right-0 w-24 h-12"
                              viewBox="0 0 96 48"
                            >
                              {activeSeasonalTheme === 'christmas' ? (
                                <g opacity={isDarkTaskbar ? 0.55 : 0.45}>
                                  <path d="M96 6 Q70 20 34 4" fill="none" stroke={isDarkTaskbar ? '#1E5B3A' : '#2F6F4E'} strokeWidth="2.2" strokeLinecap="round" />
                                  <path d="M92 9 L86 2 M84 12 L79 5 M76 14 L72 7 M67 14 L63 8 M58 13 L55 7 M49 10 L47 4" stroke={isDarkTaskbar ? '#2D6A4F' : '#3B8260'} strokeWidth="1.2" strokeLinecap="round" />
                                  <circle cx="80" cy="17" r="3.4" fill="#B8963E" />
                                  <circle cx="64" cy="18" r="2.8" fill="#4A6B8A" />
                                  <circle cx="49" cy="13" r="2.6" fill="#7C2D3B" />
                                </g>
                              ) : (
                                <g opacity={isDarkTaskbar ? 0.65 : 0.55}>
                                  <path d="M96 14 L72 14 M82 0 L82 22" stroke="#D4AF37" strokeWidth="0.9" opacity="0.6" />
                                  <polygon points="72,6 73.5,9.5 77,11 73.5,12.5 72,16 70.5,12.5 67,11 70.5,9.5" fill="#D4AF37" />
                                  <text x="64" y="29" textAnchor="end" fontSize="10" fontWeight="600" fill={isDarkTaskbar ? '#EAB308' : '#B48A1E'} opacity="0.85">
                                    {seasonalNewYear}
                                  </text>
                                </g>
                              )}
                            </svg>
                            {!whatsNewOpen &&
                              !(
                                simUpdateAvailable &&
                                !simUpdateSnoozedThisOpen &&
                                simSkippedUpdateVersion !== (config.includeBetaUpdates ? '1.3.33' : '1.4.4')
                              ) && (
                                <svg
                                  className="absolute top-0 left-0 w-24 h-12"
                                  viewBox="0 0 96 48"
                                >
                                  {activeSeasonalTheme === 'christmas' ? (
                                    <g opacity={isDarkTaskbar ? 0.5 : 0.42}>
                                      <path d="M0 6 Q26 20 62 4" fill="none" stroke={isDarkTaskbar ? '#1E5B3A' : '#2F6F4E'} strokeWidth="2.2" strokeLinecap="round" />
                                      <path d="M4 9 L10 2 M12 12 L17 5 M20 14 L24 7 M29 14 L33 8 M38 13 L41 7 M47 10 L49 4" stroke={isDarkTaskbar ? '#2D6A4F' : '#3B8260'} strokeWidth="1.2" strokeLinecap="round" />
                                      <circle cx="16" cy="17" r="3.2" fill="#7C2D3B" />
                                      <circle cx="32" cy="18" r="2.8" fill="#1E5B3A" />
                                      <circle cx="47" cy="13" r="2.5" fill="#B8963E" />
                                    </g>
                                  ) : (
                                    <g opacity={isDarkTaskbar ? 0.55 : 0.45}>
                                      <path d="M0 14 L24 14 M14 0 L14 22" stroke="#D4AF37" strokeWidth="0.9" opacity="0.55" />
                                      <polygon points="24,6 25.5,9.5 29,11 25.5,12.5 24,16 22.5,12.5 19,11 22.5,9.5" fill={isDarkTaskbar ? '#CBD5E1' : '#94A3B8'} />
                                    </g>
                                  )}
                                </svg>
                              )}
                          </div>
                        )}
                        {simUpdateAvailable &&
                        !simUpdateSnoozedThisOpen &&
                        simSkippedUpdateVersion !== (config.includeBetaUpdates ? '1.3.33' : '1.4.4') ? (
                          <div className={`p-2 space-y-2 ${fs.control}`}>
                            <div className={`${fs.wizTitle} font-bold`}>
                              {s.updatePanelHeadline(config.includeBetaUpdates ? '1.3.33' : '1.4.4')}
                            </div>
                            <div className={`${fs.body} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                              {s.updatePanelChangesIntro}
                            </div>
                            <ul
                              className={`${fs.body} leading-relaxed space-y-1 max-h-[72px] overflow-y-auto pr-1 ${
                                isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              <li className="flex gap-1.5">
                                <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                <span>{s.updatePanelFallbackNote}</span>
                              </li>
                            </ul>
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={simUpdateStage !== 'idle'}
                                  onClick={startSimUpdateInstall}
                                  className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer`}
                                >
                                  {s.updateBtnInstall}
                                </button>
                                <button
                                  type="button"
                                  disabled={simUpdateStage !== 'idle'}
                                  onClick={() => setSimUpdateSnoozedThisOpen(true)}
                                  className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold border transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                                    isDarkTaskbar
                                      ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                      : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {s.updateBtnLater}
                                </button>
                                <button
                                  type="button"
                                  disabled={simUpdateStage !== 'idle'}
                                  onClick={() => {
                                    const targetVer = config.includeBetaUpdates ? '1.3.33' : '1.4.4';
                                    setSimSkippedUpdateVersion(targetVer);
                                    setSimShowSkippedUpdateHint(true);
                                    setSimUpdateSnoozedThisOpen(false);
                                  }}
                                  className={`px-2 py-1.5 rounded-md ${fs.control} font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                                    isDarkTaskbar
                                      ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                  }`}
                                >
                                  {s.updateBtnSkipVersion}
                                </button>
                              </div>
                              {simUpdateStage === 'idle' && (
                                <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {s.updateSkippedLaterHint}
                                </div>
                              )}
                              {simUpdateStage !== 'idle' && (
                                <div className="space-y-1">
                                  <div className={`${fs.body} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {simUpdateStage === 'downloading'
                                      ? s.updateStatusDownloading(simDownloadPct)
                                      : simUpdateStage === 'verifying'
                                        ? s.updateStatusVerifying
                                        : s.updateStatusRestarting}
                                  </div>
                                  <div className={`h-1 w-full rounded-full overflow-hidden ${isDarkTaskbar ? 'bg-white/10' : 'bg-slate-200'}`}>
                                    <div
                                      className={`h-full bg-[#2D5F8B] transition-all duration-200 ${simUpdateStage === 'verifying' ? 'animate-pulse w-full' : ''}`}
                                      style={{
                                        width:
                                          simUpdateStage === 'downloading'
                                            ? `${simDownloadPct}%`
                                            : '100%',
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : whatsNewOpen ? (
                          <div className={`p-2 space-y-2 ${fs.control}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className={`inline-block px-2 py-0.5 rounded border border-[#2D5F8B]/40 bg-[#2D5F8B]/15 ${fs.caption} font-semibold text-[#60A5FA]`}>
                                {s.whatsNewBadge('v1.3.33')}
                              </span>
                              <div className="flex items-center gap-1 text-[10px] flex-wrap justify-end">
                                {(['1.3.32', '1.3.31', '1.3.30', '1.3.29', '1.3.28', '1.3.27', '1.3.26', '1.3.25', '1.3.24', '1.3.23', '1.3.22', '1.3.21', '1.3.20', '1.3.19', '1.3.18', '1.3.17', '1.3.16', '1.3.15', '1.3.14', '1.3.13', '1.3.12', '1.3.11', '1.3.10', '1.3.9', '1.3.8', '1.3.7', '1.3.6', '1.0.0'] as const).map((ver) => (
                                  <button
                                    key={ver}
                                    type="button"
                                    onClick={() => setSimPrevWhatsNewVer(ver)}
                                    className={`px-1.5 py-0.5 rounded border font-mono cursor-pointer transition-colors ${
                                      simPrevWhatsNewVer === ver
                                        ? 'border-[#4782B5] bg-[#2D5F8B] text-white'
                                        : isDarkTaskbar
                                          ? 'border-white/10 bg-[#1E232D] text-slate-400 hover:text-slate-200'
                                          : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                    title={`Simulate upgrade from ${ver}`}
                                  >
                                    {ver}→
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className={`${fs.wizTitle} font-bold`}>{s.whatsNewTitle}</div>
                            <div
                              className={`${fs.body} leading-relaxed space-y-2 max-h-[104px] overflow-y-auto pr-1 ${
                                isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {getWhatsNewEntriesSince(s.whatsNewEntries, simPrevWhatsNewVer, '1.3.33').map((entry) => (
                                <div key={entry.version} className="space-y-1">
                                  <div className={`font-semibold ${isDarkTaskbar ? 'text-[#60A5FA]' : 'text-[#2D5F8B]'}`}>
                                    {s.whatsNewVersionHeader(entry.version)}
                                  </div>
                                  <ul className="space-y-1">
                                    {entry.bullets.map((item, idx) => (
                                      <li key={idx} className="flex gap-1.5">
                                        <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                        <span>{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => setWhatsNewOpen(false)}
                              className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                            >
                              {s.whatsNewDismissBtn}
                            </button>
                          </div>
                        ) : !simAccountConnected ? (
                          <div className="w-full h-36" />
                        ) : (
                          <svg viewBox={`0 0 ${miniChart.w} ${miniChart.h}`} className="w-full h-36">
                            {miniChart.showFutureZone && miniChart.futurePlotW > 4 && (
                              <rect
                                x={miniChart.dividerX}
                                y={miniChart.padT}
                                width={miniChart.futurePlotW}
                                height={miniChart.plotH}
                                fill={isDarkTaskbar ? '#3B82F6' : '#2D5F8B'}
                                fillOpacity={isDarkTaskbar ? 0.06 : 0.05}
                              />
                            )}
                            <rect
                              x={miniChart.padL}
                              y={miniChart.targetHighY}
                              width={miniChart.plotW}
                              height={Math.max(2, miniChart.targetLowY - miniChart.targetHighY)}
                              fill="#10B981"
                              fillOpacity={0.12}
                            />
                            {miniChart.hours.map((hr, i) => (
                              <g key={i}>
                                <line
                                  x1={hr.x}
                                  y1={miniChart.padT}
                                  x2={hr.x}
                                  y2={miniChart.h - miniChart.padB}
                                  stroke={isDarkTaskbar ? '#334155' : '#E2E8F0'}
                                  strokeDasharray="2 3"
                                />
                                {hr.showLabel && (
                                  <text
                                    x={hr.x}
                                    y={miniChart.h - 5}
                                    textAnchor="middle"
                                    className={`fill-slate-400 ${fs.axis} font-mono`}
                                  >
                                    {hr.label}
                                  </text>
                                )}
                              </g>
                            ))}
                            {miniChart.showFutureZone && miniChart.futurePlotW > 4 && (
                              <g>
                                <line
                                  x1={miniChart.dividerX}
                                  y1={miniChart.padT}
                                  x2={miniChart.dividerX}
                                  y2={miniChart.h - miniChart.padB}
                                  stroke={isDarkTaskbar ? '#64748B' : '#94A3B8'}
                                  strokeDasharray="4 3"
                                  strokeOpacity={0.7}
                                />
                                <text
                                  x={miniChart.dividerX}
                                  y={miniChart.h - 5}
                                  textAnchor="middle"
                                  className={`${isDarkTaskbar ? 'fill-slate-300' : 'fill-slate-600'} ${fs.axis} font-mono font-semibold`}
                                >
                                  {s.chartNowLabel}
                                </text>
                                <line
                                  x1={miniChart.x30}
                                  y1={miniChart.padT}
                                  x2={miniChart.x30}
                                  y2={miniChart.h - miniChart.padB}
                                  stroke={isDarkTaskbar ? '#334155' : '#E2E8F0'}
                                  strokeDasharray="2 3"
                                />
                                {miniChart.futurePlotW >= 58 && (
                                  <text
                                    x={miniChart.x30 - 5}
                                    y={miniChart.h - 5}
                                    textAnchor="middle"
                                    className={`fill-slate-400 ${fs.axis} font-mono opacity-60`}
                                  >
                                    {config.fontSize === 'largest' ? '+30m' : '+30 m'}
                                  </text>
                                )}
                                <line
                                  x1={miniChart.x60}
                                  y1={miniChart.padT}
                                  x2={miniChart.x60}
                                  y2={miniChart.h - miniChart.padB}
                                  stroke={isDarkTaskbar ? '#334155' : '#E2E8F0'}
                                  strokeDasharray="2 3"
                                />
                                <text
                                  x={miniChart.w - miniChart.padR}
                                  y={miniChart.h - 5}
                                  textAnchor="end"
                                  className={`fill-slate-400 ${fs.axis} font-mono opacity-60`}
                                >
                                  {config.fontSize === 'largest' ? '+1h' : '+1 h'}
                                </text>
                              </g>
                            )}
                            <line
                              x1={miniChart.padL}
                              y1={miniChart.padT}
                              x2={miniChart.w - miniChart.padR}
                              y2={miniChart.padT}
                              stroke={isDarkTaskbar ? '#293241' : '#E2E8F0'}
                              strokeWidth={0.75}
                              strokeOpacity={0.35}
                            />
                            <line
                              x1={miniChart.padL}
                              y1={miniChart.padT + miniChart.plotH}
                              x2={miniChart.w - miniChart.padR}
                              y2={miniChart.padT + miniChart.plotH}
                              stroke={isDarkTaskbar ? '#293241' : '#E2E8F0'}
                              strokeWidth={0.75}
                              strokeOpacity={0.35}
                            />
                            {miniChart.yTicks.map((tick) => {
                              return (
                                <g key={tick.label}>
                                  <line
                                    x1={miniChart.padL}
                                    y1={tick.y}
                                    x2={miniChart.w - miniChart.padR}
                                    y2={tick.y}
                                    stroke={isDarkTaskbar ? '#293241' : '#E2E8F0'}
                                    strokeDasharray="2 3"
                                  />
                                  <text
                                    x={2}
                                    y={Math.max(miniChart.padT + 7, Math.min(miniChart.h - miniChart.padB, tick.y + 3))}
                                    className={`fill-slate-400 ${fs.axis} font-mono`}
                                  >
                                    {tick.label}
                                  </text>
                                </g>
                              );
                            })}
                            {miniChart.highAlarmY !== null && (
                              <line
                                x1={miniChart.padL}
                                y1={miniChart.highAlarmY}
                                x2={miniChart.w - miniChart.padR}
                                y2={miniChart.highAlarmY}
                                stroke="#F59E0B"
                                strokeWidth={1}
                                strokeDasharray="4 4"
                                strokeOpacity={0.65}
                              />
                            )}
                            {miniChart.lowAlarmY !== null && (
                              <line
                                x1={miniChart.padL}
                                y1={miniChart.lowAlarmY}
                                x2={miniChart.w - miniChart.padR}
                                y2={miniChart.lowAlarmY}
                                stroke="#F43F5E"
                                strokeWidth={1}
                                strokeDasharray="4 4"
                                strokeOpacity={0.65}
                              />
                            )}
                            <path
                              d={miniChart.path}
                              fill="none"
                              stroke={isDarkTaskbar ? '#60A5FA' : '#2D5F8B'}
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {miniChart.predictionPath && (
                              <g>
                                <path
                                  d={miniChart.predictionPath}
                                  fill="none"
                                  stroke={isDarkTaskbar ? '#06B6D4' : '#8B5CF6'}
                                  strokeWidth="1.8"
                                  strokeDasharray="3 3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </g>
                            )}
                          </svg>
                        )}
                      </div>

                      <div
                        className={`flex items-center justify-between gap-3 ${fs.body} pt-0.5 ${
                          isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`truncate ${
                              simHasDexcom && simShareDataMissing ? 'text-amber-500 font-medium' : ''
                            }`}
                          >
                            {simHasDexcom && simShareDataMissing
                              ? s.shareMissingFooter
                              : simShowSkippedUpdateHint
                                ? s.updateSkippedLaterHint
                                : simProfileCount >= 2
                                  ? s.dataFooterUpdatedWithAge(formatFooterTimestamp(effectiveTimestamp, nowMs), age.long)
                                  : s.dataFooterUpdated(formatFooterTimestamp(effectiveTimestamp, nowMs))}
                          </span>
                          {simHasDexcom && simShareDataMissing && (
                            <button
                              type="button"
                              onClick={() => setShareHelpOpen(true)}
                              title={s.shareHelpTitle}
                              aria-label={s.shareHelpTitle}
                              className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              ?
                            </button>
                          )}
                        </div>
                        {!simDexcomOnly && (
                          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                            {formatSensorStatus(
                              config.language,
                              effectiveActivationTimeMs,
                              sensorDaysActive,
                              effectiveDurationDays,
                              sensorSerial,
                              nowMs,
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {flyoutTab === 'settings' && (
                    <div className={`relative h-[340px] flex flex-col ${fs.control}`}>
                      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                      {/* 1. Připojení LibreLinkUp */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                onConfigChange({ expandConnectionSection: !config.expandConnectionSection })
                              }
                              className="text-left cursor-pointer font-semibold truncate"
                            >
                              {s.secConnectionTitle}
                            </button>
                            <button
                              type="button"
                              title={s.helpTopicTooltip}
                              aria-label={`${s.secConnectionTitle} — ${s.helpTopicTooltip}`}
                              onClick={() => setSettingsHelpTopic('connection')}
                              className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                  : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                              }`}
                            >
                              ?
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onConfigChange({ expandConnectionSection: !config.expandConnectionSection })
                            }
                            className="flex items-center gap-2 shrink-0 cursor-pointer"
                          >
                            <span className={simAccountConnected ? 'text-emerald-500' : isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>
                              {simAccountConnected ? s.connected : s.disconnected}
                            </span>
                            {(!simAccountConnected || config.expandConnectionSection) ? (
                              <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                            )}
                          </button>
                        </div>
                        {(!simAccountConnected || config.expandConnectionSection) && (
                          <div className="px-3 pb-3 space-y-2.5">
                            {!simAccountConnected ? (
                              <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSimInlineProvider('libre')}
                                    className={`py-1.5 px-2.5 rounded-md border ${fs.control} font-semibold cursor-pointer transition-colors ${
                                      simInlineProvider === 'libre'
                                        ? 'bg-[#2D5F8B] border-[#4782B5] text-white'
                                        : isDarkTaskbar
                                          ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                          : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                    }`}
                                  >
                                    {s.providerLibreLinkUp}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSimInlineProvider('dexcom')}
                                    className={`py-1.5 px-2.5 rounded-md border ${fs.control} font-semibold cursor-pointer transition-colors ${
                                      simInlineProvider === 'dexcom'
                                        ? 'bg-[#2D5F8B] border-[#4782B5] text-white'
                                        : isDarkTaskbar
                                          ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                          : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                    }`}
                                  >
                                    {s.providerDexcom}
                                  </button>
                                </div>
                                <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                  {simInlineProvider === 'dexcom' ? s.providerHintDexcom : s.providerHintLibreLinkUp}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    placeholder={simInlineProvider === 'dexcom' ? s.lblDexcomUsername : 'sledujici@example.cz'}
                                    aria-label={simInlineProvider === 'dexcom' ? s.lblDexcomUsername : s.email}
                                    className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                      isDarkTaskbar
                                        ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                        : 'bg-slate-50 border-slate-200 text-slate-900'
                                    }`}
                                  />
                                  <input
                                    type="password"
                                    placeholder="••••••••"
                                    aria-label={s.password}
                                    className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                      isDarkTaskbar
                                        ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                        : 'bg-slate-50 border-slate-200 text-slate-900'
                                    }`}
                                  />
                                  {simInlineProvider === 'dexcom' ? (
                                    <select
                                      value={simDexcomRegion}
                                      onChange={(e) => setSimDexcomRegion(e.target.value as 'ous' | 'us')}
                                      className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                        isDarkTaskbar
                                          ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                          : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <option value="ous">{s.regionDexcomOus}</option>
                                      <option value="us">{s.regionDexcomUs}</option>
                                    </select>
                                  ) : (
                                    <select
                                      value={config.region}
                                      onChange={(e) => onConfigChange({ region: e.target.value })}
                                      className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                        isDarkTaskbar
                                          ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                          : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <option value="auto">{s.regionAuto}</option>
                                      <option value="eu">eu</option>
                                      <option value="eu2">eu2</option>
                                      <option value="de">de</option>
                                      <option value="us">us</option>
                                    </select>
                                  )}
                                </div>
                                {simInlineProvider === 'dexcom' && (
                                  <>
                                    <input
                                      type="text"
                                      value={simDexcomCustomName}
                                      onChange={(e) => setSimDexcomCustomName(e.target.value)}
                                      placeholder={s.nameCustomPlaceholder}
                                      aria-label={s.lblCustomNameDexcom}
                                      className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                        isDarkTaskbar
                                          ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                          : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    />
                                    <div className={`${fs.caption} leading-relaxed space-y-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                      <div>• {s.dexcomDisclaimerOne}</div>
                                      <div>• {s.dexcomDisclaimerPrediction}</div>
                                    </div>
                                  </>
                                )}
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (simInlineProvider === 'dexcom') {
                                        setSimProviderMode('dexcom');
                                        if (config.staleMinutes < 11) onConfigChange({ staleMinutes: 11 });
                                      } else {
                                        setSimProviderMode('libre');
                                      }
                                      setSimAccountConnected(true);
                                      setFlyoutTab('data');
                                    }}
                                    className={`px-3.5 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 transition-colors cursor-pointer`}
                                  >
                                    {s.btnSignIn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openWizard(1)}
                                    className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold border transition-colors cursor-pointer ${
                                      isDarkTaskbar
                                        ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                        : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                    }`}
                                  >
                                    {s.btnLaunchWizard}
                                  </button>
                                </div>
                              </div>
                            ) : simProfileCount >= 2 ? (
                              <div className="space-y-2">
                                <div className={`${fs.caption} font-semibold ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-700'}`}>
                                  {s.settingsAccountsTitle}
                                </div>
                                <div className={`rounded-md border px-2.5 py-2 flex items-center justify-between gap-2 ${isDarkTaskbar ? 'bg-[#141820] border-[#333C4D]' : 'bg-slate-50 border-slate-200'}`}>
                                  <div className="min-w-0">
                                    <div className={`${fs.control} font-semibold truncate`}>sledujici@example.cz</div>
                                    <div className={`${fs.caption} ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {simDexcomOnly
                                        ? `${s.providerDexcom} (Share) · ${simDexcomRegion}`
                                        : simProviderMode === 'mixed'
                                          ? `${s.providerLibreLinkUp} + ${s.providerDexcom} (Share)`
                                          : `${s.providerLibreLinkUp} · ${config.region || 'auto'}`}
                                    </div>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded border text-[10px] shrink-0 ${isDarkTaskbar ? 'border-white/10 text-slate-300' : 'border-slate-300 text-slate-600'}`}>
                                    {simDexcomOnly ? 'Share 5 min' : simProviderMode === 'mixed' ? '1 + 5 min' : '1 min'}
                                  </span>
                                </div>

                                <div className={`${fs.caption} font-semibold pt-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-700'}`}>
                                  {s.settingsProfilesTitle}
                                </div>
                                <div className="space-y-1.5">
                                  {simProfilesList.map((prof) => (
                                    <div
                                      key={prof.idx}
                                      className={`rounded-md border px-2.5 py-2 space-y-1.5 ${isDarkTaskbar ? 'bg-[#141820] border-[#333C4D]' : 'bg-slate-50 border-slate-200'}`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className={`${fs.control} font-semibold flex items-center gap-1.5`}>
                                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: prof.pDotHex }} />
                                          {prof.name}
                                        </span>
                                        <input
                                          type="text"
                                          value={simProfileNames[prof.idx] || ''}
                                          onChange={(e) => {
                                            const next = [...simProfileNames];
                                            next[prof.idx] = e.target.value;
                                            setSimProfileNames(next);
                                          }}
                                          placeholder={s.nameCustomPlaceholder}
                                          className={`h-7 px-2 w-32 rounded border ${fs.caption} ${
                                            isDarkTaskbar
                                              ? 'bg-[#1E232D] border-[#333C4D] text-slate-100'
                                              : 'bg-white border-slate-200 text-slate-900'
                                          }`}
                                        />
                                      </div>
                                      <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={prof.visible}
                                          onChange={(e) => {
                                            const want = e.target.checked;
                                            if (!want) {
                                              const otherVis = simProfilesList.filter((o) => o.idx !== prof.idx && o.visible).length;
                                              if (otherVis === 0) {
                                                setSimProfileError(s.errLastVisibleProfile);
                                                return;
                                              }
                                            }
                                            setSimProfileError('');
                                            const next = [...simProfileVisible];
                                            next[prof.idx] = want;
                                            setSimProfileVisible(next);
                                          }}
                                          className="accent-[#2D5F8B]"
                                        />
                                        <span className={fs.caption}>{s.chkShowOnTaskbar}</span>
                                      </label>
                                    </div>
                                  ))}
                                </div>
                                {simProfileError && (
                                  <div className={`${fs.caption} text-rose-500`}>{simProfileError}</div>
                                )}
                              </div>
                            ) : (
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  defaultValue="sledujici@example.cz"
                                  placeholder="sledujici@example.cz"
                                  aria-label={s.email}
                                  className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-slate-50 border-slate-200 text-slate-900'
                                  }`}
                                />
                                <input
                                  type="password"
                                  defaultValue="••••••••"
                                  placeholder="••••••••"
                                  aria-label={s.password}
                                  className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-slate-50 border-slate-200 text-slate-900'
                                  }`}
                                />
                                <select
                                  value={config.region}
                                  onChange={(e) => onConfigChange({ region: e.target.value })}
                                  className={`h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-slate-50 border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="auto">{s.regionAuto}</option>
                                  <option value="eu">eu</option>
                                  <option value="eu2">eu2</option>
                                  <option value="de">de</option>
                                  <option value="us">us</option>
                                </select>
                              </div>
                            )}

                            {simAccountConnected && (
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={config.showPatientNameInHeader}
                                  onChange={(e) => onConfigChange({ showPatientNameInHeader: e.target.checked })}
                                  className="accent-[#2D5F8B]"
                                />
                                <span>{s.showNameInHeader}</span>
                              </label>
                            )}

                            {simAccountConnected && simProfileCount >= 2 && (
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={config.showProfileNameInWidget !== false}
                                  onChange={(e) => onConfigChange({ showProfileNameInWidget: e.target.checked })}
                                  className="accent-[#2D5F8B]"
                                />
                                <span>{s.chkShowProfileNameInWidget}</span>
                              </label>
                            )}

                            {connectionFeedback && (
                              <div className={`${fs.body} font-medium text-emerald-500`}>{connectionFeedback}</div>
                            )}
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {simAccountConnected && (
                                <button
                                  type="button"
                                  onClick={() => setLogoutConfirmOpen(true)}
                                  className={`px-3.5 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 transition-colors cursor-pointer`}
                                >
                                  {s.logoutBtn}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setClearDataHintVisible(false);
                                  setClearDataConfirmOpen(true);
                                }}
                                className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold border transition-colors cursor-pointer ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {s.clearDataBtn}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 2. Vlastnosti widgetu */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onConfigChange({ expandWidgetSection: !config.expandWidgetSection })}
                            className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                          >
                            <span className="font-semibold">{s.secWidgetProps}</span>
                            {config.expandWidgetSection ? (
                              <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                            )}
                          </button>
                          <button
                            type="button"
                            title={s.helpTopicTooltip}
                            aria-label={`${s.secWidgetProps} — ${s.helpTopicTooltip}`}
                            onClick={() => setSettingsHelpTopic('widgetProps')}
                            className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isDarkTaskbar
                                ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                            }`}
                          >
                            ?
                          </button>
                        </div>
                        {config.expandWidgetSection && (
                          <div className="px-3 pb-3 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div className={`col-span-2 ${config.placementMode === 'tray_only' ? 'opacity-45' : ''}`}>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.monitorTargetLabel}
                                </div>
                                <select
                                  disabled={config.placementMode === 'tray_only'}
                                  value={config.taskbarMonitorTarget}
                                  onChange={(e) => onConfigChange({ taskbarMonitorTarget: e.target.value })}
                                  className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="display:1">{s.monitorModelWithNumberFmt(truncateDisplayLabel(s.monitorInternalDefaultName), 1)}</option>
                                  {(simMonitorCount === 2 || config.taskbarMonitorTarget === 'display:2') && (
                                    <option value="display:2">
                                      {simMonitorCount === 2
                                        ? s.monitorModelWithNumberFmt(truncateDisplayLabel('LG UltraWide'), 2)
                                        : s.monitorModelDisconnectedFmt(truncateDisplayLabel('LG UltraWide', 24))}
                                    </option>
                                  )}
                                </select>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.placement}</div>
                                <select
                                  value={config.placementMode}
                                  onChange={(e) =>
                                    onConfigChange({ placementMode: e.target.value as WindowsAppConfig['placementMode'] })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="both">{s.placeBoth}</option>
                                  <option value="taskbar_left">{s.placeLeft}</option>
                                  <option value="tray_only">{s.placeTray}</option>
                                </select>
                              </div>
                              <div className={config.placementMode === 'tray_only' ? 'opacity-45' : ''}>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.taskbarAlignmentLabel}
                                </div>
                                <select
                                  disabled={config.placementMode === 'tray_only'}
                                  value={config.widgetTaskbarSide}
                                  onChange={(e) =>
                                    onConfigChange({ widgetTaskbarSide: e.target.value as WidgetTaskbarSide })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="left">{s.alignLeft}</option>
                                  <option value="right">{s.alignRight}</option>
                                </select>
                              </div>
                              <div
                                className={
                                  config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'
                                    ? 'opacity-45'
                                    : ''
                                }
                              >
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.leftOffsetPx}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.leftOffsetPx}
                                  value={config.leftOffsetPx}
                                  step={4}
                                  min={0}
                                  max={7680}
                                  onCommit={(v) => onConfigChange({ leftOffsetPx: v })}
                                />
                              </div>
                              <div
                                className={
                                  config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'
                                    ? 'opacity-45'
                                    : ''
                                }
                              >
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.rightOffsetPx}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.rightOffsetPx}
                                  value={config.rightOffsetPx}
                                  step={2}
                                  min={0}
                                  max={7680}
                                  onCommit={(v) => onConfigChange({ rightOffsetPx: v })}
                                />
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.widgetSize}</div>
                                <select
                                  value={config.widgetSize}
                                  onChange={(e) => onConfigChange({ widgetSize: e.target.value as WidgetSizeMode })}
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="standard">{s.sizeStandard}</option>
                                  <option value="compact">{s.sizeCompact}</option>
                                </select>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.borderWidthLabel}</div>
                                <select
                                  value={config.widgetBorderWidth}
                                  onChange={(e) => onConfigChange({ widgetBorderWidth: e.target.value as WidgetBorderWidthMode })}
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="thin">{s.borderThin}</option>
                                  <option value="standard">{s.borderStandard}</option>
                                </select>
                              </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.showUnitInTaskbar}
                                onChange={(e) => onConfigChange({ showUnitInTaskbar: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.showUnitLabel(unitStr)}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.showDeltaInTaskbar}
                                onChange={(e) => onConfigChange({ showDeltaInTaskbar: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.showDeltaLabel}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.showAgeInTaskbar}
                                onChange={(e) => onConfigChange({ showAgeInTaskbar: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.showAgeLabel(age.compact)}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.enableStaleGrayout}
                                onChange={(e) => onConfigChange({ enableStaleGrayout: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.enableStaleGrayout}</span>
                            </label>

                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <div className={!config.showAgeInTaskbar ? 'opacity-45 pointer-events-none' : ''}>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.ageFormatLabel}
                                </div>
                                <select
                                  disabled={!config.showAgeInTaskbar}
                                  value={config.ageDisplayMode}
                                  onChange={(e) =>
                                    onConfigChange({ ageDisplayMode: e.target.value as WindowsAppConfig['ageDisplayMode'] })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="minutes">{s.ageMin('0 m')}</option>
                                  <option value="seconds">{s.ageSec('23 s')}</option>
                                </select>
                              </div>
                              <div>
                                <div className="flex items-center justify-between gap-1.5 mb-1">
                                  <div className={`${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                    {s.staleMinutesLabel}
                                  </div>
                                  <button
                                    type="button"
                                    title={s.helpTopicTooltip}
                                    aria-label={`${s.staleMinutesLabel} — ${s.helpTopicTooltip}`}
                                    onClick={() => setSettingsHelpTopic('staleMinutes')}
                                    className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                      isDarkTaskbar
                                        ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                        : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                                    }`}
                                  >
                                    ?
                                  </button>
                                </div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.staleMinutesLabel}
                                  disabled={!config.enableStaleGrayout}
                                  value={config.staleMinutes}
                                  step={1}
                                  min={simMinStaleMinutes}
                                  max={180}
                                  onCommit={(v) =>
                                    onConfigChange({
                                      staleMinutes: Math.max(
                                        simMinStaleMinutes,
                                        clampStaleMinutes(v, clampPollMinutes(config.pollIntervalSec / 60)),
                                      ),
                                    })
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 3. Cílové rozmezí a graf */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onConfigChange({ expandTargetChartSection: !config.expandTargetChartSection })
                          }
                          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className="font-semibold">{s.secTargetsChart}</span>
                          {config.expandTargetChartSection ? (
                            <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </button>
                        {config.expandTargetChartSection && (
                          <div className="px-3 pb-3 space-y-2">
                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.units}</div>
                                <select
                                  value={config.unit}
                                  onChange={(e) => onConfigChange({ unit: e.target.value as WindowsAppConfig['unit'] })}
                                  className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="mmol">mmol/l</option>
                                  <option value="mgdl">mg/dl</option>
                                </select>
                              </div>
                              <div>
                                <div className="flex items-center justify-between gap-1.5 mb-1">
                                  <div className={`${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.pollInterval}</div>
                                  <button
                                    type="button"
                                    title={s.helpTopicTooltip}
                                    aria-label={`${s.pollInterval} — ${s.helpTopicTooltip}`}
                                    onClick={() => setSettingsHelpTopic('pollInterval')}
                                    className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                      isDarkTaskbar
                                        ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                        : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                                    }`}
                                  >
                                    ?
                                  </button>
                                </div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.pollInterval}
                                  value={clampPollMinutes(config.pollIntervalSec / 60)}
                                  step={1}
                                  min={1}
                                  max={5}
                                  onCommit={(m) => {
                                    const nextMin = clampPollMinutes(m);
                                    onConfigChange({
                                      pollIntervalSec: nextMin * 60,
                                      staleMinutes: clampStaleMinutes(config.staleMinutes, nextMin),
                                    });
                                  }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.targetFrom(unitStr)}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.targetFrom(unitStr)}
                                  commitOnType={false}
                                  value={config.unit === 'mmol' ? mgdlToMmol(config.targetLowMgDl) : config.targetLowMgDl}
                                  step={config.unit === 'mmol' ? 0.1 : 5}
                                  min={config.unit === 'mmol' ? 1.0 : 18}
                                  max={config.unit === 'mmol' ? 14.5 : 261}
                                  decimals={config.unit === 'mmol' ? 1 : 0}
                                  onCommit={(v) => {
                                    const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                                    onConfigChange({ targetLowMgDl: mgdl });
                                  }}
                                />
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.targetTo(unitStr)}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.targetTo(unitStr)}
                                  commitOnType={false}
                                  value={config.unit === 'mmol' ? mgdlToMmol(config.targetHighMgDl) : config.targetHighMgDl}
                                  step={config.unit === 'mmol' ? 0.1 : 5}
                                  min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.targetLowMgDl) + 0.5) * 10) / 10) : Math.max(27, config.targetLowMgDl + 9)}
                                  max={config.unit === 'mmol' ? 15.0 : 270}
                                  decimals={config.unit === 'mmol' ? 1 : 0}
                                  onCommit={(v) => {
                                    const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.targetLowMgDl);
                                    onConfigChange({ targetHighMgDl: mgdl });
                                  }}
                                />
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.chartLength}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.chartLength}
                                  value={config.chartHours}
                                  step={1}
                                  min={1}
                                  max={24}
                                  onCommit={(v) => onConfigChange({ chartHours: v })}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 mb-1">
                                <div className={`${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.trendArrowModeLabel}
                                </div>
                                <button
                                  type="button"
                                  title={s.helpTopicTooltip}
                                  aria-label={`${s.trendArrowModeLabel} — ${s.helpTopicTooltip}`}
                                  onClick={() => setSettingsHelpTopic('trendArrowMode')}
                                  className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                    isDarkTaskbar
                                      ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                      : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                                  }`}
                                >
                                  ?
                                </button>
                              </div>
                              <select
                                value={simDexcomOnly ? 'extended' : config.trendArrowMode}
                                disabled={simDexcomOnly}
                                onChange={(e) =>
                                  onConfigChange({ trendArrowMode: e.target.value as TrendArrowMode })
                                }
                                className={`w-full h-8.5 px-2.5 rounded-md border ${fs.control} disabled:opacity-50 ${
                                  isDarkTaskbar
                                    ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                    : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              >
                                <option value="official">{s.trendModeOfficial}</option>
                                <option value="extended">{s.trendModeExtended}</option>
                              </select>
                              {simHasDexcom && (
                                <div className={`${fs.caption} mt-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {simDexcomOnly ? s.trendArrowDexcomOnlyNote : s.trendArrowMixedNote}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 4. Alarmy */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onConfigChange({ expandAlarmsSection: !config.expandAlarmsSection })}
                              className="text-left cursor-pointer font-semibold truncate"
                            >
                              {s.secAlarms}
                            </button>
                            <button
                              type="button"
                              title={s.helpTopicTooltip}
                              aria-label={`${s.secAlarms} — ${s.helpTopicTooltip}`}
                              onClick={() => setSettingsHelpTopic('alarms')}
                              className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                  : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                              }`}
                            >
                              ?
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onConfigChange({ expandAlarmsSection: !config.expandAlarmsSection })}
                            className="cursor-pointer"
                          >
                            {config.expandAlarmsSection ? (
                              <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                            )}
                          </button>
                        </div>
                        {config.expandAlarmsSection && (
                          <div className="px-3 pb-3 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.blinkOnAlarm}
                                onChange={(e) => onConfigChange({ blinkOnAlarm: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.blinkOnAlarmLabel}</span>
                            </label>

                            <div className={`space-y-2 ${!config.blinkOnAlarm ? 'opacity-45 pointer-events-none' : ''}`}>
                              <div className="space-y-1">
                                <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                                  <input
                                    type="radio"
                                    name="settingsAlarmVisualMode"
                                    disabled={!config.blinkOnAlarm}
                                    checked={config.alarmVisualMode !== 'solid'}
                                    onChange={() => onConfigChange({ alarmVisualMode: 'blink' })}
                                    className="accent-[#2D5F8B]"
                                  />
                                  <span>{s.radAlarmModeBlink}</span>
                                </label>
                                <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                                  <input
                                    type="radio"
                                    name="settingsAlarmVisualMode"
                                    disabled={!config.blinkOnAlarm}
                                    checked={config.alarmVisualMode === 'solid'}
                                    onChange={() => onConfigChange({ alarmVisualMode: 'solid' })}
                                    className="accent-[#2D5F8B]"
                                  />
                                  <span>{s.radAlarmModeSolid}</span>
                                </label>
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.alarmLowLabel(unitStr)}</div>
                                  <NumericStepperInput
                                    dark={isDarkTaskbar}
                                    fontSizeClass={fs.control}
                                    ariaLabel={s.alarmLowLabel(unitStr)}
                                    disabled={!config.blinkOnAlarm}
                                    commitOnType={false}
                                    value={config.unit === 'mmol' ? mgdlToMmol(config.lowThresholdMgDl) : config.lowThresholdMgDl}
                                    step={config.unit === 'mmol' ? 0.1 : 5}
                                    min={config.unit === 'mmol' ? 1.0 : 18}
                                    max={config.unit === 'mmol' ? 14.5 : 261}
                                    decimals={config.unit === 'mmol' ? 1 : 0}
                                    onCommit={(v) => {
                                      const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                                      onConfigChange({ lowThresholdMgDl: mgdl });
                                    }}
                                  />
                                </div>
                                <div>
                                  <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.alarmHighLabel(unitStr)}</div>
                                  <NumericStepperInput
                                    dark={isDarkTaskbar}
                                    fontSizeClass={fs.control}
                                    ariaLabel={s.alarmHighLabel(unitStr)}
                                    disabled={!config.blinkOnAlarm}
                                    commitOnType={false}
                                    value={config.unit === 'mmol' ? mgdlToMmol(config.highThresholdMgDl) : config.highThresholdMgDl}
                                    step={config.unit === 'mmol' ? 0.1 : 5}
                                    min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.lowThresholdMgDl) + 0.5) * 10) / 10) : Math.max(27, config.lowThresholdMgDl + 9)}
                                    max={config.unit === 'mmol' ? 15.0 : 270}
                                    decimals={config.unit === 'mmol' ? 1 : 0}
                                    onCommit={(v) => {
                                      const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.lowThresholdMgDl);
                                      onConfigChange({ highThresholdMgDl: mgdl });
                                    }}
                                  />
                                </div>
                              </div>

                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.snoozeMinutesLabel}</div>
                                <NumericStepperInput
                                  dark={isDarkTaskbar}
                                  fontSizeClass={fs.control}
                                  ariaLabel={s.snoozeMinutesLabel}
                                  disabled={!config.blinkOnAlarm}
                                  value={config.snoozeMinutes}
                                  step={1}
                                  min={1}
                                  max={240}
                                  onCommit={(v) => onConfigChange({ snoozeMinutes: v })}
                                />
                              </div>

                              <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                                <input
                                  type="checkbox"
                                  disabled={!config.blinkOnAlarm}
                                  checked={config.showOverFullscreenOnAlarm}
                                  onChange={(e) => onConfigChange({ showOverFullscreenOnAlarm: e.target.checked })}
                                  className="accent-[#2D5F8B]"
                                />
                                <span>
                                  {config.alarmVisualMode === 'solid'
                                    ? s.showOverFullscreenOnAlarmSolidLabel
                                    : s.showOverFullscreenOnAlarmLabel}
                                </span>
                              </label>
                              <label className={`flex items-center gap-2 ${config.blinkOnAlarm ? 'cursor-pointer' : 'cursor-not-allowed'}`}>
                                <input
                                  type="checkbox"
                                  disabled={!config.blinkOnAlarm}
                                  checked={config.keepBorderOnTimedSnooze}
                                  onChange={(e) => onConfigChange({ keepBorderOnTimedSnooze: e.target.checked })}
                                  className="accent-[#2D5F8B]"
                                />
                                <span>{s.keepBorderOnTimedSnoozeLabel}</span>
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 5. Prediktivní alarmy */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                onConfigChange({ expandPredictiveAlarmsSection: !config.expandPredictiveAlarmsSection })
                              }
                              className="text-left cursor-pointer font-semibold truncate"
                            >
                              {s.secPredictiveAlarms}
                            </button>
                            <button
                              type="button"
                              title={s.helpTopicTooltip}
                              aria-label={`${s.secPredictiveAlarms} — ${s.helpTopicTooltip}`}
                              onClick={() => setSettingsHelpTopic('predictiveAlarms')}
                              className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                  : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                              }`}
                            >
                              ?
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onConfigChange({ expandPredictiveAlarmsSection: !config.expandPredictiveAlarmsSection })
                            }
                            className="cursor-pointer"
                          >
                            {config.expandPredictiveAlarmsSection ? (
                              <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                            )}
                          </button>
                        </div>
                        {config.expandPredictiveAlarmsSection && (
                          <div className="px-3 pb-3 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.enablePredictiveAlarms}
                                onChange={(e) => onConfigChange({ enablePredictiveAlarms: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.predictiveAlarmsLabel}</span>
                            </label>
                            <div
                              className={`grid grid-cols-2 gap-2 ${
                                !config.enablePredictiveAlarms ? 'opacity-45 pointer-events-none' : ''
                              }`}
                            >
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.predictiveThresholdSourceLabel}
                                </div>
                                <select
                                  disabled={!config.enablePredictiveAlarms}
                                  value={config.predictiveThresholdSource}
                                  onChange={(e) =>
                                    onConfigChange({
                                      predictiveThresholdSource:
                                        e.target.value === 'target_range' ? 'target_range' : 'alarm_thresholds',
                                    })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="alarm_thresholds">{s.predSourceAlarms}</option>
                                  <option value="target_range">{s.predSourceTarget}</option>
                                </select>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {s.predictiveLeadLabel}
                                </div>
                                <select
                                  disabled={!config.enablePredictiveAlarms}
                                  value={clampPredictiveLeadMinutes(config.predictiveLeadMinutes)}
                                  onChange={(e) =>
                                    onConfigChange({
                                      predictiveLeadMinutes: clampPredictiveLeadMinutes(Number(e.target.value)),
                                    })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border disabled:cursor-not-allowed ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  {([10, 15, 20, 30] as const).map((m) => (
                                    <option key={m} value={m}>
                                      {s.predictiveLeadOptionFmt(m)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 5. Obecné, motiv a jazyk */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onConfigChange({ expandGeneralSection: !config.expandGeneralSection })}
                            className="flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                          >
                            <span className="font-semibold">{s.secGeneral}</span>
                            {config.expandGeneralSection ? (
                              <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                            )}
                          </button>
                          <button
                            type="button"
                            title={s.helpTopicTooltip}
                            aria-label={`${s.secGeneral} — ${s.helpTopicTooltip}`}
                            onClick={() => setSettingsHelpTopic('generalUpdates')}
                            className={`w-[18px] h-[18px] rounded-full border text-[11px] font-bold leading-none flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isDarkTaskbar
                                ? 'bg-[#2A313D] border-[#3C4556] text-slate-300 hover:bg-[#363F4E] hover:text-white'
                                : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                            }`}
                          >
                            ?
                          </button>
                        </div>
                        {config.expandGeneralSection && (
                          <div className="px-3 pb-3 space-y-2">
                              <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.languageLabel}</div>
                                <div className="flex items-center gap-1.5">
                                  <CountryFlagIcon code={config.language === 'auto' ? resolvedLang : config.language} />
                                  <select
                                    value={config.language}
                                    onChange={(e) => onConfigChange({ language: e.target.value as AppLanguage })}
                                    className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                      isDarkTaskbar
                                        ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                        : 'bg-white border-slate-200 text-slate-900'
                                    }`}
                                  >
                                    {LANGUAGE_OPTIONS.map((opt) => (
                                      <option key={opt.code} value={opt.code}>
                                        {opt.code === 'auto' ? autoLangLabel : opt.nativeName}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.themeLabel}</div>
                                <select
                                  value={config.taskbarTheme}
                                  onChange={(e) =>
                                    onConfigChange({ taskbarTheme: e.target.value as WindowsAppConfig['taskbarTheme'] })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="auto">{s.themeAuto}</option>
                                  <option value="dark">{s.themeDark}</option>
                                  <option value="light">{s.themeLight}</option>
                                  <option value="oled">{s.themeOled}</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.fontSizeLabel}</div>
                                <select
                                  value={config.fontSize}
                                  onChange={(e) =>
                                    onConfigChange({ fontSize: e.target.value as AppFontSizeMode })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value="minimalist">{s.fontSizeMinimalist}</option>
                                  <option value="larger">{s.fontSizeLarger}</option>
                                  <option value="largest">{s.fontSizeLargest}</option>
                                </select>
                              </div>
                              <div>
                                <div className={`mb-1 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>{s.lblSensorDuration}</div>
                                <select
                                  value={config.sensorDurationDays}
                                  onChange={(e) =>
                                    onConfigChange({ sensorDurationDays: Number(e.target.value) === 14 ? 14 : 15 })
                                  }
                                  className={`w-full h-8.5 px-2 rounded-md border ${fs.control} ${
                                    isDarkTaskbar
                                      ? 'bg-[#141820] border-[#333C4D] text-slate-100'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <option value={15}>{s.sensorDuration15}</option>
                                  <option value={14}>{s.sensorDuration14}</option>
                                </select>
                              </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.startWithWindows}
                                onChange={(e) => onConfigChange({ startWithWindows: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.startWithWindows}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.includeBetaUpdates}
                                onChange={(e) => onConfigChange({ includeBetaUpdates: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.includeBetaUpdatesLabel}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={config.showWhatsNewAfterUpdate}
                                onChange={(e) => onConfigChange({ showWhatsNewAfterUpdate: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.showWhatsNewLabel}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer" title={s.closeWindowOnlyWithXTip}>
                              <input
                                type="checkbox"
                                checked={config.closeWindowOnlyWithX}
                                onChange={(e) => onConfigChange({ closeWindowOnlyWithX: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.closeWindowOnlyWithXLabel}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer" title={s.enableSeasonalThemesTip}>
                              <input
                                type="checkbox"
                                checked={config.enableSeasonalThemes !== false}
                                onChange={(e) => onConfigChange({ enableSeasonalThemes: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.enableSeasonalThemesLabel}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer" title={s.oledPixelShiftTip}>
                              <input
                                type="checkbox"
                                checked={config.oledPixelShift !== false}
                                onChange={(e) => onConfigChange({ oledPixelShift: e.target.checked })}
                                className="accent-[#2D5F8B]"
                              />
                              <span>{s.oledPixelShiftLabel}</span>
                            </label>
                          </div>
                        )}
                      </div>
                      </div>

                      <div
                        className={`px-4 py-2.5 border-t flex items-center gap-2 shrink-0 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={!isSettingsDirty && !savedFeedback}
                          onClick={() => {
                            setSimAccountConnected(true);
                            setConnectionFeedback(null);
                            setSavedSettingsSnapshot(pickSettingsSnapshot(config));
                            setSavedFeedback(true);
                            if (saveFeedbackTimerRef.current !== null) {
                              window.clearTimeout(saveFeedbackTimerRef.current);
                            }
                            saveFeedbackTimerRef.current = window.setTimeout(() => {
                              setSavedFeedback(false);
                              saveFeedbackTimerRef.current = null;
                            }, 1500);
                          }}
                          className={`flex-1 py-2 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] border border-[#4782B5]/60 transition-colors ${
                            !isSettingsDirty && !savedFeedback
                              ? 'opacity-45 cursor-not-allowed'
                              : 'hover:bg-[#244E73] cursor-pointer'
                          }`}
                        >
                          {savedFeedback ? s.savedBtnLabel : s.saveBtn}
                        </button>
                        <button
                          type="button"
                          disabled={!isSettingsDirty}
                          onClick={() => {
                            try {
                              const prev = JSON.parse(savedSettingsSnapshot) as Partial<WindowsAppConfig>;
                              onConfigChange(prev);
                            } catch {
                              // Ignore malformed snapshot
                            }
                            setSavedFeedback(false);
                            setConnectionFeedback(null);
                          }}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border transition-colors ${
                            !isSettingsDirty
                              ? 'opacity-45 cursor-not-allowed'
                              : 'cursor-pointer'
                          } ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                              : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {s.discardChangesBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExitConfirmOpen(true)}
                          className={`px-3 py-2 rounded-md ${fs.control} font-semibold border transition-colors cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                              : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {s.exitBtn}
                        </button>
                      </div>

                      {/* Reusable In-Settings Contextual Help Overlay */}
                      {settingsHelpTopic !== 'none' && (
                        <div
                          className={`absolute inset-0 z-20 flex flex-col ${
                            isDarkTaskbar ? 'bg-[#181C24] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
                          }`}
                        >
                          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                            <div className={`${fs.section} font-bold`}>
                              {settingsHelpTopic === 'connection'
                                ? s.helpConnectionTitle
                                : settingsHelpTopic === 'widgetProps'
                                  ? s.helpWidgetTitle
                                  : settingsHelpTopic === 'trendArrowMode'
                                    ? simDexcomOnly
                                      ? s.helpTrendDexcomTitle
                                      : s.helpTrendTitle
                                    : settingsHelpTopic === 'staleMinutes'
                                      ? s.helpStaleTitle
                                      : settingsHelpTopic === 'alarms'
                                        ? s.helpAlarmsTitle
                                        : settingsHelpTopic === 'predictiveAlarms'
                                          ? s.helpPredictiveTitle
                                          : settingsHelpTopic === 'generalUpdates'
                                            ? s.helpGeneralUpdatesTitle
                                            : s.helpPollTitle}
                            </div>

                            {settingsHelpTopic === 'connection' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpConnectionLead}</div>
                                  <div className={`${fs.body} leading-relaxed whitespace-pre-line ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpConnectionBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpConnectionOptionsLead}</div>
                                  <ul className={`${fs.body} list-disc pl-4 space-y-1 leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li>{s.helpConnectionB1}</li>
                                    <li>{s.helpConnectionB2}</li>
                                    <li>{s.helpConnectionB3}</li>
                                    <li>{s.helpConnectionB4}</li>
                                    <li>{s.helpConnectionB5}</li>
                                    <li>{s.helpConnectionB6}</li>
                                    <li>{s.helpConnectionB7}</li>
                                  </ul>
                                </div>
                              </>
                            ) : settingsHelpTopic === 'predictiveAlarms' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPredictiveMainLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPredictiveMainBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPredictiveSourceLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPredictiveSourceBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPredictiveLeadLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPredictiveLeadBody}
                                  </div>
                                </div>
                              </>
                            ) : settingsHelpTopic === 'generalUpdates' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isOledTheme
                                      ? 'bg-black border-[#1F1F1F]'
                                      : isDarkTaskbar
                                        ? 'bg-[#1E232D] border-white/10'
                                        : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpGenAppearanceLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isOledTheme ? 'text-[#D4D4D4]' : isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenThemeAutoDarkLight}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenThemeOled}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenFontSize}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenSeasonal}</span></li>
                                  </ul>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isOledTheme
                                      ? 'bg-black border-[#1F1F1F]'
                                      : isDarkTaskbar
                                        ? 'bg-[#1E232D] border-white/10'
                                        : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpGenAppLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isOledTheme ? 'text-[#D4D4D4]' : isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenLanguage}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenSensorDuration}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenAutoStart}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenCloseOnlyX}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenOledShift}</span></li>
                                  </ul>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isOledTheme
                                      ? 'bg-black border-[#1F1F1F]'
                                      : isDarkTaskbar
                                        ? 'bg-[#1E232D] border-white/10'
                                        : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpGenUpdatesLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isOledTheme ? 'text-[#D4D4D4]' : isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{`${s.helpBetaLead.replace(/:\s*$/, '')}: ${s.helpBetaBody}`}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{`${s.helpUpdatesLead.replace(/:\s*$/, '')}: ${s.helpUpdatesBody}`}</span></li>
                                    <li className="flex gap-1.5"><span className="text-[#4782B5] font-bold shrink-0">•</span><span>{s.helpGenWhatsNew}</span></li>
                                  </ul>
                                </div>
                              </>
                            ) : settingsHelpTopic === 'widgetProps' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpWidgetDisplayLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB1}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB2}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB3}</span>
                                    </li>
                                  </ul>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpWidgetContentLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB4}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB5}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB6}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpWidgetB7}</span>
                                    </li>
                                  </ul>
                                </div>
                              </>
                            ) : settingsHelpTopic === 'trendArrowMode' ? (
                              <>
                                {simProviderMode === 'mixed' && (
                                  <div className={`${fs.caption} font-bold uppercase tracking-wide ${isDarkTaskbar ? 'text-sky-400' : 'text-[#2D5F8B]'}`}>
                                    {s.helpTrendLibreSection}
                                  </div>
                                )}
                                {!simDexcomOnly && (
                                  <>
                                    <div
                                      className={`rounded-lg border p-3 space-y-1 ${
                                        isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                      }`}
                                    >
                                      <div className={`${fs.control} font-semibold`}>{s.helpTrendOfficialLead}</div>
                                      <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                        {s.helpTrendOfficialBody}
                                      </div>
                                    </div>

                                    <div
                                      className={`rounded-lg border p-3 space-y-1 ${
                                        isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                      }`}
                                    >
                                      <div className={`${fs.control} font-semibold`}>{s.helpTrendExtendedLead}</div>
                                      <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                        {s.helpTrendExtendedBody}
                                      </div>
                                    </div>
                                  </>
                                )}
                                {simHasDexcom && (
                                  <>
                                    {simProviderMode === 'mixed' && (
                                      <div className={`${fs.caption} font-bold uppercase tracking-wide pt-1 ${isDarkTaskbar ? 'text-sky-400' : 'text-[#2D5F8B]'}`}>
                                        {s.helpTrendDexcomSection}
                                      </div>
                                    )}
                                    <div
                                      className={`rounded-lg border p-3 space-y-1 ${
                                        isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                      }`}
                                    >
                                      <div className={`${fs.control} font-semibold`}>{s.helpTrendDexcomLead}</div>
                                      <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                        {s.helpTrendDexcomBody}
                                      </div>
                                    </div>
                                  </>
                                )}

                                <div
                                  className={`rounded-lg border p-3 space-y-2 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpTrendTableTitle}</div>
                                  <div className={`grid grid-cols-[34px_1.1fr_1.25fr_1.15fr] gap-x-2 pb-1.5 border-b ${fs.caption} font-semibold ${
                                    isDarkTaskbar ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'
                                  }`}>
                                    <div className="text-center">{s.helpTrendColArrow}</div>
                                    <div>{s.helpTrendColMeaning}</div>
                                    <div>{s.helpTrendCol15Min}</div>
                                    <div>{s.helpTrendColPerMin}</div>
                                  </div>
                                  {(config.unit === 'mmol'
                                    ? [
                                        { arrow: simDexcomOnly ? '⇈' : '↑↑', label: s.trendExtUpFast, c15: '> +2,5 mmol/l', cMin: '> +0,17 mmol/l', fast: true },
                                        { arrow: '↑', label: s.trendExtUp, c15: `${s.helpTrendRangeFmt('+1,7', '+2,5')} mmol/l`, cMin: `${s.helpTrendRangeFmt('+0,11', '+0,17')} mmol/l`, fast: false },
                                        { arrow: '↗', label: s.trend4, c15: `${s.helpTrendRangeFmt('+0,8', '+1,7')} mmol/l`, cMin: `${s.helpTrendRangeFmt('+0,06', '+0,11')} mmol/l`, fast: false },
                                        { arrow: '→', label: s.trend3, c15: '±0,8 mmol/l', cMin: '±0,06 mmol/l', fast: false },
                                        { arrow: '↘', label: s.trend2, c15: `${s.helpTrendRangeFmt('−0,8', '−1,7')} mmol/l`, cMin: `${s.helpTrendRangeFmt('−0,06', '−0,11')} mmol/l`, fast: false },
                                        { arrow: '↓', label: s.trendExtDown, c15: `${s.helpTrendRangeFmt('−1,7', '−2,5')} mmol/l`, cMin: `${s.helpTrendRangeFmt('−0,11', '−0,17')} mmol/l`, fast: false },
                                        { arrow: simDexcomOnly ? '⇊' : '↓↓', label: s.trendExtDownFast, c15: '< −2,5 mmol/l', cMin: '< −0,17 mmol/l', fast: true },
                                      ]
                                    : [
                                        { arrow: simDexcomOnly ? '⇈' : '↑↑', label: s.trendExtUpFast, c15: '> +45 mg/dl', cMin: '> +3,1 mg/dl', fast: true },
                                        { arrow: '↑', label: s.trendExtUp, c15: `${s.helpTrendRangeFmt('+30', '+45')} mg/dl`, cMin: `${s.helpTrendRangeFmt('+2,0', '+3,1')} mg/dl`, fast: false },
                                        { arrow: '↗', label: s.trend4, c15: `${s.helpTrendRangeFmt('+15', '+30')} mg/dl`, cMin: `${s.helpTrendRangeFmt('+1,0', '+2,0')} mg/dl`, fast: false },
                                        { arrow: '→', label: s.trend3, c15: '±15 mg/dl', cMin: '±1,0 mg/dl', fast: false },
                                        { arrow: '↘', label: s.trend2, c15: `${s.helpTrendRangeFmt('−15', '−30')} mg/dl`, cMin: `${s.helpTrendRangeFmt('−1,0', '−2,0')} mg/dl`, fast: false },
                                        { arrow: '↓', label: s.trendExtDown, c15: `${s.helpTrendRangeFmt('−30', '−45')} mg/dl`, cMin: `${s.helpTrendRangeFmt('−2,0', '−3,1')} mg/dl`, fast: false },
                                        { arrow: simDexcomOnly ? '⇊' : '↓↓', label: s.trendExtDownFast, c15: '< −45 mg/dl', cMin: '< −3,1 mg/dl', fast: true },
                                      ]
                                  ).map((row, idx, arr) => (
                                    <div
                                      key={row.arrow}
                                      className={`grid grid-cols-[34px_1.1fr_1.25fr_1.15fr] gap-x-2 py-1 items-center ${fs.body} ${
                                        idx < arr.length - 1
                                          ? isDarkTaskbar
                                            ? 'border-b border-white/10'
                                            : 'border-b border-slate-200'
                                          : ''
                                      }`}
                                    >
                                      <div className={`text-center font-bold ${row.fast ? (isDarkTaskbar ? 'text-[#60A5FA]' : 'text-[#2D5F8B]') : ''}`}>
                                        {row.arrow}
                                      </div>
                                      <div className={row.fast ? `font-bold ${isDarkTaskbar ? 'text-[#60A5FA]' : 'text-[#2D5F8B]'}` : isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}>
                                        {row.label}
                                      </div>
                                      <div className={`font-mono ${row.fast ? `font-semibold ${isDarkTaskbar ? 'text-[#60A5FA]' : 'text-[#2D5F8B]'}` : isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>{row.c15}</div>
                                      <div className={`font-mono ${row.fast ? `font-semibold ${isDarkTaskbar ? 'text-[#60A5FA]' : 'text-[#2D5F8B]'}` : isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>{row.cMin}</div>
                                    </div>
                                  ))}
                                </div>

                                {s.helpTrendNote.trim() && (
                                  <div className={`${fs.caption} leading-relaxed px-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                    {s.helpTrendNote}
                                  </div>
                                )}
                              </>
                            ) : settingsHelpTopic === 'staleMinutes' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpStaleRuleLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpStaleRuleBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpStaleEffectLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpStaleEffectBody}
                                  </div>
                                </div>
                              </>
                            ) : settingsHelpTopic === 'alarms' ? (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpAlarmsTargetLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsTargetB1}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsTargetB2}</span>
                                    </li>
                                  </ul>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpAlarmsSnoozeLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsSnoozeB1}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{config.unit === 'mmol' ? s.helpAlarmsSnoozeB2Mmol : s.helpAlarmsSnoozeB2Mgdl}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsSnoozeB3}</span>
                                    </li>
                                  </ul>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1.5 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpAlarmsChecksLead}</div>
                                  <ul className={`${fs.body} leading-relaxed space-y-1 ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsChecksB1}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsChecksB2}</span>
                                    </li>
                                    <li className="flex gap-1.5">
                                      <span className="text-[#4782B5] font-bold shrink-0">•</span>
                                      <span>{s.helpAlarmsChecksB3}</span>
                                    </li>
                                  </ul>
                                </div>
                              </>
                            ) : (
                              <>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPollRecLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPollRecBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPollWhenLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPollWhenBody}
                                  </div>
                                </div>
                                <div
                                  className={`rounded-lg border p-3 space-y-1 ${
                                    isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className={`${fs.control} font-semibold`}>{s.helpPollMaxLead}</div>
                                  <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {s.helpPollMaxBody}
                                  </div>
                                </div>
                              </>
                            )}
                          </div>

                          <div
                            className={`px-4 py-2.5 border-t flex items-center shrink-0 ${
                              isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSettingsHelpTopic('none')}
                              className={`px-3.5 py-2 rounded-md ${fs.control} font-semibold border transition-colors cursor-pointer ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {s.btnBackToSettings}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {flyoutTab === 'about' && (
                    <div className={`p-4 space-y-3 ${fs.body} max-h-[340px] overflow-y-auto`}>
                      <div
                        className={`rounded-lg border p-3 space-y-2 ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src="/assets/aistudio/LibreBar11_f499fedd.png"
                              alt="LibreBar11"
                              className="w-9 h-9 rounded-lg shrink-0"
                            />
                            <div className={`${fs.wizTitle} font-bold truncate`}>LibreBar11</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href="https://github.com/frydrychjiri/LibreBar11/blob/main/CHANGELOG.md"
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                resumeTabOnNextOpenRef.current = true;
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-mono ${fs.body} font-semibold transition-colors ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                              }`}
                              title="Changelog"
                            >
                              v1.3.33 <ExternalLink className="w-3 h-3 opacity-70" />
                            </a>
                            <button
                              type="button"
                              disabled={simUpdateStage !== 'idle'}
                              onClick={() => setAboutUpdateChecked(true)}
                              className={`px-2.5 py-1 rounded-md border ${fs.body} font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                                isDarkTaskbar
                                  ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                  : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                              }`}
                            >
                              {s.checkUpdatesBtn}
                            </button>
                          </div>
                        </div>
                        <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                          {s.aboutDesc}
                        </div>
                        {aboutUpdateChecked && (
                          <div className={`${fs.body} space-y-1.5`}>
                            {simUpdateAvailable ? (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <div className={simUpdateStage === 'idle' ? 'text-emerald-500 font-medium' : (isDarkTaskbar ? 'text-slate-300' : 'text-slate-700')}>
                                    {simUpdateStage === 'downloading'
                                      ? s.updateStatusDownloading(simDownloadPct)
                                      : simUpdateStage === 'verifying'
                                        ? s.updateStatusVerifying
                                        : simUpdateStage === 'restarting'
                                          ? s.updateStatusRestarting
                                          : s.updateAvailable(config.includeBetaUpdates ? 'v1.3.33' : 'v1.4.4')}
                                  </div>
                                  <button
                                    type="button"
                                    disabled={simUpdateStage !== 'idle'}
                                    onClick={startSimUpdateInstall}
                                    className={`px-2.5 py-1 rounded-md shrink-0 ${fs.body} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer`}
                                  >
                                    {s.btnDownloadNewVersion}
                                  </button>
                                </div>
                                {simUpdateStage !== 'idle' && (
                                  <div className={`h-1 w-full rounded-full overflow-hidden ${isDarkTaskbar ? 'bg-white/10' : 'bg-slate-200'}`}>
                                    <div
                                      className={`h-full bg-[#2D5F8B] transition-all duration-200 ${simUpdateStage === 'verifying' ? 'animate-pulse w-full' : ''}`}
                                      style={{
                                        width:
                                          simUpdateStage === 'downloading'
                                            ? `${simDownloadPct}%`
                                            : '100%',
                                      }}
                                    />
                                  </div>
                                )}
                              </>
                            ) : config.includeBetaUpdates ? (
                              <div className="text-emerald-500 font-medium">
                                {s.updateUpToDate('v1.3.33')}
                              </div>
                            ) : (
                              <>
                                <div className="text-emerald-500 font-medium">
                                  {s.updateUpToDateMainOnly('v1.3.33')}
                                </div>
                                <div className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}>
                                  {s.updateBetaAvailableHint('v1.3.33')}
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Collapsible Community Card */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10 text-slate-400' : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onConfigChange({ expandAboutCommunitySection: !config.expandAboutCommunitySection })}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                            isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          <span className={`${fs.section} font-semibold`}>{s.aboutCommunityTitle}</span>
                          {config.expandAboutCommunitySection ? (
                            <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </button>
                        {config.expandAboutCommunitySection && (
                          <div className={`px-3 pb-3 space-y-2.5 ${fs.body} leading-relaxed`}>
                            <p>{s.aboutCommunityBody}</p>
                            <a
                              href="https://www.facebook.com/groups/librebar11"
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center px-3 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60`}
                            >
                              {s.aboutCommunityBtn}
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Collapsible Help & Tips Card */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10 text-slate-400' : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onConfigChange({ expandAboutHelpSection: !config.expandAboutHelpSection })}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                            isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          <span className={`${fs.section} font-semibold`}>{s.aboutHelpTitle}</span>
                          {config.expandAboutHelpSection ? (
                            <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </button>
                        {config.expandAboutHelpSection && (
                          <div className={`px-3 pb-3 space-y-1.5 ${fs.body} leading-relaxed`}>
                            <div className={`font-semibold mb-0.5 ${isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}`}>
                              {s.helpFeaturesTitle}
                            </div>
                            <ul className="space-y-1">
                              {s.helpFeaturesBody
                                .split('\n')
                                .map((line) => line.trim().replace(/^•\s*/, ''))
                                .filter(Boolean)
                                .map((item, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <span className="shrink-0">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Collapsible Contact & Feedback Card */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10 text-slate-400' : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onConfigChange({ expandAboutContactSection: !config.expandAboutContactSection })}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer ${
                            isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          <span className={`${fs.section} font-semibold`}>{s.aboutContactTitle}</span>
                          {config.expandAboutContactSection ? (
                            <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </button>
                        {config.expandAboutContactSection && (
                          <div className={`px-3 pb-3 space-y-2 ${fs.body} leading-relaxed`}>
                            <p>
                              {s.aboutContactBody1Pre}
                              <strong className={isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}>
                                {s.aboutContactEmail}
                              </strong>
                              {s.aboutContactBody1Post}
                            </p>
                            <p>{s.aboutContactBody2}</p>
                            <p>{s.aboutContactBody3}</p>
                            <div className="pt-1 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCopyText('email', 'librebar11@jirifrydrych.cz')}
                                className={`px-2.5 py-1.5 rounded-md border ${fs.body} font-semibold transition-colors cursor-pointer ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                                }`}
                              >
                                {copiedKey === 'email' ? s.supportCopied : s.aboutContactCopyBtn}
                              </button>
                              <a
                                href="mailto:librebar11@jirifrydrych.cz?subject=Podn%C4%9Bt%20k%20aplikaci%20LibreBar11"
                                onClick={() => {
                                  resumeTabOnNextOpenRef.current = true;
                                }}
                                className={`inline-flex items-center px-2.5 py-1.5 rounded-md border ${fs.body} font-semibold transition-colors cursor-pointer ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                                }`}
                              >
                                {s.aboutContactMailBtn}
                              </a>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Collapsible Links & Voluntary Support Card */}
                      <div
                        className={`rounded-lg border ${
                          isDarkTaskbar ? 'bg-[#1E232D] border-white/10' : 'bg-white border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onConfigChange({ expandAboutLinksSection: !config.expandAboutLinksSection })}
                          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <span className={`${fs.section} font-semibold`}>{s.aboutLinksTitle}</span>
                          {config.expandAboutLinksSection ? (
                            <ChevronUp className="w-4 h-4 opacity-70 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-70 shrink-0" />
                          )}
                        </button>
                        {config.expandAboutLinksSection && (
                          <div className={`px-3 pb-3 space-y-2.5 ${fs.body}`}>
                            <p className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                              {s.aboutLinksIntro}
                            </p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <a
                                href="https://github.com/frydrychjiri/LibreBar11"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  resumeTabOnNextOpenRef.current = true;
                                }}
                                className={`rounded-lg border p-2 text-center ${fs.control} font-semibold transition-colors ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                                }`}
                              >
                                {s.aboutWebBtn}
                              </a>
                              <a
                                href="https://github.com/frydrychjiri/LibreBar11/releases"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  resumeTabOnNextOpenRef.current = true;
                                }}
                                className={`rounded-lg border p-2 text-center ${fs.control} font-semibold transition-colors ${
                                  isDarkTaskbar
                                    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                                }`}
                              >
                                {s.aboutSupportBtn}
                              </a>
                            </div>
                            <div className={`${fs.body} leading-relaxed space-y-1.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                              <p>{s.aboutLinksSupportNote1}</p>
                              <p>{s.aboutLinksSupportNote2}</p>
                              <p className={`font-semibold ${isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}`}>
                                {s.aboutLinksThanks}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <button
                                type="button"
                                disabled={supportRevealed}
                                onClick={() => setSupportRevealed(true)}
                                className={`px-3 py-1.5 rounded-md border border-[#4782B5] bg-[#2D5F8B] text-white ${fs.control} font-semibold transition-colors ${
                                  supportRevealed ? 'opacity-45 cursor-not-allowed' : 'hover:bg-[#244E73] cursor-pointer'
                                }`}
                              >
                                {s.supportRevealBtn}
                              </button>
                              {supportRevealed && (
                                <>
                                  {(['czk', 'eur', 'revolut'] as const).map((methodKey) => {
                                    const active = supportMethod === methodKey;
                                    const label =
                                      methodKey === 'czk'
                                        ? s.supportCzkBtn
                                        : methodKey === 'eur'
                                          ? s.supportEurBtn
                                          : s.supportRevolutBtn;
                                    return (
                                      <button
                                        key={methodKey}
                                        type="button"
                                        onClick={() => {
                                          setSupportMethod(methodKey);
                                          setCopiedKey(null);
                                        }}
                                        className={`px-2.5 py-1.5 rounded-md border ${fs.control} font-semibold transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-[#2D5F8B] border-[#4782B5] text-white'
                                            : isDarkTaskbar
                                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                                        }`}
                                      >
                                        {label}
                                      </button>
                                    );
                                  })}
                                </>
                              )}
                            </div>

                            {supportRevealed && supportMethod && (
                              <div
                                className={`rounded-lg border p-2.5 space-y-2 ${fs.body} ${
                                  isDarkTaskbar
                                    ? 'bg-[#141820] border-white/10 text-slate-300'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                {supportMethod === 'czk' && (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <span className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>{s.supportAccountLabel}</span>
                                        <strong className={isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}>1504293032/3030</strong>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText('row1', '1504293032/3030')}
                                        className={`px-2 py-1 rounded border ${fs.body} font-semibold shrink-0 cursor-pointer ${
                                          isDarkTaskbar
                                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                        }`}
                                      >
                                        {copiedKey === 'row1' ? s.supportCopied : s.supportCopyBtn}
                                      </button>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <span className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>{s.supportIbanLabel}</span>
                                        <strong className={`font-mono ${isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}`}>CZ02 3030 0000 0015 0429 3032</strong>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText('row2', 'CZ0230300000001504293032')}
                                        className={`px-2 py-1 rounded border ${fs.body} font-semibold shrink-0 cursor-pointer ${
                                          isDarkTaskbar
                                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                        }`}
                                      >
                                        {copiedKey === 'row2' ? s.supportCopied : s.supportCopyBtn}
                                      </button>
                                    </div>
                                    <div className="inline-block bg-white p-1.5 rounded-lg">
                                      <img
                                        src="/assets/aistudio/CZK_3f3daf4f.jpeg"
                                        alt="CZK QR"
                                        className="w-40 h-auto object-contain"
                                      />
                                    </div>
                                  </>
                                )}

                                {supportMethod === 'eur' && (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <span className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>{s.supportAccountLabel}</span>
                                        <strong className={isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}>1504293104/3030</strong>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText('row1', '1504293104/3030')}
                                        className={`px-2 py-1 rounded border ${fs.body} font-semibold shrink-0 cursor-pointer ${
                                          isDarkTaskbar
                                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                        }`}
                                      >
                                        {copiedKey === 'row1' ? s.supportCopied : s.supportCopyBtn}
                                      </button>
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <span className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>{s.supportIbanLabel}</span>
                                        <strong className={`font-mono ${isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}`}>CZ95 3030 0000 0015 0429 3104</strong>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText('row2', 'CZ9530300000001504293104')}
                                        className={`px-2 py-1 rounded border ${fs.body} font-semibold shrink-0 cursor-pointer ${
                                          isDarkTaskbar
                                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                        }`}
                                      >
                                        {copiedKey === 'row2' ? s.supportCopied : s.supportCopyBtn}
                                      </button>
                                    </div>
                                    <p className={`${fs.body} leading-relaxed pt-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {s.supportEurNoQrNote}
                                    </p>
                                  </>
                                )}

                                {supportMethod === 'revolut' && (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
                                      <div>
                                        <span className={isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}>{s.supportRevolutUrlLabel}</span>
                                        <strong className={isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}>http://revolut.me/ji4v5ww</strong>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText('row1', 'http://revolut.me/ji4v5ww')}
                                        className={`px-2 py-1 rounded border ${fs.body} font-semibold shrink-0 cursor-pointer ${
                                          isDarkTaskbar
                                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                                            : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                                        }`}
                                      >
                                        {copiedKey === 'row1' ? s.supportCopied : s.supportCopyBtn}
                                      </button>
                                    </div>
                                    <div className="inline-block bg-white p-1.5 rounded-lg">
                                      <img
                                        src="/assets/aistudio/Revolut_a28d9b17.jpeg"
                                        alt="Revolut QR"
                                        className="w-40 h-auto object-contain"
                                      />
                                    </div>
                                    <p className={`${fs.body} leading-relaxed pt-0.5 ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-500'}`}>
                                      {s.supportRevolutPreferNote}
                                    </p>
                                  </>
                                )}
                              </div>
                            )}

                            {supportRevealed && (
                              <div
                                className={`rounded-md border p-2 ${fs.body} leading-relaxed ${
                                  isDarkTaskbar
                                    ? 'bg-[#141820] border-white/10 text-slate-400'
                                    : 'bg-slate-50 border-slate-200 text-slate-500'
                                }`}
                              >
                                {s.supportOperatorInfo}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className={`rounded-lg border p-3.5 text-[11px] leading-relaxed space-y-2 ${
                          isDarkTaskbar
                            ? 'bg-[#141820] border-white/10 text-slate-400'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className={`${fs.section} font-semibold ${isDarkTaskbar ? 'text-slate-100' : 'text-slate-900'}`}>
                          {s.legalTitle}
                        </div>
                        <p>
                          <strong className={isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}>
                            {s.legalMedicalLead}
                          </strong>
                          {s.legalMedicalBody}
                        </p>
                        <p>
                          <strong className={isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}>
                            {s.legalPrivacyLead}
                          </strong>
                          {s.legalPrivacyBody}
                        </p>
                        <p>
                          <strong className={isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}>
                            {s.legalTrademarksLead}
                          </strong>
                          {s.legalTrademarksBody}
                        </p>
                        <p>
                          <strong className={isDarkTaskbar ? 'text-slate-200' : 'text-slate-800'}>
                            {s.legalAiLead}
                          </strong>
                          {s.legalAiBody}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {exitConfirmOpen && (
                <div
                  onClick={() => setExitConfirmOpen(false)}
                  className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[340px] rounded-xl border p-4 shadow-2xl space-y-3 ${
                      isDarkTaskbar
                        ? 'bg-[#1E232D] border-white/15 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className={`${fs.section} font-bold`}>{s.exitConfirmTitle}</div>
                    <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                      {s.exitConfirmBody}
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setExitConfirmOpen(false)}
                        className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                          isDarkTaskbar
                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                            : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {s.exitConfirmNo}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExitConfirmOpen(false);
                          setFlyoutOpen(false);
                        }}
                        className={`px-3.5 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                      >
                        {s.exitConfirmYes}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {logoutConfirmOpen && (
                <div
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[360px] rounded-xl border p-4 shadow-2xl space-y-2.5 ${
                      isDarkTaskbar
                        ? 'bg-[#1E232D] border-white/15 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className={`${fs.section} font-bold`}>{s.logoutConfirmTitle}</div>
                    <div className={`${fs.body} font-semibold leading-relaxed`}>{s.logoutConfirmBody1}</div>
                    <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                      {s.logoutConfirmBody2}
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1.5">
                      <button
                        type="button"
                        onClick={() => setLogoutConfirmOpen(false)}
                        className={`px-3 py-1.5 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                          isDarkTaskbar
                            ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                            : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {s.logoutConfirmCancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLogoutConfirmOpen(false);
                          if (!wizardOpen && isSettingsDirty) {
                            try {
                              const prev = JSON.parse(savedSettingsSnapshot) as Partial<WindowsAppConfig>;
                              onConfigChange(prev);
                            } catch {
                              // Ignore malformed snapshot
                            }
                          }
                          setSimAccountConnected(false);
                          setSavedFeedback(false);
                          setConnectionFeedback(null);
                          onConfigChange({ expandConnectionSection: true });
                          setFlyoutTab('settings');
                          setWizardOpen(false);
                        }}
                        className={`px-3.5 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                      >
                        {s.logoutConfirmYes}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {clearDataConfirmOpen && (
                <div
                  onClick={() => {
                    setClearDataConfirmOpen(false);
                    setClearDataHintVisible(false);
                  }}
                  className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[390px] rounded-xl border p-4 shadow-2xl space-y-2.5 ${
                      isDarkTaskbar
                        ? 'bg-[#1E232D] border-white/15 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className={`${fs.section} font-bold`}>{s.clearDataConfirmTitle}</div>
                    <div className={`${fs.body} font-semibold leading-relaxed`}>{s.clearDataConfirmBody1}</div>
                    <div className={`${fs.body} leading-relaxed ${isDarkTaskbar ? 'text-slate-400' : 'text-slate-600'}`}>
                      {s.clearDataConfirmBody2}
                    </div>
                    {clearDataHintVisible && (
                      <div
                        className={`rounded-md border px-2.5 py-1.5 ${fs.caption} leading-relaxed ${
                          isDarkTaskbar
                            ? 'bg-[#2D5F8B]/20 border-[#4782B5]/40 text-sky-200'
                            : 'bg-sky-50 border-sky-200 text-sky-900'
                        }`}
                      >
                        {s.clearDataOpenFolderSimHint}
                      </div>
                    )}
                    <div className="space-y-2 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setClearDataConfirmOpen(false);
                          setClearDataHintVisible(false);
                          setSimAccountConnected(false);
                          setSavedFeedback(false);
                          setConnectionFeedback(null);
                          setWizardOpen(false);
                          setFlyoutOpen(false);
                        }}
                        className={`w-full py-2 px-3 rounded-md ${fs.control} font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] border border-[#EF4444]/80 cursor-pointer`}
                      >
                        {s.clearDataConfirmYes}
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setClearDataHintVisible(true)}
                          className={`py-1.5 px-2.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer truncate`}
                          title={s.clearDataOpenFolderBtn}
                        >
                          {s.clearDataOpenFolderBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClearDataConfirmOpen(false);
                            setClearDataHintVisible(false);
                          }}
                          className={`py-1.5 px-2.5 rounded-md ${fs.control} font-semibold border cursor-pointer ${
                            isDarkTaskbar
                              ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
                              : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {s.clearDataConfirmCancel}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {shareHelpOpen && (
                <div
                  onClick={() => setShareHelpOpen(false)}
                  className="absolute inset-0 z-30 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full max-w-[390px] rounded-xl border p-4 shadow-2xl space-y-2.5 ${
                      isDarkTaskbar
                        ? 'bg-[#1E232D] border-white/15 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className={`${fs.section} font-bold`}>{s.shareHelpTitle}</div>
                    <div className={`${fs.body} leading-relaxed whitespace-pre-line ${isDarkTaskbar ? 'text-slate-300' : 'text-slate-600'}`}>
                      {s.shareHelpBody}
                    </div>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setShareHelpOpen(false)}
                        className={`px-3.5 py-1.5 rounded-md ${fs.control} font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] border border-[#4782B5]/60 cursor-pointer`}
                      >
                        {s.shareHelpCloseBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Simulated Windows 11 Primary Taskbar (Obrazovka 1 · Shell_TrayWnd) */}
        <div
          className={`h-12 px-3 flex items-center justify-between border-t select-none ${
            isDarkTaskbar
              ? 'bg-[#1C1F26] border-white/10 text-slate-100'
              : 'bg-[#F3F5F8] border-slate-300 text-slate-900'
          }`}
        >
          {/* Left Zone: Native Widgets + Left-Aligned Floating Overlay */}
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`flex items-center gap-2 px-2.5 py-1 rounded-md text-xs ${
                isDarkTaskbar ? 'bg-white/5 text-slate-200' : 'bg-black/5 text-slate-800'
              }`}
              title="Nativní tlačítko Widgety Windows 11 (Počasí)"
            >
              <span className="font-mono text-[11px]">9°C</span>
              <span className="hidden sm:inline text-[11px] opacity-80">Oblačno</span>
            </div>

            {config.placementMode !== 'tray_only' &&
              config.widgetTaskbarSide === 'left' &&
              (config.taskbarMonitorTarget === 'display:1' ||
                (simMonitorCount === 1 && config.taskbarMonitorTarget === 'display:2')) &&
              renderTaskbarWidget('left')}
          </div>

          {/* Center Zone: Start, Search */}
          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 rounded-md flex items-center justify-center bg-sky-500/15 text-sky-400">
              <div className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
                <span className="bg-sky-400 rounded-[1px]" />
                <span className="bg-sky-400 rounded-[1px]" />
                <span className="bg-sky-400 rounded-[1px]" />
                <span className="bg-sky-400 rounded-[1px]" />
              </div>
            </div>
            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs border ${
                isDarkTaskbar
                  ? 'bg-white/5 border-white/10 text-slate-300'
                  : 'bg-white border-slate-300 text-slate-600'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Hledat</span>
            </div>
            {simMonitorCount === 2 && (
              <span className="text-[10px] font-mono opacity-55 pl-1">{s.monitorModelWithNumberFmt(truncateDisplayLabel(s.monitorInternalDefaultName), 1)}</span>
            )}
          </div>

          {/* Right Zone: Right-Aligned Floating Overlay + System Tray & Clock */}
          <div className="flex items-center gap-2.5">
            {config.placementMode !== 'tray_only' &&
              config.widgetTaskbarSide === 'right' &&
              (config.taskbarMonitorTarget === 'display:1' ||
                (simMonitorCount === 1 && config.taskbarMonitorTarget === 'display:2')) &&
              renderTaskbarWidget('right')}
            <span title="Zobrazit skryté ikony (TrayNotifyWnd)" className="inline-flex items-center">
              <ChevronUp className="w-3.5 h-3.5 opacity-65 shrink-0" aria-hidden="true" />
            </span>
            {config.placementMode !== 'taskbar_left' && (
              <button
                type="button"
                onClick={handlePrimaryOverlayClick}
                className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center"
                title={
                  wizardOpen
                    ? s.wizActiveTooltip
                    : hasNoReading
                      ? `Ikona v oznamovací oblasti (System Tray): -- (${s.liveNoDataLabel})`
                      : `Ikona v oznamovací oblasti (System Tray): ${valStr} ${unitStr} ${trend.trayArrow} (${age.long})`
                }
              >
                <canvas
                  ref={dpiScale === '150' ? canvas24Ref : canvas16Ref}
                  width={dpiScale === '150' ? 24 : 16}
                  height={dpiScale === '150' ? 24 : 16}
                  style={{
                    width: dpiScale === '150' ? 20 : 16,
                    height: dpiScale === '150' ? 20 : 16,
                    imageRendering: 'pixelated',
                  }}
                />
              </button>
            )}
            <Wifi className="w-3.5 h-3.5 opacity-80" />
            <Volume2 className="w-3.5 h-3.5 opacity-80" />
            <div className="text-right leading-tight font-mono tabular-nums text-[11px] pl-1">
              <div>12:36</div>
              <div className="opacity-70 text-[10px]">23.11.2026</div>
            </div>
            <Bell className="w-3.5 h-3.5 opacity-70" />
          </div>
        </div>

        {/* Simulated Windows 11 Secondary Monitor Taskbar (Obrazovka 2 · Shell_SecondaryTrayWnd) */}
        {simMonitorCount === 2 && (
          <div
            className={`h-12 px-3 flex items-center justify-between border-t select-none ${
              isDarkTaskbar
                ? 'bg-[#171A21] border-white/10 text-slate-100'
                : 'bg-[#E9EDF3] border-slate-300 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isDarkTaskbar ? 'border-white/10 bg-white/5 text-slate-400' : 'border-slate-300 bg-white/70 text-slate-600'
                }`}
                title="Shell_SecondaryTrayWnd"
              >
                {s.monitorModelWithNumberFmt(truncateDisplayLabel('LG UltraWide'), 2)}
              </span>
              {config.placementMode !== 'tray_only' &&
                config.widgetTaskbarSide === 'left' &&
                config.taskbarMonitorTarget === 'display:2' &&
                renderTaskbarWidget('left')}
            </div>

            <div className="hidden md:flex items-center gap-2">
              <div className="w-8 h-8 rounded-md flex items-center justify-center bg-sky-500/15 text-sky-400">
                <div className="grid grid-cols-2 gap-0.5 w-3.5 h-3.5">
                  <span className="bg-sky-400 rounded-[1px]" />
                  <span className="bg-sky-400 rounded-[1px]" />
                  <span className="bg-sky-400 rounded-[1px]" />
                  <span className="bg-sky-400 rounded-[1px]" />
                </div>
              </div>
              <div
                className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs border ${
                  isDarkTaskbar
                    ? 'bg-white/5 border-white/10 text-slate-300'
                    : 'bg-white border-slate-300 text-slate-600'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Hledat</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {config.placementMode !== 'tray_only' &&
                config.widgetTaskbarSide === 'right' &&
                config.taskbarMonitorTarget === 'display:2' &&
                renderTaskbarWidget('right')}
              <div
                className="text-right leading-tight font-mono tabular-nums text-[11px] pl-1"
                title="ClockButton (Shell_SecondaryTrayWnd)"
              >
                <div>12:36</div>
                <div className="opacity-70 text-[10px]">23.11.2026</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Real-Pixel Readability Inspector & Display Toggles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Skutečná velikost ikony u hodin (System Tray)
            </h3>
            <span className="text-xs font-mono text-slate-500">16×16 px · 24×24 px</span>
          </div>
          <div className="flex items-center gap-6 py-2">
            <div className="flex flex-col items-center gap-2">
              <div
                className={`w-14 h-14 rounded-lg border flex items-center justify-center ${
                  isDarkTaskbar ? 'bg-[#1C1F26] border-slate-700' : 'bg-[#F3F5F8] border-slate-300'
                }`}
              >
                <canvas
                  width={16}
                  height={16}
                  ref={(el) => {
                    if (el && canvas16Ref.current) {
                      const c = el.getContext('2d');
                      c?.clearRect(0, 0, 16, 16);
                      c?.drawImage(canvas16Ref.current, 0, 0);
                    }
                  }}
                  style={{ width: 16, height: 16 }}
                />
              </div>
              <span className="text-xs text-slate-500 font-mono">1:1 (16 px)</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div
                className={`w-28 h-28 rounded-lg border flex items-center justify-center ${
                  isDarkTaskbar ? 'bg-[#1C1F26] border-slate-700' : 'bg-[#F3F5F8] border-slate-300'
                }`}
              >
                <canvas
                  ref={canvasZoomRef}
                  width={96}
                  height={96}
                  style={{ width: 96, height: 96, imageRendering: 'pixelated' }}
                />
              </div>
              <span className="text-xs text-slate-500 font-mono">6× zvětšení pixelů</span>
            </div>

            <div className="flex-1 text-xs text-slate-600 space-y-2 leading-relaxed">
              <p>
                Při blikání alarmu kliknutí na widget ani ikonu neotevře hned dashboard, ale nabídne menu pro odložení
                alarmu do dalšího překročení prahu alarmu nebo na zvolený počet minut ({config.snoozeMinutes} min).
              </p>
              <p>
                {config.enableStaleGrayout
                  ? `Pokud jsou hodnoty starší než ${config.staleMinutes} minut, widget i Tray ikona automaticky zešednou do dobře čitelného odstínu.`
                  : 'Automatické zešednutí starých hodnot je aktuálně vypnuto (lze zapnout níže nebo v Nastavení).'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Ochrana proti probliknutí a úspora paměti
              </h3>
              <span className="text-xs font-mono text-slate-500">SetWinEventHook</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Pomocí Win32 <span className="font-mono">SetWinEventHook</span> aplikace drží widget nad{' '}
              <span className="font-mono">Shell_TrayWnd</span> bez probliknutí a v minutovém režimu zobrazení stáří
              překresluje ikonu i widget jen při skutečné změně obsahu.
            </p>
          </div>
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showUnitInTaskbar}
                onChange={(e) => onConfigChange({ showUnitInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat jednotku ({unitStr}) přímo na liště</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showDeltaInTaskbar}
                onChange={(e) => onConfigChange({ showDeltaInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat deltu (změnu glykémie)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showAgeInTaskbar}
                onChange={(e) => onConfigChange({ showAgeInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat stáří hodnoty na liště ({age.compact})</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableStaleGrayout}
                onChange={(e) => onConfigChange({ enableStaleGrayout: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zešednout text při staré hodnotě (≥ {config.staleMinutes} min)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showPatientNameInHeader}
                onChange={(e) => onConfigChange({ showPatientNameInHeader: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat jméno v horním panelu</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.blinkOnAlarm}
                onChange={(e) => onConfigChange({ blinkOnAlarm: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Používat alarmy</span>
            </label>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium pt-1">
              <Monitor className="w-3.5 h-3.5" />
              <span>Přepněte na záložku "Přehled a data" a zvolte scénář "Vysoká" pro vyzkoušení menu alarmu</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
