using System;

namespace LibreBar11.Core;

/// <summary>Druh aktuálně aktivního alarmu.</summary>
public enum AlarmKind { None, Low, CriticalLow, High }

/// <summary>Nastavení, které ovlivňuje vyhodnocení alarmů (bez závislosti na oknech a konfiguraci aplikace).</summary>
public readonly record struct AlarmSettings(
    bool EnableAlarms,
    int LowThresholdMgDl,
    int HighThresholdMgDl,
    int StaleMinutes,
    bool EnableStaleGrayout,
    bool CriticalLowRealert = false);

/// <summary>Údaje o posledním měření potřebné pro vyhodnocení alarmu.</summary>
public readonly record struct ReadingSnapshot(int ValueMgDl, int AgeMinutes, bool IsSensorExpired);

/// <summary>Stav alarmu jednoho sledovaného profilu včetně odložení.</summary>
public readonly record struct AlarmState(
    AlarmKind Active,
    bool LowSnoozedUntilNextCross,
    bool HighSnoozedUntilNextCross,
    DateTimeOffset? SnoozeUntilUtc,
    AlarmKind TimedSnoozeDirection = AlarmKind.None,
    DateTimeOffset? CriticalLowSnoozeUntilUtc = null)
{
    public static AlarmState None => new(AlarmKind.None, false, false, null, AlarmKind.None, null);
}

/// <summary>
/// Čistá pravidla alarmů (prahy, potlačení při starých datech nebo vypršeném senzoru, odložení).
/// Bez závislosti na WPF, síti i hodinách (čas se předává zvenku), takže jde o ni psát automatické testy.
/// </summary>
public static class AlarmEngine
{
    /// <summary>Pod touto hodnotou (mg/dl, tedy 3,0 mmol/l) se alarm považuje za kritickou hypoglykémii.</summary>
    public const int CriticalLowThresholdMgDl = 54;

    /// <summary>Maximální doba časového odložení kriticky nízké glykémie při zapnuté volbě CriticalLowRealert.</summary>
    public const int MaxCriticalLowSnoozeMinutes = 15;

    /// <summary>
    /// Po tuto dobu výpadku / stáří dat (v minutách od posledního čerstvého měření) se ponechává
    /// odložení „do dalšího překročení“ i platné časové odložení / cooldown prediktivního alarmu.
    /// Při delším výpadku se odložení „do dalšího překročení“ vymaže.
    /// </summary>
    public const int MaxSnoozeRetentionOutageMinutes = 60;

    public static int ResolveSnoozeMinutes(AlarmKind kind, int configuredSnoozeMinutes, bool criticalLowRealert)
    {
        int clamped = Math.Max(1, configuredSnoozeMinutes);
        return (criticalLowRealert && kind == AlarmKind.CriticalLow)
            ? Math.Min(clamped, MaxCriticalLowSnoozeMinutes)
            : clamped;
    }

    public static bool ShouldClearSnoozeDuringOutage(ReadingSnapshot? reading) =>
        reading is not { } r || r.AgeMinutes > MaxSnoozeRetentionOutageMinutes;

    public static bool ShouldRetainPredictiveCooldown(
        ReadingSnapshot? reading,
        DateTimeOffset? cooldownUntilUtc,
        DateTimeOffset nowUtc)
    {
        if (!cooldownUntilUtc.HasValue || nowUtc >= cooldownUntilUtc.Value)
            return false;
        return !ShouldClearSnoozeDuringOutage(reading);
    }

    public static bool IsLowKind(AlarmKind kind) => kind is AlarmKind.Low or AlarmKind.CriticalLow;

    public static bool IsSameDirection(AlarmKind a, AlarmKind b) =>
        (IsLowKind(a) && IsLowKind(b)) || (a == AlarmKind.High && b == AlarmKind.High);

    private static AlarmKind NormalizeDirection(AlarmKind kind) =>
        IsLowKind(kind) ? AlarmKind.Low : (kind == AlarmKind.High ? AlarmKind.High : AlarmKind.None);

    /// <summary>Zešednutí a potlačení alarmů: stará data (je-li zapnuté zešednutí) nebo stará data po vypršení senzoru.</summary>
    public static bool IsVisualSuppressed(bool isStale, bool isExpired, bool enableStaleGrayout) =>
        isStale && (enableStaleGrayout || isExpired);

    public static bool IsSuppressed(ReadingSnapshot? reading, AlarmSettings settings)
    {
        if (reading is not { } r) return true;
        bool isStale = r.AgeMinutes >= settings.StaleMinutes;
        return IsVisualSuppressed(isStale, r.IsSensorExpired, settings.EnableStaleGrayout);
    }

