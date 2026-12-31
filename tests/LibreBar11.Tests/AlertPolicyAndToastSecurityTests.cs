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
        Assert.Equal("nizka_1", ToastProtocolSecurity.NormalizeSoundKey("../evil.wav", AlertSoundChannel.Low));
        Assert.Equal("vysoka_6", ToastProtocolSecurity.NormalizeSoundKey("vysoka_6", AlertSoundChannel.High));
        Assert.Equal("predikce_2", ToastProtocolSecurity.NormalizeSoundKey("predikce_2", AlertSoundChannel.Predictive));
        Assert.Equal("custom", ToastProtocolSecurity.NormalizeSoundKey("custom", AlertSoundChannel.Low));
    }
}
