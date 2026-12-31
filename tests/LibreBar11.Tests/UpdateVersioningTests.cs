using LibreBar11.Core;
using Xunit;

namespace LibreBar11.Tests;

public class UpdateVersioningTests
{
    [Theory]
    [InlineData("v1.4.8-beta", "v1.4.7-beta", true)]
    [InlineData("1.4.8", "1.4.7", true)]
    [InlineData("1.4.8", "1.4.8-beta", true)]      // stabilní je novější než beta stejného čísla
    [InlineData("1.4.8-beta", "1.4.8", false)]
    [InlineData("1.4.8", "1.4.8", false)]
    [InlineData("v1.4.8-beta", "1.4.8-beta", false)]
    [InlineData("1.4.10", "1.4.9", true)]           // číselné, ne textové porovnání
    [InlineData("1.5.0", "1.4.99", true)]
    [InlineData("2.0.0", "1.9.9", true)]
    [InlineData("1.4.7", "1.4.8", false)]
    [InlineData("v1.4.8-beta.10", "v1.4.8-beta.2", true)]
    [InlineData("v1.4.8-beta.2", "v1.4.8-beta.10", false)]
    [InlineData("1.4.8-beta", "1.4.8-alpha", true)]
    public void IsVersionNewerThan_Compares(string candidate, string baseline, bool expected)
    {
        Assert.Equal(expected, UpdateVersioning.IsVersionNewerThan(candidate, baseline));
    }

    [Theory]
    [InlineData(null, "1.4.8", false)]
    [InlineData("", "1.4.8", false)]
    [InlineData("   ", "1.4.8", false)]
    [InlineData("nesmysl", "1.4.8", false)]
    [InlineData("1.4.8", "nesmysl", false)]
    [InlineData("1.4.8", null, true)]
    [InlineData("1.4.8", "", true)]
    public void IsVersionNewerThan_HandlesMissingOrInvalidInput(string? candidate, string? baseline, bool expected)
    {
        Assert.Equal(expected, UpdateVersioning.IsVersionNewerThan(candidate, baseline));
    }

    [Fact]
    public void TryParseSemVer_ReadsBetaAndFourPartVersions()
    {
        Assert.True(UpdateVersioning.TryParseSemVer("v1.4.8-beta", out var beta, out bool betaSuffix));
        Assert.Equal(1, beta.Major);
        Assert.Equal(4, beta.Minor);
        Assert.Equal(8, beta.Patch);
        Assert.True(betaSuffix);

        Assert.True(UpdateVersioning.TryParseSemVer("1.4.8.0", out var four, out bool fourSuffix));
        Assert.Equal(0, four.Revision);
        Assert.False(fourSuffix);

        Assert.True(UpdateVersioning.TryParseSemVer("1.4.8-beta+abc123", out var withBuild, out _));
        Assert.Equal(8, withBuild.Patch);
    }

    [Theory]
    [InlineData("sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", true)]
    [InlineData("SHA256:0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF", true)]
    [InlineData("  sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef  ", true)]
    [InlineData("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", false)]
    [InlineData("sha256:0123456789abcdef", false)]
    [InlineData("sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdeg", false)]
    [InlineData("sha1:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void IsValidSha256DigestFormat_Validates(string? digest, bool expected)
    {
        Assert.Equal(expected, UpdateVersioning.IsValidSha256DigestFormat(digest));
    }

    [Theory]
    [InlineData("1.4.8.0", "v1.4.8-beta", true)]
    [InlineData("1.4.8.0", "v1.4.8", true)]
    [InlineData("1.4.7.0", "v1.4.8-beta", false)]    // podstrčená starší verze
    [InlineData("1.4.8.1", "v1.4.8-beta", false)]
    [InlineData("2.4.8.0", "v1.4.8-beta", false)]
    [InlineData("", "v1.4.8-beta", false)]
    [InlineData(null, "v1.4.8-beta", false)]
    [InlineData("neni-verze", "v1.4.8-beta", false)]
    [InlineData("1.4.8.0", "neni-verze", false)]
    [InlineData("1.4.8.0", null, false)]
    public void VersionStringMatchesTag_Checks(string? fileVersion, string? tag, bool expected)
    {
        Assert.Equal(expected, UpdateVersioning.VersionStringMatchesTag(fileVersion, tag));
    }
}
