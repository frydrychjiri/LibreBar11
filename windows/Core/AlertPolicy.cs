using System;
using System.Collections.Generic;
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

/// <summary>Konkrétní druh upozornění jednoho profilu (rozlišuje i Low vs CriticalLow a směr predikce).</summary>
public enum AlertEventKind
{
    None = 0,
    PredictiveLow = 1,
    PredictiveHigh = 2,
    High = 3,
    Low = 4,
    CriticalLow = 5
}

/// <summary>Klíč sledování historie přehrání zvuku pro konkrétní profil a druh alarmu.</summary>
public readonly record struct AlertPlaybackKey(string ProfileId, AlertEventKind Kind);

/// <summary>Aktuálně vyhodnocený stav upozornění jednoho profilu pro řízení zvuku.</summary>
public readonly record struct ActiveAlertSnapshot(
    string ProfileId,
    AlarmKind ActiveAlarmKind,
    bool IsAlarmUnSnoozed,
    bool IsAlarmRawActive,
    bool IsPredictiveUnSnoozed,
    int PredictiveDirection);

/// <summary>Akce zvukového přehrávače vypočtená pro jeden průchod synchronizace.</summary>
public enum AlertPlaybackAction
{
    None = 0,
    Play = 1,
    InterruptAndPlay = 2,
    ResumeFadeOut = 3,
    FadeOutReturnToRange = 4,
    FadeOutSnoozed = 5,
    StopImmediately = 6
}

