import type {
  AgeDisplayMode,
  AlarmDirection,
  EffectiveTrendCode,
  GlucosePoint,
  GlucoseUnit,
  GlycemicStatus,
  PredictiveDirection,
  PredictiveThresholdSource,
  SimulationPreset,
  TrendArrowMode,
  TrendCode,
} from '../types/glucose';

export function mgdlToMmol(mgdl: number): number {
  return Math.round((mgdl / 18.0182) * 10) / 10;
}

export function mmolToMgdl(mmol: number): number {
  return Math.round(mmol * 18.0182);
}

export const MIN_THRESHOLD_MGDL = 18; // 1.0 mmol/l
export const MAX_THRESHOLD_MGDL = 270; // 15.0 mmol/l

export interface GlucoseYAxisResult {
  minMg: number;
  maxMg: number;
  yTicks: Array<{ mg: number; label: string }>;
}

/**
 * Decouples plot canvas bounds (padding around actual data, target range, alarms, and prediction)
 * from fixed readable grid steps (2.0 mmol/l or 40 mg/dl), hiding labels closer than 0.3 mmol/l
 * (5 mg/dl) to either canvas edge while snapping real hypoglycemia onto the 2.0 mmol/l (40 mg/dl) anchor.
 */
export function computeGlucoseYAxis(params: {
  dataValuesMgDl: number[];
  predictionValuesMgDl?: number[];
  unit: GlucoseUnit;
  targetLowMgDl: number;
  targetHighMgDl: number;
  lowThresholdMgDl?: number;
  highThresholdMgDl?: number;
}): GlucoseYAxisResult {
  const validData = params.dataValuesMgDl.filter((v) => Number.isFinite(v) && v > 0);
  const validPred = (params.predictionValuesMgDl ?? []).filter((v) => Number.isFinite(v) && v > 0);

  const minDataMg = validData.length > 0 ? Math.min(...validData) : params.targetLowMgDl;
  const maxDataMg = validData.length > 0 ? Math.max(...validData) : params.targetHighMgDl;

  const minAllCandidates = [minDataMg, params.targetLowMgDl];
  const maxAllCandidates = [maxDataMg, params.targetHighMgDl];
  if (typeof params.lowThresholdMgDl === 'number' && Number.isFinite(params.lowThresholdMgDl) && params.lowThresholdMgDl > 0) {
    minAllCandidates.push(params.lowThresholdMgDl);
  }
  if (typeof params.highThresholdMgDl === 'number' && Number.isFinite(params.highThresholdMgDl) && params.highThresholdMgDl > 0) {
    maxAllCandidates.push(params.highThresholdMgDl);
  }
  if (validPred.length > 0) {
    minAllCandidates.push(Math.min(...validPred));
    maxAllCandidates.push(Math.max(...validPred));
  }

  const rawMinAll = Math.min(...minAllCandidates);
  const rawMaxAll = Math.max(...maxAllCandidates);

  if (params.unit === 'mmol') {
    const minDataMmol = minDataMg / 18.0182;
    const isHypo = minDataMmol <= 3.5;
    const yMinMmol = isHypo
      ? Math.max(0.0, Math.min(2.0, minDataMmol - 0.5))
      : Math.max(0.0, rawMinAll / 18.0182 - 0.5);
    const yMaxMmol = Math.max(yMinMmol + 1.0, rawMaxAll / 18.0182 + 0.6);

    const step = 2.0;
    const edgeGuard = 0.3;
    const yTicks: Array<{ mg: number; label: string }> = [];
    const firstTick = Math.max(0, Math.ceil((yMinMmol - 1e-6) / step) * step);
    for (let v = firstTick; v <= yMaxMmol + 1e-6; v += step) {
      const isHypoAnchor = isHypo && Math.abs(v - 2.0) < 0.01;
      const farFromBottom = v >= yMinMmol + edgeGuard - 1e-6 || isHypoAnchor;
      const farFromTop = v <= yMaxMmol - edgeGuard + 1e-6;
      if (farFromBottom && farFromTop) {
        yTicks.push({ mg: v * 18.0182, label: v.toFixed(1) });
      }
    }
    return {
      minMg: yMinMmol * 18.0182,
      maxMg: yMaxMmol * 18.0182,
      yTicks,
    };
  }

  const isHypoMg = minDataMg <= 63.0;
  const yMinMg = isHypoMg
    ? Math.max(0.0, Math.min(40.0, minDataMg - 10.0))
    : Math.max(0.0, rawMinAll - 10.0);
  const yMaxMg = Math.max(yMinMg + 20.0, rawMaxAll + 11.0);

  const stepMg = 40.0;
  const edgeGuardMg = 5.0;
  const yTicks: Array<{ mg: number; label: string }> = [];
  const firstTickMg = Math.max(0, Math.ceil((yMinMg - 1e-6) / stepMg) * stepMg);
  for (let v = firstTickMg; v <= yMaxMg + 1e-6; v += stepMg) {
    const isHypoAnchor = isHypoMg && Math.abs(v - 40.0) < 0.01;
    const farFromBottom = v >= yMinMg + edgeGuardMg - 1e-6 || isHypoAnchor;
    const farFromTop = v <= yMaxMg - edgeGuardMg + 1e-6;
    if (farFromBottom && farFromTop) {
      yTicks.push({ mg: v, label: String(Math.round(v)) });
    }
  }
  return {
    minMg: yMinMg,
    maxMg: yMaxMg,
    yTicks,
  };
}

