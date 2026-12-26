import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, ArrowRight } from 'lucide-react';
import type {
  AlarmDirection,
  GlucosePoint,
  LibreSession,
  PredictiveDirection,
  SensorMeta,
  SimulationPreset,
  TrendCode,
  WindowsAppConfig,
} from './types/glucose';
import {
  clampPollMinutes,
  clampPredictiveLeadMinutes,
  clampStaleMinutes,
  clampThresholdHighMgDl,
  clampThresholdLowMgDl,
  classifyGlycemia,
  computeEffectiveTrendCode,
  computeGlucosePrediction,
  computeLatestDeltaMgDl,
  computeTimeInRange,
  filterPointsByHours,
  formatDeltaValue,
  formatGlucoseValue,
  formatReadingAge,
  generateSimulatedSeries,
  getAlarmDirection,
  getTrendInfo,
  isSensorExpired,
  parseLluTimestamp,
  unitLabel,
} from './utils/glucoseHelpers';
import { formatSensorStatus, getAppStrings } from './utils/appTranslations';
import { GlucoseChart } from './components/GlucoseChart';
import { Win11TaskbarSimulator } from './components/Win11TaskbarSimulator';
import { FeasibilityView } from './components/FeasibilityView';
import { ProjectExportView } from './components/ProjectExportView';
import { ConnectModal } from './components/ConnectModal';

type ActiveTab = 'overview' | 'simulator' | 'feasibility' | 'export';

interface LluApiMeasurement {
  Timestamp?: string;
  FactoryTimestamp?: string;
  ValueInMgPerDl?: number;
  TrendArrow?: number;
}

interface LluApiPayload {
  session?: {
    baseUrl: string;
    token: string;
    userId: string;
    expires: number;
    userName: string;
  };
  connections: Array<{ patientId: string; name: string }>;
  patientId: string;
  patientName: string;
  sensor?: { sn?: string; a?: number } | null;
  targetLowMgDl?: number;
  targetHighMgDl?: number;
  current?: LluApiMeasurement;
  history?: LluApiMeasurement[];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [preset, setPreset] = useState<SimulationPreset>('stable');
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  const [config, setConfig] = useState<WindowsAppConfig>({
    unit: 'mmol',
    placementMode: 'both',
    widgetTaskbarSide: 'left',
    taskbarMonitorTarget: 'display:1',
    trayStyle: 'solid_card',
    widgetSize: 'standard',
    widgetBorderWidth: 'thin',
    targetLowMgDl: 70,
    targetHighMgDl: 180,
    lowThresholdMgDl: 70,
    highThresholdMgDl: 180,
    pollIntervalSec: 60,
    snoozeMinutes: 15,
    enableStaleGrayout: true,
    staleMinutes: 10,
    sensorDurationDays: 15,
    chartHours: 12,
    ageDisplayMode: 'minutes',
    region: 'auto',
    taskbarTheme: 'dark',
    language: 'auto',
    fontSize: 'minimalist',
    leftOffsetPx: 64,
    rightOffsetPx: 8,
    showUnitInTaskbar: true,
    showDeltaInTaskbar: false,
    showAgeInTaskbar: true,
    showPatientNameInHeader: true,
    blinkOnAlarm: true,
    alarmVisualMode: 'blink',
    enablePredictiveAlarms: true,
    predictiveThresholdSource: 'alarm_thresholds',
    predictiveLeadMinutes: 20,
    showOverFullscreenOnAlarm: false,
    keepBorderOnTimedSnooze: false,
    startWithWindows: true,
    includeBetaUpdates: false,
    showWhatsNewAfterUpdate: true,
    closeWindowOnlyWithX: false,
    enableSeasonalThemes: true,
    trendArrowMode: 'official',
    expandConnectionSection: false,
    expandWidgetSection: true,
    expandTargetChartSection: true,
    expandAlarmsSection: true,
    expandPredictiveAlarmsSection: true,
    expandGeneralSection: true,
    expandAboutCommunitySection: true,
    expandAboutHelpSection: true,
    expandAboutContactSection: true,
    expandAboutLinksSection: true,
  });

  const initialSim = useMemo(() => generateSimulatedSeries('stable', 24), []);
  const [points, setPoints] = useState<GlucosePoint[]>(initialSim.points);
  const [trendCode, setTrendCode] = useState<TrendCode>(initialSim.currentTrend);
  const [sensorMeta, setSensorMeta] = useState<SensorMeta>(() => ({
    serial: '3MH00-SIM2P',
    daysActive: 8,
    daysTotal: 15,
    activationTimeMs: Date.now() - 7 * 86_400_000,
    lastUpdatedAt: Date.now(),
    sourceLabel: 'Simulace senzoru Libre 2+',
  }));

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [lowAlarmSnoozedUntilNextCross, setLowAlarmSnoozedUntilNextCross] = useState(false);
  const [highAlarmSnoozedUntilNextCross, setHighAlarmSnoozedUntilNextCross] = useState(false);
  const [snoozeUntilMs, setSnoozeUntilMs] = useState<number | null>(null);
  const [predictiveCooldownUntilMs, setPredictiveCooldownUntilMs] = useState<number | null>(null);

