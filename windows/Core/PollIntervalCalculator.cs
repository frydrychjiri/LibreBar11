using System;

namespace LibreBar11.Core;

/// <summary>Výpočet doby čekání do dalšího stažení dat, včetně prodloužení po opakovaných chybách.</summary>
public static class PollIntervalCalculator
{
    public static TimeSpan Compute(int baseSeconds, int consecutiveFailures, bool isRateLimited)
    {
        if (consecutiveFailures <= 1 || isRateLimited)
            return TimeSpan.FromSeconds(baseSeconds);

        // Horní mez nesmí být menší než základní interval (Math.Clamp by jinak vyhodil výjimku).
        int backoffSec = Math.Clamp(baseSeconds * Math.Min(consecutiveFailures, 2), baseSeconds, Math.Max(baseSeconds, 120));
        return TimeSpan.FromSeconds(backoffSec);
    }
}
