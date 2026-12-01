import type {
  AgeDisplayMode,
  AlarmDirection,
  GlucosePoint,
  GlucoseUnit,
  GlycemicStatus,
  SimulationPreset,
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
  return Math.max(1, Math.min(10, Math.round(minutes)));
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

export function getTrendInfo(trend?: number): {
  code: TrendCode;
  arrow: string;
  label: string;
} {
  switch (trend) {
    case 1:
      return { code: 1, arrow: '↓', label: 'Rychle klesá' };
    case 2:
      return { code: 2, arrow: '↘', label: 'Mírně klesá' };
    case 4:
      return { code: 4, arrow: '↗', label: 'Mírně stoupá' };
    case 5:
      return { code: 5, arrow: '↑', label: 'Rychle stoupá' };
    case 3:
    default:
      return { code: 3, arrow: '→', label: 'Stabilní' };
  }
}

export function getAlarmDirection(
  mgdl: number,
  lowThresholdMgDl: number,
  highThresholdMgDl: number,
): AlarmDirection {
  if (mgdl < 54) return 'critical_low';
  if (mgdl < lowThresholdMgDl) return 'low';
  if (mgdl > highThresholdMgDl) return 'high';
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
      const mealBump = Math.max(0, progress - 0.65) * 260;
      mgdl = 102 + Math.sin(progress * Math.PI * 2) * 10 + mealBump;
    } else if (preset === 'dropping') {
      const drop = Math.max(0, progress - 0.58) * 175;
      mgdl = 136 + Math.sin(progress * Math.PI * 2.5) * 8 - drop;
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
