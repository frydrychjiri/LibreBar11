using System;
using System.Collections.Generic;

namespace LibreBar11.Services
{
    public enum SeasonalThemeId
    {
        None,
        Christmas,
        NewYear
    }

    public enum SeasonalGlycemicTone
    {
        Neutral,
        Low,
        InRange,
        High
    }

    public sealed record SeasonalThemeRule(
        SeasonalThemeId Id,
        int StartMonth,
        int StartDay,
        int EndMonth,
        int EndDay,
        int? SpecificYear = null
    );

    public static class SeasonalThemeService
    {
        private static readonly IReadOnlyList<SeasonalThemeRule> DefaultRules = new SeasonalThemeRule[]
        {
            new(SeasonalThemeId.Christmas, 12, 21, 12, 30),
            new(SeasonalThemeId.NewYear, 12, 31, 1, 1)
        };

        public static SeasonalThemeId GetActiveTheme(DateTime localNow)
        {
            return ResolveTheme(localNow, DefaultRules);
        }

        public static SeasonalThemeId ResolveTheme(DateTime localNow, IReadOnlyList<SeasonalThemeRule> rules)
        {
            if (rules == null || rules.Count == 0)
                return SeasonalThemeId.None;

            int year = localNow.Year;
            int currentKey = localNow.Month * 100 + localNow.Day;
            SeasonalThemeId? annualMatch = null;

            for (int i = 0; i < rules.Count; i++)
            {
                var rule = rules[i];
                if (!IsDateInRule(currentKey, rule))
                    continue;

                if (rule.SpecificYear.HasValue)
                {
                    if (rule.SpecificYear.Value == year)
                        return rule.Id;
                }
                else if (!annualMatch.HasValue)
                {
                    annualMatch = rule.Id;
                }
            }

            return annualMatch ?? SeasonalThemeId.None;
        }

        private static bool IsDateInRule(int currentKey, SeasonalThemeRule rule)
        {
            int startKey = rule.StartMonth * 100 + rule.StartDay;
            int endKey = rule.EndMonth * 100 + rule.EndDay;
            if (startKey <= endKey)
                return currentKey >= startKey && currentKey <= endKey;
            return currentKey >= startKey || currentKey <= endKey;
        }

        public static int GetUpcomingNewYear(DateTime localNow)
        {
            return localNow.Month == 12 ? localNow.Year + 1 : localNow.Year;
        }
    }
}
