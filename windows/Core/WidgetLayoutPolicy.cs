using System;

namespace LibreBar11.Core;

public static class WidgetLayoutPolicy
{
    public const int MaxHorizontalShiftPhysPx = 12;
    public const int MinVerticalShiftPhysPx = 2;
    public const int MaxVerticalShiftPhysPx = 6;
    public const int VerticalEdgeReservePhysPx = 2;
    public const double PillOuterMarginDip = 3.0;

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

    public static double ComputeFullHeightWindowDip(
        int taskbarHeightPhys,
        double tbScale,
        double fallbackHeightDip = 44.0,
        double outerMarginDip = PillOuterMarginDip)
    {
        if (taskbarHeightPhys <= 0 || !double.IsFinite(tbScale) || tbScale <= 0.1)
            return fallbackHeightDip;

        // Guarantee at least 2 px OLED shift + 2 px reserve on both top and bottom.
        int reserveBothPhys = 2 * (MinVerticalShiftPhysPx + VerticalEdgeReservePhysPx);
        int maxVisibleHeightPhys = Math.Max(24, taskbarHeightPhys - reserveBothPhys);
        double maxVisibleHeightDip = maxVisibleHeightPhys / tbScale;
        return Math.Max(34.0, Math.Round((maxVisibleHeightDip + 2.0 * outerMarginDip) * 2.0) / 2.0);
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

    public static double ResolveMainFontSizeDip(int mainSizeIndex, bool compact)
    {
        double baseSize = compact ? 13.5 : 15.0;
        double delta = mainSizeIndex switch
        {
            0 => -1.5,  // Compact
            1 => 0.0,   // Standard
            2 => 1.5,   // Larger
            3 => 3.0,   // Large
            4 => 5.0,   // Max
            _ => 0.0
        };
        return Math.Max(10.0, baseSize + delta);
    }

    public static double ResolveSecondaryFontSizeDip(int secondarySizeIndex, bool compact)
    {
        double baseSize = compact ? 9.5 : 10.0;
        double delta = secondarySizeIndex switch
        {
            0 => -1.0,  // Small
            1 => 0.0,   // Standard
            2 => 1.0,   // Larger
            3 => 2.0,   // Large
            _ => 0.0
        };
        return Math.Max(7.5, baseSize + delta);
    }

    public static bool ShouldHighlightValueDuringTimedSnooze(
        bool isFrameless,
        bool isElementsOnly,
        bool hasUnackAlarm,
        bool isTimedSnoozed,
        bool keepIndicatorOnTimedSnooze) =>
        isFrameless && isElementsOnly && hasUnackAlarm && isTimedSnoozed && keepIndicatorOnTimedSnooze;
}