public readonly record struct AlertPlaybackDecision(
    AlertPlaybackAction Action,
    AlertSoundChannel Channel,
    AlertPlaybackKey[] AnnouncedKeys);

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

    public static AlertEventKind ToEventKind(AlarmKind activeAlarmKind, bool isAlarmUnSnoozed, bool isPredictiveUnSnoozed, int predictiveDirection)
    {
        if (isAlarmUnSnoozed)
        {
            if (activeAlarmKind == AlarmKind.CriticalLow) return AlertEventKind.CriticalLow;
            if (activeAlarmKind == AlarmKind.Low) return AlertEventKind.Low;
            if (activeAlarmKind == AlarmKind.High) return AlertEventKind.High;
        }
        if (isPredictiveUnSnoozed)
        {
            if (predictiveDirection < 0) return AlertEventKind.PredictiveLow;
            if (predictiveDirection > 0) return AlertEventKind.PredictiveHigh;
        }
        return AlertEventKind.None;
    }

    public static AlertSoundChannel ToChannel(AlertEventKind kind) => kind switch
    {
        AlertEventKind.Low or AlertEventKind.CriticalLow => AlertSoundChannel.Low,
        AlertEventKind.High => AlertSoundChannel.High,
        AlertEventKind.PredictiveLow or AlertEventKind.PredictiveHigh => AlertSoundChannel.Predictive,
        _ => AlertSoundChannel.None
    };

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

    public static string[] GetAlarmProfilesToRepeatToast(
        AlertPlaybackDecision decision,
        int lowRepeatMinutes,
        int highRepeatMinutes)
    {
        if (decision.Action is not (AlertPlaybackAction.Play or AlertPlaybackAction.InterruptAndPlay))
            return Array.Empty<string>();
        if (decision.Channel is not (AlertSoundChannel.Low or AlertSoundChannel.High))
            return Array.Empty<string>();

        int repeatMinutes = decision.Channel == AlertSoundChannel.Low
            ? lowRepeatMinutes
            : highRepeatMinutes;
        if (repeatMinutes <= 0 || decision.AnnouncedKeys == null || decision.AnnouncedKeys.Length == 0)
            return Array.Empty<string>();

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var result = new List<string>(decision.AnnouncedKeys.Length);
        foreach (var key in decision.AnnouncedKeys)
        {
            if (key.Kind is not (AlertEventKind.Low or AlertEventKind.CriticalLow or AlertEventKind.High))
                continue;
            if (ToChannel(key.Kind) != decision.Channel)
                continue;
            if (string.IsNullOrWhiteSpace(key.ProfileId))
                continue;
            if (seen.Add(key.ProfileId))
                result.Add(key.ProfileId);
        }
        return result.Count == 0 ? Array.Empty<string>() : result.ToArray();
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

/// <summary>
/// Sleduje historii přehrání zvuku podle profilu a konkrétního druhu alarmu (včetně Low vs CriticalLow).
/// Zajišťuje, že odložení, návrat do rozmezí i doznívání (fade-out) nezpůsobí němý alarm ani neruší jiné osoby.
/// </summary>
public sealed class AlertPlaybackTracker
{
    private readonly Dictionary<AlertPlaybackKey, DateTimeOffset> _lastEndedUtc = new();
    private readonly HashSet<AlertPlaybackKey> _inFlightKeys = new();
    private AlertSoundChannel _inFlightChannel = AlertSoundChannel.None;

    private static string NormalizeProfileId(string? profileId) =>
        (profileId ?? string.Empty).Trim().ToLowerInvariant();

    private static AlertPlaybackKey MakeKey(string? profileId, AlertEventKind kind) =>
        new(NormalizeProfileId(profileId), kind);

    public int InFlightCount => _inFlightKeys.Count;

    public DateTimeOffset? GetLastEndedUtc(string? profileId, AlertEventKind kind) =>
        _lastEndedUtc.TryGetValue(MakeKey(profileId, kind), out var dt) ? dt : null;

    public void ClearProfileAlarms(string? profileId)
    {
        string norm = NormalizeProfileId(profileId);
        RemoveKey(new AlertPlaybackKey(norm, AlertEventKind.Low));
        RemoveKey(new AlertPlaybackKey(norm, AlertEventKind.CriticalLow));
        RemoveKey(new AlertPlaybackKey(norm, AlertEventKind.High));
    }

    public void ClearProfilePredictive(string? profileId)
    {
        string norm = NormalizeProfileId(profileId);
        RemoveKey(new AlertPlaybackKey(norm, AlertEventKind.PredictiveLow));
        RemoveKey(new AlertPlaybackKey(norm, AlertEventKind.PredictiveHigh));
    }

    public void ClearAll()
    {
        _lastEndedUtc.Clear();
        _inFlightKeys.Clear();
        _inFlightChannel = AlertSoundChannel.None;
    }

    public void OnPlaybackStarted(AlertSoundChannel channel, IEnumerable<AlertPlaybackKey> announcedKeys)
    {
        _inFlightKeys.Clear();
        _inFlightChannel = channel;
        if (channel == AlertSoundChannel.None) return;

        foreach (var raw in announcedKeys)
        {
            if (AlertPolicy.ToChannel(raw.Kind) != channel) continue;
            _inFlightKeys.Add(MakeKey(raw.ProfileId, raw.Kind));
        }
    }

    public void MarkKeysCoveredByActivePlayback(IEnumerable<AlertPlaybackKey> keys)
    {
        if (_inFlightChannel == AlertSoundChannel.None) return;
        foreach (var raw in keys)
        {
            if (AlertPolicy.ToChannel(raw.Kind) != _inFlightChannel) continue;
            _inFlightKeys.Add(MakeKey(raw.ProfileId, raw.Kind));
        }
    }

    public void OnPlaybackEnded(DateTimeOffset endedUtc, bool recordEnded)
    {
        if (recordEnded && _inFlightChannel != AlertSoundChannel.None)
        {
            foreach (var key in _inFlightKeys)
                _lastEndedUtc[key] = endedUtc;
        }
        _inFlightKeys.Clear();
        _inFlightChannel = AlertSoundChannel.None;
    }

    public AlertPlaybackDecision Evaluate(
        bool advEnabled,
        IReadOnlyList<ActiveAlertSnapshot> profiles,
        bool isPlayingAlert,
        AlertSoundChannel activeChannel,
        bool isFadingOut,
        bool isPreviewPlaying,
        int lowRepeatMinutes,
        int highRepeatMinutes,
        DateTimeOffset nowUtc)
    {
        if (!advEnabled)
        {
            ClearAll();
            return new AlertPlaybackDecision(
                isPlayingAlert ? AlertPlaybackAction.StopImmediately : AlertPlaybackAction.None,
                AlertSoundChannel.None,
                Array.Empty<AlertPlaybackKey>());
        }

        // Vyčistit záznamy profilů, které už nejsou v seznamu (např. odebraný účet)
        var validProfileIds = new HashSet<string>(StringComparer.Ordinal);
        bool anyRealAlarmSnoozed = false;
        var activeEvents = new List<AlertPlaybackKey>();
        AlertSoundChannel highestChannel = AlertSoundChannel.None;

        foreach (var p in profiles)
        {
            string normId = NormalizeProfileId(p.ProfileId);
            validProfileIds.Add(normId);

            if (p.IsAlarmRawActive && !p.IsAlarmUnSnoozed)
                anyRealAlarmSnoozed = true;

            if (!p.IsAlarmUnSnoozed)
            {
                ClearProfileAlarms(normId);
            }
            else if (p.ActiveAlarmKind == AlarmKind.High)
            {
                RemoveKey(new AlertPlaybackKey(normId, AlertEventKind.Low));
                RemoveKey(new AlertPlaybackKey(normId, AlertEventKind.CriticalLow));
            }
            else if (AlarmEngine.IsLowKind(p.ActiveAlarmKind))
            {
                RemoveKey(new AlertPlaybackKey(normId, AlertEventKind.High));
            }

            if (!p.IsPredictiveUnSnoozed)
            {
                ClearProfilePredictive(normId);
            }
            else if (p.PredictiveDirection < 0)
            {
                RemoveKey(new AlertPlaybackKey(normId, AlertEventKind.PredictiveHigh));
            }
            else if (p.PredictiveDirection > 0)
            {
                RemoveKey(new AlertPlaybackKey(normId, AlertEventKind.PredictiveLow));
            }

            AlertEventKind evKind = AlertPolicy.ToEventKind(
                p.ActiveAlarmKind,
                p.IsAlarmUnSnoozed,
                p.IsPredictiveUnSnoozed,
                p.PredictiveDirection);

            if (evKind != AlertEventKind.None)
            {
                var key = new AlertPlaybackKey(normId, evKind);
                activeEvents.Add(key);
                AlertSoundChannel ch = AlertPolicy.ToChannel(evKind);
                if (AlertPolicy.ChannelPriority(ch) > AlertPolicy.ChannelPriority(highestChannel))
                    highestChannel = ch;
            }
        }

        PruneRemovedProfiles(validProfileIds);

        if (highestChannel == AlertSoundChannel.None)
        {
            if (isPlayingAlert)
            {
                var fadeAction = anyRealAlarmSnoozed
                    ? AlertPlaybackAction.FadeOutSnoozed
                    : AlertPlaybackAction.FadeOutReturnToRange;
                return new AlertPlaybackDecision(fadeAction, AlertSoundChannel.None, Array.Empty<AlertPlaybackKey>());
            }
            return new AlertPlaybackDecision(AlertPlaybackAction.None, AlertSoundChannel.None, Array.Empty<AlertPlaybackKey>());
        }

        var channelEvents = new List<AlertPlaybackKey>();
        foreach (var ev in activeEvents)
        {
            if (AlertPolicy.ToChannel(ev.Kind) == highestChannel)
                channelEvents.Add(ev);
        }
        AlertPlaybackKey[] channelKeyArray = channelEvents.ToArray();

        if (isPlayingAlert)
        {
            if (activeChannel == highestChannel)
            {
                // Stejný kanál právě hraje: nerestartovat a označit i nový alarm jako ohlášený
                MarkKeysCoveredByActivePlayback(channelKeyArray);
                return new AlertPlaybackDecision(
                    isFadingOut ? AlertPlaybackAction.ResumeFadeOut : AlertPlaybackAction.None,
                    highestChannel,
                    channelKeyArray);
            }

            if (AlertPolicy.ShouldInterrupt(activeChannel, highestChannel))
            {
                return new AlertPlaybackDecision(AlertPlaybackAction.InterruptAndPlay, highestChannel, channelKeyArray);
            }

            // Nižší priorita: pokud už přehrávaný zvuk vyšší priority nepatří žádnému neodloženému alarmu,
            // plynule ho utišit, aby mohl po doznění zaznít aktivní alarm nižší priority (např. jiné osoby).
            if (_inFlightKeys.Count == 0)
            {
                var fadeAction = anyRealAlarmSnoozed
                    ? AlertPlaybackAction.FadeOutSnoozed
                    : AlertPlaybackAction.FadeOutReturnToRange;
                return new AlertPlaybackDecision(fadeAction, AlertSoundChannel.None, Array.Empty<AlertPlaybackKey>());
            }

            return new AlertPlaybackDecision(AlertPlaybackAction.None, activeChannel, Array.Empty<AlertPlaybackKey>());
        }

        if (isPreviewPlaying)
            return new AlertPlaybackDecision(AlertPlaybackAction.None, AlertSoundChannel.None, Array.Empty<AlertPlaybackKey>());

        int repeatMin = highestChannel == AlertSoundChannel.Low
            ? lowRepeatMinutes
            : (highestChannel == AlertSoundChannel.High ? highRepeatMinutes : 0);

        bool shouldPlay = false;
        foreach (var evKey in channelKeyArray)
        {
            if (!_lastEndedUtc.TryGetValue(evKey, out var lastEnd))
            {
                shouldPlay = true;
                break;
            }
            if (AlertPolicy.ShouldRepeatAfterPlaybackEnd(highestChannel, repeatMin, lastEnd, nowUtc))
            {
                shouldPlay = true;
                break;
            }
        }

        return shouldPlay
            ? new AlertPlaybackDecision(AlertPlaybackAction.Play, highestChannel, channelKeyArray)
            : new AlertPlaybackDecision(AlertPlaybackAction.None, highestChannel, Array.Empty<AlertPlaybackKey>());
    }

    private void RemoveKey(AlertPlaybackKey key)
    {
        _lastEndedUtc.Remove(key);
        _inFlightKeys.Remove(key);
    }

    private void PruneRemovedProfiles(HashSet<string> validProfileIds)
    {
        List<AlertPlaybackKey>? toRemoveEnded = null;
        foreach (var key in _lastEndedUtc.Keys)
        {
            if (!validProfileIds.Contains(key.ProfileId))
            {
                toRemoveEnded ??= new List<AlertPlaybackKey>();
                toRemoveEnded.Add(key);
            }
        }
        if (toRemoveEnded != null)
        {
            foreach (var k in toRemoveEnded)
                _lastEndedUtc.Remove(k);
        }

        List<AlertPlaybackKey>? toRemoveInFlight = null;
        foreach (var key in _inFlightKeys)
        {
            if (!validProfileIds.Contains(key.ProfileId))
            {
                toRemoveInFlight ??= new List<AlertPlaybackKey>();
                toRemoveInFlight.Add(key);
            }
        }
        if (toRemoveInFlight != null)
        {
            foreach (var k in toRemoveInFlight)
                _inFlightKeys.Remove(k);
        }
    }
}
