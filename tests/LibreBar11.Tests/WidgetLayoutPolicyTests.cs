using System;
using LibreBar11.Core;
using Xunit;

namespace LibreBar11.Tests;

public class WidgetLayoutPolicyTests
{
    [Theory]
    [InlineData(48, 38, 3)]  // (48-38)/2 - 2 = 3
    [InlineData(48, 32, 6)]  // (48-32)/2 - 2 = 6
    [InlineData(48, 28, 6)]  // raw 8 -> clamped to max 6
    [InlineData(48, 40, 2)]  // (48-40)/2 - 2 = 2
    [InlineData(48, 44, 2)]  // raw 0 -> clamped to min 2
    [InlineData(72, 48, 6)]  // 150% DPI tall taskbar -> capped at 6
    [InlineData(40, 36, 2)]  // compact taskbar -> clamped to min 2
    public void ComputeMaxVerticalShiftPhysPx_ClampsBetweenTwoAndSix(int taskbarPhys, int visibleWidgetPhys, int expected)
    {
        Assert.Equal(expected, WidgetLayoutPolicy.ComputeMaxVerticalShiftPhysPx(taskbarPhys, visibleWidgetPhys));
    }

    [Fact]
    public void ComputeShiftOffsetPhysPx_StepZeroIsCentered()
    {
        var (dxL, dyL) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(0, true, false, 48, 38);
        var (dxR, dyR) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(0, false, true, 48, 38);
        var (dxC, dyC) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(0, false, false, 48, 38);

        Assert.Equal((0, 0), (dxL, dyL));
        Assert.Equal((0, 0), (dxR, dyR));
        Assert.Equal((0, 0), (dxC, dyC));
    }

    [Fact]
    public void ComputeShiftOffsetPhysPx_RespectsAlignmentRangesAndDynamicY()
    {
        int maxY = WidgetLayoutPolicy.ComputeMaxVerticalShiftPhysPx(48, 38);
        Assert.Equal(3, maxY);

        for (int step = 0; step < WidgetLayoutPolicy.ShiftStepCount; step++)
        {
            var (dxL, dyL) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(step, true, false, 48, 38);
            Assert.InRange(dxL, 0, WidgetLayoutPolicy.MaxHorizontalShiftPhysPx);
            Assert.InRange(dyL, -maxY, maxY);

            var (dxR, dyR) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(step, false, true, 48, 38);
            Assert.InRange(dxR, -WidgetLayoutPolicy.MaxHorizontalShiftPhysPx, 0);
            Assert.InRange(dyR, -maxY, maxY);

            var (dxC, dyC) = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(step, false, false, 48, 38);
            Assert.InRange(dxC, -WidgetLayoutPolicy.MaxHorizontalShiftPhysPx / 2, WidgetLayoutPolicy.MaxHorizontalShiftPhysPx / 2);
            Assert.InRange(dyC, -maxY, maxY);
        }

        // Negative step wraps cleanly without throwing
        var wrapped = WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(-1, true, false, 48, 38);
        Assert.Equal(WidgetLayoutPolicy.ComputeShiftOffsetPhysPx(WidgetLayoutPolicy.ShiftStepCount - 1, true, false, 48, 38), wrapped);
    }

    [Fact]
    public void ClampGroupHorizontalShiftPhysPx_KeepsRigidGroupInsideBounds()
    {
        // Plenty of room on the right: keeps full +12 shift
        Assert.Equal(12, WidgetLayoutPolicy.ClampGroupHorizontalShiftPhysPx(12, 100, 320, 0, 1500));
        // Only 5 px room on the right: clamps shared shift to +5
        Assert.Equal(5, WidgetLayoutPolicy.ClampGroupHorizontalShiftPhysPx(12, 100, 1495, 0, 1500));
        // Only 4 px room on the left: clamps shared shift to -4
        Assert.Equal(-4, WidgetLayoutPolicy.ClampGroupHorizontalShiftPhysPx(-12, 4, 200, 0, 1500));
        // Group wider than available area: returns 0 without crashing
        Assert.Equal(0, WidgetLayoutPolicy.ClampGroupHorizontalShiftPhysPx(6, 0, 600, 100, 500));
    }

    [Fact]
    public void ClampVisiblePositionPhysPx_NeverExitsTaskbarOrTrayArea()
    {
        // Base window at x=100, outer margin=3 (visible 103..203), taskbar 0..300
        int posRightClamped = WidgetLayoutPolicy.ClampVisiblePositionPhysPx(
            basePhysPos: 194,
            shiftPhys: 12,
            windowExtentPhys: 106,
            outerMarginPhys: 3,
            minVisibleEdgePhys: 0,
            maxVisibleEdgePhys: 300);
        // Max visible right is 300 => window pos max is 300 + 3 - 106 = 197
        Assert.Equal(197, posRightClamped);

        int posLeftClamped = WidgetLayoutPolicy.ClampVisiblePositionPhysPx(
            basePhysPos: 2,
            shiftPhys: -12,
            windowExtentPhys: 106,
            outerMarginPhys: 3,
            minVisibleEdgePhys: 0,
            maxVisibleEdgePhys: 300);
        // Min visible left is 0 => window pos min is 0 - 3 = -3
        Assert.Equal(-3, posLeftClamped);
    }

