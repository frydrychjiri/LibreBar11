import type {
  AgeDisplayMode,
  AlarmDirection,
  EffectiveTrendCode,
  GlucosePoint,
  GlucoseUnit,
  GlycemicStatus,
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
  if (params.sensorExpired) return official;
  if (params.ageMinutes >= Math.max(1, params.staleMinutes)) return official;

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
  return {
    inRangePct: Math.round((inRange / total) * 100),
    lowPct: Math.round((low / total) * 100),
    highPct: Math.round((high / total) * 100),
  };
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
