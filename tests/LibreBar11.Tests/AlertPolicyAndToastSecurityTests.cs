using System;
using LibreBar11.Core;
using Xunit;

namespace LibreBar11.Tests;

public class AlertPolicyAndToastSecurityTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 31, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void ChannelPriority_LowBeatsHighBeatsPredictive()
    {
        Assert.True(AlertPolicy.ShouldInterrupt(AlertSoundChannel.None, AlertSoundChannel.Predictive));
        Assert.True(AlertPolicy.ShouldInterrupt(AlertSoundChannel.Predictive, AlertSoundChannel.High));
        Assert.True(AlertPolicy.ShouldInterrupt(AlertSoundChannel.High, AlertSoundChannel.Low));
        Assert.True(AlertPolicy.ShouldInterrupt(AlertSoundChannel.Predictive, AlertSoundChannel.Low));
        Assert.False(AlertPolicy.ShouldInterrupt(AlertSoundChannel.Low, AlertSoundChannel.High));
        Assert.False(AlertPolicy.ShouldInterrupt(AlertSoundChannel.High, AlertSoundChannel.Predictive));
        Assert.False(AlertPolicy.ShouldInterrupt(AlertSoundChannel.Low, AlertSoundChannel.Low));
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(-5, 0)]
    [InlineData(5, 5)]
    [InlineData(10, 10)]
    [InlineData(15, 15)]
    [InlineData(30, 30)]
    [InlineData(60, 30)]
    public void ClampLowRepeatMinutes_ClampsToAllowedValues(int raw, int expected)
    {
        Assert.Equal(expected, AlertPolicy.ClampLowRepeatMinutes(raw));
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(-1, 0)]
    [InlineData(5, 5)]
    [InlineData(10, 10)]
    [InlineData(15, 15)]
    [InlineData(30, 30)]
    [InlineData(60, 60)]
    [InlineData(120, 60)]
    public void ClampHighRepeatMinutes_ClampsToAllowedValues(int raw, int expected)
    {
        Assert.Equal(expected, AlertPolicy.ClampHighRepeatMinutes(raw));
    }

    [Fact]
    public void ShouldRepeat_CountsFromPlaybackEnd_AndSkipsPredictive()
    {
        Assert.False(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.Predictive, 5, Now.AddMinutes(-10), Now));
        Assert.False(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.Low, 0, Now.AddMinutes(-10), Now));
        Assert.False(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.Low, 5, null, Now));
        Assert.False(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.Low, 5, Now.AddSeconds(-299), Now));
        Assert.True(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.Low, 5, Now.AddMinutes(-5), Now));
        Assert.True(AlertPolicy.ShouldRepeatAfterPlaybackEnd(AlertSoundChannel.High, 30, Now.AddMinutes(-30), Now));
    }

    [Fact]
    public void ToastProtocol_RoundTripAndValidation()
    {
        string token = ToastProtocolSecurity.CreateToken();
        Assert.True(token.Length >= 16);

        string uri = ToastProtocolSecurity.BuildUri(ToastActionKind.SnoozeTimed, token);
        var parsed = ToastProtocolSecurity.ParseUri(uri);
        Assert.Equal(ToastActionKind.SnoozeTimed, parsed.Action);
        Assert.Equal(token, parsed.Token);

        Assert.Equal(ToastActionKind.Invalid, ToastProtocolSecurity.ParseUri("librebar11://snooze-timed").Action);
        Assert.Equal(ToastActionKind.Invalid, ToastProtocolSecurity.ParseUri("librebar11://install-update").Action);
        Assert.Equal(ToastActionKind.Invalid, ToastProtocolSecurity.ParseUri("https://example.com").Action);
        Assert.Equal(ToastActionKind.Open, ToastProtocolSecurity.ParseUri("librebar11://open").Action);
        Assert.Equal(ToastActionKind.TestDismiss, ToastProtocolSecurity.ParseUri("librebar11://test-dismiss").Action);
    }

    [Fact]
    public void ToastProtocol_XmlEscape_EscapesSpecialChars()
    {
        Assert.Equal("Jan &amp; &lt;Test&gt; &quot;1&quot; &apos;2&apos;", ToastProtocolSecurity.XmlEscape("Jan & <Test> \"1\" '2'"));
    }

    [Fact]
    public void NormalizeSoundKey_RejectsUnknownValues()
    {
        Assert.Equal("nizka_3", ToastProtocolSecurity.NormalizeSoundKey("nizka_3", AlertSoundChannel.Low));
        Assert.Equal("nizka_9", ToastProtocolSecurity.NormalizeSoundKey("nizka_9", AlertSoundChannel.Low));
        Assert.Equal("nizka_1", ToastProtocolSecurity.NormalizeSoundKey("nizka_10", AlertSoundChannel.Low));
        Assert.Equal("nizka_1", ToastProtocolSecurity.NormalizeSoundKey("../evil.wav", AlertSoundChannel.Low));
        Assert.Equal("vysoka_6", ToastProtocolSecurity.NormalizeSoundKey("vysoka_6", AlertSoundChannel.High));
        Assert.Equal("vysoka_9", ToastProtocolSecurity.NormalizeSoundKey("vysoka_9", AlertSoundChannel.High));
        Assert.Equal("vysoka_1", ToastProtocolSecurity.NormalizeSoundKey("vysoka_10", AlertSoundChannel.High));
        Assert.Equal("predikce_2", ToastProtocolSecurity.NormalizeSoundKey("predikce_2", AlertSoundChannel.Predictive));
        Assert.Equal("predikce_6", ToastProtocolSecurity.NormalizeSoundKey("predikce_6", AlertSoundChannel.Predictive));
        Assert.Equal("predikce_1", ToastProtocolSecurity.NormalizeSoundKey("predikce_7", AlertSoundChannel.Predictive));
        Assert.Equal("custom", ToastProtocolSecurity.NormalizeSoundKey("custom", AlertSoundChannel.Low));

        Assert.Equal("nizka_1", ToastProtocolSecurity.DefaultSoundKey(AlertSoundChannel.Low));
        Assert.Equal("vysoka_1", ToastProtocolSecurity.DefaultSoundKey(AlertSoundChannel.High));
        Assert.Equal("predikce_1", ToastProtocolSecurity.DefaultSoundKey(AlertSoundChannel.Predictive));
    }

    [Fact]
    public void PlaybackTracker_PlaysImmediatelyAfterSnoozeExpiry_EvenWithNoRepeat()
    {
        var tracker = new AlertPlaybackTracker();
        var active = new[]
        {
            new ActiveAlertSnapshot("p1", AlarmKind.Low, IsAlarmUnSnoozed: true, IsAlarmRawActive: true, IsPredictiveUnSnoozed: false, PredictiveDirection: 0)
        };

        var d1 = tracker.Evaluate(true, active, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 0, highRepeatMinutes: 0, Now);
        Assert.Equal(AlertPlaybackAction.Play, d1.Action);
        Assert.Equal(AlertSoundChannel.Low, d1.Channel);
        tracker.OnPlaybackStarted(d1.Channel, d1.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddSeconds(5), recordEnded: true);

        // Stejný alarm bez opakování nehraje znovu
        var d2 = tracker.Evaluate(true, active, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 0, highRepeatMinutes: 0, Now.AddMinutes(1));
        Assert.Equal(AlertPlaybackAction.None, d2.Action);

        // Alarm se odloží (např. na 15 min)
        var snoozed = new[]
        {
            new ActiveAlertSnapshot("p1", AlarmKind.Low, IsAlarmUnSnoozed: false, IsAlarmRawActive: true, IsPredictiveUnSnoozed: false, PredictiveDirection: 0)
        };
        var d3 = tracker.Evaluate(true, snoozed, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 0, highRepeatMinutes: 0, Now.AddMinutes(2));
        Assert.Equal(AlertPlaybackAction.None, d3.Action);

        // Po vypršení odložení zazní hned bez ohledu na "Neopakovat" nebo interval 30 min
        var d4 = tracker.Evaluate(true, active, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 0, highRepeatMinutes: 0, Now.AddMinutes(17));
        Assert.Equal(AlertPlaybackAction.Play, d4.Action);
        Assert.Equal(AlertSoundChannel.Low, d4.Channel);

        tracker.OnPlaybackStarted(d4.Channel, d4.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddMinutes(17).AddSeconds(5), recordEnded: true);
        tracker.ClearProfileAlarms("p1");
        var d5 = tracker.Evaluate(true, active, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 30, highRepeatMinutes: 0, Now.AddMinutes(18));
        Assert.Equal(AlertPlaybackAction.Play, d5.Action);
    }

    [Fact]
    public void PlaybackTracker_MultiProfile_NewAlarmPlays_AndSameChannelDoesNotRestart()
    {
        var tracker = new AlertPlaybackTracker();
        var onlyA = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0)
        };

        var d1 = tracker.Evaluate(true, onlyA, false, AlertSoundChannel.None, false, false, 0, 0, Now);
        Assert.Equal(AlertPlaybackAction.Play, d1.Action);
        tracker.OnPlaybackStarted(d1.Channel, d1.AnnouncedKeys);

        // Během přehrávání A přijde B se stejným kanálem -> nerestartovat, ale označit B jako ohlášený
        var bothPlaying = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0)
        };
        var d2 = tracker.Evaluate(true, bothPlaying, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddSeconds(2));
        Assert.Equal(AlertPlaybackAction.None, d2.Action);

        // Po konci přehrání se nemá hned znovu pustit B (byl už ohlášen běžícím zvukem)
        tracker.OnPlaybackEnded(Now.AddSeconds(6), recordEnded: true);
        var d3 = tracker.Evaluate(true, bothPlaying, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(10));
        Assert.Equal(AlertPlaybackAction.None, d3.Action);

        // Přijde třetí osoba C (ticho) -> musí okamžitě zaznít
        var withC = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("c", AlarmKind.Low, true, true, false, 0)
        };
        var d4 = tracker.Evaluate(true, withC, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(20));
        Assert.Equal(AlertPlaybackAction.Play, d4.Action);
        Assert.Equal(AlertSoundChannel.Low, d4.Channel);
    }

    [Fact]
    public void PlaybackTracker_SnoozingOneProfile_DoesNotSilenceAnotherProfile()
    {
        var tracker = new AlertPlaybackTracker();
        var bothLow = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0)
        };

        var d1 = tracker.Evaluate(true, bothLow, false, AlertSoundChannel.None, false, false, 0, 0, Now);
        tracker.OnPlaybackStarted(d1.Channel, d1.AnnouncedKeys);

        // Odložit jen A -> B má dál neodložený Low, zvuk běží dál
        tracker.ClearProfileAlarms("a");
        var aSnoozedBLow = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, false, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0)
        };
        var d2 = tracker.Evaluate(true, aSnoozedBLow, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddSeconds(2));
        Assert.Equal(AlertPlaybackAction.None, d2.Action);

        // Když B má High a A (Low) se odloží -> plynule utišit A a po skončení hned zahrát B (High)
        tracker.ClearAll();
        var aLowBHigh = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.High, true, true, false, 0)
        };
        var d3 = tracker.Evaluate(true, aLowBHigh, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(5));
        Assert.Equal(AlertPlaybackAction.Play, d3.Action);
        Assert.Equal(AlertSoundChannel.Low, d3.Channel);
        tracker.OnPlaybackStarted(d3.Channel, d3.AnnouncedKeys);

        tracker.ClearProfileAlarms("a");
        var aSnoozedBHigh = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, false, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.High, true, true, false, 0)
        };
        var d4 = tracker.Evaluate(true, aSnoozedBHigh, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddSeconds(6));
        Assert.Equal(AlertPlaybackAction.FadeOutSnoozed, d4.Action);

        tracker.OnPlaybackEnded(Now.AddSeconds(7), recordEnded: true);
        var d5 = tracker.Evaluate(true, aSnoozedBHigh, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(7));
        Assert.Equal(AlertPlaybackAction.Play, d5.Action);
        Assert.Equal(AlertSoundChannel.High, d5.Channel);
    }

    [Fact]
    public void PlaybackTracker_FadeOutAfterReturnToRange_DoesNotRestoreClearedRecord_AndCanResume()
    {
        var tracker = new AlertPlaybackTracker();
        var low = new[] { new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0) };
        var normal = new[] { new ActiveAlertSnapshot("a", AlarmKind.None, false, false, false, 0) };

        var d1 = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, false, 0, 0, Now);
        tracker.OnPlaybackStarted(d1.Channel, d1.AnnouncedKeys);

        // Návrat do rozmezí -> zahájí 5s fade-out a smaže záznam profilu
        var d2 = tracker.Evaluate(true, normal, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddSeconds(2));
        Assert.Equal(AlertPlaybackAction.FadeOutReturnToRange, d2.Action);
        Assert.Equal(0, tracker.InFlightCount);

        // StopImmediately(recordEnded: true) na konci fade-out nesmí obnovit záznam
        tracker.OnPlaybackEnded(Now.AddSeconds(7), recordEnded: true);
        Assert.Null(tracker.GetLastEndedUtc("a", AlertEventKind.Low));

        // Návrat do Low po skončení fade-out musí zaznít ihned
        var d3 = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(8));
        Assert.Equal(AlertPlaybackAction.Play, d3.Action);

        // Návrat do Low během fade-out hladce obnoví bez restartu
        tracker.OnPlaybackStarted(d3.Channel, d3.AnnouncedKeys);
        var d4 = tracker.Evaluate(true, normal, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddSeconds(9));
        Assert.Equal(AlertPlaybackAction.FadeOutReturnToRange, d4.Action);
        var d5 = tracker.Evaluate(true, low, true, AlertSoundChannel.Low, isFadingOut: true, false, 0, 0, Now.AddSeconds(10));
        Assert.Equal(AlertPlaybackAction.ResumeFadeOut, d5.Action);
        Assert.Equal(1, tracker.InFlightCount);
    }

    [Fact]
    public void PlaybackTracker_LowToCriticalLow_PlaysImmediatelyWhenIdle_DoesNotRestartWhenPlaying()
    {
        var tracker = new AlertPlaybackTracker();
        var low = new[] { new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0) };
        var crit = new[] { new ActiveAlertSnapshot("a", AlarmKind.CriticalLow, true, true, false, 0) };

        // Scénář 1: Low dohrál -> pokles pod 3,0 mmol/l musí zaznít ihned i při "Neopakovat"
        var d1 = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, false, 0, 0, Now);
        Assert.Equal(AlertPlaybackAction.Play, d1.Action);
        tracker.OnPlaybackStarted(d1.Channel, d1.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddSeconds(5), recordEnded: true);

        var d2 = tracker.Evaluate(true, crit, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(20));
        Assert.Equal(AlertPlaybackAction.Play, d2.Action);
        Assert.Equal(AlertSoundChannel.Low, d2.Channel);
        tracker.OnPlaybackStarted(d2.Channel, d2.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddSeconds(25), recordEnded: true);

        // Návrat z CriticalLow zpět na Low by neměl znovu spustit už přehraný Low
        var d3 = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(40));
        Assert.Equal(AlertPlaybackAction.None, d3.Action);

        // Scénář 2: Low právě hraje -> pokles na CriticalLow nesmí restartovat
        tracker.ClearAll();
        var d4 = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddMinutes(1));
        tracker.OnPlaybackStarted(d4.Channel, d4.AnnouncedKeys);
        var d5 = tracker.Evaluate(true, crit, true, AlertSoundChannel.Low, false, false, 0, 0, Now.AddMinutes(1).AddSeconds(2));
        Assert.Equal(AlertPlaybackAction.None, d5.Action);
        tracker.OnPlaybackEnded(Now.AddMinutes(1).AddSeconds(6), recordEnded: true);

        var d6 = tracker.Evaluate(true, crit, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddMinutes(1).AddSeconds(10));
        Assert.Equal(AlertPlaybackAction.None, d6.Action);
    }

    [Fact]
    public void PlaybackTracker_PreviewDoesNotAffectHistory_AndDirectionFlipResetsOldDirection()
    {
        var tracker = new AlertPlaybackTracker();
        var low = new[] { new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0) };
        var high = new[] { new ActiveAlertSnapshot("a", AlarmKind.High, true, true, false, 0) };

        // Při přehrávání ukázky se alarm nehlásí ani nezapisuje do historie
        var duringPreview = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, isPreviewPlaying: true, 0, 0, Now);
        Assert.Equal(AlertPlaybackAction.None, duringPreview.Action);
        Assert.Null(tracker.GetLastEndedUtc("a", AlertEventKind.Low));

        // Po konci ukázky normálně zazní
        var afterPreview = tracker.Evaluate(true, low, false, AlertSoundChannel.None, false, isPreviewPlaying: false, 0, 0, Now.AddSeconds(5));
        Assert.Equal(AlertPlaybackAction.Play, afterPreview.Action);
        tracker.OnPlaybackStarted(afterPreview.Channel, afterPreview.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddSeconds(10), recordEnded: true);

        // Přechod Low -> High -> Low musí nový směr znovu ohlásit
        var dHigh = tracker.Evaluate(true, high, false, AlertSoundChannel.None, false, false, 0, 0, Now.AddSeconds(20));
        Assert.Equal(AlertPlaybackAction.Play, dHigh.Action);
        Assert.Null(tracker.GetLastEndedUtc("a", AlertEventKind.Low));
    }

    [Fact]
    public void ToastTokenEntry_NullExpiresUtc_DoesNotExpireOverTime()
    {
        var lifetimeToken = new ToastTokenEntry
        {
            Token = ToastProtocolSecurity.CreateToken(),
            Action = ToastActionKind.SnoozeTimed,
            ProfileId = "p1",
            AlarmKind = AlarmKind.Low,
            ExpiresUtc = null
        };
        Assert.False(lifetimeToken.IsExpired(Now));
        Assert.False(lifetimeToken.IsExpired(Now.AddHours(12)));
        Assert.False(lifetimeToken.IsExpired(Now.AddDays(7)));

        var timedToken = new ToastTokenEntry
        {
            Token = ToastProtocolSecurity.CreateToken(),
            Action = ToastActionKind.SnoozeTimed,
            ProfileId = "p1",
            AlarmKind = AlarmKind.Low,
            ExpiresUtc = Now.AddMinutes(30)
        };
        Assert.False(timedToken.IsExpired(Now.AddMinutes(29)));
        Assert.True(timedToken.IsExpired(Now.AddMinutes(30)));
    }

    [Fact]
    public void ToastProtocol_OpenUri_SupportsOptionalValidTokenAndRejectsInvalidToken()
    {
        string token = ToastProtocolSecurity.CreateToken();
        string launchUri = ToastProtocolSecurity.BuildUri(ToastActionKind.Open, token);
        var parsed = ToastProtocolSecurity.ParseUri(launchUri);
        Assert.Equal(ToastActionKind.Open, parsed.Action);
        Assert.Equal(token, parsed.Token);
        Assert.DoesNotContain("profile", launchUri, StringComparison.OrdinalIgnoreCase);

        // Open without token stays valid (e.g. generic open or post-restart fallback).
        var plain = ToastProtocolSecurity.ParseUri("librebar11://open");
        Assert.Equal(ToastActionKind.Open, plain.Action);
        Assert.Equal(string.Empty, plain.Token);

        // Invalid token format must be rejected.
        Assert.Equal(ToastActionKind.Invalid, ToastProtocolSecurity.ParseUri("librebar11://open?t=short").Action);
        Assert.Equal(ToastActionKind.Invalid, ToastProtocolSecurity.ParseUri("librebar11://open?t=bad!token@1234567890").Action);
    }

    [Fact]
    public void RepeatToast_FollowsAudioPlayback_RespectsNoRepeatSnoozePredictiveAndPriority()
    {
        var tracker = new AlertPlaybackTracker();

        // 1. Two profiles in Low with 5 min repeat: initial play + repeat after end both return both profiles.
        var bothLow = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0)
        };
        var initial = tracker.Evaluate(true, bothLow, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 5, highRepeatMinutes: 0, Now);
        Assert.Equal(AlertPlaybackAction.Play, initial.Action);
        var initialRepeatTargets = AlertPolicy.GetAlarmProfilesToRepeatToast(initial, lowRepeatMinutes: 5, highRepeatMinutes: 0);
        Assert.Equal(new[] { "a", "b" }, initialRepeatTargets);

        tracker.OnPlaybackStarted(initial.Channel, initial.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddSeconds(5), recordEnded: true);

        // Before 5 minutes elapsed -> no repeat sound, no repeat toast.
        var tooEarly = tracker.Evaluate(true, bothLow, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 5, highRepeatMinutes: 0, Now.AddMinutes(4));
        Assert.Equal(AlertPlaybackAction.None, tooEarly.Action);
        Assert.Empty(AlertPolicy.GetAlarmProfilesToRepeatToast(tooEarly, lowRepeatMinutes: 5, highRepeatMinutes: 0));

        // After 5 minutes elapsed -> repeats sound & toast for both un-snoozed profiles.
        var repeatDue = tracker.Evaluate(true, bothLow, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 5, highRepeatMinutes: 0, Now.AddMinutes(5).AddSeconds(6));
        Assert.Equal(AlertPlaybackAction.Play, repeatDue.Action);
        Assert.Equal(new[] { "a", "b" }, AlertPolicy.GetAlarmProfilesToRepeatToast(repeatDue, lowRepeatMinutes: 5, highRepeatMinutes: 0));

        // 2. Snooze profile A -> only profile B repeats.
        var aSnoozedBLow = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, false, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.Low, true, true, false, 0)
        };
        tracker.OnPlaybackStarted(repeatDue.Channel, repeatDue.AnnouncedKeys);
        tracker.OnPlaybackEnded(Now.AddMinutes(5).AddSeconds(10), recordEnded: true);
        var onlyBRepeat = tracker.Evaluate(true, aSnoozedBLow, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 5, highRepeatMinutes: 0, Now.AddMinutes(10).AddSeconds(12));
        Assert.Equal(AlertPlaybackAction.Play, onlyBRepeat.Action);
        Assert.Equal(new[] { "b" }, AlertPolicy.GetAlarmProfilesToRepeatToast(onlyBRepeat, lowRepeatMinutes: 5, highRepeatMinutes: 0));

        // 3. "Neopakovat" (repeatMinutes == 0) -> never returns repeat toast targets even if playback triggers.
        Assert.Empty(AlertPolicy.GetAlarmProfilesToRepeatToast(initial, lowRepeatMinutes: 0, highRepeatMinutes: 0));

        // 4. Predictive alerts never repeat toast.
        var predDecision = new AlertPlaybackDecision(
            AlertPlaybackAction.Play,
            AlertSoundChannel.Predictive,
            new[] { new AlertPlaybackKey("a", AlertEventKind.PredictiveLow) });
        Assert.Empty(AlertPolicy.GetAlarmProfilesToRepeatToast(predDecision, lowRepeatMinutes: 5, highRepeatMinutes: 5));

        // 5. Priority: A=Low beats B=High -> only A's Low channel plays and repeats.
        tracker.ClearAll();
        var aLowBHigh = new[]
        {
            new ActiveAlertSnapshot("a", AlarmKind.Low, true, true, false, 0),
            new ActiveAlertSnapshot("b", AlarmKind.High, true, true, false, 0)
        };
        var prioDecision = tracker.Evaluate(true, aLowBHigh, false, AlertSoundChannel.None, false, false, lowRepeatMinutes: 5, highRepeatMinutes: 5, Now);
        Assert.Equal(AlertSoundChannel.Low, prioDecision.Channel);
        Assert.Equal(new[] { "a" }, AlertPolicy.GetAlarmProfilesToRepeatToast(prioDecision, lowRepeatMinutes: 5, highRepeatMinutes: 5));
    }
}
