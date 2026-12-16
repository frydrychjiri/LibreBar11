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
    const val = (abs / 18.0182).toFixed(1).replace('.', ',');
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

export interface GlucosePredictionResult {
  available: boolean;
  slopeMgDlPerMin: number;
  predictedMgDl: number;
  projected60MgDl: number;
  minutesToCross: number | null;
  direction: PredictiveDirection;
}

function fitWeightedSlope(
  samples: Array<{ elapsedMin: number; mgdl: number }>,
  windowMaxMin: number,
): number | null {
  if (samples.length < 2) return null;
  const span = samples[samples.length - 1].elapsedMin - samples[0].elapsedMin;
  if (span < 5.0) return null;

  let sumW = 0;
  let sumWX = 0;
  let sumWY = 0;
  for (const s of samples) {
    const x = -s.elapsedMin;
    const norm = Math.max(0.08, 1.0 - s.elapsedMin / (windowMaxMin + 2.0));
    const w = norm * norm;
    sumW += w;
    sumWX += w * x;
    sumWY += w * s.mgdl;
  }
  if (sumW <= 0) return null;
  const meanX = sumWX / sumW;
  const meanY = sumWY / sumW;

  let num = 0;
  let den = 0;
  for (const s of samples) {
    const x = -s.elapsedMin;
    const norm = Math.max(0.08, 1.0 - s.elapsedMin / (windowMaxMin + 2.0));
    const w = norm * norm;
    const dx = x - meanX;
    num += w * dx * (s.mgdl - meanY);
    den += w * dx * dx;
  }
  if (den <= 1e-6) return null;
  return num / den;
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
}): GlucosePredictionResult {
  const leadMin = clampPredictiveLeadMinutes(params.leadMinutes);
  const emptyResult: GlucosePredictionResult = {
    available: false,
    slopeMgDlPerMin: 0,
    predictedMgDl: params.currentMgDl,
    projected60MgDl: params.currentMgDl,
    minutesToCross: null,
    direction: 'none',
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

  let slopeMgDlPerMin: number | null = null;
  const samples20 = collectSamples(20.0);
  if (samples20.length >= 3) {
    slopeMgDlPerMin = fitWeightedSlope(samples20, 20.0);
  }
  if (slopeMgDlPerMin === null) {
    const samples32 = collectSamples(32.0);
    if (samples32.length >= 2) {
      slopeMgDlPerMin = fitWeightedSlope(samples32, 32.0);
    }
  }

  if (slopeMgDlPerMin === null || !Number.isFinite(slopeMgDlPerMin)) {
    return emptyResult;
  }

  const projected60MgDl = Math.max(
    18,
    params.currentMgDl + slopeMgDlPerMin * PREDICTIVE_CHART_PROJECTION_MINUTES,
  );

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
  let predictedMgDl = Math.max(18, Math.round(params.currentMgDl + slopeMgDlPerMin * leadMin));

  if (actualAlarm === 'none' && !params.hasActiveStandardAlarm) {
    if (slopeMgDlPerMin < -0.05 && params.currentMgDl > evalLowMgDl) {
      const tCross = (evalLowMgDl - params.currentMgDl) / slopeMgDlPerMin;
      if (tCross > 0 && tCross <= leadMin) {
        direction = 'low';
        minutesToCross = Math.max(1, Math.min(leadMin, Math.ceil(tCross)));
        predictedMgDl = Math.max(18, Math.round(params.currentMgDl + slopeMgDlPerMin * minutesToCross));
      }
    } else if (slopeMgDlPerMin > 0.05 && params.currentMgDl < evalHighMgDl) {
      const tCross = (evalHighMgDl - params.currentMgDl) / slopeMgDlPerMin;
      if (tCross > 0 && tCross <= leadMin) {
        direction = 'high';
        minutesToCross = Math.max(1, Math.min(leadMin, Math.ceil(tCross)));
        predictedMgDl = Math.max(18, Math.round(params.currentMgDl + slopeMgDlPerMin * minutesToCross));
      }
    }
  }

  return {
    available: true,
    slopeMgDlPerMin,
    predictedMgDl,
    projected60MgDl,
    minutesToCross,
    direction,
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

export function computeTimeInRange(
  points: GlucosePoint[],
  lowMgDl: number,
  highMgDl: number,
): { inRangePct: number; lowPct: number; highPct: number } {
  if (points.length === 0) {
    return { inRangePct: 0, lowPct: 0, highPct: 0 };
  }
  let inRange = 0;
  let low = 0;
  let high = 0;
  for (const p of points) {
    if (p.mgdl < lowMgDl) low += 1;
    else if (p.mgdl > highMgDl) high += 1;
    else inRange += 1;
  }
  const total = points.length;
  const inRangeExact = (inRange / total) * 100;
  const lowExact = (low / total) * 100;
  const highExact = (high / total) * 100;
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
  return { inRangePct, lowPct, highPct };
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

export function parseLluTimestamp(ts?: string, isUtc = false): number {
  if (!ts) return Date.now();
  const normalized = isUtc && !/UTC|GMT|Z$/i.test(ts) ? `${ts} UTC` : ts;
  const parsed = Date.parse(normalized);
  if (!Number.isNaN(parsed)) return parsed;
  const fallback = new Date(ts.replace(' ', 'T')).getTime();
  return Number.isNaN(fallback) ? Date.now() : fallback;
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

  const clampY = (y: number): number => Math.max(padTop, Math.min(plotBottom, y));

  // 1. Horizontal density clustering so 1-min live clusters don't compress into sub-pixel sawtooths
  const minStepPx = Math.max(6.0, plotW / 90.0);
  const first = points[0];
  const last = points[points.length - 1];
  let clustered: ChartCoordinatePoint[];

  if (points.length > 2 && last.x - first.x > minStepPx * 1.1) {
    const startInteriorX = first.x + minStepPx * 0.55;
    const endInteriorX = last.x - minStepPx * 0.55;
    const buckets = new Map<number, { sumX: number; sumY: number; sumTs: number; count: number }>();

    for (let i = 1; i < points.length - 1; i++) {
      const pt = points[i];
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
    clustered = points.map((p) => ({ ...p }));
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
    return `M ${clean[0].x.toFixed(2)} ${clean[0].y.toFixed(2)}`;
  }
  if (clean.length === 2) {
    return `M ${clean[0].x.toFixed(2)} ${clean[0].y.toFixed(2)} L ${clean[1].x.toFixed(2)} ${clean[1].y.toFixed(2)}`;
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

  return parts.join(' ');
}

