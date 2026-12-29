using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace LibreBar11.Services
{
    public enum UpdateCheckStatus
    {
        UpToDate,
        UpdateAvailable,
        RepoPrivateOrNoReleases,
        NetworkError
    }

    public sealed class UpdateCheckResult
    {
        public UpdateCheckStatus Status { get; init; }
        public string? LatestTag { get; init; }
        public string? LatestVersionDisplay { get; init; }
        public bool IsPrerelease { get; init; }
        public string? NewerPrereleaseTag { get; init; }
        public string? NewerPrereleaseVersionDisplay { get; init; }
        public string? ReleaseUrl { get; init; }
        public string? DownloadUrl { get; init; }
        public string? ExeAssetUrl { get; init; }
        public long ExeAssetSize { get; init; }
        public string? ExeAssetDigest { get; init; }
        public string? ExeSignatureUrl { get; init; }
        public List<string> ChangeNotes { get; init; } = new();
        public string? ErrorDetail { get; init; }
    }

    public static class UpdateCheckerService
    {
        public const string RepoOwner = "frydrychjiri";
        public const string RepoName = "LibreBar11";
        public const string UpdateSigningPublicKeyBase64 = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEyV7ypKe1V6hilvQWjtumY6B/eDmpA7eLuAZFe8IObE1yZ+43pHxTccYHSesrVdkFMPXlZn6uwoE6b4cD9byljQ==";
        private const int MaxSignatureFileBytes = 1024;
        private const string ReleasesApiUrl = $"https://api.github.com/repos/{RepoOwner}/{RepoName}/releases?per_page=50";

        private readonly record struct ParsedSemVer(int Major, int Minor, int Patch, int Revision, string[] PrereleaseParts);

        private static readonly Regex SemVerRegex = new(
            @"^[vV]?(\d+)\.(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$",
            RegexOptions.Compiled | RegexOptions.CultureInvariant);

        private static readonly HttpClient Http = CreateHttpClient();
        private static readonly HttpClient DownloadHttp = CreateDownloadHttpClient();

        private static HttpClient CreateHttpClient()
        {
            var client = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "LibreBar11-Updater/1.4.7-beta");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/vnd.github+json");
            return client;
        }

        private static HttpClient CreateDownloadHttpClient()
        {
            var client = new HttpClient { Timeout = TimeSpan.FromMinutes(10) };
            client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "LibreBar11-Updater/1.4.7-beta");
            return client;
        }

        public static bool IsAllowedGitHubUrl(string? url)
        {
            if (string.IsNullOrWhiteSpace(url)) return false;
            string clean = url.Trim();
            string repoUrl = $"https://github.com/{RepoOwner}/{RepoName}";
            return string.Equals(clean, repoUrl, StringComparison.OrdinalIgnoreCase) ||
                   clean.StartsWith($"{repoUrl}/", StringComparison.OrdinalIgnoreCase) ||
                   clean.StartsWith("https://objects.githubusercontent.com/", StringComparison.OrdinalIgnoreCase);
        }

        public static string CleanVersionDisplay(string? tagOrVer)
        {
            if (string.IsNullOrWhiteSpace(tagOrVer)) return string.Empty;
            return tagOrVer.Trim().TrimStart('v', 'V');
        }

        private static bool TryParseSemVer(string? tag, out ParsedSemVer semVer, out bool hasPrereleaseSuffix)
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

        private static int CompareSemVer(ParsedSemVer a, bool aEffectivePre, ParsedSemVer b, bool bEffectivePre)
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

        public static List<string> ExtractReleaseChangeBullets(string? releaseBody)
        {
            var items = new List<string>();
            if (string.IsNullOrWhiteSpace(releaseBody)) return items;

            string[] lines = releaseBody.Replace("\r\n", "\n").Replace('\r', '\n').Split('\n');
            int startIdx = -1;
            for (int i = 0; i < lines.Length; i++)
            {
                string trimmed = lines[i].Trim();
                if (Regex.IsMatch(trimmed, @"^(?:#{1,3}\s*|\*\*)?Co\s+se\s+změnilo(?:\*\*)?\s*:?\s*$", RegexOptions.IgnoreCase))
                {
                    startIdx = i + 1;
                    break;
                }
            }

            bool hasSection = startIdx >= 0;
            int begin = hasSection ? startIdx : 0;

            for (int i = begin; i < lines.Length; i++)
            {
                string raw = lines[i];
                string trimmed = raw.Trim();

                if (hasSection && (trimmed.StartsWith("#") || Regex.IsMatch(trimmed, @"^\*\*[^*]+\*\*\s*$")))
                    break;

                if (trimmed.Contains("Full Changelog", StringComparison.OrdinalIgnoreCase))
                    continue;

                var match = Regex.Match(raw, @"^([-*•]\s+)(.+)$");
                if (!match.Success) continue;

                string text = match.Groups[2].Value.Trim();
                text = Regex.Replace(text, @"\[([^\]]+)\]\([^)]+\)", "$1");
                text = Regex.Replace(text, @"\*\*(.+?)\*\*", "$1");
                text = Regex.Replace(text, @"__(.+?)__", "$1");
                text = text.Replace("`", string.Empty).Trim();

                if (string.IsNullOrWhiteSpace(text)) continue;
                if (text.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                    text.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                    continue;

                items.Add(text);
            }

            return items;
        }

        public static async Task<UpdateCheckResult> CheckForUpdateAsync(string currentVersionStr, bool includeBeta, int timeoutSeconds = 12)
        {
            if (!TryParseSemVer(currentVersionStr, out var currentVer, out bool currentSuffixPre))
                currentVer = new ParsedSemVer(1, 0, 0, 0, Array.Empty<string>());
            bool currentIsPre = currentSuffixPre || currentVer.Major == 0;

            try
            {
                using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(Math.Clamp(timeoutSeconds, 1, 30)));
                using var response = await Http.GetAsync(ReleasesApiUrl, cts.Token);
                if (response.StatusCode == HttpStatusCode.NotFound)
                {
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                if (!response.IsSuccessStatusCode)
                {
                    return new UpdateCheckResult
                    {
                        Status = UpdateCheckStatus.NetworkError,
                        ErrorDetail = $"HTTP {(int)response.StatusCode}"
                    };
                }

                string json = await response.Content.ReadAsStringAsync(cts.Token);
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.ValueKind != JsonValueKind.Array)
                {
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                ParsedSemVer? bestVer = null;
                bool bestIsPre = false;
                string? bestTag = null;
                string? bestHtmlUrl = null;
                string? bestExeUrl = null;
                long bestExeSize = 0;
                string? bestExeDigest = null;
                string? bestExeSigUrl = null;
                string? bestBody = null;

                ParsedSemVer? bestAnyVer = null;
                bool bestAnyIsPre = false;
                string? bestAnyTag = null;

                foreach (var rel in doc.RootElement.EnumerateArray())
                {
                    if (rel.TryGetProperty("draft", out var draftEl) && draftEl.ValueKind == JsonValueKind.True)
                        continue;

                    bool isPrerelease = rel.TryGetProperty("prerelease", out var preEl) && preEl.ValueKind == JsonValueKind.True;
                    string? tag = rel.TryGetProperty("tag_name", out var tagEl) ? tagEl.GetString() : null;
                    if (!TryParseSemVer(tag, out var parsedVer, out bool tagHasSuffix))
                        continue;

                    bool effectivePre = isPrerelease || tagHasSuffix;

                    if (bestAnyVer == null || CompareSemVer(parsedVer, effectivePre, bestAnyVer.Value, bestAnyIsPre) > 0)
                    {
                        bestAnyVer = parsedVer;
                        bestAnyIsPre = effectivePre;
                        bestAnyTag = tag;
                    }

                    if (effectivePre && !includeBeta)
                        continue;

                    if (bestVer == null || CompareSemVer(parsedVer, effectivePre, bestVer.Value, bestIsPre) > 0)
                    {
                        bestVer = parsedVer;
                        bestIsPre = effectivePre;
                        bestTag = tag;
                        bestHtmlUrl = rel.TryGetProperty("html_url", out var htmlEl) ? htmlEl.GetString() : null;
                        bestBody = rel.TryGetProperty("body", out var bodyEl) ? bodyEl.GetString() : null;
                        bestExeUrl = null;
                        bestExeSize = 0;
                        bestExeDigest = null;
                        bestExeSigUrl = null;

                        if (rel.TryGetProperty("assets", out var assetsEl) && assetsEl.ValueKind == JsonValueKind.Array)
                        {
                            bool foundExactExe = false;
                            foreach (var asset in assetsEl.EnumerateArray())
                            {
                                string? name = asset.TryGetProperty("name", out var nameEl) ? nameEl.GetString() : null;
                                string? dl = asset.TryGetProperty("browser_download_url", out var dlEl) ? dlEl.GetString() : null;
                                if (string.IsNullOrWhiteSpace(name) || !IsAllowedGitHubUrl(dl))
                                    continue;

                                if (string.Equals(name, "LibreBar11.exe.sig", StringComparison.OrdinalIgnoreCase))
                                {
                                    bestExeSigUrl = dl;
                                    continue;
                                }

                                if (name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
                                {
                                    bool isExact = string.Equals(name, "LibreBar11.exe", StringComparison.OrdinalIgnoreCase);
                                    if (!foundExactExe || isExact)
                                    {
                                        bestExeUrl = dl;
                                        bestExeSize = asset.TryGetProperty("size", out var sizeEl) && sizeEl.TryGetInt64(out long sz) && sz > 0 ? sz : 0;
                                        bestExeDigest = asset.TryGetProperty("digest", out var digestEl) && digestEl.ValueKind == JsonValueKind.String
                                            ? digestEl.GetString()
                                            : null;
                                        if (isExact)
                                            foundExactExe = true;
                                    }
                                }
                            }
                        }
                    }
                }

                string? newerPrereleaseTag = (!includeBeta &&
                                              !currentIsPre &&
                                              bestAnyVer != null &&
                                              bestAnyIsPre &&
                                              !string.IsNullOrWhiteSpace(bestAnyTag) &&
                                              CompareSemVer(bestAnyVer.Value, bestAnyIsPre, currentVer, currentIsPre) > 0)
                    ? bestAnyTag
                    : null;

                if (bestVer == null || string.IsNullOrWhiteSpace(bestTag))
                {
                    if (!string.IsNullOrWhiteSpace(newerPrereleaseTag))
                    {
                        return new UpdateCheckResult
                        {
                            Status = UpdateCheckStatus.UpToDate,
                            LatestTag = currentVersionStr,
                            LatestVersionDisplay = CleanVersionDisplay(currentVersionStr),
                            IsPrerelease = currentIsPre,
                            NewerPrereleaseTag = newerPrereleaseTag,
                            NewerPrereleaseVersionDisplay = CleanVersionDisplay(newerPrereleaseTag)
                        };
                    }
                    return new UpdateCheckResult { Status = UpdateCheckStatus.RepoPrivateOrNoReleases };
                }

                if (CompareSemVer(bestVer.Value, bestIsPre, currentVer, currentIsPre) > 0)
                {
                    string? safeReleaseUrl = IsAllowedGitHubUrl(bestHtmlUrl) ? bestHtmlUrl : $"https://github.com/{RepoOwner}/{RepoName}/releases";
                    string? safeExeUrl = IsAllowedGitHubUrl(bestExeUrl) ? bestExeUrl : null;
                    string? safeDownloadUrl = safeExeUrl ?? safeReleaseUrl;
                    return new UpdateCheckResult
                    {
                        Status = UpdateCheckStatus.UpdateAvailable,
                        LatestTag = bestTag,
                        LatestVersionDisplay = CleanVersionDisplay(bestTag),
                        IsPrerelease = bestIsPre,
                        ReleaseUrl = safeReleaseUrl,
                        DownloadUrl = safeDownloadUrl,
                        ExeAssetUrl = safeExeUrl,
                        ExeAssetSize = safeExeUrl != null ? bestExeSize : 0,
                        ExeAssetDigest = safeExeUrl != null ? bestExeDigest : null,
                        ExeSignatureUrl = (safeExeUrl != null && IsAllowedGitHubUrl(bestExeSigUrl)) ? bestExeSigUrl : null,
                        ChangeNotes = ExtractReleaseChangeBullets(bestBody)
                    };
                }

                return new UpdateCheckResult
                {
                    Status = UpdateCheckStatus.UpToDate,
                    LatestTag = bestTag,
                    LatestVersionDisplay = CleanVersionDisplay(bestTag),
                    IsPrerelease = bestIsPre,
                    NewerPrereleaseTag = newerPrereleaseTag,
                    NewerPrereleaseVersionDisplay = CleanVersionDisplay(newerPrereleaseTag)
                };
            }
            catch (Exception ex)
            {
                return new UpdateCheckResult
                {
                    Status = UpdateCheckStatus.NetworkError,
                    ErrorDetail = ex.Message
                };
            }
        }

        public static async Task<bool> DownloadExeUpdateAsync(
            string exeUrl,
            string targetTempPath,
            long expectedSize,
            Action<int>? onProgressPercent,
            CancellationToken cancellationToken = default,
            Action<string>? onDiagnostic = null)
        {
            if (!IsAllowedGitHubUrl(exeUrl) || string.IsNullOrWhiteSpace(targetTempPath))
            {
                onDiagnostic?.Invoke("Invalid or disallowed exeUrl/targetTempPath.");
                return false;
            }

            try
            {
                onProgressPercent?.Invoke(0);
                using var request = new HttpRequestMessage(HttpMethod.Get, exeUrl);
                using var response = await DownloadHttp.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken).ConfigureAwait(false);
                if (!response.IsSuccessStatusCode)
                {
                    onDiagnostic?.Invoke($"Download HTTP {(int)response.StatusCode}.");
                    return false;
                }

                var finalUri = response.RequestMessage?.RequestUri;
                if (finalUri != null && !string.Equals(finalUri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
                {
                    onDiagnostic?.Invoke("Download redirected to non-HTTPS scheme.");
                    return false;
                }

                long totalBytes = (response.Content.Headers.ContentLength is long cl && cl > 0)
                    ? cl
                    : (expectedSize > 0 ? expectedSize : 0);
                long downloadedBytes = 0;
                int lastReportedPct = 0;

                await using (var remoteStream = await response.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false))
                await using (var fileStream = new FileStream(targetTempPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
                {
                    byte[] buffer = new byte[81920];
                    int read;
                    while ((read = await remoteStream.ReadAsync(buffer, 0, buffer.Length, cancellationToken).ConfigureAwait(false)) > 0)
                    {
                        await fileStream.WriteAsync(buffer, 0, read, cancellationToken).ConfigureAwait(false);
                        downloadedBytes += read;
                        if (totalBytes > 0)
                        {
                            int pct = (int)Math.Clamp((downloadedBytes * 100L) / totalBytes, 0L, 100L);
                            if (pct != lastReportedPct)
                            {
                                lastReportedPct = pct;
                                onProgressPercent?.Invoke(pct);
                            }
                        }
                    }
                    await fileStream.FlushAsync(cancellationToken).ConfigureAwait(false);
                }

                return true;
            }
            catch (Exception ex)
            {
                onDiagnostic?.Invoke($"Download exception: {ex.GetType().Name}: {ex.Message}");
                return false;
            }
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

        public static async Task<bool> VerifyExeFileAsync(
            string targetTempPath,
            long expectedSize,
            string? expectedDigest,
            CancellationToken cancellationToken = default,
            Action<string>? onDiagnostic = null)
        {
            if (string.IsNullOrWhiteSpace(targetTempPath))
            {
                onDiagnostic?.Invoke("Empty targetTempPath.");
                return false;
            }

            if (!IsValidSha256DigestFormat(expectedDigest))
            {
                onDiagnostic?.Invoke($"Invalid SHA-256 digest format: '{expectedDigest ?? "(null)"}'.");
                return false;
            }

            try
            {
                var info = new FileInfo(targetTempPath);
                if (!info.Exists || info.Length <= 0)
                {
                    onDiagnostic?.Invoke($"Downloaded file missing or empty (exists={info.Exists}).");
                    return false;
                }

                if (expectedSize > 0 && info.Length != expectedSize)
                {
                    onDiagnostic?.Invoke($"Size mismatch: actual={info.Length}, expected={expectedSize}.");
                    return false;
                }

                await using var verifyStream = new FileStream(
                    targetTempPath,
                    FileMode.Open,
                    FileAccess.Read,
                    FileShare.ReadWrite | FileShare.Delete,
                    81920,
                    useAsync: true);

                int b0 = verifyStream.ReadByte();
                int b1 = verifyStream.ReadByte();
                if (b0 != 0x4D || b1 != 0x5A)
                {
                    onDiagnostic?.Invoke($"Invalid PE header: {b0:X2} {b1:X2}.");
                    return false;
                }

                string expectedHex = expectedDigest!.Trim().Substring("sha256:".Length).Trim();
                verifyStream.Position = 0;
                byte[] hash = await SHA256.HashDataAsync(verifyStream, cancellationToken);
                string actualHex = Convert.ToHexString(hash);
                if (!string.Equals(actualHex, expectedHex, StringComparison.OrdinalIgnoreCase))
                {
                    onDiagnostic?.Invoke("SHA-256 digest mismatch.");
                    return false;
                }

                return true;
            }
            catch (Exception ex)
            {
                onDiagnostic?.Invoke($"VerifyExeFileAsync exception: {ex.GetType().Name}: {ex.Message}");
                return false;
            }
        }

        public static bool DoesExeFileVersionMatchTag(string exePath, string? expectedVersionTag)
        {
            if (string.IsNullOrWhiteSpace(exePath) || string.IsNullOrWhiteSpace(expectedVersionTag))
                return false;

            try
            {
                if (!TryParseSemVer(expectedVersionTag, out var expectedVer, out _))
                    return false;

                string? fileVersion = FileVersionInfo.GetVersionInfo(exePath).FileVersion;
                if (string.IsNullOrWhiteSpace(fileVersion))
                    return false;

                if (!TryParseSemVer(fileVersion, out var actualVer, out _))
                    return false;

                return actualVer.Major == expectedVer.Major &&
                       actualVer.Minor == expectedVer.Minor &&
                       actualVer.Patch == expectedVer.Patch &&
                       actualVer.Revision == expectedVer.Revision;
            }
            catch
            {
                return false;
            }
        }

        public static async Task<bool> VerifyExeSignatureAsync(
            string targetTempPath,
            string? sigUrl,
            string? expectedVersionTag,
            CancellationToken cancellationToken = default,
            Action<string>? onDiagnostic = null)
        {
            if (string.IsNullOrWhiteSpace(targetTempPath))
            {
                onDiagnostic?.Invoke("Empty targetTempPath.");
                return false;
            }

            if (!IsAllowedGitHubUrl(sigUrl))
            {
                onDiagnostic?.Invoke($"Missing or disallowed sigUrl: '{sigUrl ?? "(null)"}'.");
                return false;
            }

            try
            {
                using var response = await DownloadHttp.GetAsync(
                    sigUrl!,
                    HttpCompletionOption.ResponseHeadersRead,
                    cancellationToken).ConfigureAwait(false);
                if (!response.IsSuccessStatusCode)
                {
                    onDiagnostic?.Invoke($"Signature download HTTP {(int)response.StatusCode}.");
                    return false;
                }

                if (response.Content.Headers.ContentLength.HasValue &&
                    response.Content.Headers.ContentLength.Value > MaxSignatureFileBytes)
                {
                    onDiagnostic?.Invoke($"Signature Content-Length too large: {response.Content.Headers.ContentLength.Value}.");
                    return false;
                }

                await using var netStream = await response.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false);
                var sigBuffer = new byte[MaxSignatureFileBytes + 1];
                int totalBytes = 0;
                while (true)
                {
                    int read = await netStream.ReadAsync(
                        sigBuffer.AsMemory(totalBytes, sigBuffer.Length - totalBytes),
                        cancellationToken).ConfigureAwait(false);
                    if (read == 0)
                        break;
                    totalBytes += read;
                    if (totalBytes > MaxSignatureFileBytes)
                    {
                        onDiagnostic?.Invoke("Signature file exceeded 1 KB limit.");
                        return false;
                    }
                }

                if (totalBytes <= 0)
                {
                    onDiagnostic?.Invoke("Signature file is empty.");
                    return false;
                }

                string sigText = Encoding.UTF8.GetString(sigBuffer, 0, totalBytes).Trim().TrimStart('\uFEFF').Trim();
                if (string.IsNullOrEmpty(sigText))
                {
                    onDiagnostic?.Invoke("Signature text empty after trim.");
                    return false;
                }

                byte[] sigBytes = Convert.FromBase64String(sigText);
                if (sigBytes.Length != 64)
                {
                    onDiagnostic?.Invoke($"Signature decoded length invalid: {sigBytes.Length} bytes.");
                    return false;
                }

                var info = new FileInfo(targetTempPath);
                if (!info.Exists || info.Length <= 0)
                {
                    onDiagnostic?.Invoke("Target exe missing or empty during signature check.");
                    return false;
                }

                byte[] pubKeyBytes = Convert.FromBase64String(UpdateSigningPublicKeyBase64);
                using var ecdsa = ECDsa.Create();
                ecdsa.ImportSubjectPublicKeyInfo(pubKeyBytes, out _);

                using var verifyStream = new FileStream(
                    targetTempPath,
                    FileMode.Open,
                    FileAccess.Read,
                    FileShare.ReadWrite | FileShare.Delete,
                    81920,
                    useAsync: false);

                bool validSignature = ecdsa.VerifyData(
                    verifyStream,
                    sigBytes,
                    HashAlgorithmName.SHA256,
                    DSASignatureFormat.IeeeP1363FixedFieldConcatenation);
                if (!validSignature)
                {
                    onDiagnostic?.Invoke("ECDSA signature verification failed.");
                    return false;
                }

                bool versionOk = DoesExeFileVersionMatchTag(targetTempPath, expectedVersionTag);
                if (!versionOk)
                {
                    string actualFv = string.Empty;
                    try { actualFv = FileVersionInfo.GetVersionInfo(targetTempPath).FileVersion ?? "(null)"; } catch { }
                    onDiagnostic?.Invoke($"FileVersion mismatch: actual='{actualFv}', tag='{expectedVersionTag ?? "(null)"}'.");
                    return false;
                }

                return true;
            }
            catch (Exception ex)
            {
                onDiagnostic?.Invoke($"VerifyExeSignatureAsync exception: {ex.GetType().Name}: {ex.Message}");
                return false;
            }
        }
    }
}