export function clampThresholdLowMgDl(mgdl: number): number {
  return Math.max(MIN_THRESHOLD_MGDL, Math.min(261, Math.round(mgdl)));
}

export function clampThresholdHighMgDl(mgdl: number, lowMgDl: number = MIN_THRESHOLD_MGDL): number {
  const minHigh = Math.max(Math.round(lowMgDl) + 9, MIN_THRESHOLD_MGDL);
  return Math.max(minHigh, Math.min(MAX_THRESHOLD_MGDL, Math.round(mgdl)));
}

export function clampPollMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 1;
  return Math.max(1, Math.min(5, Math.round(minutes)));
}

export function clampStaleMinutes(staleMinutes: number, pollMinutes: number): number {
  const minStale = clampPollMinutes(pollMinutes) + 1;
  if (!Number.isFinite(staleMinutes)) return Math.max(15, minStale);
  return Math.max(minStale, Math.min(180, Math.round(staleMinutes)));
}

export const PREDICTIVE_CHART_PROJECTION_MINUTES = 60;

export function clampPredictiveLeadMinutes(minutes: number): 10 | 15 | 20 | 30 {
  if (!Number.isFinite(minutes)) return 20;
  if (minutes <= 12) return 10;
  if (minutes <= 17) return 15;
  if (minutes <= 25) return 20;
  return 30;
}

export function getSensorRemainingMs(
  activationTimeMs: number | undefined,
  durationDays: 14 | 15,
  nowMs: number = Date.now(),
): number | null {
  if (typeof activationTimeMs !== 'number' || !Number.isFinite(activationTimeMs) || activationTimeMs <= 0) {
    return null;
  }
  const days = durationDays === 14 ? 14 : 15;
  const expiryMs = activationTimeMs + days * 24 * 60 * 60 * 1000;
  return expiryMs - nowMs;
}

export function isSensorExpired(
  activationTimeMs: number | undefined,
  durationDays: 14 | 15,
  nowMs: number = Date.now(),
): boolean {
  const rem = getSensorRemainingMs(activationTimeMs, durationDays, nowMs);
  return rem !== null && rem <= 0;
}

export function parseFlexibleDecimal(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized || normalized === '.' || normalized === '-' || normalized === '+') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatGlucoseValue(mgdl: number, unit: GlucoseUnit): string {
  if (unit === 'mmol') {
    return mgdlToMmol(mgdl).toFixed(1);
  }
  return Math.round(mgdl).toString();
}

export function formatDeltaValue(deltaMgdl: number, unit: GlucoseUnit): string {
  const sign = deltaMgdl > 0 ? '+' : deltaMgdl < 0 ? '−' : '±';
  const abs = Math.abs(deltaMgdl);
  if (unit === 'mmol') {
    const val = (abs / 18.0182).toFixed(1);
    return `${sign}${val} mmol/l`;
  }
  return `${sign}${Math.round(abs)} mg/dl`;
}

export function formatWidgetDeltaValue(deltaMgdl: number, unit: GlucoseUnit): string {
  const sign = deltaMgdl > 0 ? '+' : deltaMgdl < 0 ? '−' : '±';
  const abs = Math.abs(deltaMgdl);
  if (unit === 'mmol') {
    const val = (abs / 18.0182).toFixed(1);
    return `${sign}${val}`;
  }
  return `${sign}${Math.round(abs)}`;
}

export function unitLabel(unit: GlucoseUnit): string {
  return unit === 'mmol' ? 'mmol/l' : 'mg/dl';
}

export function getTrendInfo(
  trend?: number,
  extendedMode = false,
): {
  code: EffectiveTrendCode;
  arrow: string;
  trayArrow: string;
  label: string;
} {
  switch (trend) {
    case 0:
      return { code: 0, arrow: '↓↓', trayArrow: '↓↓', label: 'Rychle klesá' };
    case 1:
      return {
        code: 1,
        arrow: '↓',
        trayArrow: '↓',
        label: extendedMode ? 'Klesá' : 'Rychle klesá',
      };
    case 2:
      return { code: 2, arrow: '↘', trayArrow: '↘', label: 'Mírně klesá' };
    case 4:
      return { code: 4, arrow: '↗', trayArrow: '↗', label: 'Mírně stoupá' };
    case 5:
      return {
        code: 5,
        arrow: '↑',
        trayArrow: '↑',
        label: extendedMode ? 'Stoupá' : 'Rychle stoupá',
      };
    case 6:
      return { code: 6, arrow: '↑↑', trayArrow: '↑↑', label: 'Rychle stoupá' };
    case 3:
    default:
      return { code: 3, arrow: '→', trayArrow: '→', label: 'Stabilní' };
  }
}

