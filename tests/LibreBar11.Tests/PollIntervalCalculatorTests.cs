using System;
using LibreBar11.Core;
using Xunit;

namespace LibreBar11.Tests;

public class PollIntervalCalculatorTests
{
    [Theory]
    [InlineData(60, 0, false, 60)]
    [InlineData(60, 1, false, 60)]
    [InlineData(60, 2, false, 120)]
    [InlineData(60, 5, false, 120)]
    [InlineData(60, 3, true, 60)]
    [InlineData(90, 2, false, 120)]
    [InlineData(120, 2, false, 120)]
    [InlineData(180, 2, false, 180)]
    [InlineData(240, 4, false, 240)]
    [InlineData(300, 5, false, 300)]
    [InlineData(180, 3, true, 180)]
    public void Compute_ReturnsExpectedSeconds(int baseSeconds, int failures, bool rateLimited, int expectedSeconds)
    {
        Assert.Equal(expectedSeconds, (int)PollIntervalCalculator.Compute(baseSeconds, failures, rateLimited).TotalSeconds);
    }

    [Fact]
    public void Compute_NeverThrows_ForSupportedIntervalsAndAnyNumberOfFailures()
    {
        // Dřívější chyba: Math.Clamp padal, když byl základní interval delší než 120 s (volby 3–5 minut).
        for (int baseSeconds = 60; baseSeconds <= 300; baseSeconds += 60)
        {
            for (int failures = 0; failures <= 12; failures++)
            {
                int seconds = (int)PollIntervalCalculator.Compute(baseSeconds, failures, false).TotalSeconds;
                Assert.True(seconds >= baseSeconds);
                Assert.True(seconds <= Math.Max(baseSeconds, 120));
            }
        }
    }
}