    public static AlarmKind Evaluate(int mgdl, AlarmSettings settings)
    {
        if (!settings.EnableAlarms) return AlarmKind.None;
        if (mgdl < CriticalLowThresholdMgDl) return AlarmKind.CriticalLow;
        if (mgdl <= settings.LowThresholdMgDl) return AlarmKind.Low;
        if (mgdl >= settings.HighThresholdMgDl) return AlarmKind.High;
        return AlarmKind.None;
    }

    /// <summary>Nový stav alarmu po načtení měření (nebo po jeho zestárnutí).</summary>
    public static AlarmState Update(AlarmState current, ReadingSnapshot? reading, AlarmSettings settings, DateTimeOffset? nowUtc = null)
    {
        if (reading is not { } r) return AlarmState.None;

        if (IsSuppressed(reading, settings))
        {
            if (ShouldClearSnoozeDuringOutage(reading))
                return AlarmState.None;

            bool retainTimed =
                current.SnoozeUntilUtc.HasValue &&
                (!nowUtc.HasValue || nowUtc.Value < current.SnoozeUntilUtc.Value);
            AlarmKind retainedDir = retainTimed
                ? (current.TimedSnoozeDirection != AlarmKind.None ? NormalizeDirection(current.TimedSnoozeDirection) : NormalizeDirection(current.Active))
                : AlarmKind.None;
            if (retainedDir == AlarmKind.None)
                retainTimed = false;

            DateTimeOffset? retainedCritical =
                settings.CriticalLowRealert &&
                current.CriticalLowSnoozeUntilUtc.HasValue &&
                (!nowUtc.HasValue || nowUtc.Value < current.CriticalLowSnoozeUntilUtc.Value)
                    ? current.CriticalLowSnoozeUntilUtc
                    : null;

            return new AlarmState(
                Active: AlarmKind.None,
                LowSnoozedUntilNextCross: current.LowSnoozedUntilNextCross,
                HighSnoozedUntilNextCross: current.HighSnoozedUntilNextCross,
                SnoozeUntilUtc: retainTimed ? current.SnoozeUntilUtc : null,
                TimedSnoozeDirection: retainTimed ? retainedDir : AlarmKind.None,
                CriticalLowSnoozeUntilUtc: retainedCritical);
        }

        AlarmKind newAlarm = Evaluate(r.ValueMgDl, settings);

        if (!settings.CriticalLowRealert)
        {
            bool lowSnoozedLegacy = IsLowKind(newAlarm) && current.LowSnoozedUntilNextCross;
            bool highSnoozedLegacy = newAlarm == AlarmKind.High && current.HighSnoozedUntilNextCross;

            AlarmKind effectiveSnoozeDirLegacy = current.TimedSnoozeDirection != AlarmKind.None
                ? current.TimedSnoozeDirection
                : current.Active;
            bool keepTimedSnoozeLegacy =
                newAlarm != AlarmKind.None &&
                current.SnoozeUntilUtc.HasValue &&
                (!nowUtc.HasValue || nowUtc.Value < current.SnoozeUntilUtc.Value) &&
                effectiveSnoozeDirLegacy != AlarmKind.None &&
                IsSameDirection(newAlarm, effectiveSnoozeDirLegacy);

            DateTimeOffset? snoozeUntilLegacy = keepTimedSnoozeLegacy ? current.SnoozeUntilUtc : null;
            AlarmKind timedSnoozeDirLegacy = keepTimedSnoozeLegacy ? NormalizeDirection(effectiveSnoozeDirLegacy) : AlarmKind.None;
            return new AlarmState(newAlarm, lowSnoozedLegacy, highSnoozedLegacy, snoozeUntilLegacy, timedSnoozeDirLegacy, null);
        }

        if (newAlarm == AlarmKind.None)
            return AlarmState.None;

        bool lowSnoozed = IsLowKind(newAlarm) && current.LowSnoozedUntilNextCross;
        bool highSnoozed = newAlarm == AlarmKind.High && current.HighSnoozedUntilNextCross;

        bool criticalSnoozeStillValid =
            IsLowKind(newAlarm) &&
            current.CriticalLowSnoozeUntilUtc.HasValue &&
            (!nowUtc.HasValue || nowUtc.Value < current.CriticalLowSnoozeUntilUtc.Value);
        DateTimeOffset? criticalSnoozeUntil = criticalSnoozeStillValid ? current.CriticalLowSnoozeUntilUtc : null;

        AlarmKind effectiveSnoozeDir = current.TimedSnoozeDirection != AlarmKind.None
            ? current.TimedSnoozeDirection
            : current.Active;
        bool keepTimedSnooze =
            newAlarm != AlarmKind.CriticalLow &&
            current.SnoozeUntilUtc.HasValue &&
            (!nowUtc.HasValue || nowUtc.Value < current.SnoozeUntilUtc.Value) &&
            effectiveSnoozeDir != AlarmKind.None &&
            IsSameDirection(newAlarm, effectiveSnoozeDir);

        DateTimeOffset? snoozeUntil = keepTimedSnooze ? current.SnoozeUntilUtc : null;
        AlarmKind timedSnoozeDir = keepTimedSnooze ? NormalizeDirection(effectiveSnoozeDir) : AlarmKind.None;
        return new AlarmState(newAlarm, lowSnoozed, highSnoozed, snoozeUntil, timedSnoozeDir, criticalSnoozeUntil);
    }