export function computeEffectiveTrendCode(params: {
  officialTrend?: number;
  currentMgDl: number;
  currentTimestampMs: number;
  history: GlucosePoint[];
  staleMinutes: number;
  ageMinutes: number;
  mode: TrendArrowMode;
  sensorExpired?: boolean;
}): EffectiveTrendCode {
  const raw = params.officialTrend;
  const official: TrendCode =
    raw === 1 || raw === 2 || raw === 3 || raw === 4 || raw === 5 ? raw : 3;

  if (params.mode !== 'extended') return official;

  let refElapsedMin: number | null = null;
  let refMgDl: number | null = null;
  let bestDistFromTarget = Number.POSITIVE_INFINITY;

  let prevStepElapsedMin: number | null = null;
  let prevMgDl: number | null = null;

  for (const pt of params.history) {
    if (!Number.isFinite(pt.mgdl) || pt.mgdl <= 0) continue;
    const elapsedMin = (params.currentTimestampMs - pt.timestamp) / 60_000;
    if (elapsedMin >= 0.5 && (prevStepElapsedMin === null || elapsedMin < prevStepElapsedMin)) {
      prevStepElapsedMin = elapsedMin;
      prevMgDl = pt.mgdl;
    }
    if (elapsedMin >= 5.0 && elapsedMin <= 20.0) {
      const dist = Math.abs(elapsedMin - 10.0);
      if (dist < bestDistFromTarget) {
        bestDistFromTarget = dist;
        refElapsedMin = elapsedMin;
        refMgDl = pt.mgdl;
      }
    }
  }

  if (refElapsedMin === null || refMgDl === null || prevStepElapsedMin === null || prevMgDl === null) {
    return official;
  }

  const currentMmol = params.currentMgDl / 18.0182;
  const refMmol = refMgDl / 18.0182;
  const ratePerMin = (currentMmol - refMmol) / refElapsedMin;

  const prevMmol = prevMgDl / 18.0182;
  const lastStepRatePerMin = (currentMmol - prevMmol) / prevStepElapsedMin;

  if (ratePerMin > 0.167 && lastStepRatePerMin >= 0.111) return 6;
  if (ratePerMin < -0.167 && lastStepRatePerMin <= -0.111) return 0;
  return official;
}

export function computeLatestDeltaMgDl(
  currentMgDl: number,
  currentTimestampMs: number,
  history: GlucosePoint[],
): { hasDelta: boolean; deltaMgDl: number } {
  let bestDist = Number.POSITIVE_INFINITY;
  let bestMgDl: number | null = null;

  let fallbackBestDist = Number.POSITIVE_INFINITY;
  let fallbackElapsed = 0;
  let fallbackMgDl: number | null = null;

  for (const pt of history) {
    if (!Number.isFinite(pt.mgdl) || pt.mgdl <= 0) continue;
    const elapsedMin = (currentTimestampMs - pt.timestamp) / 60_000;
    if (elapsedMin <= 0.5) continue;

    if (elapsedMin >= 2.0 && elapsedMin <= 8.5) {
      const dist = Math.abs(elapsedMin - 5.0);
      if (dist < bestDist) {
        bestDist = dist;
        bestMgDl = pt.mgdl;
      }
    } else if (elapsedMin <= 35.0) {
      const dist = Math.abs(elapsedMin - 5.0);
      if (dist < fallbackBestDist) {
        fallbackBestDist = dist;
        fallbackElapsed = elapsedMin;
        fallbackMgDl = pt.mgdl;
      }
    }
  }

  if (bestMgDl !== null) {
    return { hasDelta: true, deltaMgDl: Math.round(currentMgDl - bestMgDl) };
  }
  if (fallbackMgDl !== null && fallbackElapsed > 0.5) {
    return {
      hasDelta: true,
      deltaMgDl: Math.round((currentMgDl - fallbackMgDl) * (5.0 / fallbackElapsed)),
    };
  }
  return { hasDelta: false, deltaMgDl: 0 };
}

export function getAlarmDirection(
  mgdl: number,
  lowThresholdMgDl: number,
  highThresholdMgDl: number,
): AlarmDirection {
  if (mgdl < 54) return 'critical_low';
  if (mgdl <= lowThresholdMgDl) return 'low';
  if (mgdl >= highThresholdMgDl) return 'high';
  return 'none';
}

export interface GlucosePredictionPoint {
  minutes: number;
  mgdl: number;
}

export interface GlucosePredictionResult {
  available: boolean;
  slopeMgDlPerMin: number;
  predictedMgDl: number;
  projected60MgDl: number;
  minutesToCross: number | null;
  direction: PredictiveDirection;
  curvePoints: GlucosePredictionPoint[];
}

const PREDICTIVE_DAMPING_TAU_MIN = 18.0;
const PREDICTIVE_STEP_MINUTES = 5;
const PREDICTIVE_MAX_RATE_MGDL_PER_MIN = 0.14 * 18.0182;
const PREDICTIVE_MAX_TOTAL_EXCURSION_MGDL = 3.2 * 18.0182;
const PREDICTIVE_MIN_MGDL = 1.1 * 18.0182;
const PREDICTIVE_MAX_MGDL = 27.8 * 18.0182;

function computeWeightedInitialRateMgDlPerMin(
  samplesNewestFirst: Array<{ elapsedMin: number; mgdl: number }>,
  minSpanMin: number,
  trendCode?: number,
): number | null {
  if (samplesNewestFirst.length < 2) return null;
  const span = samplesNewestFirst[samplesNewestFirst.length - 1].elapsedMin - samplesNewestFirst[0].elapsedMin;
  if (span < minSpanMin) return null;

  // Order oldest -> newest so dt = earlier.elapsedMin - later.elapsedMin > 0
  const chrono = [...samplesNewestFirst].reverse();
  let sumWeightedRate = 0;
  let sumWeights = 0;

  for (let i = 1; i < chrono.length; i++) {
    const prev = chrono[i - 1];
    const curr = chrono[i];
    const dtMin = prev.elapsedMin - curr.elapsedMin;
    if (dtMin < 0.4 || dtMin > 20.0) continue;

    const rate = (curr.mgdl - prev.mgdl) / dtMin;
    const midAgeMin = (prev.elapsedMin + curr.elapsedMin) * 0.5;
    // Broader exponential smoothing so short dips off a peak do not dominate 30-60 min projection
    const weight = Math.exp(-midAgeMin / 11.0);
    sumWeightedRate += rate * weight;
    sumWeights += weight;
  }

  if (sumWeights <= 1e-9) return null;
  let rawRate = sumWeightedRate / sumWeights;
  if (!Number.isFinite(rawRate)) return null;

  // Blend conservatively with official/effective trend direction to suppress exaggerated plunges on flat arrows
  if (typeof trendCode === 'number' && trendCode >= 0 && trendCode <= 6) {
    if (trendCode === 3) {
      rawRate *= 0.35;
      const flatMax = 0.035 * 18.0182;
      rawRate = Math.max(-flatMax, Math.min(flatMax, rawRate));
    } else if (trendCode === 2 || trendCode === 4) {
      rawRate *= 0.65;
    } else if (trendCode === 1 || trendCode === 5) {
      rawRate *= 0.8;
    } else {
      rawRate *= 0.9;
    }
  }

  return Math.max(
    -PREDICTIVE_MAX_RATE_MGDL_PER_MIN,
    Math.min(PREDICTIVE_MAX_RATE_MGDL_PER_MIN, rawRate),
  );
}

