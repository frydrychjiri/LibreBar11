using System;
using System.Globalization;

namespace LibreBar11.Core;

/// <summary>Zvukový kanál upozornění s pevnou prioritou (Nízká &gt; Vysoká &gt; Predikce).</summary>
public enum AlertSoundChannel
{
    None = 0,
    Predictive = 1,
    High = 2,
    Low = 3
}

/// <summary>
/// Čistá pravidla priority zvukových upozornění a opakování od konce předchozího přehrání.
/// </summary>
public static class AlertPolicy
{
    public static int ChannelPriority(AlertSoundChannel channel) => (int)channel;

    public static AlertSoundChannel FromAlarmState(AlarmKind activeAlarmKind, bool isAlarmUnacknowledged, bool isPredictiveActive)
    {
        if (isAlarmUnacknowledged)
        {
            if (AlarmEngine.IsLowKind(activeAlarmKind)) return AlertSoundChannel.Low;
            if (activeAlarmKind == AlarmKind.High) return AlertSoundChannel.High;
        }
        return isPredictiveActive ? AlertSoundChannel.Predictive : AlertSoundChannel.None;
    }

    public static bool ShouldInterrupt(AlertSoundChannel currentChannel, AlertSoundChannel incomingChannel) =>
        ChannelPriority(incomingChannel) > ChannelPriority(currentChannel);

    public static int ClampLowRepeatMinutes(int minutes)
    {
        if (minutes <= 0) return 0;
        if (minutes <= 7) return 5;
        if (minutes <= 12) return 10;
        if (minutes <= 22) return 15;
        return 30;
    }

    public static int ClampHighRepeatMinutes(int minutes)
    {
        if (minutes <= 0) return 0;
        if (minutes <= 7) return 5;
        if (minutes <= 12) return 10;
        if (minutes <= 22) return 15;
        if (minutes <= 45) return 30;
        return 60;
    }

    public static bool ShouldRepeatAfterPlaybackEnd(
        AlertSoundChannel channel,
        int configuredRepeatMinutes,
        DateTimeOffset? lastPlaybackEndedUtc,
        DateTimeOffset nowUtc)
    {
        if (channel is not (AlertSoundChannel.Low or AlertSoundChannel.High))
            return false;
        if (configuredRepeatMinutes <= 0 || !lastPlaybackEndedUtc.HasValue)
            return false;
        return (nowUtc - lastPlaybackEndedUtc.Value) >= TimeSpan.FromMinutes(configuredRepeatMinutes);
    }

    public static string FormatDuration(TimeSpan duration)
    {
        if (duration <= TimeSpan.Zero) return "0:00";
        int totalSeconds = (int)Math.Round(duration.TotalSeconds);
        int hours = totalSeconds / 3600;
        int minutes = (totalSeconds % 3600) / 60;
        int seconds = totalSeconds % 60;
        return hours > 0
            ? string.Format(CultureInfo.InvariantCulture, "{0}:{1:D2}:{2:D2}", hours, minutes, seconds)
            : string.Format(CultureInfo.InvariantCulture, "{0}:{1:D2}", minutes, seconds);
    }
}
