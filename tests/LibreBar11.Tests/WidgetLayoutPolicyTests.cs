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
    [InlineData(1.0, true, 3.0)]    // Reserve 4 phys -> cap at DefaultOuterMarginDip (3.0)
    [InlineData(1.25, true, 3.0)]   // Reserve 4 phys = 3.2 DIP -> cap at 3.0
    [InlineData(1.5, true, 2.67)]   // Reserve 4 phys = 2.67 DIP -> clamped to 2.67
    [InlineData(1.0, false, 2.0)]   // Reserve 2 phys = 2.0 DIP
    [InlineData(1.25, false, 1.6)]  // Reserve 2 phys = 1.6 DIP
    [InlineData(1.5, false, 1.33)]  // Reserve 2 phys = 1.33 DIP
    public void ComputeOuterMarginDip_AdaptsToOledSettingAndDpi(double tbScale, bool oledPixelShift, double expectedMarginDip)
    {
        Assert.Equal(expectedMarginDip, WidgetLayoutPolicy.ComputeOuterMarginDip(oledPixelShift, tbScale), 2);
    }

    [Theory]
    [InlineData(48, 1.0, true)]
    [InlineData(60, 1.25, true)]
    [InlineData(72, 1.5, true)]
    [InlineData(48, 1.0, false)]
    [InlineData(60, 1.25, false)]
    [InlineData(72, 1.5, false)]
    public void ComputeMaxVisibleHeightDip_GuaranteesRequiredReserveOnBothSides(int taskbarPhys, double tbScale, bool oledPixelShift)
    {
        double maxVisibleDip = WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(taskbarPhys, tbScale, oledPixelShift);
        double outerMarginDip = WidgetLayoutPolicy.ComputeOuterMarginDip(oledPixelShift, tbScale);
        int visiblePhys = (int)Math.Round(maxVisibleDip * tbScale);
        int windowPhys = (int)Math.Round((maxVisibleDip + 2.0 * outerMarginDip) * tbScale);

        Assert.True(windowPhys <= taskbarPhys);
        int freeEachSidePhys = (taskbarPhys - visiblePhys) / 2;
        int minExpectedReserve = oledPixelShift
            ? WidgetLayoutPolicy.MinVerticalShiftPhysPx + WidgetLayoutPolicy.VerticalEdgeReservePhysPx
            : WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
        Assert.True(freeEachSidePhys >= minExpectedReserve);

        if (oledPixelShift)
        {
            Assert.Equal(WidgetLayoutPolicy.MinVerticalShiftPhysPx, WidgetLayoutPolicy.ComputeMaxVerticalShiftPhysPx(taskbarPhys, visiblePhys));
        }
    }

    [Theory]
    [InlineData(48, 1.0, true, false, false)]
    [InlineData(60, 1.25, true, false, true)]
    [InlineData(72, 1.5, true, true, true)]
    [InlineData(48, 1.0, false, false, false)]
    [InlineData(60, 1.25, false, true, false)]
    [InlineData(72, 1.5, false, false, true)]
    public void ComputeWidgetHeightDip_FollowsFontSizeAndNeverExceedsTaskbar(
        int taskbarPhys,
        double tbScale,
        bool oledPixelShift,
        bool compact,
        bool showDualRow)
    {
        double maxVisibleDip = WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(taskbarPhys, tbScale, oledPixelShift);
        double expectedMargin = WidgetLayoutPolicy.ComputeOuterMarginDip(oledPixelShift, tbScale);

        var (visSmall, winSmall, marginSmall) = WidgetLayoutPolicy.ComputeWidgetHeightDip(0, 0, compact, showDualRow, 1.0, taskbarPhys, tbScale, oledPixelShift);
        var (visMax, winMax, marginMax) = WidgetLayoutPolicy.ComputeWidgetHeightDip(4, 4, compact, showDualRow, 1.0, taskbarPhys, tbScale, oledPixelShift);

        Assert.Equal(expectedMargin, marginSmall, 2);
        Assert.Equal(expectedMargin, marginMax, 2);
        Assert.True(visMax >= visSmall);
        Assert.True(visMax <= maxVisibleDip);
        Assert.Equal(visMax + 2.0 * marginMax, winMax, 2);
        Assert.Equal(visSmall + 2.0 * marginSmall, winSmall, 2);
        Assert.True(Math.Round(winMax * tbScale) <= taskbarPhys);
    }

    [Fact]
    public void ComputeMaxVisibleHeightDip_ReturnsFallbackOnInvalidInputs()
    {
        Assert.Equal(40.0, WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(0, 1.0, oledPixelShift: true));
        Assert.Equal(42.0, WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(48, 0.0, oledPixelShift: false, fallbackVisibleDip: 42.0));
        Assert.Equal(42.0, WidgetLayoutPolicy.ComputeMaxVisibleHeightDip(48, double.NaN, oledPixelShift: true, fallbackVisibleDip: 42.0));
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
    public void ComputeWidgetHeightDip_CompactRemainsSmallerThanStandard()
    {
        for (int idx = 0; idx <= 4; idx++)
        {
            var (visCompact, _, _) = WidgetLayoutPolicy.ComputeWidgetHeightDip(
                idx, idx, compact: true, showDualRow: true, borderWidthDip: 1.0, taskbarHeightPhys: 48, tbScale: 1.0, oledPixelShift: true);
            var (visStandard, _, _) = WidgetLayoutPolicy.ComputeWidgetHeightDip(
                idx, idx, compact: false, showDualRow: true, borderWidthDip: 1.0, taskbarHeightPhys: 48, tbScale: 1.0, oledPixelShift: true);

            Assert.True(visCompact <= WidgetLayoutPolicy.CompactMaxVisibleHeightDip);
            Assert.True(visCompact < visStandard);
        }
    }

    [Fact]
    public void ResolveFontSizes_ProduceMonotonicEvenlySpacedValues()
    {
        double maxVisibleDip = 40.0;
        double[] mainSizes = new double[5];
        double prevMain = 0;
        for (int i = 0; i <= 4; i++)
        {
            double size = WidgetLayoutPolicy.ResolveMainFontSizeDip(i, compact: false, maxVisibleDip, borderWidthDip: 1.0);
            Assert.True(size > prevMain);
            mainSizes[i] = size;
            prevMain = size;
        }

        // Standard Max main font fills the available inner height; steps stay evenly distributed.
        Assert.True(mainSizes[4] >= 30.0);
        double avgStep = (mainSizes[4] - mainSizes[0]) / 4.0;
        for (int i = 1; i <= 4; i++)
        {
            double step = mainSizes[i] - mainSizes[i - 1];
            Assert.InRange(step, avgStep - 1.0, avgStep + 1.0);
        }

        // Restored 1.5.0-beta Compact minimum main font (14 DIP) and secondary font (9.5 DIP).
        Assert.Equal(14.0, WidgetLayoutPolicy.ResolveMainFontSizeDip(0, compact: true, maxVisibleDip, borderWidthDip: 1.0));
        Assert.Equal(9.5, WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(0, compact: true, maxVisibleDip, borderWidthDip: 1.0));

        double prevSec = 0;
        for (int i = 0; i <= 4; i++)
        {
            double size = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(i, compact: false, maxVisibleDip, borderWidthDip: 1.0);
            Assert.True(size > prevSec);
            prevSec = size;
        }

        // Restored 1.5.0-beta pill baselines on standard 48 DIP taskbar.
        var (visCompactBase, _, _) = WidgetLayoutPolicy.ComputeWidgetHeightDip(0, 0, compact: true, showDualRow: true, borderWidthDip: 1.0, taskbarHeightPhys: 48, tbScale: 1.0, oledPixelShift: true);
        var (visStandardBase, _, _) = WidgetLayoutPolicy.ComputeWidgetHeightDip(0, 0, compact: false, showDualRow: true, borderWidthDip: 1.0, taskbarHeightPhys: 48, tbScale: 1.0, oledPixelShift: true);
        Assert.Equal(32.0, visCompactBase);
        Assert.Equal(38.0, visStandardBase);

        // Default Compact dual-row Delta + Unit stays strictly smaller than single-row secondary and fits inside Compact pill.
        double compactDefaultMain = WidgetLayoutPolicy.ResolveMainFontSizeDip(1, compact: true, maxVisibleDip, borderWidthDip: 1.0);
        double compactDefaultSec = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(1, compact: true, maxVisibleDip, borderWidthDip: 1.0);
        double compactDefaultDual = WidgetLayoutPolicy.ResolveDualRowSecondaryFontDip(compactDefaultSec);
        Assert.True(compactDefaultDual < compactDefaultSec);
        Assert.True(2.0 * (compactDefaultDual + 0.5) + 0.5 <= WidgetLayoutPolicy.CompactMaxVisibleHeightDip - 2.0);
        Assert.True(compactDefaultMain >= 14.0);

        // Dual-row Delta + Unit still fits cleanly when Secondary = Max (4) on both compact and standard heights.
        double secMaxCompact = WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(4, compact: true, maxVisibleDip, borderWidthDip: 1.0);
        double secMaxCompactDual = WidgetLayoutPolicy.ResolveDualRowSecondaryFontDip(secMaxCompact);
        var (dualFont, dualLine) = WidgetLayoutPolicy.ComputeDualRowFontCap(
            innerAvailableHeightDip: WidgetLayoutPolicy.CompactMaxVisibleHeightDip - 2.0,
            requestedFontSize: secMaxCompactDual,
            requestedLineHeight: secMaxCompactDual + 0.5,
            rowGapDip: 0.5);
        Assert.True(2.0 * dualLine + 0.5 <= WidgetLayoutPolicy.CompactMaxVisibleHeightDip - 2.0);
        Assert.True(dualFont >= 6.5);

        Assert.True(WidgetLayoutPolicy.ResolveMainFontSizeDip(1, compact: true) < WidgetLayoutPolicy.ResolveMainFontSizeDip(1, compact: false));
        Assert.True(WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(1, compact: true) < WidgetLayoutPolicy.ResolveSecondaryFontSizeDip(1, compact: false));

        // Pixel snapping keeps fractional DPI heights aligned to exact physical pixels (zero 1 px oscillation).
        foreach (double scale in new[] { 1.0, 1.25, 1.5, 1.75, 2.0 })
        {
            double snapped = WidgetLayoutPolicy.SnapDipToPhysPx(29.2, scale);
            double phys = snapped * scale;
            Assert.Equal(Math.Round(phys), phys, 6);
        }
    }

    [Theory]
    [InlineData(1.0)]
    [InlineData(1.25)]
    [InlineData(1.5)]
    public void ComputeTrendArrowMetrics_RespectsMinStrokeAndAllTrendCodes(double tbScale)
    {
        int[] codes = { -1, 0, 1, 2, 3, 4, 5, 6 };
        double prevHeight = 0;
        double prevStroke = 0;

        for (int mainIdx = 0; mainIdx <= 4; mainIdx++)
        {
            double mainFontDip = WidgetLayoutPolicy.ResolveMainFontSizeDip(mainIdx, compact: false, maxVisibleHeightDip: 40.0, borderWidthDip: 1.0);
            double singleWidth = 0;
            double doubleWidth = 0;

            foreach (int code in codes)
            {
                var (arrowH, strokeDip, boxW, boxH) = WidgetLayoutPolicy.ComputeTrendArrowMetrics(mainFontDip, tbScale, code);
                Assert.True(arrowH > 0);
                Assert.True(strokeDip * tbScale >= 1.99);
                Assert.True(boxW > strokeDip);
                Assert.True(boxH >= arrowH);

                if (code == 1) singleWidth = boxW;
                if (code == 0) doubleWidth = boxW;
            }

            Assert.True(doubleWidth > singleWidth);

            var (h, s, _, _) = WidgetLayoutPolicy.ComputeTrendArrowMetrics(mainFontDip, tbScale, 3);
            Assert.True(h >= prevHeight);
            Assert.True(s >= prevStroke);
            prevHeight = h;
            prevStroke = s;
        }
    }

    [Theory]
    [InlineData(true, true, true, true, true)]     // Frameless + active timed snooze + checked -> colored value (both alarm styles)
    [InlineData(true, true, true, false, false)]   // Frameless + unchecked -> normal value color
    [InlineData(true, true, false, true, false)]   // Not snoozed (incl. blink dim phase) -> normal value color so blinking stays visible
    [InlineData(false, true, true, true, false)]   // Classic frame -> uses border, not colored value
    [InlineData(true, false, true, true, false)]   // No unacknowledged alarm (normal/predictive) -> false
    [InlineData(true, false, false, true, false)]  // No alarm, not snoozed -> false
    public void ShouldHighlightValueDuringTimedSnooze_MatchesExpectedRule(
        bool isFrameless,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicator,
        bool expected)
    {
        Assert.Equal(
            expected,
            WidgetLayoutPolicy.ShouldHighlightValueDuringTimedSnooze(
                isFrameless,
                hasUnackAlarm,
                isTimedSnoozed,
                keepIndicator));
    }

    [Theory]
    [InlineData(true, true, false, false, false, true)]     // Wizard demo always shows border
    [InlineData(false, true, true, true, true, false)]      // Frameless never shows border during timed snooze (checked)
    [InlineData(false, true, true, true, false, false)]     // Frameless never shows border during timed snooze (unchecked)
    [InlineData(false, true, true, false, false, true)]     // Frameless still allows border during active (unsnoozed) alarm
    [InlineData(false, false, true, true, true, true)]      // Classic keeps border during timed snooze when checked
    [InlineData(false, false, true, true, false, false)]    // Classic hides border during timed snooze when unchecked
    [InlineData(false, false, true, false, false, true)]    // Classic shows border during active unsnoozed alarm
    [InlineData(false, false, false, true, true, false)]    // No unacknowledged alarm -> no border
    public void ShouldShowAlarmBorder_MatchesExpectedRule(
        bool isWizardDemo,
        bool isFrameless,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicator,
        bool expected)
    {
        Assert.Equal(
            expected,
            WidgetLayoutPolicy.ShouldShowAlarmBorder(
                isWizardDemo,
                isFrameless,
                hasUnackAlarm,
                isTimedSnoozed,
                keepIndicator));
    }
}
