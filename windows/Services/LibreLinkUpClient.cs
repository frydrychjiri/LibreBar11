using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public sealed class GlucoseReading
    {
        public int ValueMgDl { get; init; }
        public int TrendArrow { get; init; } = 3;
        public GlucoseProviderType ProviderType { get; init; } = GlucoseProviderType.LibreLinkUp;
        public int? DirectTrendCode { get; init; }
        public DateTimeOffset TimestampUtc { get; init; } = DateTimeOffset.UtcNow;
        public int DeltaMgDl { get; private set; }
        public bool HasDelta { get; private set; }
        public string PatientName { get; init; } = string.Empty;
        public string SensorSerial { get; init; } = string.Empty;
        public int SensorDay { get; init; } = 1;
        public DateTimeOffset? ActivationTimeUtc { get; init; }
        public List<(DateTimeOffset TimeUtc, int MgDl)> History { get; init; } = new();

        public TimeSpan? GetSensorRemaining(int durationDays)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare || !ActivationTimeUtc.HasValue) return null;
            int totalDays = durationDays == 14 ? 14 : 15;
            return ActivationTimeUtc.Value.AddDays(totalDays) - DateTimeOffset.UtcNow;
        }

        public bool IsSensorExpired(int durationDays)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare) return false;
            var rem = GetSensorRemaining(durationDays);
            return rem.HasValue && rem.Value <= TimeSpan.Zero;
        }

        public string FormatValue(bool useMmol) =>
            useMmol ? (ValueMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture) : ValueMgDl.ToString(CultureInfo.InvariantCulture);

        public string FormatDelta(bool useMmol)
        {
            string sign = DeltaMgDl > 0 ? "+" : DeltaMgDl < 0 ? "-" : "±";
            int abs = Math.Abs(DeltaMgDl);
            return useMmol
                ? $"{sign}{(abs / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)} mmol/l"
                : $"{sign}{abs} mg/dl";
        }

        public string FormatDeltaWidget(bool useMmol)
        {
            string sign = DeltaMgDl > 0 ? "+" : DeltaMgDl < 0 ? "−" : "±";
            int abs = Math.Abs(DeltaMgDl);
            return useMmol
                ? $"{sign}{(abs / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)}"
                : $"{sign}{abs}";
        }

        public void UpdateDeltaFromHistory()
        {
            double bestDist = double.MaxValue;
            int bestMgDl = 0;
            bool foundWindow = false;

            double fallbackBestDist = double.MaxValue;
            double fallbackElapsed = 0;
            int fallbackMgDl = 0;
            bool foundFallback = false;

            for (int i = 0; i < History.Count; i++)
            {
                var pt = History[i];
                if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;
                if (elapsedMin <= 0.5) continue;

                if (elapsedMin >= 2.0 && elapsedMin <= 8.5)
                {
                    double dist = Math.Abs(elapsedMin - 5.0);
                    if (dist < bestDist)
                    {
                        bestDist = dist;
                        bestMgDl = pt.MgDl;
                        foundWindow = true;
                    }
                }
                else if (elapsedMin <= 35.0)
                {
                    double dist = Math.Abs(elapsedMin - 5.0);
                    if (dist < fallbackBestDist)
                    {
                        fallbackBestDist = dist;
                        fallbackElapsed = elapsedMin;
                        fallbackMgDl = pt.MgDl;
                        foundFallback = true;
                    }
                }
            }

            if (foundWindow)
            {
                DeltaMgDl = ValueMgDl - bestMgDl;
                HasDelta = true;
            }
            else if (foundFallback && fallbackElapsed > 0.5)
            {
                DeltaMgDl = (int)Math.Round((ValueMgDl - fallbackMgDl) * (5.0 / fallbackElapsed));
                HasDelta = true;
            }
            else
            {
                DeltaMgDl = 0;
                HasDelta = false;
            }
        }

        public int EffectiveTrendCode { get; private set; } = 3;

        public static string GetTrendSymbol(int effectiveCode) => effectiveCode switch
        {
            0 => "↓↓",
            1 => "↓",
            2 => "↘",
            4 => "↗",
            5 => "↑",
            6 => "↑↑",
            _ => "→"
        };

        public static string GetDexcomTrendSymbol(int effectiveCode) => effectiveCode switch
        {
            0 => "⇊",
            1 => "↓",
            2 => "↘",
            4 => "↗",
            5 => "↑",
            6 => "⇈",
            _ => "→"
        };

        public string FormatTrendSymbol() =>
            ProviderType == GlucoseProviderType.DexcomShare
                ? GetDexcomTrendSymbol(EffectiveTrendCode)
                : GetTrendSymbol(EffectiveTrendCode);

        public static string GetTrayTrendSymbol(int effectiveCode) => GetTrendSymbol(effectiveCode);

        public int ComputeEffectiveTrendCode(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
        {
            if (ProviderType == GlucoseProviderType.DexcomShare && DirectTrendCode.HasValue)
                return Math.Clamp(DirectTrendCode.Value, 0, 6);

            int officialCode = Math.Clamp(TrendArrow, 1, 5);
            if (mode != TrendArrowMode.Extended)
                return officialCode;

            // 1. Reference point in 5..20 min window before current reading, closest to 10 min ago (xDrip+)
            double bestDist = double.MaxValue;
            double refElapsedMin = 0;
            int refMgDl = 0;
            bool foundRef = false;

            // 2. Immediately preceding point (>= 0.5 min before current reading) to prevent false double arrows when already slowing
            double prevElapsedMin = double.MaxValue;
            int prevMgDl = 0;
            bool foundPrev = false;

            for (int i = 0; i < History.Count; i++)
            {
                var pt = History[i];
                if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;

                if (elapsedMin >= 0.5 && elapsedMin < prevElapsedMin)
                {
                    prevElapsedMin = elapsedMin;
                    prevMgDl = pt.MgDl;
                    foundPrev = true;
                }

                if (elapsedMin >= 5.0 && elapsedMin <= 20.0)
                {
                    double dist = Math.Abs(elapsedMin - 10.0);
                    if (dist < bestDist)
                    {
                        bestDist = dist;
                        refElapsedMin = elapsedMin;
                        refMgDl = pt.MgDl;
                        foundRef = true;
                    }
                }
            }

            if (!foundRef || refElapsedMin < 5.0)
                return officialCode;

            double currentMmol = ValueMgDl / 18.0182;
            double refMmol = refMgDl / 18.0182;
            double ratePerMin = (currentMmol - refMmol) / refElapsedMin;

            double lastStepRatePerMin = ratePerMin;
            if (foundPrev && prevElapsedMin >= 0.5 && prevElapsedMin < double.MaxValue)
            {
                double prevMmol = prevMgDl / 18.0182;
                lastStepRatePerMin = (currentMmol - prevMmol) / prevElapsedMin;
            }

            if (ratePerMin > 0.167 && lastStepRatePerMin >= 0.111)
                return 6;
            if (ratePerMin < -0.167 && lastStepRatePerMin <= -0.111)
                return 0;

            return officialCode;
        }

        private const double PredictiveDampingTauMin = 18.0;
        private const int PredictiveStepMinutes = 5;
        private const double PredictiveMaxRateMgDlPerMin = 0.14 * 18.0182;
        private const double PredictiveMaxTotalExcursionMgDl = 3.2 * 18.0182;
        private const double PredictiveMinMgDl = 1.1 * 18.0182;
        private const double PredictiveMaxMgDl = 27.8 * 18.0182;

        public bool TryComputeWeightedSlopeMgDlPerMin(out double slopeMgPerMin)
        {
            slopeMgPerMin = 0;
            if (ValueMgDl <= 0 || History == null || History.Count < 3)
                return false;
            if (AgeMinutes > 20.0)
                return false;

            List<(double ElapsedMin, double MgDl)> CollectSamples(double maxElapsedMin)
            {
                var raw = new List<(double ElapsedMin, double MgDl)>
                {
                    (0.0, ValueMgDl)
                };
                for (int i = 0; i < History.Count; i++)
                {
                    var pt = History[i];
                    if (pt.MgDl <= 0 || pt.TimeUtc >= TimestampUtc) continue;
                    double elapsedMin = (TimestampUtc - pt.TimeUtc).TotalMinutes;
                    if (elapsedMin >= 0.4 && elapsedMin <= maxElapsedMin)
                        raw.Add((elapsedMin, pt.MgDl));
                }
                raw.Sort((a, b) => a.ElapsedMin.CompareTo(b.ElapsedMin));
                var deduped = new List<(double ElapsedMin, double MgDl)>(raw.Count);
                for (int i = 0; i < raw.Count; i++)
                {
                    if (deduped.Count == 0 || raw[i].ElapsedMin - deduped[deduped.Count - 1].ElapsedMin >= 0.4)
                        deduped.Add(raw[i]);
                }
                return deduped;
            }

            bool TryComputeFromSamples(List<(double ElapsedMin, double MgDl)> samplesNewestFirst, double minSpanMin, double maxLatestGapMin, double maxStepDtMin, out double rateOut)
            {
                rateOut = 0;
                // Require current reading + at least 2 distinct earlier contiguous history points
                if (samplesNewestFirst.Count < 3) return false;
                double latestGap = samplesNewestFirst[1].ElapsedMin - samplesNewestFirst[0].ElapsedMin;
                if (latestGap <= 0.0 || latestGap > maxLatestGapMin) return false;
                double latestJumpMg = Math.Abs(samplesNewestFirst[0].MgDl - samplesNewestFirst[1].MgDl);
                if (latestJumpMg > 72.0 || (latestGap <= 5.0 && latestJumpMg > 54.0)) return false;

                double sumWeightedRate = 0;
                double sumWeights = 0;
                double contiguousSpan = 0;
                int contiguousCount = 1;
                for (int i = 1; i < samplesNewestFirst.Count; i++)
                {
                    var curr = samplesNewestFirst[i - 1];
                    var prev = samplesNewestFirst[i];
                    double dtMin = prev.ElapsedMin - curr.ElapsedMin;
                    if (dtMin < 0.4) continue;
                    // Stop at the first outage gap so only the contiguous tail ending at TimestampUtc is used
                    if (dtMin > maxStepDtMin) break;

                    double rate = (curr.MgDl - prev.MgDl) / dtMin;
                    double midAgeMin = (prev.ElapsedMin + curr.ElapsedMin) * 0.5;
                    // Scale by sqrt(min(dt, 12)) so a single newly arrived 1-min step right after startup
                    // blends smoothly with already-fetched 15-min graphData instead of dominating the slope.
                    // For uniform 1-min or 5-min histories the factor cancels out cleanly.
                    double weight = Math.Sqrt(Math.Min(dtMin, 12.0)) * Math.Exp(-midAgeMin / 14.0);
                    sumWeightedRate += rate * weight;
                    sumWeights += weight;
                    contiguousSpan = prev.ElapsedMin - samplesNewestFirst[0].ElapsedMin;
                    contiguousCount++;
                }

                if (contiguousCount < 3 || contiguousSpan < minSpanMin || sumWeights <= 1e-9) return false;
                double rawRate = sumWeightedRate / sumWeights;
                if (!double.IsFinite(rawRate)) return false;

                // Blend conservatively with official/effective trend direction to suppress exaggerated plunges on flat arrows
                int fallbackTrendCode = ProviderType == GlucoseProviderType.DexcomShare && DirectTrendCode.HasValue
                    ? Math.Clamp(DirectTrendCode.Value, 0, 6)
                    : Math.Clamp(TrendArrow, 1, 5);
                int trendCode = EffectiveTrendCode >= 0 && EffectiveTrendCode <= 6
                    ? EffectiveTrendCode
                    : fallbackTrendCode;
                if (trendCode == 3)
                {
                    rawRate *= 0.35;
                    double flatMax = 0.035 * 18.0182;
                    rawRate = Math.Clamp(rawRate, -flatMax, flatMax);
                }
                else if (trendCode == 2 || trendCode == 4)
                {
                    rawRate *= 0.65;
                }
                else if (trendCode == 1 || trendCode == 5)
                {
                    rawRate *= 0.80;
                }
                else
                {
                    rawRate *= 0.90;
                }

                rateOut = Math.Clamp(rawRate, -PredictiveMaxRateMgDlPerMin, PredictiveMaxRateMgDlPerMin);
                return true;
            }

            // Include contiguous history up to 48 min before TimestampUtc so sparse 15-min LibreLinkUp
            // graphData points produce a smooth prediction immediately after startup or update.
            var samples48 = CollectSamples(48.0);
            if (samples48.Count >= 3 && TryComputeFromSamples(samples48, 10.0, 20.0, 22.0, out slopeMgPerMin))
                return true;

            return false;
        }

        public List<(double Minutes, double MgDl)> EvaluateDampedPredictionCurve(double initialRateMgPerMin, int chartHorizonMinutes = 60)
        {
            int horizon = Math.Clamp(chartHorizonMinutes, 15, 60);
            var curve = new List<(double Minutes, double MgDl)>((horizon / PredictiveStepMinutes) + 1);
            for (int t = 0; t <= horizon; t += PredictiveStepMinutes)
            {
                double rawOffset = initialRateMgPerMin * PredictiveDampingTauMin * (1.0 - Math.Exp(-t / PredictiveDampingTauMin));
                double offset = Math.Clamp(rawOffset, -PredictiveMaxTotalExcursionMgDl, PredictiveMaxTotalExcursionMgDl);
                double val = Math.Clamp(ValueMgDl + offset, PredictiveMinMgDl, PredictiveMaxMgDl);
                curve.Add((t, val));
            }
            return curve;
        }

        public bool TryComputePredictiveCurve(
            int chartHorizonMinutes,
            out double initialRateMgPerMin,
            out List<(double Minutes, double MgDl)> curvePoints)
        {
            curvePoints = new List<(double Minutes, double MgDl)>();
            initialRateMgPerMin = 0;
            if (ValueMgDl <= 0 || History == null || History.Count < 3 || AgeMinutes > 20.0)
                return false;
            if (!TryComputeWeightedSlopeMgDlPerMin(out initialRateMgPerMin))
                return false;

            curvePoints = EvaluateDampedPredictionCurve(initialRateMgPerMin, chartHorizonMinutes);
            return curvePoints.Count >= 2;
        }

        public bool TryComputePredictiveChartPoint(int chartHorizonMinutes, out double slopeMgPerMin, out double projectedMgDl)
        {
            projectedMgDl = ValueMgDl;
            if (!TryComputePredictiveCurve(chartHorizonMinutes, out slopeMgPerMin, out var curvePoints))
                return false;
            projectedMgDl = curvePoints[curvePoints.Count - 1].MgDl;
            return true;
        }

        public bool TryEvaluatePredictiveAlert(
            PredictiveThresholdSource source,
            int leadMinutes,
            int lowAlarmMgDl,
            int highAlarmMgDl,
            int targetLowMgDl,
            int targetHighMgDl,
            out int direction,
            out int minutesToCross,
            out double predictedMgDl)
        {
            direction = 0;
            minutesToCross = 0;
            predictedMgDl = ValueMgDl;

            if (!TryComputePredictiveCurve(60, out double initialRate, out var curvePoints))
                return false;

            int clampedLead = AppConfig.ClampPredictiveLeadMinutes(leadMinutes);
            int evalLow = source == PredictiveThresholdSource.TargetRange ? targetLowMgDl : lowAlarmMgDl;
            int evalHigh = source == PredictiveThresholdSource.TargetRange ? targetHighMgDl : highAlarmMgDl;

            if (initialRate < -0.05 && ValueMgDl > evalLow)
            {
                for (int i = 0; i < curvePoints.Count - 1; i++)
                {
                    var p0 = curvePoints[i];
                    var p1 = curvePoints[i + 1];
                    if (p0.Minutes >= clampedLead) break;
                    if (p0.MgDl > evalLow && p1.MgDl <= evalLow && Math.Abs(p1.MgDl - p0.MgDl) > 1e-6)
                    {
                        double frac = (evalLow - p0.MgDl) / (p1.MgDl - p0.MgDl);
                        double tCross = p0.Minutes + frac * (p1.Minutes - p0.Minutes);
                        if (tCross > 0.0 && tCross <= clampedLead)
                        {
                            direction = -1;
                            minutesToCross = Math.Clamp((int)Math.Round(tCross), 1, clampedLead);
                            predictedMgDl = evalLow;
                            return true;
                        }
                    }
                }
            }
            else if (initialRate > 0.05 && ValueMgDl < evalHigh)
            {
                for (int i = 0; i < curvePoints.Count - 1; i++)
                {
                    var p0 = curvePoints[i];
                    var p1 = curvePoints[i + 1];
                    if (p0.Minutes >= clampedLead) break;
                    if (p0.MgDl < evalHigh && p1.MgDl >= evalHigh && Math.Abs(p1.MgDl - p0.MgDl) > 1e-6)
                    {
                        double frac = (evalHigh - p0.MgDl) / (p1.MgDl - p0.MgDl);
                        double tCross = p0.Minutes + frac * (p1.Minutes - p0.Minutes);
                        if (tCross > 0.0 && tCross <= clampedLead)
                        {
                            direction = 1;
                            minutesToCross = Math.Clamp((int)Math.Round(tCross), 1, clampedLead);
                            predictedMgDl = evalHigh;
                            return true;
                        }
                    }
                }
            }

            return false;
        }

        public int UpdateEffectiveTrend(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
        {
            EffectiveTrendCode = ComputeEffectiveTrendCode(mode, staleMinutes, sensorDurationDays);
            return EffectiveTrendCode;
        }

        public int GetEffectiveTrendCode(TrendArrowMode mode, int staleMinutes, int sensorDurationDays = 15)
            => UpdateEffectiveTrend(mode, staleMinutes, sensorDurationDays);

        public string TrendSymbol => GetTrendSymbol(EffectiveTrendCode);

        public string TrendLabel => L.TrendLabel(EffectiveTrendCode, EffectiveTrendCode == 0 || EffectiveTrendCode == 6);

        public int AgeMinutes
        {
            get
            {
                var span = DateTimeOffset.UtcNow - TimestampUtc;
                return span.TotalSeconds <= 0 ? 0 : (int)Math.Floor(span.TotalMinutes);
            }
        }

        public (string Compact, string Long, string NoPrefix) FormatAge(AgeDisplayMode mode)
        {
            return L.FormatAge(DateTimeOffset.UtcNow - TimestampUtc, mode);
        }
    }

    public sealed class LibreLinkUpClient : IDisposable
    {
        private readonly HttpClient _http = new();
        private readonly SemaphoreSlim _sessionLock = new(1, 1);
        private string _baseUrl = "https://api.libreview.io";
        private string _token = string.Empty;
        private string _accountIdHash = string.Empty;
        private long _tokenExpiresEpoch;

        public LibreLinkUpClient()
        {
            _http.Timeout = TimeSpan.FromSeconds(12);
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("product", "llu.android");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("version", "5.2.0");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Cache-Control", "no-cache");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36");
        }

        public sealed class LluConnectionInfo
        {
            public string PatientId { get; init; } = string.Empty;
            public string FirstName { get; set; } = string.Empty;
        }

        public sealed class LluBatchFetchResult
        {
            public List<LluConnectionInfo> Connections { get; } = new();
            public Dictionary<string, GlucoseReading> ReadingsByPatientId { get; } = new(StringComparer.OrdinalIgnoreCase);
            public Dictionary<string, Exception> ErrorsByPatientId { get; } = new(StringComparer.OrdinalIgnoreCase);
        }

        public void ResetSession()
        {
            _token = string.Empty;
            _accountIdHash = string.Empty;
            _tokenExpiresEpoch = 0;
            _baseUrl = "https://api.libreview.io";
        }

        private static readonly Regex SafeRegionRegex = new("^[a-z0-9]{2,4}$", RegexOptions.Compiled);
        private static readonly Regex SafeBaseUrlRegex = new(@"^https://api(-[a-z0-9]{2,4})?\.libreview\.io$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        public void RestoreSession(string? token, long expiresEpoch, string? accountIdHash, string? baseUrl)
        {
            if (string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(accountIdHash) || expiresEpoch <= 0)
                return;
            long nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (nowEpoch >= expiresEpoch - 120)
                return;
            _token = token;
            _tokenExpiresEpoch = expiresEpoch;
            _accountIdHash = accountIdHash;
            if (!string.IsNullOrWhiteSpace(baseUrl) && SafeBaseUrlRegex.IsMatch(baseUrl.Trim()))
                _baseUrl = baseUrl.Trim();
        }

        public (string Token, long ExpiresEpoch, string AccountIdHash, string BaseUrl) ExportSession()
        {
            return (_token, _tokenExpiresEpoch, _accountIdHash, _baseUrl);
        }

        private static string ResolveBaseUrl(string region)
        {
            string key = (region ?? "auto").Trim().ToLowerInvariant();
            if (key == "auto" || !SafeRegionRegex.IsMatch(key))
                return "https://api.libreview.io";
            return $"https://api-{key}.libreview.io";
        }

        private static string ComputeSha256Hex(string input)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        private static bool TryParseTimestampElement(JsonElement el, bool assumeUniversal, out DateTimeOffset utcDt)
        {
            utcDt = default;
            if (el.ValueKind == JsonValueKind.String)
            {
                string? raw = el.GetString();
                if (string.IsNullOrWhiteSpace(raw))
                    return false;
                var styles = (assumeUniversal ? DateTimeStyles.AssumeUniversal : DateTimeStyles.AssumeLocal) | DateTimeStyles.AdjustToUniversal;
                if (!DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, styles, out var parsed))
                    return false;
                utcDt = parsed.ToUniversalTime();
                return true;
            }
            if (el.ValueKind == JsonValueKind.Number)
            {
                long rawNum;
                if (el.TryGetInt64(out var i64))
                    rawNum = i64;
                else if (el.TryGetDouble(out var dbl) && double.IsFinite(dbl))
                    rawNum = (long)Math.Truncate(dbl);
                else
                    return false;

                long absNum = Math.Abs(rawNum);
                if (absNum >= 10_000_000_000L)
                {
                    if (rawNum < 1_500_000_000_000L) return false;
                    utcDt = DateTimeOffset.FromUnixTimeMilliseconds(rawNum);
                    return true;
                }
                if (rawNum < 1_500_000_000L)
                    return false;
                utcDt = DateTimeOffset.FromUnixTimeSeconds(rawNum);
                return true;
            }
            return false;
        }

        private static bool TryParseLluTimestamp(JsonElement el, out DateTimeOffset timestampUtc)
        {
            timestampUtc = default;
            if (el.ValueKind != JsonValueKind.Object)
                return false;

            bool parsed = false;
            if (el.TryGetProperty("FactoryTimestamp", out var ftsEl) &&
                TryParseTimestampElement(ftsEl, assumeUniversal: true, out var factoryUtc))
            {
                timestampUtc = factoryUtc;
                parsed = true;
            }
            else if (el.TryGetProperty("Timestamp", out var tsEl) &&
                     TryParseTimestampElement(tsEl, assumeUniversal: false, out var localUtc))
            {
                timestampUtc = localUtc;
                parsed = true;
            }

            if (!parsed)
                return false;

            var nowUtc = DateTimeOffset.UtcNow;
            double aheadSec = (timestampUtc - nowUtc).TotalSeconds;
            if (aheadSec > 0.0 && aheadSec <= 5.0)
                timestampUtc = nowUtc;

            return true;
        }

        public async Task AuthenticateAsync(string email, string password, string region, CancellationToken ct = default)
        {
            _baseUrl = ResolveBaseUrl(region);
            JsonDocument? doc = null;

            try
            {
                doc = await PostLoginAsync(_baseUrl, email, password, ct);
                for (int hop = 0; hop < 3; hop++)
                {
                    var root = doc.RootElement;
                    if (root.TryGetProperty("data", out var dataEl) &&
                        dataEl.TryGetProperty("redirect", out var redirEl) &&
                        redirEl.ValueKind == JsonValueKind.True &&
                        dataEl.TryGetProperty("region", out var regEl))
                    {
                        string nextHost = ResolveBaseUrl(regEl.GetString() ?? "eu");
                        if (nextHost == _baseUrl) break;
                        _baseUrl = nextHost;
                        doc.Dispose();
                        doc = await PostLoginAsync(_baseUrl, email, password, ct);
                    }
                    else
                    {
                        break;
                    }
                }

                ExtractSession(doc.RootElement);
            }
            finally
            {
                doc?.Dispose();
            }
        }

        private sealed class UnauthorizedSessionException : Exception { }

        public sealed class LibreLinkUpAuthException : InvalidOperationException
        {
            public bool IsTermsPending { get; }
            public LibreLinkUpAuthException(string message, bool isTermsPending = false) : base(message)
            {
                IsTermsPending = isTermsPending;
            }
        }

        public sealed class LibreLinkUpRateLimitException : InvalidOperationException
        {
            public bool IsFromLogin { get; }
            public LibreLinkUpRateLimitException(string message, bool isFromLogin = false) : base(message)
            {
                IsFromLogin = isFromLogin;
            }
        }

        private async Task<JsonDocument> SendForJsonAsync(Func<HttpRequestMessage> requestFactory, bool throwOnUnauthorized = false, bool isLoginRequest = false, CancellationToken ct = default)
        {
            try
            {
                using var req = requestFactory();
                using var res = await _http.SendAsync(req, ct);
                if (throwOnUnauthorized && res.StatusCode == HttpStatusCode.Unauthorized)
                    throw new UnauthorizedSessionException();
                if (res.StatusCode == HttpStatusCode.TooManyRequests)
                    throw new LibreLinkUpRateLimitException(L.T("Err429"), isFromLogin: isLoginRequest);
                string json = await res.Content.ReadAsStringAsync(ct);
                if (!res.IsSuccessStatusCode)
                {
                    if (res.StatusCode == HttpStatusCode.Unauthorized)
                        throw new LibreLinkUpAuthException(L.T("Err2"));
                    throw new InvalidOperationException($"{L.T("ErrNetworkConnection")} (HTTP {(int)res.StatusCode})");
                }
                if (string.IsNullOrWhiteSpace(json))
                    throw new InvalidOperationException(L.T("ErrNetworkConnection"));
                return JsonDocument.Parse(json);
            }
            catch (UnauthorizedSessionException)
            {
                throw;
            }
            catch (InvalidOperationException)
            {
                throw;
            }
            catch (HttpRequestException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (TaskCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (OperationCanceledException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
            catch (JsonException)
            {
                throw new InvalidOperationException(L.T("ErrNetworkConnection"));
            }
        }

        private Task<JsonDocument> PostLoginAsync(string host, string email, string password, CancellationToken ct = default)
        {
            string body = JsonSerializer.Serialize(new { email, password });
            return SendForJsonAsync(() => new HttpRequestMessage(HttpMethod.Post, $"{host}/llu/auth/login")
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            }, throwOnUnauthorized: false, isLoginRequest: true, ct: ct);
        }

        private static void ValidateApiStatus(JsonElement root, bool requireStatusProperty, bool isLoginRequest = false)
        {
            if (!root.TryGetProperty("status", out var s) || s.ValueKind != JsonValueKind.Number)
            {
                if (requireStatusProperty)
                    throw new InvalidOperationException(L.F("ErrStatus", -1));
                return;
            }
            int status = s.GetInt32();
            if (status == 429)
                throw new LibreLinkUpRateLimitException(L.T("Err429"), isFromLogin: isLoginRequest);
            if (status == 4)
                throw new LibreLinkUpAuthException(L.T("Err4"), isTermsPending: true);
            if (status == 2)
                throw new LibreLinkUpAuthException(L.T("Err2"));
            if (status == 920)
                throw new InvalidOperationException(L.T("Err920"));
            if (status != 0)
                throw new InvalidOperationException(L.F("ErrStatus", status));
        }

        private void ExtractSession(JsonElement root)
        {
            ValidateApiStatus(root, requireStatusProperty: true, isLoginRequest: true);

            var data = root.GetProperty("data");
            _token = data.GetProperty("authTicket").GetProperty("token").GetString() ?? string.Empty;
            _tokenExpiresEpoch = data.GetProperty("authTicket").GetProperty("expires").GetInt64();
            string userId = data.GetProperty("user").GetProperty("id").GetString() ?? string.Empty;
            _accountIdHash = ComputeSha256Hex(userId);
        }

        public async Task<LluBatchFetchResult> DiscoverAndFetchAllAsync(string email, string password, string region, int sensorDurationDays = 15, CancellationToken ct = default)
        {
            int validDurationDays = sensorDurationDays == 14 ? 14 : 15;
            var batch = new LluBatchFetchResult();
            JsonDocument? connDoc = null;

            for (int attempt = 0; attempt < 2; attempt++)
            {
                try
                {
                    long nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                    if (string.IsNullOrEmpty(_token) || nowEpoch >= _tokenExpiresEpoch - 120)
                    {
                        await _sessionLock.WaitAsync(ct);
                        try
                        {
                            nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                            if (string.IsNullOrEmpty(_token) || nowEpoch >= _tokenExpiresEpoch - 120)
                            {
                                await AuthenticateAsync(email, password, region, ct);
                            }
                        }
                        finally
                        {
                            _sessionLock.Release();
                        }
                    }

                    connDoc?.Dispose();
                    connDoc = await SendForJsonAsync(() =>
                    {
                        var req = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl}/llu/connections");
                        req.Headers.TryAddWithoutValidation("Authorization", $"Bearer {_token}");
                        req.Headers.TryAddWithoutValidation("Account-Id", _accountIdHash);
                        return req;
                    }, throwOnUnauthorized: true, ct: ct);
                    ValidateApiStatus(connDoc.RootElement, requireStatusProperty: false);

                    if (!connDoc.RootElement.TryGetProperty("data", out var connArray) ||
                        connArray.ValueKind != JsonValueKind.Array ||
                        connArray.GetArrayLength() == 0)
                        throw new InvalidOperationException(L.T("ErrNoConn"));

                    var rawList = new List<(string PatientId, string FirstName, JsonElement ConnEl)>();
                    foreach (var el in connArray.EnumerateArray())
                    {
                        string pid = el.TryGetProperty("patientId", out var pidEl) && pidEl.ValueKind == JsonValueKind.String
                            ? (pidEl.GetString() ?? string.Empty).Trim()
                            : string.Empty;
                        if (string.IsNullOrWhiteSpace(pid)) continue;
                        string fn = TryReadFirstName(el);
                        rawList.Add((pid, fn, el));
                    }

                    if (rawList.Count == 0)
                        throw new InvalidOperationException(L.T("ErrNoConn"));

                    foreach (var item in rawList)
                    {
                        batch.Connections.Add(new LluConnectionInfo
                        {
                            PatientId = item.PatientId,
                            FirstName = item.FirstName
                        });
                    }

                    string capturedBaseUrl = _baseUrl;
                    string capturedToken = _token;
                    string capturedAccountHash = _accountIdHash;

                    var graphTasks = new List<Task<(string PatientId, GlucoseReading? Reading, Exception? Error, bool Unauthorized)>>(rawList.Count);
                    foreach (var item in rawList)
                    {
                        var currentItem = item;
                        graphTasks.Add(Task.Run(async () =>
                        {
                            JsonDocument? graphDoc = null;
                            try
                            {
                                graphDoc = await SendForJsonAsync(() =>
                                {
                                    var req = new HttpRequestMessage(HttpMethod.Get, $"{capturedBaseUrl}/llu/connections/{Uri.EscapeDataString(currentItem.PatientId)}/graph");
                                    req.Headers.TryAddWithoutValidation("Authorization", $"Bearer {capturedToken}");
                                    req.Headers.TryAddWithoutValidation("Account-Id", capturedAccountHash);
                                    return req;
                                }, throwOnUnauthorized: true, ct: ct);
                                ValidateApiStatus(graphDoc.RootElement, requireStatusProperty: false);

                                var reading = ParseGraphReading(graphDoc.RootElement, currentItem.ConnEl, currentItem.FirstName, validDurationDays);
                                return (currentItem.PatientId, (GlucoseReading?)reading, (Exception?)null, false);
                            }
                            catch (UnauthorizedSessionException)
                            {
                                return (currentItem.PatientId, (GlucoseReading?)null, (Exception?)null, true);
                            }
                            catch (Exception ex)
                            {
                                return (currentItem.PatientId, (GlucoseReading?)null, (Exception?)ex, false);
                            }
                            finally
                            {
                                graphDoc?.Dispose();
                            }
                        }, ct));
                    }

                    var graphResults = await Task.WhenAll(graphTasks);
                    bool anyUnauthorized = false;
                    foreach (var gr in graphResults)
                    {
                        if (gr.Unauthorized)
                        {
                            anyUnauthorized = true;
                            break;
                        }
                    }
                    if (anyUnauthorized)
                        throw new UnauthorizedSessionException();

                    foreach (var gr in graphResults)
                    {
                        if (gr.Reading != null)
                        {
                            batch.ReadingsByPatientId[gr.PatientId] = gr.Reading;
                            if (!string.IsNullOrWhiteSpace(gr.Reading.PatientName))
                            {
                                for (int ci = 0; ci < batch.Connections.Count; ci++)
                                {
                                    var connInfo = batch.Connections[ci];
                                    if (string.Equals(connInfo.PatientId, gr.PatientId, StringComparison.OrdinalIgnoreCase))
                                    {
                                        if (string.IsNullOrWhiteSpace(connInfo.FirstName))
                                            connInfo.FirstName = gr.Reading.PatientName.Trim();
                                        break;
                                    }
                                }
                            }
                        }
                        else if (gr.Error != null)
                        {
                            batch.ErrorsByPatientId[gr.PatientId] = gr.Error;
                        }
                    }

                    break;
                }
                catch (UnauthorizedSessionException) when (attempt == 0 && !ct.IsCancellationRequested)
                {
                    connDoc?.Dispose();
                    connDoc = null;
                    batch.Connections.Clear();
                    batch.ReadingsByPatientId.Clear();
                    batch.ErrorsByPatientId.Clear();
                    ResetSession();
                }
                catch (UnauthorizedSessionException)
                {
                    connDoc?.Dispose();
                    throw new InvalidOperationException(L.T("ErrNetworkConnection"));
                }
            }

            connDoc?.Dispose();
            return batch;
        }

        private static string TryReadFirstName(JsonElement el)
        {
            if (el.ValueKind != JsonValueKind.Object)
                return string.Empty;
            if (el.TryGetProperty("firstName", out var fnLower) && fnLower.ValueKind == JsonValueKind.String)
            {
                string val = (fnLower.GetString() ?? string.Empty).Trim();
                if (!string.IsNullOrEmpty(val)) return val;
            }
            if (el.TryGetProperty("FirstName", out var fnUpper) && fnUpper.ValueKind == JsonValueKind.String)
            {
                string val = (fnUpper.GetString() ?? string.Empty).Trim();
                if (!string.IsNullOrEmpty(val)) return val;
            }
            return string.Empty;
        }

        private static GlucoseReading ParseGraphReading(JsonElement graphRoot, JsonElement fallbackConnEl, string patientName, int validDurationDays)
        {
            var dataEl = graphRoot.GetProperty("data");
            var connectionEl = dataEl.GetProperty("connection");

            string resolvedPatientName = (patientName ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(resolvedPatientName))
                resolvedPatientName = TryReadFirstName(connectionEl);
            if (string.IsNullOrEmpty(resolvedPatientName))
                resolvedPatientName = TryReadFirstName(fallbackConnEl);
            if (string.Equals(resolvedPatientName, "Libre 2+", StringComparison.OrdinalIgnoreCase))
                resolvedPatientName = string.Empty;

            static bool TryReadMeasurement(JsonElement candidate, out int mgDl, out int trend, out DateTimeOffset ts)
            {
                mgDl = 0;
                trend = 3;
                ts = default;
                if (candidate.ValueKind != JsonValueKind.Object)
                    return false;
                if (!candidate.TryGetProperty("ValueInMgPerDl", out var vEl) || vEl.ValueKind != JsonValueKind.Number)
                    return false;
                mgDl = vEl.TryGetInt32(out var iv) ? iv : (vEl.TryGetDouble(out var dv) && double.IsFinite(dv) ? (int)Math.Round(dv) : 0);
                if (mgDl <= 0)
                    return false;
                if (!TryParseLluTimestamp(candidate, out ts))
                    return false;
                if (candidate.TryGetProperty("TrendArrow", out var taEl) && taEl.ValueKind == JsonValueKind.Number)
                    trend = taEl.TryGetInt32(out var it) ? it : 3;
                return true;
            }

            bool hasCurrent = false;
            int valueMgDl = 0;
            int trendArrow = 3;
            DateTimeOffset tsUtc = default;

            if (connectionEl.TryGetProperty("glucoseMeasurement", out var cmEl) &&
                TryReadMeasurement(cmEl, out int cmVal, out int cmTrend, out var cmTs))
            {
                hasCurrent = true;
                valueMgDl = cmVal;
                trendArrow = cmTrend;
                tsUtc = cmTs;
            }
            if (connectionEl.TryGetProperty("glucoseItem", out var ciEl) &&
                TryReadMeasurement(ciEl, out int ciVal, out int ciTrend, out var ciTs) &&
                (!hasCurrent || ciTs > tsUtc))
            {
                hasCurrent = true;
                valueMgDl = ciVal;
                trendArrow = ciTrend;
                tsUtc = ciTs;
            }
            if (fallbackConnEl.ValueKind == JsonValueKind.Object &&
                fallbackConnEl.TryGetProperty("glucoseMeasurement", out var fmEl) &&
                TryReadMeasurement(fmEl, out int fmVal, out int fmTrend, out var fmTs) &&
                (!hasCurrent || fmTs > tsUtc))
            {
                hasCurrent = true;
                valueMgDl = fmVal;
                trendArrow = fmTrend;
                tsUtc = fmTs;
            }
            if (!hasCurrent)
            {
                throw new InvalidOperationException(L.T("ErrWarmup"));
            }

            string serial = string.Empty;
            int sensorDay = 1;
            long nowSec = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

            static long? TryReadActivationEpoch(JsonElement sEl, long nowUnixSec)
            {
                if (!sEl.TryGetProperty("a", out var actEl) || actEl.ValueKind != JsonValueKind.Number)
                    return null;
                long raw = actEl.TryGetInt64(out var i64)
                    ? i64
                    : (long)Math.Truncate(actEl.GetDouble());
                if (raw > 10_000_000_000L)
                    raw /= 1000;
                if (raw < 1_500_000_000L || raw > nowUnixSec + 86400)
                    return null;
                return raw;
            }

            long? actEpoch = null;
            if (connectionEl.TryGetProperty("sensor", out var sensorEl) && sensorEl.ValueKind == JsonValueKind.Object)
            {
                if (sensorEl.TryGetProperty("sn", out var snEl))
                    serial = snEl.GetString() ?? string.Empty;
                actEpoch = TryReadActivationEpoch(sensorEl, nowSec);
            }

            if (dataEl.TryGetProperty("activeSensors", out var activeSensorsEl) && activeSensorsEl.ValueKind == JsonValueKind.Array)
            {
                long? bestMatchingEpoch = null;
                long? newestValidEpoch = null;
                string newestSerial = string.Empty;

                foreach (var entry in activeSensorsEl.EnumerateArray())
                {
                    var sObj = entry.TryGetProperty("sensor", out var nestedSensor) && nestedSensor.ValueKind == JsonValueKind.Object
                        ? nestedSensor
                        : entry;
                    if (sObj.ValueKind != JsonValueKind.Object)
                        continue;

                    string entrySn = sObj.TryGetProperty("sn", out var entrySnEl) ? (entrySnEl.GetString() ?? string.Empty) : string.Empty;
                    long? entryEpoch = TryReadActivationEpoch(sObj, nowSec);
                    if (!entryEpoch.HasValue)
                        continue;

                    if (!string.IsNullOrEmpty(serial) && string.Equals(entrySn, serial, StringComparison.OrdinalIgnoreCase))
                    {
                        if (!bestMatchingEpoch.HasValue || entryEpoch.Value > bestMatchingEpoch.Value)
                            bestMatchingEpoch = entryEpoch.Value;
                    }

                    if (!newestValidEpoch.HasValue || entryEpoch.Value > newestValidEpoch.Value)
                    {
                        newestValidEpoch = entryEpoch.Value;
                        newestSerial = entrySn;
                    }
                }

                if (bestMatchingEpoch.HasValue && (!actEpoch.HasValue || bestMatchingEpoch.Value > actEpoch.Value))
                {
                    actEpoch = bestMatchingEpoch.Value;
                }
                else if ((!actEpoch.HasValue || (nowSec - actEpoch.Value) >= (long)validDurationDays * 86400L) && newestValidEpoch.HasValue)
                {
                    actEpoch = newestValidEpoch.Value;
                    if (!string.IsNullOrEmpty(newestSerial))
                        serial = newestSerial;
                }
            }

            if (actEpoch.HasValue)
            {
                long diffDays = Math.Max(0, nowSec - actEpoch.Value) / 86400;
                sensorDay = (int)Math.Clamp(diffDays + 1, 1, validDurationDays);
            }

            var history = new List<(DateTimeOffset, int)>();
            if (dataEl.TryGetProperty("graphData", out var graphArr) && graphArr.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in graphArr.EnumerateArray())
                {
                    if (item.ValueKind == JsonValueKind.Object &&
                        item.TryGetProperty("ValueInMgPerDl", out var valEl) &&
                        valEl.ValueKind == JsonValueKind.Number &&
                        TryParseLluTimestamp(item, out var itemTs))
                    {
                        int itemVal = valEl.TryGetInt32(out var iVal) ? iVal : (valEl.TryGetDouble(out var dVal) && double.IsFinite(dVal) ? (int)Math.Round(dVal) : 0);
                        if (itemVal > 0)
                            history.Add((itemTs, itemVal));
                    }
                }
            }

            history.Sort((a, b) => a.Item1.CompareTo(b.Item1));
            var dedupHist = new List<(DateTimeOffset, int)>(history.Count + 1);
            for (int i = 0; i < history.Count; i++)
            {
                var pt = history[i];
                if (pt.Item2 <= 0) continue;
                if (dedupHist.Count > 0 && pt.Item1.ToUnixTimeSeconds() == dedupHist[^1].Item1.ToUnixTimeSeconds())
                    dedupHist[^1] = pt;
                else
                    dedupHist.Add(pt);
            }
            if (valueMgDl > 0)
            {
                if (dedupHist.Count == 0)
                {
                    dedupHist.Add((tsUtc, valueMgDl));
                }
                else
                {
                    double diffSec = (tsUtc - dedupHist[^1].Item1).TotalSeconds;
                    if (diffSec > 60.0)
                    {
                        dedupHist.Add((tsUtc, valueMgDl));
                    }
                    else if (diffSec >= -60.0)
                    {
                        if (tsUtc >= dedupHist[^1].Item1)
                            dedupHist[^1] = (tsUtc, valueMgDl);
                    }
                    else
                    {
                        dedupHist.Add((tsUtc, valueMgDl));
                        dedupHist.Sort((a, b) => a.Item1.CompareTo(b.Item1));
                    }
                }
            }
            history = dedupHist;

            var reading = new GlucoseReading
            {
                ValueMgDl = valueMgDl,
                TrendArrow = trendArrow,
                TimestampUtc = tsUtc,
                PatientName = resolvedPatientName,
                SensorSerial = serial,
                SensorDay = sensorDay,
                ActivationTimeUtc = actEpoch.HasValue ? DateTimeOffset.FromUnixTimeSeconds(actEpoch.Value) : (DateTimeOffset?)null,
                History = history
            };
            reading.UpdateDeltaFromHistory();
            reading.UpdateEffectiveTrend(TrendArrowMode.Official, 10, validDurationDays);
            return reading;
        }

        public async Task<GlucoseReading> FetchLatestAsync(string email, string password, string region, int sensorDurationDays = 15)
        {
            var batch = await DiscoverAndFetchAllAsync(email, password, region, sensorDurationDays);
            if (batch.Connections.Count == 0)
                throw new InvalidOperationException(L.T("ErrNoConn"));
            string firstId = batch.Connections[0].PatientId;
            if (batch.ReadingsByPatientId.TryGetValue(firstId, out var firstReading))
                return firstReading;
            if (batch.ErrorsByPatientId.TryGetValue(firstId, out var firstErr))
                throw firstErr;
            throw new InvalidOperationException(L.T("ErrWarmup"));
        }

        public void Dispose()
        {
            _sessionLock.Dispose();
            _http.Dispose();
        }
    }
}
