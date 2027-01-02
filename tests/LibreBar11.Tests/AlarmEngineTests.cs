using System;
using LibreBar11.Core;
using Xunit;

namespace LibreBar11.Tests;

public class AlarmEngineTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 30, 12, 0, 0, TimeSpan.Zero);

    // Výchozí nastavení v testech: nízká 70, vysoká 180 mg/dl, stará data po 10 minutách, zešednutí zapnuté.
    private static AlarmSettings Settings(bool enableAlarms = true, int low = 70, int high = 180, int stale = 10, bool grayout = true) =>
        new(enableAlarms, low, high, stale, grayout);

    private static ReadingSnapshot Reading(int mgdl, int age = 0, bool expired = false) => new(mgdl, age, expired);

    // ---------- vyhodnocení hodnoty ----------

    [Theory]
    [InlineData(40, AlarmKind.CriticalLow)]
    [InlineData(53, AlarmKind.CriticalLow)]
    [InlineData(54, AlarmKind.Low)]
    [InlineData(70, AlarmKind.Low)]
    [InlineData(71, AlarmKind.None)]
    [InlineData(120, AlarmKind.None)]
    [InlineData(179, AlarmKind.None)]
    [InlineData(180, AlarmKind.High)]
    [InlineData(300, AlarmKind.High)]
    public void Evaluate_UsesThresholds(int mgdl, AlarmKind expected)
    {
        Assert.Equal(expected, AlarmEngine.Evaluate(mgdl, Settings()));
    }

    [Theory]
    [InlineData(40)]
    [InlineData(100)]
    [InlineData(300)]
    public void Evaluate_ReturnsNone_WhenAlarmsAreDisabled(int mgdl)
    {
        Assert.Equal(AlarmKind.None, AlarmEngine.Evaluate(mgdl, Settings(enableAlarms: false)));
    }

    [Fact]
    public void Evaluate_CriticalLowHasPriorityOverLowThreshold()
    {
        Assert.Equal(AlarmKind.CriticalLow, AlarmEngine.Evaluate(52, Settings(low: 50)));
    }

    // ---------- potlačení při starých datech a vypršeném senzoru ----------

    [Fact]
    public void IsSuppressed_WithoutReading_IsTrue()
    {
        Assert.True(AlarmEngine.IsSuppressed(null, Settings()));
    }

    [Fact]
    public void IsSuppressed_FreshReading_IsFalse()
    {
        Assert.False(AlarmEngine.IsSuppressed(Reading(100, age: 0), Settings()));
    }

    [Theory]
    [InlineData(9, false)]
    [InlineData(10, true)]
    [InlineData(11, true)]
    public void IsSuppressed_StaleBoundary_WhenGrayoutIsOn(int ageMinutes, bool expected)
    {
        Assert.Equal(expected, AlarmEngine.IsSuppressed(Reading(100, age: ageMinutes), Settings(stale: 10, grayout: true)));
    }

    [Fact]
    public void IsSuppressed_StaleData_WithGrayoutOffAndSensorNotExpired_IsNotSuppressed()
    {
        // Zachycuje současné chování: bez zešednutí se alarm vyhodnocuje i ze starých dat.
        Assert.False(AlarmEngine.IsSuppressed(Reading(100, age: 60), Settings(grayout: false)));
    }

    [Fact]
    public void IsSuppressed_StaleData_WithGrayoutOffButSensorExpired_IsSuppressed()
    {
        Assert.True(AlarmEngine.IsSuppressed(Reading(100, age: 60, expired: true), Settings(grayout: false)));
    }

    [Fact]
    public void IsSuppressed_FreshDataAfterComputedExpiry_IsNotSuppressed()
    {
        // Čerstvá data po vypočteném konci senzoru se mají chovat normálně.
        Assert.False(AlarmEngine.IsSuppressed(Reading(100, age: 1, expired: true), Settings(grayout: false)));
        Assert.False(AlarmEngine.IsSuppressed(Reading(100, age: 1, expired: true), Settings(grayout: true)));
    }

    [Theory]
    [InlineData(false, false, false, false)]
    [InlineData(false, true, false, false)]
    [InlineData(false, false, true, false)]
    [InlineData(false, true, true, false)]
    [InlineData(true, false, false, false)]
    [InlineData(true, true, false, true)]
    [InlineData(true, false, true, true)]
    [InlineData(true, true, true, true)]
    public void IsVisualSuppressed_TruthTable(bool isStale, bool isExpired, bool grayout, bool expected)
    {
        Assert.Equal(expected, AlarmEngine.IsVisualSuppressed(isStale, isExpired, grayout));
    }

    // ---------- změny stavu alarmu ----------

    [Fact]
    public void Update_WithoutReading_ResetsEverything()
    {
        var state = new AlarmState(AlarmKind.Low, true, false, Now.AddMinutes(5));
        Assert.Equal(AlarmState.None, AlarmEngine.Update(state, null, Settings()));
    }

    [Fact]
    public void Update_ShortStaleOutage_PreservesLowAndHighSnoozesAndHidesActiveAlarm()
    {
        var until = Now.AddMinutes(10);
        var lowState = new AlarmState(AlarmKind.Low, true, false, until, AlarmKind.Low);
        var nextLow = AlarmEngine.Update(lowState, Reading(60, age: 15), Settings(), Now);
        Assert.Equal(AlarmKind.None, nextLow.Active);
        Assert.True(nextLow.LowSnoozedUntilNextCross);
        Assert.False(nextLow.HighSnoozedUntilNextCross);
        Assert.Equal(until, nextLow.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.Low, nextLow.TimedSnoozeDirection);

        var highState = new AlarmState(AlarmKind.High, false, true, until, AlarmKind.High);
        var nextHigh = AlarmEngine.Update(highState, Reading(220, age: 60), Settings(), Now);
        Assert.Equal(AlarmKind.None, nextHigh.Active);
        Assert.True(nextHigh.HighSnoozedUntilNextCross);
        Assert.Equal(until, nextHigh.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.High, nextHigh.TimedSnoozeDirection);

        // Fresh still-low reading after a 15-min outage keeps snooze active (alarm stays silent).
        var recoveredLow = AlarmEngine.Update(nextLow, Reading(62, age: 1), Settings(), Now);
        Assert.Equal(AlarmKind.Low, recoveredLow.Active);
        Assert.True(recoveredLow.LowSnoozedUntilNextCross);
        Assert.Equal(until, recoveredLow.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.Low, recoveredLow.TimedSnoozeDirection);
    }

    [Fact]
    public void Update_ShortStaleOutage_DropsExpiredTimedSnoozeButKeepsNextCross()
    {
        var expiredUntil = Now.AddMinutes(-1);
        var state = new AlarmState(AlarmKind.Low, true, false, expiredUntil, AlarmKind.Low);
        var next = AlarmEngine.Update(state, Reading(60, age: 20), Settings(), Now);
        Assert.Equal(AlarmKind.None, next.Active);
        Assert.True(next.LowSnoozedUntilNextCross);
        Assert.Null(next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.None, next.TimedSnoozeDirection);
    }

    [Fact]
    public void Update_LongStaleOutage_ClearsEverything()
    {
        var state = new AlarmState(AlarmKind.Low, true, true, Now.AddMinutes(5), AlarmKind.Low);
        Assert.Equal(AlarmState.None, AlarmEngine.Update(state, Reading(60, age: 61), Settings(), Now));
    }

    [Fact]
    public void ShouldRetainPredictiveCooldown_RespectsOutageLimitAndExpiry()
    {
        var activeUntil = Now.AddMinutes(20);
        var expiredUntil = Now.AddMinutes(-1);

        Assert.True(AlarmEngine.ShouldRetainPredictiveCooldown(Reading(90, age: 15), activeUntil, Now));
        Assert.True(AlarmEngine.ShouldRetainPredictiveCooldown(Reading(90, age: 60), activeUntil, Now));
        Assert.False(AlarmEngine.ShouldRetainPredictiveCooldown(Reading(90, age: 61), activeUntil, Now));
        Assert.False(AlarmEngine.ShouldRetainPredictiveCooldown(null, activeUntil, Now));
        Assert.False(AlarmEngine.ShouldRetainPredictiveCooldown(Reading(90, age: 15), expiredUntil, Now));
        Assert.False(AlarmEngine.ShouldRetainPredictiveCooldown(Reading(90, age: 15), null, Now));
    }

    [Fact]
    public void Update_LowValue_ActivatesLowAlarm()
    {
        var next = AlarmEngine.Update(AlarmState.None, Reading(65), Settings());
        Assert.Equal(AlarmKind.Low, next.Active);
        Assert.False(next.LowSnoozedUntilNextCross);
    }

    [Fact]
    public void Update_ReturnToNormal_ClearsAllSnoozing()
    {
        var state = new AlarmState(AlarmKind.Low, true, false, Now.AddMinutes(5));
        var next = AlarmEngine.Update(state, Reading(100), Settings());
        Assert.Equal(AlarmState.None, next);
    }

    [Fact]
    public void Update_StillLow_KeepsSnoozeUntilNextCross()
    {
        var state = new AlarmState(AlarmKind.Low, true, false, null);
        var next = AlarmEngine.Update(state, Reading(65), Settings());
        Assert.Equal(AlarmKind.Low, next.Active);
        Assert.True(next.LowSnoozedUntilNextCross);
    }

    [Fact]
    public void Update_HighToNormal_ClearsHighSnoozing()
    {
        var state = new AlarmState(AlarmKind.High, false, true, null);
        var next = AlarmEngine.Update(state, Reading(120), Settings());
        Assert.Equal(AlarmState.None, next);
    }

    [Fact]
    public void Update_HighToLow_ClearsHighFlagAndTimedSnooze()
    {
        var until = Now.AddMinutes(30);
        var state = new AlarmState(AlarmKind.High, false, true, until, AlarmKind.High);
        var next = AlarmEngine.Update(state, Reading(60), Settings());
        Assert.Equal(AlarmKind.Low, next.Active);
        Assert.False(next.HighSnoozedUntilNextCross);
        Assert.Null(next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.None, next.TimedSnoozeDirection);
        Assert.True(AlarmEngine.IsVisualAlertActive(next, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void Update_LowToHigh_ClearsLowFlagAndTimedSnooze()
    {
        var until = Now.AddMinutes(30);
        var state = new AlarmState(AlarmKind.Low, true, false, until, AlarmKind.Low);
        var next = AlarmEngine.Update(state, Reading(200), Settings());
        Assert.Equal(AlarmKind.High, next.Active);
        Assert.False(next.LowSnoozedUntilNextCross);
        Assert.Null(next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.None, next.TimedSnoozeDirection);
        Assert.True(AlarmEngine.IsVisualAlertActive(next, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void Update_StillHigh_KeepsDirectionalTimedSnooze()
    {
        var until = Now.AddMinutes(30);
        var state = new AlarmState(AlarmKind.High, false, false, until, AlarmKind.High);
        var next = AlarmEngine.Update(state, Reading(210), Settings());
        Assert.Equal(AlarmKind.High, next.Active);
        Assert.Equal(until, next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.High, next.TimedSnoozeDirection);
        Assert.False(AlarmEngine.IsVisualAlertActive(next, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void Update_HighToLow_WithLegacyFourArgState_ClearsTimedSnooze()
    {
        var until = Now.AddMinutes(30);
        var state = new AlarmState(AlarmKind.High, false, true, until);
        var next = AlarmEngine.Update(state, Reading(60), Settings());
        Assert.Equal(AlarmKind.Low, next.Active);
        Assert.Null(next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.None, next.TimedSnoozeDirection);
    }

    [Fact]
    public void Update_LowToCriticalLow_StaysSnoozed_CurrentBehavior()
    {
        // Zachycuje současné chování (zatím záměrně neřešeno): odložení nízké hodnoty platí i pro pokles pod 3,0 mmol/l.
        var state = new AlarmState(AlarmKind.Low, true, false, null);
        var next = AlarmEngine.Update(state, Reading(50), Settings());
        Assert.Equal(AlarmKind.CriticalLow, next.Active);
        Assert.True(AlarmEngine.IsSnoozedUntilNextCross(next));
        Assert.False(AlarmEngine.IsVisualAlertActive(next, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    // ---------- viditelné upozornění a nezávislý stav alarmu ----------

    [Fact]
    public void IsAlertActive_RemainsTrue_WhenVisualAlarmIsDisabled()
    {
        var state = new AlarmState(AlarmKind.Low, false, false, null);
        Assert.True(AlarmEngine.IsAlertActive(state, isSuppressed: false, enableAlarms: true, Now));
        Assert.False(AlarmEngine.IsVisualAlertActive(state, isSuppressed: false, enableVisualAlarm: false, Now));
    }

    [Fact]
    public void IsVisualAlertActive_ActiveAlarm_IsTrue()
    {
        var state = new AlarmState(AlarmKind.Low, false, false, null);
        Assert.True(AlarmEngine.IsVisualAlertActive(state, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void IsVisualAlertActive_NoAlarm_IsFalse()
    {
        Assert.False(AlarmEngine.IsVisualAlertActive(AlarmState.None, isSuppressed: false, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void IsVisualAlertActive_VisualDisabledOrSuppressed_IsFalse()
    {
        var state = new AlarmState(AlarmKind.High, false, false, null);
        Assert.False(AlarmEngine.IsVisualAlertActive(state, isSuppressed: false, enableVisualAlarm: false, Now));
        Assert.False(AlarmEngine.IsVisualAlertActive(state, isSuppressed: true, enableVisualAlarm: true, Now));
    }

    [Fact]
    public void IsVisualAlertActive_TimedSnooze_EndsAtExactTime()
    {
        var until = Now.AddMinutes(15);
        var state = new AlarmState(AlarmKind.Low, false, false, until);
        Assert.False(AlarmEngine.IsVisualAlertActive(state, false, true, until.AddSeconds(-1)));
        Assert.True(AlarmEngine.IsVisualAlertActive(state, false, true, until));
    }

    // ---------- potvrzení a odložení ----------

    [Fact]
    public void TryAcknowledge_WithoutAlarmOrWhenSuppressed_ReturnsFalse()
    {
        Assert.False(AlarmEngine.TryAcknowledgeUntilNormal(AlarmState.None, false, out _));
        Assert.False(AlarmEngine.TryAcknowledgeUntilNormal(new AlarmState(AlarmKind.Low, false, false, null), true, out _));
    }

    [Fact]
    public void TryAcknowledge_Low_SetsLowFlagAndClearsTimedSnooze()
    {
        var state = new AlarmState(AlarmKind.CriticalLow, false, false, Now.AddMinutes(10));
        Assert.True(AlarmEngine.TryAcknowledgeUntilNormal(state, false, out var next));
        Assert.True(next.LowSnoozedUntilNextCross);
        Assert.False(next.HighSnoozedUntilNextCross);
        Assert.Null(next.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.CriticalLow, next.Active);
    }

    [Fact]
    public void TryAcknowledge_High_SetsHighFlag()
    {
        var state = new AlarmState(AlarmKind.High, false, false, null);
        Assert.True(AlarmEngine.TryAcknowledgeUntilNormal(state, false, out var next));
        Assert.True(next.HighSnoozedUntilNextCross);
        Assert.False(next.LowSnoozedUntilNextCross);
    }

    [Fact]
    public void TrySnooze_WithoutAlarmOrWhenSuppressed_ReturnsFalse()
    {
        Assert.False(AlarmEngine.TrySnoozeForMinutes(AlarmState.None, false, Now, 15, out _));
        Assert.False(AlarmEngine.TrySnoozeForMinutes(new AlarmState(AlarmKind.Low, false, false, null), true, Now, 15, out _));
    }

    [Fact]
    public void TrySnooze_SetsEndTime_AndClearsUntilNextCrossFlag()
    {
        var state = new AlarmState(AlarmKind.Low, true, false, null);
        Assert.True(AlarmEngine.TrySnoozeForMinutes(state, false, Now, 15, out var next));
        Assert.Equal(Now.AddMinutes(15), next.SnoozeUntilUtc);
        Assert.False(next.LowSnoozedUntilNextCross);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    [InlineData(1)]
    public void TrySnooze_UsesAtLeastOneMinute(int configuredMinutes)
    {
        var state = new AlarmState(AlarmKind.High, false, true, null);
        Assert.True(AlarmEngine.TrySnoozeForMinutes(state, false, Now, configuredMinutes, out var next));
        Assert.Equal(Now.AddMinutes(1), next.SnoozeUntilUtc);
        Assert.False(next.HighSnoozedUntilNextCross);
    }

    // ---------- životnost senzoru ----------

    [Theory]
    [InlineData(14, 14)]
    [InlineData(15, 15)]
    [InlineData(10, 15)]
    [InlineData(0, 15)]
    public void SensorLifetime_TotalDays(int configured, int expected)
    {
        Assert.Equal(expected, SensorLifetime.TotalDays(configured));
    }

    [Fact]
    public void SensorLifetime_Dexcom_NeverExpires()
    {
        var activation = Now.AddDays(-100);
        Assert.Null(SensorLifetime.Remaining(activation, 15, Now, isDexcom: true));
        Assert.False(SensorLifetime.IsExpired(activation, 15, Now, isDexcom: true));
    }

    [Fact]
    public void SensorLifetime_WithoutActivation_IsNotExpired()
    {
        Assert.Null(SensorLifetime.Remaining(null, 15, Now, isDexcom: false));
        Assert.False(SensorLifetime.IsExpired(null, 15, Now, isDexcom: false));
    }

    [Fact]
    public void SensorLifetime_ExpiresExactlyAfterConfiguredDays()
    {
        Assert.True(SensorLifetime.IsExpired(Now.AddDays(-15), 15, Now, false));
        Assert.False(SensorLifetime.IsExpired(Now.AddDays(-15).AddSeconds(1), 15, Now, false));
        Assert.True(SensorLifetime.IsExpired(Now.AddDays(-14), 14, Now, false));
        Assert.False(SensorLifetime.IsExpired(Now.AddDays(-14), 15, Now, false));
    }

    // ---------- CriticalLowRealert ----------

    private static AlarmSettings CriticalSettings(bool enabled = true, int low = 70, int high = 180, int stale = 10, bool grayout = true) =>
        new(EnableAlarms: true, LowThresholdMgDl: low, HighThresholdMgDl: high, StaleMinutes: stale, EnableStaleGrayout: grayout, CriticalLowRealert: enabled);

    [Fact]
    public void CriticalLowRealert_WhenDisabled_PreservesLegacyBehavior()
    {
        var lowAcked = new AlarmState(AlarmKind.Low, LowSnoozedUntilNextCross: true, HighSnoozedUntilNextCross: false, SnoozeUntilUtc: null);
        var dropped = AlarmEngine.Update(lowAcked, Reading(50), CriticalSettings(enabled: false), Now);
        Assert.Equal(AlarmKind.CriticalLow, dropped.Active);
        Assert.True(AlarmEngine.IsSnoozedUntilNextCross(dropped, criticalLowRealert: false));
        Assert.False(AlarmEngine.IsAlertActive(dropped, isSuppressed: false, enableAlarms: true, Now, criticalLowRealert: false));

        Assert.True(AlarmEngine.TrySnoozeForMinutes(dropped, false, Now, snoozeMinutes: 45, criticalLowRealert: false, out var snoozed));
        Assert.Equal(Now.AddMinutes(45), snoozed.SnoozeUntilUtc);
        Assert.Null(snoozed.CriticalLowSnoozeUntilUtc);
    }

    [Fact]
    public void CriticalLowRealert_BreaksLowNextCrossAndTimedSnooze()
    {
        var s = CriticalSettings(enabled: true);

        // Until-next-cross snooze on Low is broken on drop below 54 mg/dl
        var lowAcked = new AlarmState(AlarmKind.Low, true, false, null);
        var critFromAck = AlarmEngine.Update(lowAcked, Reading(50), s, Now);
        Assert.Equal(AlarmKind.CriticalLow, critFromAck.Active);
        Assert.True(critFromAck.LowSnoozedUntilNextCross); // Kept for later recovery between 54..low
        Assert.False(AlarmEngine.IsSnoozedUntilNextCross(critFromAck, criticalLowRealert: true));
        Assert.True(AlarmEngine.IsAlertActive(critFromAck, false, true, Now, criticalLowRealert: true));

        // Timed snooze on Low is cleared on drop below 54 mg/dl
        var lowTimed = new AlarmState(AlarmKind.Low, false, false, Now.AddMinutes(30), AlarmKind.Low);
        var critFromTimed = AlarmEngine.Update(lowTimed, Reading(52), s, Now);
        Assert.Equal(AlarmKind.CriticalLow, critFromTimed.Active);
        Assert.Null(critFromTimed.SnoozeUntilUtc);
        Assert.Equal(AlarmKind.None, critFromTimed.TimedSnoozeDirection);
        Assert.True(AlarmEngine.IsAlertActive(critFromTimed, false, true, Now, criticalLowRealert: true));
    }

    [Theory]
    [InlineData(5, 5)]
    [InlineData(15, 15)]
    [InlineData(30, 15)]
    [InlineData(60, 15)]
    public void CriticalLowRealert_CapsSnoozeAt15Minutes(int configured, int expected)
    {
        Assert.Equal(expected, AlarmEngine.ResolveSnoozeMinutes(AlarmKind.CriticalLow, configured, criticalLowRealert: true));
        var state = new AlarmState(AlarmKind.CriticalLow, true, false, null);
        Assert.True(AlarmEngine.TrySnoozeForMinutes(state, false, Now, configured, criticalLowRealert: true, out var snoozed));
        Assert.Equal(Now.AddMinutes(expected), snoozed.CriticalLowSnoozeUntilUtc);
        Assert.True(snoozed.LowSnoozedUntilNextCross);
        Assert.False(AlarmEngine.IsAlertActive(snoozed, false, true, Now.AddMinutes(expected).AddSeconds(-1), criticalLowRealert: true));
    }

    [Fact]
    public void CriticalLowRealert_AcknowledgeButtonPerformsTimedSnoozeAndKeepsLowAck()
    {
        var state = new AlarmState(AlarmKind.CriticalLow, true, false, null);
        Assert.True(AlarmEngine.TryAcknowledgeUntilNormal(state, false, Now, snoozeMinutes: 30, criticalLowRealert: true, out var next));
        Assert.Equal(Now.AddMinutes(15), next.CriticalLowSnoozeUntilUtc);
        Assert.True(next.LowSnoozedUntilNextCross);
        Assert.False(AlarmEngine.IsAlertActive(next, false, true, Now.AddMinutes(10), criticalLowRealert: true));
    }

    [Fact]
    public void CriticalLowRealert_OscillationAround54StaysSilent_AndRealertsOnExpiry()
    {
        var s = CriticalSettings(enabled: true);
        var crit = AlarmEngine.Update(new AlarmState(AlarmKind.Low, true, false, null), Reading(52), s, Now);
        Assert.True(AlarmEngine.TrySnoozeForMinutes(crit, false, Now, 30, criticalLowRealert: true, out var snoozed));

        // Fluctuates 52 -> 56 -> 51 within the 15-min critical snooze window
        var atMin3 = AlarmEngine.Update(snoozed, Reading(56), s, Now.AddMinutes(3));
        Assert.Equal(AlarmKind.Low, atMin3.Active);
        Assert.Equal(Now.AddMinutes(15), AlarmEngine.GetActiveTimedSnoozeUntilUtc(atMin3, Now.AddMinutes(3), criticalLowRealert: true));
        Assert.False(AlarmEngine.IsAlertActive(atMin3, false, true, Now.AddMinutes(3), criticalLowRealert: true));

        var atMin6 = AlarmEngine.Update(atMin3, Reading(51), s, Now.AddMinutes(6));
        Assert.Equal(AlarmKind.CriticalLow, atMin6.Active);
        Assert.False(AlarmEngine.IsAlertActive(atMin6, false, true, Now.AddMinutes(6), criticalLowRealert: true));

        // At exact expiry (15 min) while still below 54 -> alerts again
        var atMin15 = AlarmEngine.Update(atMin6, Reading(51), s, Now.AddMinutes(15));
        Assert.Equal(AlarmKind.CriticalLow, atMin15.Active);
        Assert.Null(atMin15.CriticalLowSnoozeUntilUtc);
        Assert.True(AlarmEngine.IsAlertActive(atMin15, false, true, Now.AddMinutes(15), criticalLowRealert: true));
    }

    [Fact]
    public void CriticalLowRealert_RecoveryBetweenThresholdsKeepsLowAck_AndAboveLowClearsAll()
    {
        var s = CriticalSettings(enabled: true, low: 70);
        var lowAcked = new AlarmState(AlarmKind.Low, true, false, null);
        var crit = AlarmEngine.Update(lowAcked, Reading(50), s, Now);
        Assert.True(AlarmEngine.TrySnoozeForMinutes(crit, false, Now, 10, criticalLowRealert: true, out var critSnoozed));

        // Returns to 60 (between 54 and 70) after critical snooze expires -> Low stays acknowledged
        var mid = AlarmEngine.Update(critSnoozed, Reading(60), s, Now.AddMinutes(12));
        Assert.Equal(AlarmKind.Low, mid.Active);
        Assert.True(mid.LowSnoozedUntilNextCross);
        Assert.Null(mid.CriticalLowSnoozeUntilUtc);
        Assert.False(AlarmEngine.IsAlertActive(mid, false, true, Now.AddMinutes(12), criticalLowRealert: true));

        // Returns above low threshold (80) -> everything is cleared
        var normal = AlarmEngine.Update(critSnoozed, Reading(80), s, Now.AddMinutes(5));
        Assert.Equal(AlarmState.None, normal);
    }

    [Fact]
    public void CriticalLowRealert_StaleDataDoesNotTrigger_AndProfilesAreIndependent()
    {
        var s = CriticalSettings(enabled: true, stale: 10, grayout: true);
        var profileA = new AlarmState(AlarmKind.CriticalLow, true, false, null, AlarmKind.None, Now.AddMinutes(15));
        var profileB = new AlarmState(AlarmKind.Low, true, false, null);

        // Stale reading for B never triggers critical alert even below 54 mg/dl
        var staleB = AlarmEngine.Update(profileB, Reading(48, age: 15), s, Now);
        Assert.Equal(AlarmKind.None, staleB.Active);
        Assert.False(AlarmEngine.IsAlertActive(staleB, AlarmEngine.IsSuppressed(Reading(48, age: 15), s), true, Now, criticalLowRealert: true));
        Assert.True(staleB.LowSnoozedUntilNextCross);

        // Fresh critical drop on B triggers B while A stays snoozed
        var freshB = AlarmEngine.Update(staleB, Reading(48, age: 1), s, Now);
        Assert.Equal(AlarmKind.CriticalLow, freshB.Active);
        Assert.True(AlarmEngine.IsAlertActive(freshB, false, true, Now, criticalLowRealert: true));
        Assert.False(AlarmEngine.IsAlertActive(profileA, false, true, Now, criticalLowRealert: true));
    }
}