    public static bool IsSnoozedUntilNextCross(AlarmState state, bool criticalLowRealert = false) => state.Active switch
    {
        AlarmKind.CriticalLow => !criticalLowRealert && state.LowSnoozedUntilNextCross,
        AlarmKind.Low => state.LowSnoozedUntilNextCross,
        AlarmKind.High => state.HighSnoozedUntilNextCross,
        _ => false
    };

    public static DateTimeOffset? GetActiveTimedSnoozeUntilUtc(AlarmState state, DateTimeOffset nowUtc, bool criticalLowRealert = false)
    {
        if (criticalLowRealert && IsLowKind(state.Active))
        {
            bool criticalActive = state.CriticalLowSnoozeUntilUtc.HasValue && nowUtc < state.CriticalLowSnoozeUntilUtc.Value;
            if (state.Active == AlarmKind.CriticalLow)
                return criticalActive ? state.CriticalLowSnoozeUntilUtc : null;

            DateTimeOffset? best = criticalActive ? state.CriticalLowSnoozeUntilUtc : null;
            AlarmKind dirLow = state.TimedSnoozeDirection != AlarmKind.None ? state.TimedSnoozeDirection : state.Active;
            if (state.SnoozeUntilUtc.HasValue && nowUtc < state.SnoozeUntilUtc.Value &&
                dirLow != AlarmKind.None && IsSameDirection(state.Active, dirLow))
            {
                if (!best.HasValue || state.SnoozeUntilUtc.Value > best.Value)
                    best = state.SnoozeUntilUtc;
            }
            return best;
        }

        if (!state.SnoozeUntilUtc.HasValue || nowUtc >= state.SnoozeUntilUtc.Value) return null;
        AlarmKind effectiveDir = state.TimedSnoozeDirection != AlarmKind.None
            ? state.TimedSnoozeDirection
            : state.Active;
        return (effectiveDir != AlarmKind.None && IsSameDirection(state.Active, effectiveDir))
            ? state.SnoozeUntilUtc
            : null;
    }

    public static bool IsTimedSnoozeActive(AlarmState state, DateTimeOffset nowUtc, bool criticalLowRealert = false) =>
        GetActiveTimedSnoozeUntilUtc(state, nowUtc, criticalLowRealert).HasValue;

    /// <summary>Je alarm aktivní a neodložený (pro zvuk, notifikace a banner bez ohledu na vizuální efekt widgetu)?</summary>
    public static bool IsAlertActive(AlarmState state, bool isSuppressed, bool enableAlarms, DateTimeOffset nowUtc, bool criticalLowRealert = false) =>
        !isSuppressed &&
        state.Active != AlarmKind.None &&
        !IsSnoozedUntilNextCross(state, criticalLowRealert) &&
        !IsTimedSnoozeActive(state, nowUtc, criticalLowRealert) &&
        enableAlarms;

    /// <summary>Má se právě teď zobrazovat vizuální upozornění widgetu (blikání / rozsvícení)?</summary>
    public static bool IsVisualAlertActive(AlarmState state, bool isSuppressed, bool enableVisualAlarm, DateTimeOffset nowUtc, bool criticalLowRealert = false) =>
        IsAlertActive(state, isSuppressed, enableVisualAlarm, nowUtc, criticalLowRealert);

    /// <summary>Potvrzení alarmu „do návratu do normy“. Vrací false, pokud není co potvrdit.</summary>
    public static bool TryAcknowledgeUntilNormal(AlarmState current, bool isSuppressed, out AlarmState next) =>
        TryAcknowledgeUntilNormal(current, isSuppressed, DateTimeOffset.UtcNow, MaxCriticalLowSnoozeMinutes, criticalLowRealert: false, out next);

