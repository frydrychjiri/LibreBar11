using System;

namespace LibreBar11.Core;

public static class WidgetLayoutPolicy
{
    public const int MaxHorizontalShiftPhysPx = 12;
    public const int MinVerticalShiftPhysPx = 2;
    public const int MaxVerticalShiftPhysPx = 6;
    public const int VerticalEdgeReservePhysPx = 2;
    public const double DefaultOuterMarginDip = 3.0;

    // 9-step cycle covering horizontal units {0, 1, 2} and vertical units {-1, 0, +1}.
    // Step 0 is always (0, 0) so initial anchor and reset stay centered.
    private static readonly (int Ux, int Uy)[] ShiftPattern =
    {
        (0, 0),
        (1, 0),
        (2, 1),
        (1, 1),
        (0, 1),
        (0, -1),
        (1, -1),
        (2, -1),
        (2, 0)
    };

    public static int ShiftStepCount => ShiftPattern.Length;

    public static int ComputeMaxVerticalShiftPhysPx(int taskbarHeightPhys, int visibleWidgetHeightPhys)
    {
        int raw = (int)Math.Floor((taskbarHeightPhys - visibleWidgetHeightPhys) / 2.0) - VerticalEdgeReservePhysPx;
        return Math.Clamp(raw, MinVerticalShiftPhysPx, MaxVerticalShiftPhysPx);
    }

    public static (int Dx, int Dy) ComputeShiftOffsetPhysPx(
        int step,
        bool isAlignedLeft,
        bool isAlignedRight,
        int taskbarHeightPhys,
        int visibleWidgetHeightPhys)
    {
        int idx = ((step % ShiftPattern.Length) + ShiftPattern.Length) % ShiftPattern.Length;
        var (ux, uy) = ShiftPattern[idx];
        int halfMax = MaxHorizontalShiftPhysPx / 2;

        int dx;
        if (isAlignedLeft && !isAlignedRight)
            dx = ux * halfMax;          // 0, +6, +12
        else if (isAlignedRight && !isAlignedLeft)
            dx = -ux * halfMax;         // 0, -6, -12
        else
            dx = ux == 0 ? 0 : (ux == 1 ? halfMax : -halfMax); // 0, +6, -6 (step 0 stays centered)

        int maxY = ComputeMaxVerticalShiftPhysPx(taskbarHeightPhys, visibleWidgetHeightPhys);
        int dy = uy * maxY;
        return (dx, dy);
    }

    public static int ClampGroupHorizontalShiftPhysPx(
        int requestedShiftPhysX,
        int groupVisibleLeftPhys,
        int groupVisibleRightPhys,
        int minVisibleLeftPhys,
        int maxVisibleRightPhys)
    {
        int minAllowedDx = minVisibleLeftPhys - groupVisibleLeftPhys;
        int maxAllowedDx = maxVisibleRightPhys - groupVisibleRightPhys;
        if (maxAllowedDx < minAllowedDx)
            return 0;
        return Math.Clamp(requestedShiftPhysX, minAllowedDx, maxAllowedDx);
    }

    public static int ClampVisiblePositionPhysPx(
        int basePhysPos,
        int shiftPhys,
        int windowExtentPhys,
        int outerMarginPhys,
        int minVisibleEdgePhys,
        int maxVisibleEdgePhys)
    {
        int minPhysPos = minVisibleEdgePhys - outerMarginPhys;
        int maxPhysPos = maxVisibleEdgePhys + outerMarginPhys - windowExtentPhys;
        if (maxPhysPos < minPhysPos)
            return minPhysPos;
        return Math.Clamp(basePhysPos + shiftPhys, minPhysPos, maxPhysPos);
    }

