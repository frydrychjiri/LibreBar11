export type SeasonalThemeId = 'none' | 'christmas' | 'new_year';
export type SeasonalThemePreview = 'auto' | SeasonalThemeId;
export type SeasonalGlycemicTone = 'neutral' | 'low' | 'in_range' | 'high';

export interface SeasonalThemeRule {
  id: SeasonalThemeId;
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  specificYear?: number;
}

const DEFAULT_RULES: SeasonalThemeRule[] = [
  { id: 'christmas', startMonth: 12, startDay: 21, endMonth: 12, endDay: 30 },
  { id: 'new_year', startMonth: 12, startDay: 31, endMonth: 1, endDay: 1 },
];

function isDateInRule(month: number, day: number, rule: SeasonalThemeRule): boolean {
  const cur = month * 100 + day;
  const start = rule.startMonth * 100 + rule.startDay;
  const end = rule.endMonth * 100 + rule.endDay;
  if (start <= end) {
    return cur >= start && cur <= end;
  }
  return cur >= start || cur <= end;
}

export function getActiveSeasonalTheme(
  now: Date = new Date(),
  rules: SeasonalThemeRule[] = DEFAULT_RULES,
): SeasonalThemeId {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  for (const rule of rules) {
    if (rule.specificYear != null && rule.specificYear === year && isDateInRule(month, day, rule)) {
      return rule.id;
    }
  }
  for (const rule of rules) {
    if (rule.specificYear == null && isDateInRule(month, day, rule)) {
      return rule.id;
    }
  }
  return 'none';
}

export function getUpcomingNewYear(now: Date = new Date()): number {
  const month = now.getMonth() + 1;
  return month === 12 ? now.getFullYear() + 1 : now.getFullYear();
}

export function resolveSeasonalGlycemicTone(params: {
  suppressVisual: boolean;
  mgDl: number;
  targetLowMgDl: number;
  targetHighMgDl: number;
  lowThresholdMgDl: number;
  highThresholdMgDl: number;
  hasActiveAlarm: boolean;
}): SeasonalGlycemicTone {
  if (params.suppressVisual || !Number.isFinite(params.mgDl) || params.mgDl <= 0) {
    return 'neutral';
  }
  const isAlarmLow =
    params.hasActiveAlarm && (params.mgDl < 54 || params.mgDl <= params.lowThresholdMgDl);
  const isAlarmHigh =
    params.hasActiveAlarm && !isAlarmLow && params.mgDl >= params.highThresholdMgDl;
  const showLow = isAlarmLow || (!isAlarmHigh && params.mgDl < params.targetLowMgDl);
  const showHigh = !isAlarmLow && (isAlarmHigh || params.mgDl > params.targetHighMgDl);
  if (showLow) return 'low';
  if (showHigh) return 'high';
  return 'in_range';
}

export function resolveNewYearBurstColor(
  tone: SeasonalGlycemicTone,
  themeKind: 'dark' | 'light' | 'oled',
): string {
  switch (tone) {
    case 'low':
      return themeKind === 'oled' ? '#C94A4A' : themeKind === 'light' ? '#DC2626' : '#F43F5E';
    case 'high':
      return themeKind === 'oled' ? '#C98A2E' : themeKind === 'light' ? '#D97706' : '#F59E0B';
    case 'in_range':
      return themeKind === 'oled' ? '#3BA55C' : themeKind === 'light' ? '#10915A' : '#34D399';
    default:
      return themeKind === 'light' ? '#64748B' : '#CBD5E1';
  }
}