    /// <summary>
    /// Potvrzení alarmu „do návratu do normy“. Při zapnutém CriticalLowRealert se kriticky nízký alarm
    /// vždy odloží pouze na čas (nejvýše 15 minut) a původní odložení nízké glykémie zůstane zachováno.
    /// </summary>
    public static bool TryAcknowledgeUntilNormal(
        AlarmState current,
        bool isSuppressed,
        DateTimeOffset nowUtc,
        int snoozeMinutes,
        bool criticalLowRealert,
        out AlarmState next)
    {
        next = current;
        if (current.Active == AlarmKind.None || isSuppressed) return false;

        if (criticalLowRealert && current.Active == AlarmKind.CriticalLow)
            return TrySnoozeForMinutes(current, isSuppressed, nowUtc, snoozeMinutes, criticalLowRealert: true, out next);

        bool low = current.LowSnoozedUntilNextCross;
        bool high = current.HighSnoozedUntilNextCross;
        if (IsLowKind(current.Active)) low = true;
        else if (current.Active == AlarmKind.High) high = true;

        next = current with
        {
            LowSnoozedUntilNextCross = low,
            HighSnoozedUntilNextCross = high,
            SnoozeUntilUtc = null,
            TimedSnoozeDirection = AlarmKind.None,
            CriticalLowSnoozeUntilUtc = null
        };
        return true;
    }

    /// <summary>Odložení alarmu na nastavený počet minut (nejméně 1). Vrací false, pokud není co odložit.</summary>
    public static bool TrySnoozeForMinutes(AlarmState current, bool isSuppressed, DateTimeOffset nowUtc, int snoozeMinutes, out AlarmState next) =>
        TrySnoozeForMinutes(current, isSuppressed, nowUtc, snoozeMinutes, criticalLowRealert: false, out next);

    /// <summary>
    /// Odložení alarmu na nastavený počet minut (nejméně 1). Při zapnutém CriticalLowRealert se kriticky nízký alarm
    /// omezí na nejvýše 15 minut a nezasáhne do uloženého odložení „do dalšího překročení“ běžné nízké glykémie.
    /// </summary>
    public static bool TrySnoozeForMinutes(
        AlarmState current,
        bool isSuppressed,
        DateTimeOffset nowUtc,
        int snoozeMinutes,
        bool criticalLowRealert,
        out AlarmState next)
    {
        next = current;
        if (current.Active == AlarmKind.None || isSuppressed) return false;

        if (criticalLowRealert && current.Active == AlarmKind.CriticalLow)
        {
            int effectiveMinutes = ResolveSnoozeMinutes(AlarmKind.CriticalLow, snoozeMinutes, criticalLowRealert: true);
            next = current with
            {
                SnoozeUntilUtc = null,
                TimedSnoozeDirection = AlarmKind.None,
                CriticalLowSnoozeUntilUtc = nowUtc.AddMinutes(effectiveMinutes)
            };
            return true;
        }

        bool low = current.LowSnoozedUntilNextCross;
        bool high = current.HighSnoozedUntilNextCross;
        if (IsLowKind(current.Active)) low = false;
        else if (current.Active == AlarmKind.High) high = false;

        next = current with
        {
            LowSnoozedUntilNextCross = low,
            HighSnoozedUntilNextCross = high,
            SnoozeUntilUtc = nowUtc.AddMinutes(Math.Max(1, snoozeMinutes)),
            TimedSnoozeDirection = NormalizeDirection(current.Active),
            CriticalLowSnoozeUntilUtc = null
        };
        return true;
    }
}

/// <summary>Životnost senzoru: Libre senzor podle nastavení 14 nebo 15 dní, Dexcom se nepočítá.</summary>
public static class SensorLifetime
{
    public static int TotalDays(int configuredDurationDays) => configuredDurationDays == 14 ? 14 : 15;

    public static TimeSpan? Remaining(DateTimeOffset? activationUtc, int durationDays, DateTimeOffset nowUtc, bool isDexcom)
    {
        if (isDexcom || !activationUtc.HasValue) return null;
        return activationUtc.Value.AddDays(TotalDays(durationDays)) - nowUtc;
    }

    public static bool IsExpired(DateTimeOffset? activationUtc, int durationDays, DateTimeOffset nowUtc, bool isDexcom)
    {
        if (isDexcom) return false;
        var remaining = Remaining(activationUtc, durationDays, nowUtc, isDexcom);
        return remaining.HasValue && remaining.Value <= TimeSpan.Zero;
    }
}