    public static double ComputeOuterMarginDip(bool oledPixelShift, double tbScale)
    {
        double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1) ? tbScale : 1.0;
        int reservedPerSidePhys = oledPixelShift
            ? (MinVerticalShiftPhysPx + VerticalEdgeReservePhysPx)
            : VerticalEdgeReservePhysPx;
        double maxAllowedDip = reservedPerSidePhys / safeScale;
        if (!oledPixelShift)
            return Math.Round(maxAllowedDip, 2);
        return Math.Round(Math.Min(DefaultOuterMarginDip, maxAllowedDip), 2);
    }

    public static int ComputeMaxVisibleHeightPhysPx(int taskbarHeightPhys, bool oledPixelShift)
    {
        int reserveEachSide = oledPixelShift
            ? (MinVerticalShiftPhysPx + VerticalEdgeReservePhysPx)
            : VerticalEdgeReservePhysPx;
        return Math.Max(20, taskbarHeightPhys - 2 * reserveEachSide);
    }

    public static double ComputeMaxVisibleHeightDip(
        int taskbarHeightPhys,
        double tbScale,
        bool oledPixelShift,
        double fallbackVisibleDip = 40.0)
    {
        if (taskbarHeightPhys <= 0 || !double.IsFinite(tbScale) || tbScale <= 0.1)
            return fallbackVisibleDip;
        int maxVisPhys = ComputeMaxVisibleHeightPhysPx(taskbarHeightPhys, oledPixelShift);
        return Math.Max(20.0, Math.Floor((maxVisPhys / tbScale) * 2.0) / 2.0);
    }

    public static (double FontSize, double LineHeight) ComputeDualRowFontCap(
        double innerAvailableHeightDip,
        double requestedFontSize,
        double requestedLineHeight,
        double rowGapDip = 0.5)
    {
        double safeInner = Math.Max(15.0, innerAvailableHeightDip);
        double maxRowHeight = Math.Max(7.5, (safeInner - rowGapDip) / 2.0);
        double cappedLineHeight = Math.Floor(Math.Min(requestedLineHeight, maxRowHeight) * 2.0) / 2.0;
        if (cappedLineHeight < 7.5) cappedLineHeight = 7.5;
        double cappedFontSize = Math.Min(requestedFontSize, Math.Max(6.5, cappedLineHeight - 0.5));
        return (Math.Round(cappedFontSize, 1), Math.Round(cappedLineHeight, 1));
    }

    public const double CompactMaxVisibleHeightDip = 32.0;

    public static double SnapDipToPhysPx(double dip, double tbScale)
    {
        double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1) ? tbScale : 1.0;
        return Math.Round(dip * safeScale, MidpointRounding.AwayFromZero) / safeScale;
    }

    public static double ResolveEffectiveMaxVisibleHeightDip(bool compact, double maxVisibleHeightDip) =>
        compact ? Math.Min(CompactMaxVisibleHeightDip, maxVisibleHeightDip) : maxVisibleHeightDip;

    public static double ResolveMainFontSizeDip(
        int mainSizeIndex,
        bool compact,
        double maxVisibleHeightDip = 40.0,
        double borderWidthDip = 1.0)
    {
        int idx = Math.Clamp(mainSizeIndex, 0, 4);
        double effectiveMaxVis = ResolveEffectiveMaxVisibleHeightDip(compact, maxVisibleHeightDip);
        double minSize = compact ? 14.0 : 15.0;
        double maxInner = Math.Max(18.0, effectiveMaxVis - 2.0 * Math.Max(0.0, borderWidthDip));
        double maxLimit = compact ? 28.0 : 42.0;
        double maxSize = Math.Round(Math.Clamp((maxInner - 1.0) * 0.90, minSize + 4.0, maxLimit) * 2.0) / 2.0;
        double t = idx / 4.0;
        double size = minSize + (maxSize - minSize) * t;
        return Math.Round(size * 2.0) / 2.0;
    }

    public static double ResolveSecondaryFontSizeDip(
        int secondarySizeIndex,
        bool compact,
        double maxVisibleHeightDip = 40.0,
        double borderWidthDip = 1.0)
    {
        int idx = Math.Clamp(secondarySizeIndex, 0, 4);
        double effectiveMaxVis = ResolveEffectiveMaxVisibleHeightDip(compact, maxVisibleHeightDip);
        double minSize = compact ? 9.5 : 8.5;
        double maxInner = Math.Max(18.0, effectiveMaxVis - 2.0 * Math.Max(0.0, borderWidthDip));
        double maxLimit = compact ? 15.0 : 22.0;
        double maxRatio = compact ? 0.48 : 0.52;
        // Sized so Compact matches the 1.5.0-beta baseline while Max remains visibly larger.
        double maxSize = Math.Round(Math.Clamp((maxInner - 1.0) * maxRatio, minSize + 4.0, maxLimit) * 2.0) / 2.0;
        double t = idx / 4.0;
        double size = minSize + (maxSize - minSize) * t;
        return Math.Round(size * 2.0) / 2.0;
    }

    public static double ResolveDualRowSecondaryFontDip(double secondaryFontDip)
    {
        // Match the 1.5.0-beta dual-row Delta + Unit proportions while keeping Max comfortably inside the pill.
        return Math.Max(7.0, Math.Round(secondaryFontDip * 0.85 * 2.0) / 2.0);
    }

    public static (double VisibleHeightDip, double WindowHeightDip, double OuterMarginDip) ComputeWidgetHeightDip(
        int mainSizeIndex,
        int secondarySizeIndex,
        bool compact,
        bool showDualRow,
        double borderWidthDip,
        int taskbarHeightPhys,
        double tbScale,
        bool oledPixelShift)
    {
        double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1) ? tbScale : 1.0;
        double outerMarginDip = ComputeOuterMarginDip(oledPixelShift, safeScale);
        double maxVisibleDip = ComputeMaxVisibleHeightDip(
            taskbarHeightPhys,
            safeScale,
            oledPixelShift,
            fallbackVisibleDip: oledPixelShift ? 40.0 : 44.0);
        double effectiveMaxVisibleDip = ResolveEffectiveMaxVisibleHeightDip(compact, maxVisibleDip);

        double mainFontDip = ResolveMainFontSizeDip(mainSizeIndex, compact, maxVisibleDip, borderWidthDip);
        double secFontDip = ResolveSecondaryFontSizeDip(secondarySizeIndex, compact, maxVisibleDip, borderWidthDip);
        double secDualFontDip = ResolveDualRowSecondaryFontDip(secFontDip);

        // Preserve classic 1.5.0-beta baseline pill heights: Compact = 32 DIP, Standard = 38 DIP.
        double minVisibleDip = Math.Min(compact ? 32.0 : 38.0, effectiveMaxVisibleDip);
        double twoBorders = 2.0 * Math.Max(0.0, borderWidthDip);
        double mainReqVisible = Math.Ceiling((mainFontDip * 1.02 + (compact ? 4.0 : 5.0) + twoBorders) * 2.0) / 2.0;
        double secContentDip = showDualRow
            ? (2.0 * (secDualFontDip + 0.5) + 0.5)
            : (secFontDip * 1.05);
        double secReqVisible = Math.Ceiling((secContentDip + (compact ? 3.0 : 4.0) + twoBorders) * 2.0) / 2.0;

        double visibleDip = Math.Clamp(
            Math.Max(minVisibleDip, Math.Max(mainReqVisible, secReqVisible)),
            minVisibleDip,
            effectiveMaxVisibleDip);
        double windowDip = visibleDip + 2.0 * outerMarginDip;
        return (Math.Round(visibleDip, 2), Math.Round(windowDip, 2), outerMarginDip);
    }

    public static (double ArrowHeightDip, double StrokeDip, double BoxWidthDip, double BoxHeightDip) ComputeTrendArrowMetrics(
        double mainFontDip,
        double tbScale,
        int trendCode)
    {
        double safeScale = (double.IsFinite(tbScale) && tbScale > 0.1) ? tbScale : 1.0;
        double arrowHeightDip = Math.Round(Math.Clamp(mainFontDip * 0.72, 9.0, 29.0) * 2.0) / 2.0;
        double rawStrokeDip = mainFontDip * 0.14;
        double strokePhys = Math.Max(2.0, Math.Round(rawStrokeDip * safeScale));
        double strokeDip = strokePhys / safeScale;

        double pad = strokeDip;
        double doubleOffset = Math.Max(strokeDip * 1.15, arrowHeightDip * 0.25);
        double glyphW = trendCode switch
        {
            0 or 6 => 2.0 * (doubleOffset + arrowHeightDip * 0.27), // double vertical
            1 or 5 => arrowHeightDip * 0.56,                        // single vertical
            2 or 4 => arrowHeightDip * 0.74,                        // diagonal
            3 => arrowHeightDip * 0.86,                             // horizontal
            _ => Math.Max(strokeDip * 1.4, arrowHeightDip * 0.28)   // unknown dot
        };
        double glyphH = trendCode is 2 or 4
            ? arrowHeightDip * 0.76
            : (trendCode < 0 ? Math.Max(strokeDip * 1.4, arrowHeightDip * 0.28) : arrowHeightDip);

        double boxW = Math.Ceiling((glyphW + pad * 2.0) * safeScale) / safeScale;
        double boxH = Math.Ceiling((Math.Max(arrowHeightDip, glyphH) + pad * 2.0) * safeScale) / safeScale;
        return (arrowHeightDip, strokeDip, boxW, boxH);
    }

    public static bool ShouldHighlightValueDuringTimedSnooze(
        bool isFrameless,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicatorOnTimedSnooze) =>
        isFrameless && hasUnackAlarm && isTimedSnoozed && keepIndicatorOnTimedSnooze;

    public static bool ShouldShowAlarmBorder(
        bool isWizardDemo,
        bool isFrameless,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicatorOnTimedSnooze) =>
        isWizardDemo || (hasUnackAlarm && (!isTimedSnoozed || (!isFrameless && keepIndicatorOnTimedSnooze)));
}
