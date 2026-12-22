export type SeasonalThemeId = 'none' | 'christmas' | 'new_year';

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