    [Theory]
    [InlineData(48, 1.0)]
    [InlineData(60, 1.25)]
    [InlineData(72, 1.5)]
    public void ComputeFullHeightWindowDip_GuaranteesMinShiftAndReserveOnBothSides(int taskbarPhys, double tbScale)
    {
        double windowDip = WidgetLayoutPolicy.ComputeFullHeightWindowDip(taskbarPhys, tbScale);
        double visibleDip = windowDip - 2.0 * WidgetLayoutPolicy.PillOuterMarginDip;
        int visiblePhys = (int)Math.Round(visibleDip * tbScale);

        int freeEachSidePhys = (taskbarPhys - visiblePhys) / 2;
        Assert.True(freeEachSidePhys >= WidgetLayoutPolicy.MinVerticalShiftPhysPx + WidgetLayoutPolicy.VerticalEdgeReservePhysPx);
        Assert.Equal(WidgetLayoutPolicy.MinVerticalShiftPhysPx, WidgetLayoutPolicy.ComputeMaxVerticalShiftPhysPx(taskbarPhys, visiblePhys));
    }

    [Fact]
    public void ComputeFullHeightWindowDip_ReturnsFallbackOnInvalidInputs()
    {
        Assert.Equal(44.0, WidgetLayoutPolicy.ComputeFullHeightWindowDip(0, 1.0));
        Assert.Equal(42.0, WidgetLayoutPolicy.ComputeFullHeightWindowDip(48, 0.0, fallbackHeightDip: 42.0));
        Assert.Equal(42.0, WidgetLayoutPolicy.ComputeFullHeightWindowDip(48, double.NaN, fallbackHeightDip: 42.0));
    }

    [Fact]
    public void ComputeDualRowFontCap_FitsWithinCompactInnerHeightEvenForLargeSecondaryFont()
    {
        // Compact pill inner height ~ 22 DIP, requested Large secondary font (~12 DIP, line ~14 DIP)
        var (fontSize, lineHeight) = WidgetLayoutPolicy.ComputeDualRowFontCap(
            innerAvailableHeightDip: 22.0,
            requestedFontSize: 12.0,
            requestedLineHeight: 14.0,
            rowGapDip: 0.5);

        Assert.True(2.0 * lineHeight + 0.5 <= 22.0);
        Assert.True(fontSize <= lineHeight - 0.5);
        Assert.True(fontSize >= 6.5);
    }

    [Fact]
    public void ResolveFontSizes_ProduceMonotonicExpectedValues()
    {
        double prevMain = 0;
        for (int i = 0; i <= 4; i++)
        {
            double size = WidgetLayoutPolicy.ResolveMainFontSizeDip(i, compact: false);
            Assert.True(size > prevMain);
            prevMain = size;
        }

        double prevSec = 0;
        for (int i = 0; i <= 3; i++)
        {
            double size = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(i, compact: false);
            Assert.True(size > prevSec);
            prevSec = size;
        }

        Assert.True(WidgetLayoutPolicy.ResolveMainFontSizeDip(1, compact: true) < WidgetLayoutPolicy.ResolveMainFontSizeDip(1, compact: false));
        Assert.True(WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(1, compact: true) < WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(1, compact: false));
    }

    [Theory]
    [InlineData(true, true, true, true, true, true)]     // Frameless + ElementsOnly + active timed snooze + checked -> colored value
    [InlineData(true, true, true, true, false, false)]   // Unchecked -> normal value color
    [InlineData(true, true, true, false, true, false)]   // Not snoozed (incl. blink dim phase) -> normal value color so blinking stays visible
    [InlineData(true, false, true, true, true, false)]   // Frameless + BorderAndTint -> uses border, not colored value
    [InlineData(false, true, true, true, true, false)]   // Classic frame -> uses border, not colored value
    [InlineData(false, false, true, true, true, false)]  // Classic default -> uses border
    [InlineData(true, true, false, true, true, false)]   // No unacknowledged alarm (normal/predictive) -> false
    [InlineData(true, true, false, false, true, false)]  // No alarm, not snoozed -> false
    public void ShouldHighlightValueDuringTimedSnooze_MatchesExpectedRule(
        bool isFrameless,
        bool isElementsOnly,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicator,
        bool expected)
    {
        Assert.Equal(
            expected,
            WidgetLayoutPolicy.ShouldHighlightValueDuringTimedSnooze(
                isFrameless,
                isElementsOnly,
                hasUnackAlarm,
                isTimedSnoozed,
                keepIndicator));
    }
}
