using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public sealed class DexcomShareService : IDisposable
    {
        private const string ApplicationId = "d89443d2-327c-4a6f-89e5-496bbb0317db";
        private const string OusBaseUrl = "https://shareous1.dexcom.com/ShareWebServices/Services";
        private const string UsBaseUrl = "https://share2.dexcom.com/ShareWebServices/Services";
        private static readonly Regex DexcomDateRegex = new(@"Date\(([-+]?\d+)", RegexOptions.Compiled | RegexOptions.CultureInvariant);

        private readonly HttpClient _http;
        private readonly SemaphoreSlim _sessionLock = new(1, 1);
        private string _accountId = string.Empty;
        private string _sessionId = string.Empty;
        private string _lastRegion = string.Empty;
        private string _lastUsername = string.Empty;

        public DexcomShareService()
        {
            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Dexcom Share/3.0.2.11 CFNetwork/711.2.23 Darwin/14.0.0");
        }

        public sealed class DexcomAuthException : InvalidOperationException
        {
            public DexcomAuthException(string message) : base(message) { }
        }

        public sealed class DexcomRateLimitException : InvalidOperationException
        {
            public bool IsFromLogin { get; }
            public DexcomRateLimitException(string message, bool isFromLogin = false) : base(message)
            {
                IsFromLogin = isFromLogin;
            }
        }

        public sealed class DexcomSessionExpiredException : InvalidOperationException
        {
            public DexcomSessionExpiredException(string message) : base(message) { }
        }

        public sealed class DexcomNoDataException : InvalidOperationException
        {
            public DexcomNoDataException(string message) : base(message) { }
        }

        public sealed class DexcomFetchResult
        {
            public string AccountId { get; init; } = string.Empty;
            public GlucoseReading? Reading { get; init; }
            public bool NoData { get; init; }
        }

        public static string NormalizeRegion(string? region) =>
            string.Equals(region?.Trim(), "us", StringComparison.OrdinalIgnoreCase) ? "us" : "ous";

        private static string GetBaseUrl(string? region) =>
            NormalizeRegion(region) == "us" ? UsBaseUrl : OusBaseUrl;

        public void ResetSession()
        {
            _accountId = string.Empty;
            _sessionId = string.Empty;
            _lastRegion = string.Empty;
            _lastUsername = string.Empty;
        }

        private static bool IsInvalidGuid(string? val) =>
            string.IsNullOrWhiteSpace(val) ||
            string.Equals(val.Trim(), "00000000-0000-0000-0000-000000000000", StringComparison.OrdinalIgnoreCase);

        private async Task<string> PostJsonAsync(string url, string jsonBody, bool isLoginRequest = false)
        {
            using var content = new StringContent(jsonBody, Encoding.UTF8, "application/json");
            HttpResponseMessage resp;
            try
            {
                resp = await _http.PostAsync(url, content).ConfigureAwait(false);
            }
            catch (TaskCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
            }
            catch (HttpRequestException)
            {
                throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
            }

            using (resp)
            {
                string body = await resp.Content.ReadAsStringAsync().ConfigureAwait(false);
                if (resp.StatusCode == HttpStatusCode.TooManyRequests)
                    throw new DexcomRateLimitException(L.T("Err429"), isFromLogin: isLoginRequest);

                if (!resp.IsSuccessStatusCode)
                {
                    if (body.Contains("SessionNotValid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("SessionIdNotFound", StringComparison.OrdinalIgnoreCase))
                        throw new DexcomSessionExpiredException("Session expired");

                    if (resp.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden ||
                        body.Contains("SSO_AuthenticateAccountNotFound", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("SSO_AuthenticatePasswordInvalid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("AccountPasswordInvalid", StringComparison.OrdinalIgnoreCase) ||
                        body.Contains("InvalidArgument", StringComparison.OrdinalIgnoreCase))
                        throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                    throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
                }

                return body;
            }
        }

        private static string UnwrapJsonString(string raw)
        {
            string trimmed = (raw ?? string.Empty).Trim();
            if (trimmed.StartsWith("\"", StringComparison.Ordinal))
            {
                try
                {
                    return JsonSerializer.Deserialize<string>(trimmed) ?? string.Empty;
                }
                catch
                {
                    return trimmed.Trim('"');
                }
            }
            return trimmed.Trim('"');
        }

        private async Task EnsureSessionAsync(string username, string password, string region)
        {
            string cleanRegion = NormalizeRegion(region);
            string cleanUser = (username ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(cleanUser) || string.IsNullOrWhiteSpace(password))
                throw new DexcomAuthException(L.T("ErrMissingCreds"));

            if (!IsInvalidGuid(_sessionId) &&
                string.Equals(_lastRegion, cleanRegion, StringComparison.OrdinalIgnoreCase) &&
                string.Equals(_lastUsername, cleanUser, StringComparison.OrdinalIgnoreCase))
            {
                return;
            }

            await _sessionLock.WaitAsync().ConfigureAwait(false);
            try
            {
                if (!IsInvalidGuid(_sessionId) &&
                    string.Equals(_lastRegion, cleanRegion, StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(_lastUsername, cleanUser, StringComparison.OrdinalIgnoreCase))
                {
                    return;
                }

                string baseUrl = GetBaseUrl(cleanRegion);

                // Step 1: AuthenticatePublisherAccount -> accountId
                string authPayload = JsonSerializer.Serialize(new
                {
                    accountName = cleanUser,
                    password,
                    applicationId = ApplicationId
                });
                string authResp = await PostJsonAsync($"{baseUrl}/General/AuthenticatePublisherAccount", authPayload, isLoginRequest: true).ConfigureAwait(false);
                string accountId = UnwrapJsonString(authResp);
                if (IsInvalidGuid(accountId))
                    throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                // Step 2: LoginPublisherAccountById -> sessionId
                string loginPayload = JsonSerializer.Serialize(new
                {
                    accountId,
                    password,
                    applicationId = ApplicationId
                });
                string loginResp = await PostJsonAsync($"{baseUrl}/General/LoginPublisherAccountById", loginPayload, isLoginRequest: true).ConfigureAwait(false);
                string sessionId = UnwrapJsonString(loginResp);
                if (IsInvalidGuid(sessionId))
                    throw new DexcomAuthException(L.T("ErrDexcomBadCreds"));

                _accountId = accountId;
                _sessionId = sessionId;
                _lastRegion = cleanRegion;
                _lastUsername = cleanUser;
            }
            finally
            {
                _sessionLock.Release();
            }
        }

        private static bool TryParseDexcomTimestamp(JsonElement elem, out DateTimeOffset timestampUtc)
        {
            foreach (string field in new[] { "WT", "ST", "DT" })
            {
                if (!elem.TryGetProperty(field, out var prop) || prop.ValueKind != JsonValueKind.String)
                    continue;
                string raw = prop.GetString() ?? string.Empty;
                var m = DexcomDateRegex.Match(raw);
                if (m.Success && long.TryParse(m.Groups[1].Value, NumberStyles.Integer, CultureInfo.InvariantCulture, out long epochMs))
                {
                    timestampUtc = DateTimeOffset.FromUnixTimeMilliseconds(epochMs);
                    return true;
                }
            }
            timestampUtc = default;
            return false;
        }

        private static (int DirectCode, int LegacyArrow) ParseDexcomTrend(JsonElement elem)
        {
            string trendStr = string.Empty;
            int trendNum = -1;
            if (elem.TryGetProperty("Trend", out var tProp))
            {
                if (tProp.ValueKind == JsonValueKind.String)
                    trendStr = (tProp.GetString() ?? string.Empty).Trim();
                else if (tProp.ValueKind == JsonValueKind.Number && tProp.TryGetInt32(out int num))
                    trendNum = num;
            }

            // Dexcom Share trend mapping: 1=DoubleUp(6), 2=SingleUp(5), 3=FortyFiveUp(4), 4=Flat(3), 5=FortyFiveDown(2), 6=SingleDown(1), 7=DoubleDown(0)
            int direct = trendStr.ToLowerInvariant() switch
            {
                "doubleup" => 6,
                "singleup" => 5,
                "fortyfiveup" => 4,
                "flat" => 3,
                "fortyfivedown" => 2,
                "singledown" => 1,
                "doubledown" => 0,
                _ => trendNum switch
                {
                    1 => 6,
                    2 => 5,
                    3 => 4,
                    4 => 3,
                    5 => 2,
                    6 => 1,
                    7 => 0,
                    _ => 3
                }
            };
            int legacy = Math.Clamp(direct, 1, 5);
            return (direct, legacy);
        }

        public async Task<DexcomFetchResult> FetchLatestAsync(
            string username,
            string password,
            string region,
            int minutes = 1440,
            int maxCount = 288,
            bool throwOnEmpty = false)
        {
            string cleanRegion = NormalizeRegion(region);
            for (int attempt = 0; attempt < 2; attempt++)
            {
                await EnsureSessionAsync(username, password, cleanRegion).ConfigureAwait(false);
                string baseUrl = GetBaseUrl(cleanRegion);
                string url = $"{baseUrl}/Publisher/ReadPublisherLatestGlucoseValues?sessionId={Uri.EscapeDataString(_sessionId)}&minutes={Math.Clamp(minutes, 5, 1440)}&maxCount={Math.Clamp(maxCount, 1, 288)}";
                try
                {
                    string body = await PostJsonAsync(url, "{}").ConfigureAwait(false);
                    using var doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "[]" : body);
                    if (doc.RootElement.ValueKind != JsonValueKind.Array || doc.RootElement.GetArrayLength() == 0)
                    {
                        if (throwOnEmpty)
                            throw new DexcomNoDataException(L.T("ErrDexcomNoData"));
                        return new DexcomFetchResult { AccountId = _accountId, Reading = null, NoData = true };
                    }

                    var history = new List<(DateTimeOffset TimeUtc, int MgDl)>();
                    GlucoseReading? latest = null;
                    DateTimeOffset latestTs = DateTimeOffset.MinValue;
                    int latestMgDl = 0;
                    int latestDirectTrend = 3;
                    int latestLegacyArrow = 3;

                    bool sawPositiveValue = false;

                    foreach (var item in doc.RootElement.EnumerateArray())
                    {
                        if (!item.TryGetProperty("Value", out var valProp)) continue;
                        int mgDl = 0;
                        if (valProp.ValueKind == JsonValueKind.Number && valProp.TryGetInt32(out int vInt))
                            mgDl = vInt;
                        else if (valProp.ValueKind == JsonValueKind.Number && valProp.TryGetDouble(out double vDbl))
                            mgDl = (int)Math.Round(vDbl);
                        if (mgDl <= 0) continue;

                        sawPositiveValue = true;
                        if (!TryParseDexcomTimestamp(item, out DateTimeOffset ts)) continue;
                        history.Add((ts, mgDl));

                        if (ts >= latestTs)
                        {
                            latestTs = ts;
                            latestMgDl = mgDl;
                            var parsedTrend = ParseDexcomTrend(item);
                            latestDirectTrend = parsedTrend.DirectCode;
                            latestLegacyArrow = parsedTrend.LegacyArrow;
                        }
                    }

                    if (latestMgDl <= 0 || history.Count == 0)
                    {
                        if (sawPositiveValue)
                            throw new InvalidOperationException(L.T("ErrInvalidTimestamp"));
                        if (throwOnEmpty)
                            throw new DexcomNoDataException(L.T("ErrDexcomNoData"));
                        return new DexcomFetchResult { AccountId = _accountId, Reading = null, NoData = true };
                    }

                    history.Sort((a, b) => a.TimeUtc.CompareTo(b.TimeUtc));
                    latest = new GlucoseReading
                    {
                        ValueMgDl = latestMgDl,
                        TrendArrow = latestLegacyArrow,
                        DirectTrendCode = latestDirectTrend,
                        ProviderType = GlucoseProviderType.DexcomShare,
                        TimestampUtc = latestTs,
                        PatientName = string.Empty,
                        History = history
                    };
                    latest.UpdateDeltaFromHistory();
                    latest.UpdateEffectiveTrend(TrendArrowMode.Official, 10);

                    return new DexcomFetchResult
                    {
                        AccountId = _accountId,
                        Reading = latest,
                        NoData = false
                    };
                }
                catch (DexcomSessionExpiredException) when (attempt == 0)
                {
                    ResetSession();
                }
                catch (JsonException)
                {
                    throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
                }
            }

            throw new InvalidOperationException(L.T("ErrDexcomNetwork"));
        }

        public void Dispose()
        {
            _sessionLock.Dispose();
            _http.Dispose();
        }
    }
}