export function evaluateDampedPredictionCurve(
  currentMgDl: number,
  initialRateMgDlPerMin: number,
): GlucosePredictionPoint[] {
  const pts: GlucosePredictionPoint[] = [];
  for (let t = 0; t <= PREDICTIVE_CHART_PROJECTION_MINUTES; t += PREDICTIVE_STEP_MINUTES) {
    const rawOffset =
      initialRateMgDlPerMin *
      PREDICTIVE_DAMPING_TAU_MIN *
      (1.0 - Math.exp(-t / PREDICTIVE_DAMPING_TAU_MIN));
    const offset = Math.max(
      -PREDICTIVE_MAX_TOTAL_EXCURSION_MGDL,
      Math.min(PREDICTIVE_MAX_TOTAL_EXCURSION_MGDL, rawOffset),
    );
    const val = Math.max(PREDICTIVE_MIN_MGDL, Math.min(PREDICTIVE_MAX_MGDL, currentMgDl + offset));
    pts.push({ minutes: t, mgdl: val });
  }
  return pts;
}

export function computeGlucosePrediction(params: {
  currentMgDl: number;
  currentTimestampMs: number;
  history: GlucosePoint[];
  leadMinutes: number;
  thresholdSource: PredictiveThresholdSource;
  lowThresholdMgDl: number;
  highThresholdMgDl: number;
  targetLowMgDl: number;
  targetHighMgDl: number;
  enablePredictiveAlarms: boolean;
  isSuppressed?: boolean;
  hasActiveStandardAlarm?: boolean;
  trendCode?: number;
}): GlucosePredictionResult {
  const leadMin = clampPredictiveLeadMinutes(params.leadMinutes);
  const emptyResult: GlucosePredictionResult = {
    available: false,
    slopeMgDlPerMin: 0,
    predictedMgDl: params.currentMgDl,
    projected60MgDl: params.currentMgDl,
    minutesToCross: null,
    direction: 'none',
    curvePoints: [],
  };

  if (
    !params.enablePredictiveAlarms ||
    params.isSuppressed ||
    !Number.isFinite(params.currentMgDl) ||
    params.currentMgDl <= 0 ||
    !Number.isFinite(params.currentTimestampMs)
  ) {
    return emptyResult;
  }

  const collectSamples = (maxElapsedMin: number): Array<{ elapsedMin: number; mgdl: number }> => {
    const raw: Array<{ elapsedMin: number; mgdl: number }> = [
      { elapsedMin: 0, mgdl: params.currentMgDl },
    ];
    for (const pt of params.history) {
      if (!Number.isFinite(pt.mgdl) || pt.mgdl <= 0) continue;
      const elapsedMin = (params.currentTimestampMs - pt.timestamp) / 60_000;
      if (elapsedMin >= 0.4 && elapsedMin <= maxElapsedMin) {
        raw.push({ elapsedMin, mgdl: pt.mgdl });
      }
    }
    raw.sort((a, b) => a.elapsedMin - b.elapsedMin);
    const deduped: Array<{ elapsedMin: number; mgdl: number }> = [];
    for (const s of raw) {
      if (deduped.length === 0 || s.elapsedMin - deduped[deduped.length - 1].elapsedMin >= 0.4) {
        deduped.push(s);
      }
    }
    return deduped;
  };

  let initialRate: number | null = null;
  const samples22 = collectSamples(22.0);
  if (samples22.length >= 3) {
    initialRate = computeWeightedInitialRateMgDlPerMin(samples22, 8.0, params.trendCode);
  }
  if (initialRate === null) {
    const samples35 = collectSamples(35.0);
    if (samples35.length >= 2) {
      initialRate = computeWeightedInitialRateMgDlPerMin(samples35, 5.0, params.trendCode);
    }
  }

  if (initialRate === null || !Number.isFinite(initialRate)) {
    return emptyResult;
  }

  const curvePoints = evaluateDampedPredictionCurve(params.currentMgDl, initialRate);
  const projected60MgDl = curvePoints[curvePoints.length - 1].mgdl;

  const actualAlarm = getAlarmDirection(
    params.currentMgDl,
    params.lowThresholdMgDl,
    params.highThresholdMgDl,
  );

  const evalLowMgDl =
    params.thresholdSource === 'target_range' ? params.targetLowMgDl : params.lowThresholdMgDl;
  const evalHighMgDl =
    params.thresholdSource === 'target_range' ? params.targetHighMgDl : params.highThresholdMgDl;

  let direction: PredictiveDirection = 'none';
  let minutesToCross: number | null = null;
  const leadIdx = Math.min(curvePoints.length - 1, Math.round(leadMin / PREDICTIVE_STEP_MINUTES));
  let predictedMgDl = Math.round(curvePoints[leadIdx].mgdl);

  if (actualAlarm === 'none' && !params.hasActiveStandardAlarm) {
    if (initialRate < -0.05 && params.currentMgDl > evalLowMgDl) {
      for (let i = 0; i < curvePoints.length - 1; i++) {
        const p0 = curvePoints[i];
        const p1 = curvePoints[i + 1];
        if (p0.minutes >= leadMin) break;
        if (p0.mgdl > evalLowMgDl && p1.mgdl <= evalLowMgDl && Math.abs(p1.mgdl - p0.mgdl) > 1e-6) {
          const frac = (evalLowMgDl - p0.mgdl) / (p1.mgdl - p0.mgdl);
          const tCross = p0.minutes + frac * (p1.minutes - p0.minutes);
          if (tCross > 0 && tCross <= leadMin) {
            direction = 'low';
            minutesToCross = Math.max(1, Math.min(leadMin, Math.round(tCross)));
            predictedMgDl = Math.round(evalLowMgDl);
            break;
          }
        }
      }
    } else if (initialRate > 0.05 && params.currentMgDl < evalHighMgDl) {
      for (let i = 0; i < curvePoints.length - 1; i++) {
        const p0 = curvePoints[i];
        const p1 = curvePoints[i + 1];
        if (p0.minutes >= leadMin) break;
        if (p0.mgdl < evalHighMgDl && p1.mgdl >= evalHighMgDl && Math.abs(p1.mgdl - p0.mgdl) > 1e-6) {
          const frac = (evalHighMgDl - p0.mgdl) / (p1.mgdl - p0.mgdl);
          const tCross = p0.minutes + frac * (p1.minutes - p0.minutes);
          if (tCross > 0 && tCross <= leadMin) {
            direction = 'high';
            minutesToCross = Math.max(1, Math.min(leadMin, Math.round(tCross)));
            predictedMgDl = Math.round(evalHighMgDl);
            break;
          }
        }
      }
    }
  }

  return {
    available: true,
    slopeMgDlPerMin: initialRate,
    predictedMgDl,
    projected60MgDl,
    minutesToCross,
    direction,
    curvePoints,
  };
}

