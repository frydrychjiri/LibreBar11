using System;
using System.Text.RegularExpressions;

namespace LibreBar11.Core;

/// <summary>Rozebraná verze (např. 1.4.8-beta) pro porovnávání.</summary>
public readonly record struct ParsedSemVer(int Major, int Minor, int Patch, int Revision, string[] PrereleaseParts);

/// <summary>
/// Čisté (bez sítě a souborů) porovnávání verzí a kontrola formátu kontrolního součtu při aktualizaci.
/// </summary>
public static class UpdateVersioning
{
    private static readonly Regex SemVerRegex = new(
        @"^[vV]?(\d+)\.(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    public static bool TryParseSemVer(string? tag, out ParsedSemVer semVer, out bool hasPrereleaseSuffix)
    {
        semVer = new ParsedSemVer(0, 0, 0, 0, Array.Empty<string>());
        hasPrereleaseSuffix = false;
        if (string.IsNullOrWhiteSpace(tag)) return false;

        var match = SemVerRegex.Match(tag.Trim());
        if (!match.Success) return false;

        if (!int.TryParse(match.Groups[1].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int major) ||
            !int.TryParse(match.Groups[2].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int minor))
        {
            return false;
        }

        int patch = 0;
        if (match.Groups[3].Success && !int.TryParse(match.Groups[3].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out patch))
            return false;

        int revision = 0;
        if (match.Groups[4].Success && !int.TryParse(match.Groups[4].Value, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out revision))
            return false;

        string[] prereleaseParts = Array.Empty<string>();
        if (match.Groups[5].Success && !string.IsNullOrWhiteSpace(match.Groups[5].Value))
        {
            hasPrereleaseSuffix = true;
            prereleaseParts = match.Groups[5].Value.Split('.', StringSplitOptions.RemoveEmptyEntries);
        }

        semVer = new ParsedSemVer(major, minor, patch, revision, prereleaseParts);
        return true;
    }

    private static int ComparePrereleaseParts(string[] a, string[] b)
    {
        int max = Math.Max(a.Length, b.Length);
        for (int i = 0; i < max; i++)
        {
            if (i >= a.Length) return -1;
            if (i >= b.Length) return 1;

            string left = a[i];
            string right = b[i];
            bool leftIsNum = ulong.TryParse(left, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out ulong leftNum);
            bool rightIsNum = ulong.TryParse(right, System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out ulong rightNum);

            if (leftIsNum && rightIsNum)
            {
                int numCmp = leftNum.CompareTo(rightNum);
                if (numCmp != 0) return numCmp;
            }
            else if (leftIsNum != rightIsNum)
            {
                // SemVer 2.0.0: numeric identifiers always have lower precedence than non-numeric
                return leftIsNum ? -1 : 1;
            }
            else
            {
                int strCmp = string.Compare(left, right, StringComparison.OrdinalIgnoreCase);
                if (strCmp != 0) return strCmp;
            }
        }
        return 0;
    }

    public static int CompareSemVer(ParsedSemVer a, bool aEffectivePre, ParsedSemVer b, bool bEffectivePre)
    {
        int cmp = a.Major.CompareTo(b.Major);
        if (cmp != 0) return cmp;
        cmp = a.Minor.CompareTo(b.Minor);
        if (cmp != 0) return cmp;
        cmp = a.Patch.CompareTo(b.Patch);
        if (cmp != 0) return cmp;
        cmp = a.Revision.CompareTo(b.Revision);
        if (cmp != 0) return cmp;

        bool aHasSuffix = a.PrereleaseParts.Length > 0;
        bool bHasSuffix = b.PrereleaseParts.Length > 0;
        if (!aHasSuffix && bHasSuffix) return 1;
        if (aHasSuffix && !bHasSuffix) return -1;
        if (aHasSuffix && bHasSuffix)
        {
            int preCmp = ComparePrereleaseParts(a.PrereleaseParts, b.PrereleaseParts);
            if (preCmp != 0) return preCmp;
        }

        if (!aEffectivePre && bEffectivePre) return 1;
        if (aEffectivePre && !bEffectivePre) return -1;
        return 0;
    }

    public static bool IsVersionNewerThan(string? candidateTagOrVer, string? baselineTagOrVer)
    {
        if (string.IsNullOrWhiteSpace(candidateTagOrVer)) return false;
        if (string.IsNullOrWhiteSpace(baselineTagOrVer)) return true;

        if (!TryParseSemVer(candidateTagOrVer, out var candVer, out bool candSuffix) ||
            !TryParseSemVer(baselineTagOrVer, out var baseVer, out bool baseSuffix))
        {
            return false;
        }

        return CompareSemVer(candVer, candSuffix || candVer.Major == 0, baseVer, baseSuffix || baseVer.Major == 0) > 0;
    }

    public static bool IsValidSha256DigestFormat(string? expectedDigest)
    {
        if (string.IsNullOrWhiteSpace(expectedDigest))
            return false;
        string trimmedDigest = expectedDigest.Trim();
        const string shaPrefix = "sha256:";
        if (!trimmedDigest.StartsWith(shaPrefix, StringComparison.OrdinalIgnoreCase))
            return false;
        string expectedHex = trimmedDigest.Substring(shaPrefix.Length).Trim();
        if (expectedHex.Length != 64)
            return false;
        for (int i = 0; i < expectedHex.Length; i++)
        {
            char c = expectedHex[i];
            bool isHex = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
            if (!isHex)
                return false;
        }
        return true;
    }

    /// <summary>Souhlasí číselná verze v EXE (např. 1.4.8.0) s verzí vydání (např. v1.4.8-beta)?</summary>
    public static bool VersionStringMatchesTag(string? fileVersion, string? expectedVersionTag)
    {
        if (!TryParseSemVer(expectedVersionTag, out var expectedVer, out _))
            return false;
        if (string.IsNullOrWhiteSpace(fileVersion))
            return false;
        if (!TryParseSemVer(fileVersion, out var actualVer, out _))
            return false;

        return actualVer.Major == expectedVer.Major &&
               actualVer.Minor == expectedVer.Minor &&
               actualVer.Patch == expectedVer.Patch &&
               actualVer.Revision == expectedVer.Revision;
    }
}
