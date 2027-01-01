using System;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace LibreBar11.Core;

public enum ToastActionKind
{
    Invalid = 0,
    Open = 1,
    SnoozeTimed = 2,
    SnoozeUntilNextCross = 3,
    SnoozePredictive = 4,
    UpdateOpen = 5,
    UpdateLater = 6,
    TestDismiss = 7
}

public readonly record struct ToastProtocolCommand(ToastActionKind Action, string Token);

public sealed class ToastTokenEntry
{
    public string Token { get; init; } = string.Empty;
    public ToastActionKind Action { get; init; }
    public string ProfileId { get; init; } = string.Empty;
    public AlarmKind AlarmKind { get; init; } = AlarmKind.None;
    public int PredictiveDirection { get; init; }
    public DateTimeOffset? ExpiresUtc { get; init; }

    public bool IsExpired(DateTimeOffset nowUtc) =>
        ExpiresUtc.HasValue && nowUtc >= ExpiresUtc.Value;
}

/// <summary>
/// Bezpečné sestavování a ověřování odkazů protokolu librebar11: a jednorázových tokenů pro tlačítka notifikací.
/// </summary>
public static class ToastProtocolSecurity
{
    public const string Scheme = "librebar11";
    public const int MaxUriLength = 512;
    private static readonly Regex TokenRegex = new(@"^[A-Za-z0-9_-]{16,64}$", RegexOptions.Compiled);

    public static string CreateToken()
    {
        byte[] bytes = RandomNumberGenerator.GetBytes(24);
        return Convert.ToBase64String(bytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
    }

    public static string BuildUri(ToastActionKind action, string? token = null)
    {
        string host = action switch
        {
            ToastActionKind.Open => "open",
            ToastActionKind.SnoozeTimed => "snooze-timed",
            ToastActionKind.SnoozeUntilNextCross => "snooze-cross",
            ToastActionKind.SnoozePredictive => "snooze-pred",
            ToastActionKind.UpdateOpen => "update-open",
            ToastActionKind.UpdateLater => "update-later",
            ToastActionKind.TestDismiss => "test-dismiss",
            _ => "open"
        };

        if (!string.IsNullOrWhiteSpace(token) && TokenRegex.IsMatch(token))
            return $"{Scheme}://{host}?t={token}";
        return $"{Scheme}://{host}";
    }

    public static ToastProtocolCommand ParseUri(string? rawUri)
    {
        if (string.IsNullOrWhiteSpace(rawUri) || rawUri.Length > MaxUriLength)
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);

        string trimmed = rawUri.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);

        if (!string.Equals(uri.Scheme, Scheme, StringComparison.OrdinalIgnoreCase))
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);

        if (!string.IsNullOrEmpty(uri.UserInfo) || !uri.IsDefaultPort ||
            (!string.IsNullOrEmpty(uri.AbsolutePath) && uri.AbsolutePath != "/"))
        {
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);
        }

        string host = uri.Host.ToLowerInvariant();
        ToastActionKind action = host switch
        {
            "open" => ToastActionKind.Open,
            "snooze-timed" => ToastActionKind.SnoozeTimed,
            "snooze-cross" => ToastActionKind.SnoozeUntilNextCross,
            "snooze-pred" => ToastActionKind.SnoozePredictive,
            "update-open" => ToastActionKind.UpdateOpen,
            "update-later" => ToastActionKind.UpdateLater,
            "test-dismiss" => ToastActionKind.TestDismiss,
            _ => ToastActionKind.Invalid
        };

        if (action == ToastActionKind.Invalid)
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);

        string token = string.Empty;
        string query = uri.Query;
        if (!string.IsNullOrEmpty(query))
        {
            string q = query.StartsWith('?') ? query.Substring(1) : query;
            foreach (string part in q.Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                int eq = part.IndexOf('=');
                if (eq <= 0) continue;
                string key = part.Substring(0, eq);
                string val = Uri.UnescapeDataString(part.Substring(eq + 1));
                if (string.Equals(key, "t", StringComparison.Ordinal))
                {
                    if (!TokenRegex.IsMatch(val))
                        return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);
                    token = val;
                    break;
                }
            }
        }

        bool requiresToken = action is ToastActionKind.SnoozeTimed or ToastActionKind.SnoozeUntilNextCross or ToastActionKind.SnoozePredictive;
        if (requiresToken && string.IsNullOrEmpty(token))
            return new ToastProtocolCommand(ToastActionKind.Invalid, string.Empty);

        return new ToastProtocolCommand(action, token);
    }

    public static bool ConstantTimeEquals(string? a, string? b)
    {
        if (string.IsNullOrEmpty(a) || string.IsNullOrEmpty(b)) return false;
        byte[] bytesA = Encoding.UTF8.GetBytes(a);
        byte[] bytesB = Encoding.UTF8.GetBytes(b);
        return bytesA.Length == bytesB.Length && CryptographicOperations.FixedTimeEquals(bytesA, bytesB);
    }

    public static string XmlEscape(string? input)
    {
        if (string.IsNullOrEmpty(input)) return string.Empty;
        return input
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;")
            .Replace("\"", "&quot;")
            .Replace("'", "&apos;");
    }

    public static string NormalizeSoundKey(string? key, AlertSoundChannel channel)
    {
        string s = (key ?? string.Empty).Trim().ToLowerInvariant();
        if (s == "custom") return "custom";

        return channel switch
        {
            AlertSoundChannel.Low => s is "nizka_1" or "nizka_2" or "nizka_3" or "nizka_4" or "nizka_5" or "nizka_6" or "nizka_7" or "nizka_8" or "nizka_9" ? s : "nizka_1",
            AlertSoundChannel.High => s is "vysoka_1" or "vysoka_2" or "vysoka_3" or "vysoka_4" or "vysoka_5" or "vysoka_6" or "vysoka_7" or "vysoka_8" or "vysoka_9" ? s : "vysoka_1",
            AlertSoundChannel.Predictive => s is "predikce_1" or "predikce_2" or "predikce_3" or "predikce_4" or "predikce_5" or "predikce_6" ? s : "predikce_1",
            _ => string.Empty
        };
    }

    public static string DefaultSoundKey(AlertSoundChannel channel) => channel switch
    {
        AlertSoundChannel.Low => "nizka_1",
        AlertSoundChannel.High => "vysoka_1",
        AlertSoundChannel.Predictive => "predikce_1",
        _ => string.Empty
    };
}