export function classifyGlycemia(
  mgdl: number,
  lowThresholdMgDl: number,
  highThresholdMgDl: number,
): {
  status: GlycemicStatus;
  label: string;
  shortLabel: string;
  accentHex: string;
  textClass: string;
  surfaceClass: string;
} {
  if (mgdl < 54) {
    return {
      status: 'critical_low',
      label: 'Kriticky nízká',
      shortLabel: 'KRITICKÁ NÍZKÁ',
      accentHex: '#DC2626',
      textClass: 'text-rose-700',
      surfaceClass: 'bg-rose-50 border-rose-200',
    };
  }
  if (mgdl < lowThresholdMgDl) {
    return {
      status: 'low',
      label: 'Pod cílovým rozmezím',
      shortLabel: 'NÍZKÁ',
      accentHex: '#E11D48',
      textClass: 'text-rose-600',
      surfaceClass: 'bg-rose-50 border-rose-200',
    };
  }
  if (mgdl > 250) {
    return {
      status: 'critical_high',
      label: 'Výrazně vysoká',
      shortLabel: 'VELMI VYSOKÁ',
      accentHex: '#D97706',
      textClass: 'text-amber-700',
      surfaceClass: 'bg-amber-50 border-amber-200',
    };
  }
  if (mgdl > highThresholdMgDl) {
    return {
      status: 'high',
      label: 'Nad cílovým rozmezím',
      shortLabel: 'VYSOKÁ',
      accentHex: '#D97706',
      textClass: 'text-amber-700',
      surfaceClass: 'bg-amber-50 border-amber-200',
    };
  }
  return {
    status: 'in_range',
    label: 'V cílovém rozmezí',
    shortLabel: 'V NORMĚ',
    accentHex: '#059669',
    textClass: 'text-emerald-700',
    surfaceClass: 'bg-emerald-50 border-emerald-200',
  };
}

const TIR_MAX_GAP_MS = 20 * 60_000;