  const [liveSession, setLiveSession] = useState<LibreSession | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const refreshInFlightRef = useRef(false);
  const connectInFlightRef = useRef(false);
  const authOrLockoutBlockedRef = useRef(false);

  const updateConfig = useCallback((patch: Partial<WindowsAppConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      next.targetLowMgDl = clampThresholdLowMgDl(next.targetLowMgDl);
      next.targetHighMgDl = clampThresholdHighMgDl(next.targetHighMgDl, next.targetLowMgDl);
      next.lowThresholdMgDl = clampThresholdLowMgDl(next.lowThresholdMgDl);
      next.highThresholdMgDl = clampThresholdHighMgDl(next.highThresholdMgDl, next.lowThresholdMgDl);
      const pollMin = clampPollMinutes(next.pollIntervalSec / 60);
      next.pollIntervalSec = pollMin * 60;
      next.sensorDurationDays = next.sensorDurationDays === 14 ? 14 : 15;
      next.chartHours = Math.max(1, Math.min(24, Math.round(next.chartHours)));
      next.staleMinutes = clampStaleMinutes(next.staleMinutes, pollMin);
      next.snoozeMinutes = Math.max(1, Math.min(240, Math.round(next.snoozeMinutes)));
      next.enablePredictiveAlarms = next.enablePredictiveAlarms !== false;
      next.predictiveThresholdSource =
        next.predictiveThresholdSource === 'target_range' ? 'target_range' : 'alarm_thresholds';
      next.predictiveLeadMinutes = clampPredictiveLeadMinutes(next.predictiveLeadMinutes);
      next.leftOffsetPx = Math.max(0, Math.min(7680, Math.round(next.leftOffsetPx)));
      next.rightOffsetPx = Math.max(0, Math.min(7680, Math.round(next.rightOffsetPx)));
      const rawTarget = (next.taskbarMonitorTarget ?? 'display:1').trim().toLowerCase();
      if (/^display:[1-9]\d*$/.test(rawTarget)) {
        next.taskbarMonitorTarget = rawTarget;
      } else {
        next.taskbarMonitorTarget = 'display:1';
      }
      return next;
    });
  }, []);

  // 1s clock tick for live reading age ("před X s / min")
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Apply simulation preset when not connected to live LibreLinkUp
  const handleSelectPreset = useCallback(
    (nextPreset: SimulationPreset) => {
      setPreset(nextPreset);
      if (!liveSession) {
        const sim = generateSimulatedSeries(nextPreset, 24);
        setPoints(sim.points);
        setTrendCode(sim.currentTrend);
        setSensorMeta((prev) => ({
          ...prev,
          lastUpdatedAt: Date.now(),
          sourceLabel: 'Simulace senzoru Libre 2+',
        }));
      }
    },
    [liveSession],
  );

  // Subtle live tick in simulation mode every 8s
  useEffect(() => {
    if (liveSession) return;
    const timer = window.setInterval(() => {
      setPoints((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        const drift =
          preset === 'rising'
            ? 2
            : preset === 'dropping'
              ? -2
              : Math.round((Math.random() - 0.48) * 3);
        const nextMg = Math.max(48, Math.min(295, last.mgdl + drift));
        return [...prev.slice(1), { timestamp: Date.now(), mgdl: nextMg }];
      });
      setSensorMeta((prev) => ({ ...prev, lastUpdatedAt: Date.now() }));
    }, 8000);
    return () => window.clearInterval(timer);
  }, [liveSession, preset]);

  const applyLluPayload = useCallback((data: LluApiPayload, existingSession?: LibreSession) => {
    const historyPoints: GlucosePoint[] = [];
    for (const h of data.history || []) {
      if (typeof h.ValueInMgPerDl !== 'number') continue;
      const ts = h.FactoryTimestamp
        ? parseLluTimestamp(h.FactoryTimestamp, true)
        : parseLluTimestamp(h.Timestamp, false);
      if (ts === null) continue;
      historyPoints.push({
        timestamp: ts,
        mgdl: Number(h.ValueInMgPerDl),
      });
    }

    const currentMg = data.current?.ValueInMgPerDl;
    const rawCurrentTs = data.current?.FactoryTimestamp
      ? parseLluTimestamp(data.current.FactoryTimestamp, true)
      : parseLluTimestamp(data.current?.Timestamp, false);
    const hasValidCurrent = typeof currentMg === 'number' && rawCurrentTs !== null;
    const currentTs = rawCurrentTs;

    if (typeof currentMg === 'number' && rawCurrentTs === null) {
      setLiveError(getAppStrings(config.language).errInvalidTimestamp);
      return;
    }

    if (hasValidCurrent && currentTs !== null) {
      const lastHist = historyPoints[historyPoints.length - 1];
      if (!lastHist || Math.abs(currentTs - lastHist.timestamp) > 60_000) {
        historyPoints.push({
          timestamp: currentTs,
          mgdl: currentMg,
          trend: (data.current?.TrendArrow as TrendCode) || 3,
        });
      }
    }

    const switchedPatient = Boolean(existingSession?.patientId && existingSession.patientId !== data.patientId);
    const shouldReplaceHistory = !existingSession || switchedPatient;

    if (shouldReplaceHistory) {
      setLiveError(null);
      setLowAlarmSnoozedUntilNextCross(false);
      setHighAlarmSnoozedUntilNextCross(false);
      setSnoozeUntilMs(null);
      setPredictiveCooldownUntilMs(null);
    }

    if (historyPoints.length > 0) {
      const cutoff24h = Date.now() - 24 * 3600_000;
      const dedupeFresh = () => {
        const freshMap = new Map<number, GlucosePoint>();
        for (const p of historyPoints) {
          if (p.timestamp >= cutoff24h) {
            freshMap.set(Math.round(p.timestamp / 60_000), p);
          }
        }
        return Array.from(freshMap.values()).sort((a, b) => a.timestamp - b.timestamp);
      };

      if (shouldReplaceHistory) {
        setPoints(dedupeFresh());
      } else {
        setPoints((prev) => {
          const merged = new Map<number, GlucosePoint>();
          for (const p of prev) {
            if (p.timestamp >= cutoff24h) {
              merged.set(Math.round(p.timestamp / 60_000), p);
            }
          }
          for (const p of historyPoints) {
            if (p.timestamp >= cutoff24h) {
              merged.set(Math.round(p.timestamp / 60_000), p);
            }
          }
          return Array.from(merged.values()).sort((a, b) => a.timestamp - b.timestamp);
        });
      }
    } else if (shouldReplaceHistory) {
      setPoints([]);
      setLiveError(
        'Účet je připojen, ale senzor zatím nemá žádné aktivní měření (pravděpodobně probíhá 60min zahřívání nového senzoru).',
      );
    } else {
      setPoints([]);
      setLiveError(
        'Účet je připojen, ale senzor zatím nemá žádné aktivní měření (pravděpodobně probíhá 60min zahřívání nového senzoru).',
      );
    }

    const nextTrend = hasValidCurrent && data.current?.TrendArrow ? (data.current.TrendArrow as TrendCode) : 3;
    setTrendCode(nextTrend);

    const activationTimeMs = data.sensor?.a ? data.sensor.a * 1000 : undefined;
    let daysActive = 1;
    if (activationTimeMs) {
      const diffDays = Math.floor((Date.now() - activationTimeMs) / 86400_000);
      daysActive = Math.max(1, Math.min(config.sensorDurationDays, diffDays + 1));
    }

    setSensorMeta({
      serial: data.sensor?.sn || (shouldReplaceHistory ? '' : 'LIBRE2-LLU'),
      daysActive,
      daysTotal: config.sensorDurationDays,
      activationTimeMs,
      lastUpdatedAt: currentTs ?? 0,
      sourceLabel: `LibreLinkUp · ${data.patientName}`,
    });

    if (data.session) {
      setLiveSession({
        ...data.session,
        patientId: data.patientId,
        patientName: data.patientName,
        connections: data.connections,
      });
    } else if (existingSession) {
      setLiveSession({
        ...existingSession,
        patientId: data.patientId,
        patientName: data.patientName,
        connections: data.connections,
      });
    }
  }, [config.sensorDurationDays, config.language]);

  const handleConnectLlu = useCallback(
    async (email: string, password: string, region: string) => {
      if (connectInFlightRef.current) return;
      connectInFlightRef.current = true;
      setLiveError(null);
      authOrLockoutBlockedRef.current = false;
      try {
        const response = await fetch('/api/llu/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, region }),
        });
        const data = (await response.json()) as LluApiPayload & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || 'Přihlášení do LibreLinkUp selhalo.');
        }
        updateConfig({ region });
        applyLluPayload(data);
      } finally {
        connectInFlightRef.current = false;
      }
    },
    [applyLluPayload, updateConfig],
  );

  const handleRefreshLlu = useCallback(
    async (overridePatientId?: string, isUserInitiated = false) => {
      if (!liveSession || refreshInFlightRef.current) return;
      if (!isUserInitiated && authOrLockoutBlockedRef.current) return;
      if (isUserInitiated) {
        authOrLockoutBlockedRef.current = false;
      }
      refreshInFlightRef.current = true;
      setIsRefreshing(true);
      setLiveError(null);
      try {
        const response = await fetch('/api/llu/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            baseUrl: liveSession.baseUrl,
            token: liveSession.token,
            userId: liveSession.userId,
            patientId: overridePatientId || liveSession.patientId,
          }),
        });
        const data = (await response.json()) as LluApiPayload & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || 'Obnovení dat selhalo.');
        }
        applyLluPayload(data, liveSession);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Nepodařilo se obnovit data.';
        if (/429|uzamčen|Neplatný e-mail|MFA|potvrzení podmínek/i.test(msg)) {
          authOrLockoutBlockedRef.current = true;
        }
        setLiveError(msg);
      } finally {
        refreshInFlightRef.current = false;
        setIsRefreshing(false);
      }
    },
    [applyLluPayload, liveSession],
  );

  const handleResetAlarmSnoozeOnStale = useCallback(() => {
    setLowAlarmSnoozedUntilNextCross(false);
    setHighAlarmSnoozedUntilNextCross(false);
    setSnoozeUntilMs(null);
    setPredictiveCooldownUntilMs(null);
  }, []);

  const handleDisconnectLlu = useCallback(() => {
    authOrLockoutBlockedRef.current = false;
    setLiveSession(null);
    setLiveError(null);
    handleResetAlarmSnoozeOnStale();
    const sim = generateSimulatedSeries(preset, 24);
    setPoints(sim.points);
    setTrendCode(sim.currentTrend);
    setSensorMeta({
      serial: '3MH00-SIM2P',
      daysActive: 8,
      daysTotal: config.sensorDurationDays,
      activationTimeMs: Date.now() - 7 * 86_400_000,
      lastUpdatedAt: Date.now(),
      sourceLabel: 'Simulace senzoru Libre 2+',
    });
  }, [preset, config.sensorDurationDays, handleResetAlarmSnoozeOnStale]);

  useEffect(() => {
    if (!liveSession) return;
    const timer = window.setInterval(() => {
      if (authOrLockoutBlockedRef.current || refreshInFlightRef.current) return;
      void handleRefreshLlu(undefined, false);
    }, Math.max(60, Math.min(300, config.pollIntervalSec)) * 1000);
    return () => window.clearInterval(timer);
  }, [liveSession, handleRefreshLlu, config.pollIntervalSec]);

  const currentPoint = points[points.length - 1];
  const hasNoReading = Boolean(liveSession && !currentPoint);
  const currentMgDl = currentPoint ? currentPoint.mgdl : 0;
  const deltaInfo = hasNoReading
    ? { deltaMgDl: 0, hasDelta: false }
    : computeLatestDeltaMgDl(
        currentMgDl,
        currentPoint ? currentPoint.timestamp : sensorMeta.lastUpdatedAt,
        points,
      );
  const deltaMgDl = deltaInfo.deltaMgDl;

  const rawActiveAlarm: AlarmDirection = hasNoReading
    ? 'none'
    : getAlarmDirection(
        currentMgDl,
        config.lowThresholdMgDl,
        config.highThresholdMgDl,
      );
  const activeAlarm: AlarmDirection = !hasNoReading && config.blinkOnAlarm ? rawActiveAlarm : 'none';
  const isLowAlarm = (dir: AlarmDirection) => dir === 'low' || dir === 'critical_low';

  const glycemia = classifyGlycemia(currentMgDl, config.targetLowMgDl, config.targetHighMgDl);
  const age = formatReadingAge(sensorMeta.lastUpdatedAt, nowMs, config.ageDisplayMode);
  const isStale = hasNoReading || age.minutes >= config.staleMinutes;
  const sensorExpired = isSensorExpired(sensorMeta.activationTimeMs, config.sensorDurationDays, nowMs);
  const suppressVisualAlarm = hasNoReading || (isStale && (config.enableStaleGrayout || sensorExpired));
  const effectiveKpiAccentHex = suppressVisualAlarm
    ? '#64748B'
    : activeAlarm !== 'none'
      ? isLowAlarm(activeAlarm)
        ? '#E11D48'
        : '#D97706'
      : glycemia.accentHex;
  const effectiveKpiTextClass = suppressVisualAlarm
    ? 'text-slate-500'
    : activeAlarm !== 'none'
      ? isLowAlarm(activeAlarm)
        ? 'text-rose-600'
        : 'text-amber-600'
      : glycemia.textClass;

  // Stale-data / expired-sensor safety reset: clear all snooze states so fresh data alerts immediately if still out of range
  useEffect(() => {
    if (suppressVisualAlarm) {
      if (lowAlarmSnoozedUntilNextCross) setLowAlarmSnoozedUntilNextCross(false);
      if (highAlarmSnoozedUntilNextCross) setHighAlarmSnoozedUntilNextCross(false);
      if (snoozeUntilMs !== null) setSnoozeUntilMs(null);
    }
  }, [suppressVisualAlarm, lowAlarmSnoozedUntilNextCross, highAlarmSnoozedUntilNextCross, snoozeUntilMs]);

  // Reset per-side snooze only when fresh reading leaves that threshold side
  useEffect(() => {
    if (suppressVisualAlarm) return;
    if (!isLowAlarm(activeAlarm) && lowAlarmSnoozedUntilNextCross) {
      setLowAlarmSnoozedUntilNextCross(false);
    }
    if (activeAlarm !== 'high' && highAlarmSnoozedUntilNextCross) {
      setHighAlarmSnoozedUntilNextCross(false);
    }
    if (activeAlarm === 'none' && snoozeUntilMs !== null) {
      setSnoozeUntilMs(null);
    }
  }, [
    suppressVisualAlarm,
    activeAlarm,
    lowAlarmSnoozedUntilNextCross,
    highAlarmSnoozedUntilNextCross,
    snoozeUntilMs,
  ]);

  // Resume alarm automatically when timed snooze expires while still out of range
  useEffect(() => {
    if (snoozeUntilMs !== null && nowMs >= snoozeUntilMs) {
      setSnoozeUntilMs(null);
    }
  }, [snoozeUntilMs, nowMs]);

  const isAlarmAcknowledged =
    (isLowAlarm(activeAlarm) && lowAlarmSnoozedUntilNextCross) ||
    (activeAlarm === 'high' && highAlarmSnoozedUntilNextCross);
  const isAlarmSnoozed = activeAlarm !== 'none' && !isAlarmAcknowledged && snoozeUntilMs !== null && nowMs < snoozeUntilMs;

  const handleAcknowledgeAlarm = useCallback(() => {
    if (isLowAlarm(activeAlarm)) {
      setLowAlarmSnoozedUntilNextCross(true);
      setSnoozeUntilMs(null);
    } else if (activeAlarm === 'high') {
      setHighAlarmSnoozedUntilNextCross(true);
      setSnoozeUntilMs(null);
    }
  }, [activeAlarm]);

  const handleSnoozeForMinutes = useCallback(() => {
    if (activeAlarm !== 'none') {
      if (isLowAlarm(activeAlarm)) {
        setLowAlarmSnoozedUntilNextCross(false);
      } else if (activeAlarm === 'high') {
        setHighAlarmSnoozedUntilNextCross(false);
      }
      setSnoozeUntilMs(Date.now() + Math.max(1, config.snoozeMinutes) * 60_000);
    }
  }, [activeAlarm, config.snoozeMinutes]);
  const effectiveTrendCode = computeEffectiveTrendCode({
    officialTrend: trendCode,
    currentMgDl,
    currentTimestampMs: currentPoint ? currentPoint.timestamp : sensorMeta.lastUpdatedAt,
    history: points,
    staleMinutes: config.staleMinutes,
    ageMinutes: age.minutes,
    mode: config.trendArrowMode,
    sensorExpired,
  });
  const trend = getTrendInfo(effectiveTrendCode, config.trendArrowMode === 'extended');

  const prediction = useMemo(
    () =>
      computeGlucosePrediction({
        currentMgDl,
        currentTimestampMs: currentPoint ? currentPoint.timestamp : sensorMeta.lastUpdatedAt,
        history: points,
        leadMinutes: config.predictiveLeadMinutes,
        thresholdSource: config.predictiveThresholdSource,
        lowThresholdMgDl: config.lowThresholdMgDl,
        highThresholdMgDl: config.highThresholdMgDl,
        targetLowMgDl: config.targetLowMgDl,
        targetHighMgDl: config.targetHighMgDl,
        enablePredictiveAlarms: config.enablePredictiveAlarms,
        isSuppressed: suppressVisualAlarm,
        hasActiveStandardAlarm: activeAlarm !== 'none',
        trendCode: effectiveTrendCode,
      }),
    [
      currentMgDl,
      currentPoint,
      sensorMeta.lastUpdatedAt,
      points,
      config.predictiveLeadMinutes,
      config.predictiveThresholdSource,
      config.lowThresholdMgDl,
      config.highThresholdMgDl,
      config.targetLowMgDl,
      config.targetHighMgDl,
      config.enablePredictiveAlarms,
      suppressVisualAlarm,
      activeAlarm,
      effectiveTrendCode,
    ],
  );

  // Clear predictive 30-min cooldown on stale/expired, standard threshold alarm, disabled predictive alarms, or expiration
  useEffect(() => {
    if (predictiveCooldownUntilMs === null) return;
    if (suppressVisualAlarm || activeAlarm !== 'none' || !config.enablePredictiveAlarms || nowMs >= predictiveCooldownUntilMs) {
      setPredictiveCooldownUntilMs(null);
    }
  }, [
    predictiveCooldownUntilMs,
    suppressVisualAlarm,
    activeAlarm,
    config.enablePredictiveAlarms,
    nowMs,
  ]);

  const isPredictiveSnoozed = predictiveCooldownUntilMs !== null && nowMs < predictiveCooldownUntilMs;

  const activePredictiveDirection: PredictiveDirection =
    !suppressVisualAlarm &&
    activeAlarm === 'none' &&
    config.enablePredictiveAlarms &&
    !isPredictiveSnoozed &&
    prediction.direction !== 'none'
      ? prediction.direction
      : 'none';

  const handleSnoozePredictive = useCallback(() => {
    if (suppressVisualAlarm || activeAlarm !== 'none' || activePredictiveDirection === 'none') return;
    setPredictiveCooldownUntilMs(Date.now() + 30 * 60_000);
  }, [suppressVisualAlarm, activeAlarm, activePredictiveDirection]);

  const s = useMemo(() => getAppStrings(config.language), [config.language]);

  const nowMinuteMs = Math.floor(nowMs / 60_000) * 60_000;

  const visiblePoints = useMemo(
    () => filterPointsByHours(points, config.chartHours, nowMinuteMs),
    [points, config.chartHours, nowMinuteMs],
  );

  const tir = useMemo(() => {
    const latestVisibleTs =
      visiblePoints.length > 0 ? visiblePoints[visiblePoints.length - 1].timestamp : nowMinuteMs;
    const windowEnd = Math.max(nowMinuteMs, latestVisibleTs);
    const clampedHours = Math.max(1, Math.min(24, Math.round(config.chartHours)));
    const windowStart = windowEnd - clampedHours * 3600_000;
    const lastMeasuredTs = currentPoint
      ? currentPoint.timestamp
      : points.length > 0
        ? points[points.length - 1].timestamp
        : nowMinuteMs;
    return computeTimeInRange(
      points,
      config.targetLowMgDl,
      config.targetHighMgDl,
      windowStart,
      lastMeasuredTs,
    );
  }, [points, visiblePoints, currentPoint, config.chartHours, config.targetLowMgDl, config.targetHighMgDl, nowMinuteMs]);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'overview', label: 'Přehled a data' },
    { id: 'simulator', label: 'Simulátor lišty' },
    { id: 'feasibility', label: 'Proveditelnost' },
    { id: 'export', label: 'Export .EXE' },
  ];

  const readingDate = new Date(sensorMeta.lastUpdatedAt);
  const todayDate = new Date(nowMs);
  const isReadingToday =
    readingDate.getFullYear() === todayDate.getFullYear() &&
    readingDate.getMonth() === todayDate.getMonth() &&
    readingDate.getDate() === todayDate.getDate();
  const lastTimeFormatted = hasNoReading || sensorMeta.lastUpdatedAt <= 0
    ? '--'
    : isReadingToday
      ? readingDate.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
      : `${String(readingDate.getDate()).padStart(2, '0')}.${String(readingDate.getMonth() + 1).padStart(2, '0')}.${readingDate.getFullYear()} ${readingDate.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/assets/aistudio/LibreBar11_f499fedd.png"
              alt="LibreBar11"
              className="w-7 h-7 rounded-md shrink-0"
            />
            <span>LibreBar11</span>
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Hlavní navigace">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {liveSession ? (
              <button
                type="button"
                onClick={handleDisconnectLlu}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Odpojit senzor
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConnectModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Připojit LibreLinkUp
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Workspace Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-800">{sensorMeta.sourceLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatSensorStatus(
                    config.language,
                    sensorMeta.activationTimeMs,
                    sensorMeta.daysActive,
                    config.sensorDurationDays,
                    sensorMeta.serial,
                    nowMs,
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {hasNoReading ? s.liveNoDataLabel : `Poslední odečet ${lastTimeFormatted} (${age.long})`}
                </span>
                {liveSession && liveSession.connections.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <select
                      value={liveSession.patientId}
                      disabled={isRefreshing}
                      onChange={(e) => void handleRefreshLlu(e.target.value, true)}
                      className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-800 disabled:opacity-60"
                    >
                      {liveSession.connections.map((c) => (
                        <option key={c.patientId} value={c.patientId}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!liveSession ? (
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                    {(
                      [
                        { id: 'stable', label: 'Stabilní' },
                        { id: 'rising', label: 'Vzestup' },
                        { id: 'dropping', label: 'Pokles' },
                        { id: 'high', label: 'Vysoká' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectPreset(item.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          preset === item.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleRefreshLlu(undefined, true)}
                    disabled={isRefreshing}
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-60 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isRefreshing ? 'Aktualizuji...' : 'Obnovit data'}</span>
                  </button>
                )}

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => updateConfig({ unit: 'mmol' })}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.unit === 'mmol'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    mmol/l
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig({ unit: 'mgdl' })}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.unit === 'mgdl'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    mg/dl
                  </button>
                </div>
              </div>
            </div>

            {liveError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {liveError}
              </div>
            )}

            {/* Active Alarm Acknowledge / Snooze Banner */}
            {activeAlarm !== 'none' && !suppressVisualAlarm && config.blinkOnAlarm && (
              <div
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                  isLowAlarm(activeAlarm)
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="text-sm">
                  <span
                    className={`font-semibold ${
                      isLowAlarm(activeAlarm) ? 'text-rose-700' : 'text-amber-700'
                    }`}
                  >
                    {isLowAlarm(activeAlarm) ? '▼ Alarm nízké glykémie' : '▲ Alarm vysoké glykémie'} (
                    {formatGlucoseValue(currentMgDl, config.unit)} {unitLabel(config.unit)})
                  </span>
                  <span className="text-slate-600 ml-2">
                    {isAlarmAcknowledged
                      ? '· Alarm odložen (Odložit)'
                      : isAlarmSnoozed && snoozeUntilMs
                        ? `· Alarm je odložen do ${new Date(snoozeUntilMs).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })} (znovu upozorní za cca ${Math.max(1, Math.ceil((snoozeUntilMs - nowMs) / 60_000))} min)`
                        : '· Překročen nastavený práh alarmu'}
                  </span>
                </div>
                {!isAlarmAcknowledged && !isAlarmSnoozed && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSnoozeForMinutes}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Odložit na {config.snoozeMinutes} min
                    </button>
                    <button
                      type="button"
                      onClick={handleAcknowledgeAlarm}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Odložit
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Predictive Alarm Banner (Overview) */}
            {activeAlarm === 'none' && !suppressVisualAlarm && activePredictiveDirection !== 'none' && (
              <div className="p-4 rounded-xl border border-[#4782B5] bg-[#2D5F8B]/10 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#2D5F8B]">
                    {activePredictiveDirection === 'low'
                      ? s.predictiveBannerLow(
                          formatGlucoseValue(prediction.predictedMgDl, config.unit),
                          unitLabel(config.unit),
                          prediction.minutesToCross ?? clampPredictiveLeadMinutes(config.predictiveLeadMinutes),
                        )
                      : s.predictiveBannerHigh(
                          formatGlucoseValue(prediction.predictedMgDl, config.unit),
                          unitLabel(config.unit),
                          prediction.minutesToCross ?? clampPredictiveLeadMinutes(config.predictiveLeadMinutes),
                        )}
                  </div>
                  <div className="text-xs text-slate-600">{s.predictiveBannerSub}</div>
                </div>
                <button
                  type="button"
                  onClick={handleSnoozePredictive}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {s.snoozeAlarm}
                </button>
              </div>
            )}

            {/* 4-Column Clinical KPI Strip */}
            <section
              aria-label="Aktuální telemetrie glukózy"
              className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
            >
              <div className="p-6">
                <div className="text-xs font-medium text-slate-500">Aktuální glykémie</div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className="text-4xl font-bold font-mono tabular-nums tracking-tight"
                    style={{ color: effectiveKpiAccentHex }}
                  >
                    {hasNoReading ? '--' : formatGlucoseValue(currentMgDl, config.unit)}
                  </span>
                  {!hasNoReading && (
                    <>
                      <span className="text-xs font-mono text-slate-400">{unitLabel(config.unit)}</span>
                      <span
                        className="text-2xl font-bold ml-1"
                        style={{ color: effectiveKpiAccentHex }}
                        aria-label={trend.label}
                      >
                        {trend.arrow}
                      </span>
                    </>
                  )}
                </div>
                <div className={`mt-2 text-xs font-semibold ${effectiveKpiTextClass}`}>
                  {hasNoReading
                    ? s.liveNoDataLabel
                    : `${glycemia.status === 'in_range' ? '' : glycemia.status.includes('low') ? '▼ ' : '▲ '}${glycemia.label}`}
                </div>
              </div>

              <div className="p-6">
                <div className="text-xs font-medium text-slate-500">Trend a změna</div>
                <div className="mt-2 text-2xl font-semibold text-slate-900">
                  {hasNoReading ? '--' : trend.label}
                </div>
                <div className="mt-2 text-xs font-mono tabular-nums text-slate-500">
                  {hasNoReading ? '--' : `Delta: ${formatDeltaValue(deltaMgDl, config.unit)}`}
                </div>
              </div>

              <div className="p-6">
                <div className="text-xs font-medium text-slate-500">
                  Čas v cílovém rozmezí ({config.chartHours} h)
                </div>
                <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {tir.hasData ? `${tir.inRangePct} %` : '--'}
                </div>
                <div className="mt-2 text-xs font-mono tabular-nums text-slate-500 flex items-center gap-1">
                  <span className="text-emerald-600 font-bold" aria-hidden="true">↓</span>
                  <span>{tir.hasData ? `${tir.lowPct} %` : '--'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 font-bold" aria-hidden="true">↑</span>
                  <span>{tir.hasData ? `${tir.highPct} %` : '--'}</span>
                </div>
              </div>

              <div className="p-6">
                <div className="text-xs font-medium text-slate-500">Stáří hodnoty</div>
                <div
                  className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
                    suppressVisualAlarm ? 'text-slate-500' : 'text-slate-900'
                  }`}
                >
                  {hasNoReading ? '--' : age.noPrefixLong}
                </div>
                {!hasNoReading && suppressVisualAlarm && (
                  <div className="mt-2 text-xs text-slate-500">
                    Hodnota je starší než {config.staleMinutes} min
                  </div>
                )}
              </div>
            </section>

            {/* Configurable Hours Chart Panel */}
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <GlucoseChart
                points={points}
                unit={config.unit}
                targetLowMgDl={config.targetLowMgDl}
                targetHighMgDl={config.targetHighMgDl}
                chartHours={config.chartHours}
                lowThresholdMgDl={config.lowThresholdMgDl}
                highThresholdMgDl={config.highThresholdMgDl}
                enablePredictiveAlarms={config.enablePredictiveAlarms}
                nowLabel={s.chartNowLabel}
                prediction={suppressVisualAlarm ? undefined : prediction}
                nowMinuteMs={nowMinuteMs}
              />
            </section>

            {/* Workflow Navigation Summary */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-cyan-700 font-semibold">01 · NÁHLED PRO WINDOWS 11</div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1.5">
                    Simulátor lišty, blikání a stáří
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Vyzkoušejte si zobrazení vlevo u Widgetů, záložky Data/Nastavení i potvrzování blikajícího alarmu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('simulator')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-cyan-700 cursor-pointer"
                >
                  <span>Otevřít simulátor lišty</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-cyan-700 font-semibold">02 · ARCHITEKTURA A LIMITY</div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1.5">
                    Analýza proveditelnosti ve Win11
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Proč Windows 11 nepodporuje klasické DeskBands a jak zajišťujeme stabilní vrstvu nad lištou po Alt+Tab.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('feasibility')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-cyan-700 cursor-pointer"
                >
                  <span>Přečíst rozbor řešení</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-mono text-cyan-700 font-semibold">03 · HOTOVÝ KÓD PRO .EXE</div>
                  <h3 className="text-base font-semibold text-slate-900 mt-1.5">
                    Stáhnout a sestavit LibreBar11.exe
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Získejte aktualizovaný balíček C# .NET 10 s okny ve stylu Windows 11 a skriptem <span className="font-mono">build-exe.bat</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('export')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-cyan-700 cursor-pointer"
                >
                  <span>Přejít na export projektu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'simulator' && (
          <Win11TaskbarSimulator
            currentMgDl={currentMgDl}
            hasNoReading={hasNoReading}
            trendCode={trendCode}
            deltaMgDl={deltaMgDl}
            hasDelta={deltaInfo.hasDelta}
            lastUpdatedAt={sensorMeta.lastUpdatedAt}
            sensorDaysActive={sensorMeta.daysActive}
            sensorDaysTotal={config.sensorDurationDays}
            sensorActivationTimeMs={sensorMeta.activationTimeMs}
            sensorSerial={sensorMeta.serial}
            patientName={liveSession?.patientName}
            nowMs={nowMs}
            points={points}
            config={config}
            activeAlarm={activeAlarm}
            isAlarmAcknowledged={isAlarmAcknowledged}
            snoozeUntilMs={snoozeUntilMs}
            predictiveCooldownUntilMs={predictiveCooldownUntilMs}
            onSnoozePredictive={handleSnoozePredictive}
            onAcknowledgeAlarm={handleAcknowledgeAlarm}
            onSnoozeForMinutes={handleSnoozeForMinutes}
            onResetAlarmSnoozeOnStale={handleResetAlarmSnoozeOnStale}
            onConfigChange={updateConfig}
          />
        )}

        {activeTab === 'feasibility' && (
          <FeasibilityView
            onGoToSimulator={() => setActiveTab('simulator')}
            onGoToExport={() => setActiveTab('export')}
          />
        )}

        {activeTab === 'export' && (
          <ProjectExportView config={config} onConfigChange={updateConfig} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>LibreBar11 · Nástroj pro čtení dat ze senzoru FreeStyle Libre 2+ přes LibreLinkUp</span>
          <span>Informativní zobrazení — nenahrazuje oficiální medicínské měření a alarmy v telefonu</span>
        </div>
      </footer>

      <ConnectModal
        isOpen={connectModalOpen}
        defaultRegion={config.region}
        onClose={() => setConnectModalOpen(false)}
        onConnect={handleConnectLlu}
      />
    </div>
  );
}