export function computeTimeInRange(
  points: GlucosePoint[],
  lowMgDl: number,
  highMgDl: number,
  windowStartMs?: number,
  lastMeasuredTsMs?: number,
): { hasData: boolean; inRangePct: number; lowPct: number; highPct: number } {
  const validRaw = points.filter(
    (p) => Number.isFinite(p.mgdl) && p.mgdl > 0 && Number.isFinite(p.timestamp),
  );
  if (validRaw.length === 0) {
    return { hasData: false, inRangePct: 0, lowPct: 0, highPct: 0 };
  }

  const maxDataTs = validRaw.reduce((mx, p) => Math.max(mx, p.timestamp), validRaw[0].timestamp);
  const effectiveEnd =
    typeof lastMeasuredTsMs === 'number' && Number.isFinite(lastMeasuredTsMs)
      ? Math.min(maxDataTs, lastMeasuredTsMs)
      : maxDataTs;

  const sortedRaw = validRaw
    .filter((p) => p.timestamp <= effectiveEnd)
    .sort((a, b) => a.timestamp - b.timestamp);

  const sorted: GlucosePoint[] = [];
  for (const pt of sortedRaw) {
    if (sorted.length > 0 && pt.timestamp === sorted[sorted.length - 1].timestamp) {
      sorted[sorted.length - 1] = pt;
    } else {
      sorted.push(pt);
    }
  }
  if (sorted.length < 2) {
    return { hasData: false, inRangePct: 0, lowPct: 0, highPct: 0 };
  }

  const tStart =
    typeof windowStartMs === 'number' && Number.isFinite(windowStartMs)
      ? windowStartMs
      : sorted[0].timestamp;

  let prevBeforeStart: GlucosePoint | null = null;
  const inWindow: GlucosePoint[] = [];
  for (const pt of sorted) {
    if (pt.timestamp < tStart) {
      prevBeforeStart = pt;
    } else {
      inWindow.push(pt);
    }
  }

  if (inWindow.length === 0) {
    return { hasData: false, inRangePct: 0, lowPct: 0, highPct: 0 };
  }

  const evalSeries: GlucosePoint[] = [];
  if (prevBeforeStart !== null) {
    const gapMs = inWindow[0].timestamp - prevBeforeStart.timestamp;
    if (gapMs > 0 && gapMs <= TIR_MAX_GAP_MS) {
      const frac = (tStart - prevBeforeStart.timestamp) / gapMs;
      const vStart = prevBeforeStart.mgdl + frac * (inWindow[0].mgdl - prevBeforeStart.mgdl);
      evalSeries.push({ timestamp: tStart, mgdl: vStart });
    }
  }
  for (const pt of inWindow) {
    if (evalSeries.length === 0 || pt.timestamp > evalSeries[evalSeries.length - 1].timestamp) {
      evalSeries.push(pt);
    }
  }

  if (evalSeries.length < 2) {
    return { hasData: false, inRangePct: 0, lowPct: 0, highPct: 0 };
  }

  let lowTime = 0;
  let inRangeTime = 0;
  let highTime = 0;

  for (let i = 1; i < evalSeries.length; i += 1) {
    const a = evalSeries[i - 1];
    const b = evalSeries[i];
    const dt = b.timestamp - a.timestamp;
    if (dt <= 0 || dt > TIR_MAX_GAP_MS) continue;

    const dv = b.mgdl - a.mgdl;
    if (Math.abs(dv) < 1e-9) {
      if (a.mgdl < lowMgDl) lowTime += dt;
      else if (a.mgdl > highMgDl) highTime += dt;
      else inRangeTime += dt;
      continue;
    }

    const cuts = [0, 1];
    const sLow = (lowMgDl - a.mgdl) / dv;
    const sHigh = (highMgDl - a.mgdl) / dv;
    if (sLow > 1e-9 && sLow < 1 - 1e-9) cuts.push(sLow);
    if (sHigh > 1e-9 && sHigh < 1 - 1e-9) cuts.push(sHigh);
    cuts.sort((u, v) => u - v);

    for (let k = 1; k < cuts.length; k += 1) {
      const sa = cuts[k - 1];
      const sb = cuts[k];
      const segDt = (sb - sa) * dt;
      if (segDt <= 0) continue;
      const vMid = a.mgdl + ((sa + sb) * 0.5) * dv;
      if (vMid < lowMgDl) lowTime += segDt;
      else if (vMid > highMgDl) highTime += segDt;
      else inRangeTime += segDt;
    }
  }

  const totalTime = lowTime + inRangeTime + highTime;
  if (totalTime <= 0) {
    return { hasData: false, inRangePct: 0, lowPct: 0, highPct: 0 };
  }

  const inRangeExact = (inRangeTime / totalTime) * 100;
  const lowExact = (lowTime / totalTime) * 100;
  const highExact = (highTime / totalTime) * 100;
  let inRangePct = Math.floor(inRangeExact);
  let lowPct = Math.floor(lowExact);
  let highPct = Math.floor(highExact);
  const remainder = 100 - (inRangePct + lowPct + highPct);
  let inRangeFrac = inRangeExact - inRangePct;
  let lowFrac = lowExact - lowPct;
  let highFrac = highExact - highPct;
  for (let step = 0; step < remainder; step += 1) {
    if (inRangeFrac >= lowFrac && inRangeFrac >= highFrac) {
      inRangePct += 1;
      inRangeFrac = -1;
    } else if (lowFrac >= highFrac) {
      lowPct += 1;
      lowFrac = -1;
    } else {
      highPct += 1;
      highFrac = -1;
    }
  }
  return { hasData: true, inRangePct, lowPct, highPct };
}

export function filterPointsByHours(
  points: GlucosePoint[],
  hours: number,
  nowMs: number = Date.now(),
): GlucosePoint[] {
  if (points.length === 0) return [];
  const clampedHours = Math.max(1, Math.min(24, Math.round(hours)));
  const latestTs = Math.max(nowMs, points[points.length - 1].timestamp);
  const cutoff = latestTs - clampedHours * 3600_000;
  const filtered = points.filter((p) => p.timestamp >= cutoff);
  return filtered.length > 0 ? filtered : points.slice(-1);
}

export function generateSimulatedSeries(
  preset: SimulationPreset,
  hours = 24,
): {
  points: GlucosePoint[];
  currentTrend: TrendCode;
} {
  const now = Date.now();
  const count = Math.max(8, Math.round(hours * 4)); // every 15 min up to 24h
  const intervalMs = 15 * 60 * 1000;
  const points: GlucosePoint[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const t = now - i * intervalMs;
    const progress = (count - 1 - i) / (count - 1); // 0 .. 1
    let mgdl = 112;

    if (preset === 'stable') {
      mgdl = 108 + Math.sin(progress * Math.PI * 3.5) * 14 + Math.cos(progress * 9) * 5;
    } else if (preset === 'rising') {
      const mealBump = Math.max(0, progress - 0.65) * 210;
      const surge = i === 1 ? 22 : i === 0 ? 72 : 0;
      mgdl = 100 + Math.sin(progress * Math.PI * 2) * 10 + mealBump + surge;
    } else if (preset === 'dropping') {
      const drop = Math.max(0, progress - 0.58) * 110;
      const steepDrop = i === 1 ? 18 : i === 0 ? 68 : 0;
      mgdl = 152 + Math.sin(progress * Math.PI * 2.5) * 8 - drop - steepDrop;
    } else if (preset === 'high') {
      mgdl = 165 + Math.sin(progress * Math.PI * 2.2) * 35 + progress * 48;
    }

    mgdl = Math.max(46, Math.min(310, Math.round(mgdl)));
    points.push({ timestamp: t, mgdl });
  }

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const diff = last.mgdl - prev.mgdl;
  let currentTrend: TrendCode = 3;
  if (diff >= 18) currentTrend = 5;
  else if (diff >= 7) currentTrend = 4;
  else if (diff <= -18) currentTrend = 1;
  else if (diff <= -7) currentTrend = 2;

  last.trend = currentTrend;

  return { points, currentTrend };
}

export function parseLluTimestamp(ts?: string, isUtc = false): number | null {
  if (!ts) return null;
  const trimmed = ts.trim();
  if (!trimmed) return null;

  // Locale-independent US format: M/d/yyyy h:mm(:ss)? AM/PM (returned by LibreLinkUp)
  const usMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(trimmed);
  if (usMatch) {
    const month = Number(usMatch[1]);
    const day = Number(usMatch[2]);
    const year = Number(usMatch[3]);
    let hour = Number(usMatch[4]);
    const minute = Number(usMatch[5]);
    const second = usMatch[6] ? Number(usMatch[6]) : 0;
    const mer = usMatch[7].toUpperCase();
    if (mer === 'PM' && hour < 12) hour += 12;
    if (mer === 'AM' && hour === 12) hour = 0;
    if (isUtc) {
      return Date.UTC(year, month - 1, day, hour, minute, second);
    }
    return new Date(year, month - 1, day, hour, minute, second).getTime();
  }

  // Locale-independent ISO format: yyyy-MM-dd[T ]HH:mm(:ss)?(.sss)?(Z|[+-]HH:?MM)?
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?(Z|[+-]\d{2}:?\d{2})?$/i.exec(trimmed);
  if (isoMatch) {
    if (isoMatch[8]) {
      const parsedIso = Date.parse(trimmed.replace(' ', 'T'));
      if (!Number.isNaN(parsedIso)) return parsedIso;
    } else {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      const hour = Number(isoMatch[4]);
      const minute = Number(isoMatch[5]);
      const second = isoMatch[6] ? Number(isoMatch[6]) : 0;
      const ms = isoMatch[7] ? Number(isoMatch[7].slice(0, 3).padEnd(3, '0')) : 0;
      if (isUtc) {
        return Date.UTC(year, month - 1, day, hour, minute, second, ms);
      }
      return new Date(year, month - 1, day, hour, minute, second, ms).getTime();
    }
  }

  const normalized = isUtc && !/UTC|GMT|Z$/i.test(trimmed) ? `${trimmed} UTC` : trimmed;
  const parsed = Date.parse(normalized);
  if (!Number.isNaN(parsed)) return parsed;
  const fallback = new Date(trimmed.replace(' ', 'T')).getTime();
  return Number.isNaN(fallback) ? null : fallback;
}

export function formatReadingAge(
  timestampMs: number,
  nowMs: number = Date.now(),
  mode: AgeDisplayMode = 'minutes',
): {
  long: string;
  noPrefixLong: string;
  compact: string;
  minutes: number;
} {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  const diffMin = Math.floor(diffSec / 60);

  if (mode === 'seconds' && diffSec < 60) {
    return {
      long: `před ${diffSec} s`,
      noPrefixLong: `${diffSec} s`,
      compact: `${diffSec} s`,
      minutes: 0,
    };
  }

  if (diffMin < 60) {
    return {
      long: `před ${diffMin} min`,
      noPrefixLong: `${diffMin} min`,
      compact: `${diffMin} m`,
      minutes: diffMin,
    };
  }

  const hours = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  return {
    long: remMin > 0 ? `před ${hours} h ${remMin} m` : `před ${hours} h`,
    noPrefixLong: remMin > 0 ? `${hours} h ${remMin} m` : `${hours} h`,
    compact: remMin > 0 ? `${hours} h ${remMin} m` : `${hours} h`,
    minutes: diffMin,
  };
}

export interface ChartCoordinatePoint {
  x: number;
  y: number;
  timestampMs: number;
}

export function buildSmoothChartPath(
  points: ChartCoordinatePoint[],
  plotW: number,
  padTop: number,
  plotBottom: number,
): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  }

  const segments: ChartCoordinatePoint[][] = [];
  let currentSeg: ChartCoordinatePoint[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (points[i].timestampMs - points[i - 1].timestampMs > TIR_MAX_GAP_MS) {
      segments.push(currentSeg);
      currentSeg = [];
    }
    currentSeg.push(points[i]);
  }
  if (currentSeg.length > 0) segments.push(currentSeg);

  const clampY = (y: number): number => Math.max(padTop, Math.min(plotBottom, y));
  const minStepPx = Math.max(6.0, plotW / 90.0);
  const subPaths: string[] = [];

  for (const segPts of segments) {
    if (segPts.length === 1) {
      subPaths.push(`M ${segPts[0].x.toFixed(2)} ${segPts[0].y.toFixed(2)}`);
      continue;
    }

    // 1. Horizontal density clustering so 1-min live clusters don't compress into sub-pixel sawtooths
    const first = segPts[0];
    const last = segPts[segPts.length - 1];
    let clustered: ChartCoordinatePoint[];

    if (segPts.length > 2 && last.x - first.x > minStepPx * 1.1) {
      const startInteriorX = first.x + minStepPx * 0.55;
      const endInteriorX = last.x - minStepPx * 0.55;
      const buckets = new Map<number, { sumX: number; sumY: number; sumTs: number; count: number }>();

      for (let i = 1; i < segPts.length - 1; i++) {
        const pt = segPts[i];
        if (pt.x < startInteriorX || pt.x > endInteriorX) continue;
        const bucketIdx = Math.floor((pt.x - startInteriorX) / minStepPx);
        const existing = buckets.get(bucketIdx);
        if (existing) {
          existing.sumX += pt.x;
          existing.sumY += pt.y;
          existing.sumTs += pt.timestampMs;
          existing.count += 1;
        } else {
          buckets.set(bucketIdx, { sumX: pt.x, sumY: pt.y, sumTs: pt.timestampMs, count: 1 });
        }
      }

      clustered = [first];
      const sortedKeys = Array.from(buckets.keys()).sort((a, b) => a - b);
      for (const key of sortedKeys) {
        const b = buckets.get(key)!;
        clustered.push({
          x: b.sumX / b.count,
          y: b.sumY / b.count,
          timestampMs: b.sumTs / b.count,
        });
      }
      clustered.push(last);
    } else {
      clustered = segPts.map((p) => ({ ...p }));
    }

    // 2. Soften integer ±1-3 mg/dl quantization jitter strictly on dense (< 210s) 1-min live segments
    const softened = clustered.map((p) => ({ ...p }));
    if (clustered.length >= 3) {
      for (let i = 1; i < clustered.length - 1; i++) {
        const dtPrev = clustered[i].timestampMs - clustered[i - 1].timestampMs;
        const dtNext = clustered[i + 1].timestampMs - clustered[i].timestampMs;
        if (dtPrev > 0 && dtNext > 0 && dtPrev < 210_000 && dtNext < 210_000) {
          softened[i].y = clampY(
            0.2 * clustered[i - 1].y + 0.6 * clustered[i].y + 0.2 * clustered[i + 1].y,
          );
        }
      }
    }

    // 3. Enforce strictly increasing X (>= 0.5 px) while keeping the final anchor point
    const clean: ChartCoordinatePoint[] = [softened[0]];
    for (let i = 1; i < softened.length; i++) {
      const pt = softened[i];
      const prev = clean[clean.length - 1];
      if (pt.x - prev.x >= 0.5) {
        clean.push(pt);
      } else if (i === softened.length - 1 && clean.length >= 2 && pt.x - clean[clean.length - 2].x >= 0.5) {
        clean[clean.length - 1] = pt;
      }
    }

    if (clean.length < 2) {
      subPaths.push(`M ${clean[0].x.toFixed(2)} ${clean[0].y.toFixed(2)}`);
      continue;
    }
    if (clean.length === 2) {
      subPaths.push(
        `M ${clean[0].x.toFixed(2)} ${clean[0].y.toFixed(2)} L ${clean[1].x.toFixed(2)} ${clean[1].y.toFixed(2)}`,
      );
      continue;
    }

    // 4. Steffen monotone cubic Hermite spline -> cubic Bézier segments (C1 smooth, zero overshoot)
    const n = clean.length;
    const h: number[] = new Array(n - 1);
    const d: number[] = new Array(n - 1);
    for (let k = 0; k < n - 1; k++) {
      h[k] = clean[k + 1].x - clean[k].x;
      d[k] = (clean[k + 1].y - clean[k].y) / h[k];
    }

    const m: number[] = new Array(n);
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let k = 1; k < n - 1; k++) {
      if (d[k - 1] * d[k] <= 0) {
        m[k] = 0;
      } else {
        const p = (d[k - 1] * h[k] + d[k] * h[k - 1]) / (h[k - 1] + h[k]);
        const maxSlope = 2 * Math.min(Math.abs(d[k - 1]), Math.abs(d[k]));
        m[k] = Math.sign(d[k]) * Math.min(Math.abs(p), maxSlope);
      }
    }

    const parts: string[] = [`M ${clean[0].x.toFixed(2)} ${clean[0].y.toFixed(2)}`];
    for (let k = 0; k < n - 1; k++) {
      const h3 = h[k] / 3;
      const c1x = clean[k].x + h3;
      const c1y = clampY(clean[k].y + h3 * m[k]);
      const c2x = clean[k + 1].x - h3;
      const c2y = clampY(clean[k + 1].y - h3 * m[k + 1]);
      parts.push(
        `C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${clean[k + 1].x.toFixed(2)} ${clean[k + 1].y.toFixed(2)}`,
      );
    }

    subPaths.push(parts.join(' '));
  }

  return subPaths.join(' ');
}

