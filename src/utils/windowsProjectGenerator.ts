import JSZip from 'jszip';
import type { WindowsAppConfig } from '../types/glucose';

export interface GeneratedProjectFile {
  path: string;
  language: 'xml' | 'csharp' | 'batch' | 'text';
  description: string;
  content: string;
}

export function generateWindowsProjectFiles(config: WindowsAppConfig): GeneratedProjectFile[] {
  const unitEnum = config.unit === 'mmol' ? 'MmolL' : 'MgDl';
  const placementEnum =
    config.placementMode === 'both'
      ? 'Both'
      : config.placementMode === 'taskbar_left'
        ? 'TaskbarLeftOnly'
        : 'TrayOnly';
  const trayStyleEnum =
    config.trayStyle === 'solid_card'
      ? 'SolidCard'
      : config.trayStyle === 'transparent_number'
        ? 'TransparentNumber'
        : 'RingBadge';
  const themeEnum =
    config.taskbarTheme === 'dark' ? 'Dark' : config.taskbarTheme === 'light' ? 'Light' : 'Auto';

  const csproj = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <UseWPF>true</UseWPF>
    <UseWindowsForms>true</UseWindowsForms>
    <ImplicitUsings>disable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <AssemblyName>LibreTaskbar</AssemblyName>
    <RootNamespace>LibreTaskbar</RootNamespace>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <PublishSingleFile>true</PublishSingleFile>
    <SelfContained>true</SelfContained>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
    <Version>1.2.0</Version>
  </PropertyGroup>
</Project>
`;

  const manifest = `<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.2.0.0" name="LibreTaskbar.app"/>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/PM</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
    </windowsSettings>
  </application>
</assembly>
`;

  const appConfigCs = `using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace LibreTaskbar.Models
{
    public enum GlucoseUnit { MmolL, MgDl }
    public enum PlacementMode { Both, TaskbarLeftOnly, TrayOnly }
    public enum TrayIconStyle { SolidCard, TransparentNumber, RingBadge }
    public enum TaskbarThemeMode { Auto, Dark, Light }

    public sealed class AppConfig
    {
        public string Email { get; set; } = string.Empty;
        public string EncryptedPasswordBase64 { get; set; } = string.Empty;
        public string Region { get; set; } = "${config.region}";
        public GlucoseUnit Unit { get; set; } = GlucoseUnit.${unitEnum};
        public PlacementMode Placement { get; set; } = PlacementMode.${placementEnum};
        public TrayIconStyle TrayStyle { get; set; } = TrayIconStyle.${trayStyleEnum};
        public TaskbarThemeMode Theme { get; set; } = TaskbarThemeMode.${themeEnum};
        public int LowThresholdMgDl { get; set; } = ${config.lowThresholdMgDl};
        public int HighThresholdMgDl { get; set; } = ${config.highThresholdMgDl};
        public int PollIntervalSeconds { get; set; } = ${config.pollIntervalSec};
        public int SnoozeMinutes { get; set; } = ${config.snoozeMinutes};
        public int LeftOffsetPx { get; set; } = ${config.leftOffsetPx};
        public bool ShowUnitInTaskbar { get; set; } = ${config.showUnitInTaskbar ? 'true' : 'false'};
        public bool ShowAgeInTaskbar { get; set; } = ${config.showAgeInTaskbar ? 'true' : 'false'};
        public bool ShowPatientNameInHeader { get; set; } = ${config.showPatientNameInHeader ? 'true' : 'false'};
        public bool BlinkOnAlarm { get; set; } = ${config.blinkOnAlarm ? 'true' : 'false'};
        public bool StartWithWindows { get; set; } = ${config.startWithWindows ? 'true' : 'false'};

        private static string ConfigDir =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "LibreTaskbar");

        private static string ConfigPath => Path.Combine(ConfigDir, "config.json");

        public string GetPassword()
        {
            if (string.IsNullOrWhiteSpace(EncryptedPasswordBase64))
                return string.Empty;
            try
            {
                byte[] encrypted = Convert.FromBase64String(EncryptedPasswordBase64);
                byte[] plain = DpapiHelper.Unprotect(encrypted);
                return Encoding.UTF8.GetString(plain);
            }
            catch
            {
                return string.Empty;
            }
        }

        public void SetPassword(string plainPassword)
        {
            if (string.IsNullOrEmpty(plainPassword))
            {
                EncryptedPasswordBase64 = string.Empty;
                return;
            }
            byte[] plain = Encoding.UTF8.GetBytes(plainPassword);
            byte[] encrypted = DpapiHelper.Protect(plain);
            EncryptedPasswordBase64 = Convert.ToBase64String(encrypted);
        }

        public static AppConfig Load()
        {
            try
            {
                if (File.Exists(ConfigPath))
                {
                    string json = File.ReadAllText(ConfigPath, Encoding.UTF8);
                    return JsonSerializer.Deserialize<AppConfig>(json) ?? new AppConfig();
                }
            }
            catch
            {
                // Fallback to defaults when config is unreadable
            }
            return new AppConfig();
        }

        public void Save()
        {
            Directory.CreateDirectory(ConfigDir);
            var options = new JsonSerializerOptions { WriteIndented = true };
            File.WriteAllText(ConfigPath, JsonSerializer.Serialize(this, options), Encoding.UTF8);
        }
    }

    internal static class DpapiHelper
    {
        [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private struct DATA_BLOB
        {
            public int cbData;
            public IntPtr pbData;
        }

        [System.Runtime.InteropServices.DllImport("crypt32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern bool CryptProtectData(ref DATA_BLOB pDataIn, string? szDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

        [System.Runtime.InteropServices.DllImport("crypt32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern bool CryptUnprotectData(ref DATA_BLOB pDataIn, IntPtr ppszDataDescr, IntPtr pOptionalEntropy, IntPtr pvReserved, IntPtr pPromptStruct, int dwFlags, ref DATA_BLOB pDataOut);

        [System.Runtime.InteropServices.DllImport("kernel32.dll")]
        private static extern IntPtr LocalFree(IntPtr hMem);

        public static byte[] Protect(byte[] data)
        {
            DATA_BLOB inBlob = default;
            DATA_BLOB outBlob = default;
            try
            {
                inBlob.cbData = data.Length;
                inBlob.pbData = System.Runtime.InteropServices.Marshal.AllocHGlobal(data.Length);
                System.Runtime.InteropServices.Marshal.Copy(data, 0, inBlob.pbData, data.Length);
                if (!CryptProtectData(ref inBlob, "LibreTaskbar", IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0, ref outBlob))
                    throw new CryptographicException("CryptProtectData failed.");
                byte[] result = new byte[outBlob.cbData];
                System.Runtime.InteropServices.Marshal.Copy(outBlob.pbData, result, 0, outBlob.cbData);
                return result;
            }
            finally
            {
                if (inBlob.pbData != IntPtr.Zero) System.Runtime.InteropServices.Marshal.FreeHGlobal(inBlob.pbData);
                if (outBlob.pbData != IntPtr.Zero) LocalFree(outBlob.pbData);
            }
        }

        public static byte[] Unprotect(byte[] data)
        {
            DATA_BLOB inBlob = default;
            DATA_BLOB outBlob = default;
            try
            {
                inBlob.cbData = data.Length;
                inBlob.pbData = System.Runtime.InteropServices.Marshal.AllocHGlobal(data.Length);
                System.Runtime.InteropServices.Marshal.Copy(data, 0, inBlob.pbData, data.Length);
                if (!CryptUnprotectData(ref inBlob, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0, ref outBlob))
                    throw new CryptographicException("CryptUnprotectData failed.");
                byte[] result = new byte[outBlob.cbData];
                System.Runtime.InteropServices.Marshal.Copy(outBlob.pbData, result, 0, outBlob.cbData);
                return result;
            }
            finally
            {
                if (inBlob.pbData != IntPtr.Zero) System.Runtime.InteropServices.Marshal.FreeHGlobal(inBlob.pbData);
                if (outBlob.pbData != IntPtr.Zero) LocalFree(outBlob.pbData);
            }
        }
    }
}
`;

  const lluClientCs = `using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace LibreTaskbar.Services
{
    public sealed class GlucoseReading
    {
        public int ValueMgDl { get; init; }
        public int TrendArrow { get; init; } = 3;
        public DateTimeOffset TimestampUtc { get; init; } = DateTimeOffset.UtcNow;
        public int DeltaMgDl { get; init; }
        public string PatientName { get; init; } = "Libre 2+";
        public string SensorSerial { get; init; } = string.Empty;
        public int SensorDay { get; init; } = 1;
        public List<(DateTimeOffset TimeUtc, int MgDl)> History { get; init; } = new();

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

        public string TrendSymbol => TrendArrow switch
        {
            1 => "↓",
            2 => "↘",
            4 => "↗",
            5 => "↑",
            _ => "→"
        };

        public string TrendLabel => TrendArrow switch
        {
            1 => "Rychle klesá",
            2 => "Mírně klesá",
            4 => "Mírně stoupá",
            5 => "Rychle stoupá",
            _ => "Stabilní"
        };

        public (string Compact, string Long) FormatAge()
        {
            var span = DateTimeOffset.UtcNow - TimestampUtc;
            if (span.TotalSeconds < 0) span = TimeSpan.Zero;
            if (span.TotalSeconds < 60)
            {
                int sec = (int)span.TotalSeconds;
                return ($"{sec}s", $"před {sec} s");
            }
            if (span.TotalMinutes < 60)
            {
                int min = (int)span.TotalMinutes;
                return ($"{min}m", $"před {min} min");
            }
            int hrs = (int)span.TotalHours;
            int rem = span.Minutes;
            return ($"{hrs}h", rem > 0 ? $"před {hrs} h {rem} m" : $"před {hrs} h");
        }
    }

    public sealed class LibreLinkUpClient : IDisposable
    {
        private readonly HttpClient _http = new();
        private string _baseUrl = "https://api.libreview.io";
        private string _token = string.Empty;
        private string _accountIdHash = string.Empty;
        private long _tokenExpiresEpoch;

        public LibreLinkUpClient()
        {
            _http.Timeout = TimeSpan.FromSeconds(20);
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "application/json");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("product", "llu.android");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("version", "4.17.0");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("Cache-Control", "no-cache");
            _http.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36");
        }

        public void ResetSession()
        {
            _token = string.Empty;
            _accountIdHash = string.Empty;
            _tokenExpiresEpoch = 0;
        }

        private static string ResolveBaseUrl(string region)
        {
            string key = (region ?? "auto").Trim().ToLowerInvariant();
            return key == "auto" ? "https://api.libreview.io" : $"https://api-{key}.libreview.io";
        }

        private static string ComputeSha256Hex(string input)
        {
            byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        private static DateTimeOffset ParseLluTimestamp(JsonElement el)
        {
            if (el.TryGetProperty("FactoryTimestamp", out var ftsEl))
            {
                string? raw = ftsEl.GetString();
                if (!string.IsNullOrWhiteSpace(raw) &&
                    DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var utcDt))
                {
                    return utcDt;
                }
            }
            if (el.TryGetProperty("Timestamp", out var tsEl))
            {
                string? raw = tsEl.GetString();
                if (!string.IsNullOrWhiteSpace(raw) &&
                    DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.AssumeLocal, out var localDt))
                {
                    return localDt.ToUniversalTime();
                }
            }
            return DateTimeOffset.UtcNow;
        }

        public async Task AuthenticateAsync(string email, string password, string region)
        {
            _baseUrl = ResolveBaseUrl(region);
            JsonDocument? doc = null;

            try
            {
                doc = await PostLoginAsync(_baseUrl, email, password);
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
                        doc = await PostLoginAsync(_baseUrl, email, password);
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

        private async Task<JsonDocument> PostLoginAsync(string host, string email, string password)
        {
            string body = JsonSerializer.Serialize(new { email, password });
            using var content = new StringContent(body, Encoding.UTF8, "application/json");
            using var res = await _http.PostAsync($"{host}/llu/auth/login", content);
            string json = await res.Content.ReadAsStringAsync();
            return JsonDocument.Parse(json);
        }

        private void ExtractSession(JsonElement root)
        {
            int status = root.TryGetProperty("status", out var s) ? s.GetInt32() : -1;
            if (status == 429)
                throw new InvalidOperationException("Účet LibreLinkUp je dočasně uzamčen po opakovaných pokusech. Počkejte 5 minut.");
            if (status == 4)
                throw new InvalidOperationException("Potvrďte podmínky použití v mobilní aplikaci LibreLinkUp.");
            if (status == 2)
                throw new InvalidOperationException("Neplatný e-mail nebo heslo (použijte účet sledujícího z LibreLinkUp).");
            if (status != 0)
                throw new InvalidOperationException($"Přihlášení selhalo (stav {status}).");

            var data = root.GetProperty("data");
            _token = data.GetProperty("authTicket").GetProperty("token").GetString() ?? string.Empty;
            _tokenExpiresEpoch = data.GetProperty("authTicket").GetProperty("expires").GetInt64();
            string userId = data.GetProperty("user").GetProperty("id").GetString() ?? string.Empty;
            _accountIdHash = ComputeSha256Hex(userId);
        }

        public async Task<GlucoseReading> FetchLatestAsync(string email, string password, string region)
        {
            long nowEpoch = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (string.IsNullOrEmpty(_token) || nowEpoch >= _tokenExpiresEpoch - 120)
            {
                await AuthenticateAsync(email, password, region);
            }

            using var connReq = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl}/llu/connections");
            connReq.Headers.TryAddWithoutValidation("Authorization", $"Bearer {_token}");
            connReq.Headers.TryAddWithoutValidation("Account-Id", _accountIdHash);

            using var connRes = await _http.SendAsync(connReq);
            using var connDoc = JsonDocument.Parse(await connRes.Content.ReadAsStringAsync());

            var connArray = connDoc.RootElement.GetProperty("data");
            if (connArray.GetArrayLength() == 0)
                throw new InvalidOperationException("Na účtu LibreLinkUp není sdílen žádný senzor.");

            var first = connArray[0];
            string patientId = first.GetProperty("patientId").GetString() ?? string.Empty;
            string patientName = first.TryGetProperty("firstName", out var fn) ? (fn.GetString() ?? "Libre 2+") : "Libre 2+";

            using var graphReq = new HttpRequestMessage(HttpMethod.Get, $"{_baseUrl}/llu/connections/{Uri.EscapeDataString(patientId)}/graph");
            graphReq.Headers.TryAddWithoutValidation("Authorization", $"Bearer {_token}");
            graphReq.Headers.TryAddWithoutValidation("Account-Id", _accountIdHash);

            using var graphRes = await _http.SendAsync(graphReq);
            using var graphDoc = JsonDocument.Parse(await graphRes.Content.ReadAsStringAsync());

            var dataEl = graphDoc.RootElement.GetProperty("data");
            var connectionEl = dataEl.GetProperty("connection");

            JsonElement currentEl;
            if (!connectionEl.TryGetProperty("glucoseMeasurement", out currentEl) &&
                !connectionEl.TryGetProperty("glucoseItem", out currentEl) &&
                !first.TryGetProperty("glucoseMeasurement", out currentEl))
            {
                throw new InvalidOperationException("Senzor zatím neposílá aktivní měření (zahřívání senzoru).");
            }

            int valueMgDl = currentEl.GetProperty("ValueInMgPerDl").GetInt32();
            int trendArrow = currentEl.TryGetProperty("TrendArrow", out var ta) ? ta.GetInt32() : 3;
            DateTimeOffset tsUtc = ParseLluTimestamp(currentEl);

            string serial = string.Empty;
            int sensorDay = 1;
            if (connectionEl.TryGetProperty("sensor", out var sensorEl))
            {
                if (sensorEl.TryGetProperty("sn", out var snEl))
                    serial = snEl.GetString() ?? string.Empty;
                if (sensorEl.TryGetProperty("a", out var actEl) && actEl.ValueKind == JsonValueKind.Number)
                {
                    long actEpoch = actEl.GetInt64();
                    long diffDays = (DateTimeOffset.UtcNow.ToUnixTimeSeconds() - actEpoch) / 86400;
                    sensorDay = (int)Math.Clamp(diffDays + 1, 1, 14);
                }
            }

            var history = new List<(DateTimeOffset, int)>();
            if (dataEl.TryGetProperty("graphData", out var graphArr) && graphArr.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in graphArr.EnumerateArray())
                {
                    if (item.TryGetProperty("ValueInMgPerDl", out var valEl))
                    {
                        history.Add((ParseLluTimestamp(item), valEl.GetInt32()));
                    }
                }
            }

            if (history.Count == 0 || Math.Abs((tsUtc - history[^1].Item1).TotalSeconds) > 60)
            {
                history.Add((tsUtc, valueMgDl));
            }

            int delta = history.Count >= 2 ? valueMgDl - history[^2].Item2 : 0;

            return new GlucoseReading
            {
                ValueMgDl = valueMgDl,
                TrendArrow = trendArrow,
                TimestampUtc = tsUtc,
                DeltaMgDl = delta,
                PatientName = patientName,
                SensorSerial = serial,
                SensorDay = sensorDay,
                History = history
            };
        }

        public void Dispose() => _http.Dispose();
    }
}
`;

  const trayRendererCs = `using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Runtime.InteropServices;
using LibreTaskbar.Models;

namespace LibreTaskbar.Services
{
    public static class TrayIconRenderer
    {
        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool DestroyIcon(IntPtr hIcon);

        public static Icon RenderGlucoseIcon(string text, Color accentColor, TrayIconStyle style, bool alarmFlashInvert = false)
        {
            const int size = 32;
            using var bitmap = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bitmap))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
                g.Clear(Color.Transparent);

                if (alarmFlashInvert)
                {
                    using var alertBg = new SolidBrush(accentColor);
                    g.FillRectangle(alertBg, 0, 0, size, size);
                }
                else if (style == TrayIconStyle.SolidCard)
                {
                    using var bgBrush = new SolidBrush(Color.FromArgb(245, 24, 28, 36));
                    using var borderPen = new Pen(accentColor, 2.5f);
                    g.FillRectangle(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawRectangle(borderPen, 1, 1, size - 3, size - 3);
                }
                else if (style == TrayIconStyle.RingBadge)
                {
                    using var bgBrush = new SolidBrush(Color.FromArgb(230, 15, 23, 42));
                    using var ringPen = new Pen(accentColor, 3f);
                    g.FillEllipse(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawEllipse(ringPen, 2, 2, size - 4, size - 4);
                }

                float fontSize = text.Length >= 4 ? 11.5f : 14f;
                using var font = new Font("Segoe UI", fontSize, FontStyle.Bold, GraphicsUnit.Pixel);
                Color textColor = alarmFlashInvert
                    ? Color.FromArgb(15, 23, 42)
                    : (style == TrayIconStyle.TransparentNumber ? accentColor : Color.White);
                using var textBrush = new SolidBrush(textColor);
                using var format = new StringFormat
                {
                    Alignment = StringAlignment.Center,
                    LineAlignment = StringAlignment.Center
                };
                g.DrawString(text, font, textBrush, new RectangleF(0, 0, size, size), format);
            }

            IntPtr hIcon = bitmap.GetHicon();
            Icon managed = (Icon)Icon.FromHandle(hIcon).Clone();
            DestroyIcon(hIcon);
            return managed;
        }
    }
}
`;

  const win32HelperCs = `using System;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using Microsoft.Win32;

namespace LibreTaskbar.Services
{
    public static class Win32TaskbarHelper
    {
        private const int GWL_EXSTYLE = -20;
        private const int WS_EX_TOOLWINDOW = 0x00000080;
        private const int WS_EX_NOACTIVATE = 0x08000000;

        private static readonly IntPtr HWND_TOPMOST = new(-1);
        private const uint SWP_NOSIZE = 0x0001;
        private const uint SWP_NOMOVE = 0x0002;
        private const uint SWP_NOACTIVATE = 0x0010;
        private const uint GW_HWNDPREV = 3;

        private const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
        private const uint EVENT_SYSTEM_MENUEND = 0x0005;
        private const uint EVENT_SYSTEM_CAPTUREEND = 0x0009;
        private const uint WINEVENT_OUTOFCONTEXT = 0x0000;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        private enum QUERY_USER_NOTIFICATION_STATE
        {
            QUNS_NOT_PRESENT = 1,
            QUNS_BUSY = 2,
            QUNS_RUNNING_D3D_FULL_SCREEN = 3,
            QUNS_PRESENTATION_MODE = 4,
            QUNS_ACCEPTS_NOTIFICATIONS = 5
        }

        private delegate void WinEventDelegate(IntPtr hWinEventHook, uint eventType, IntPtr hwnd, int idObject, int idChild, uint dwEventThread, uint dwmsEventTime);
        private static WinEventDelegate? _winEventProc;
        private static IntPtr _hookFg = IntPtr.Zero;
        private static IntPtr _hookMenu = IntPtr.Zero;
        private static IntPtr _hookCapture = IntPtr.Zero;
        private static WeakReference<Window>? _trackedWidget;

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindow(string lpClassName, string? lpWindowName);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        private static extern IntPtr GetWindow(IntPtr hWnd, uint uCmd);

        [DllImport("user32.dll")]
        private static extern IntPtr SetWinEventHook(uint eventMin, uint eventMax, IntPtr hmodWinEventProc, WinEventDelegate lpfnWinEventProc, uint idProcess, uint idThread, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern bool UnhookWinEvent(IntPtr hWinEventHook);

        [DllImport("shell32.dll")]
        private static extern int SHQueryUserNotificationState(out QUERY_USER_NOTIFICATION_STATE pquns);

        public static void ConfigureTaskbarOverlayStyles(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            int exStyle = GetWindowLong(handle, GWL_EXSTYLE);
            SetWindowLong(handle, GWL_EXSTYLE, exStyle | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE);
        }

        public static void InstallForegroundZOrderHook(Window widget)
        {
            _trackedWidget = new WeakReference<Window>(widget);
            if (_winEventProc != null) return;

            _winEventProc = (_, _, _, _, _, _, _) =>
            {
                if (_trackedWidget != null && _trackedWidget.TryGetTarget(out var target) && target.IsVisible)
                {
                    EnsureWidgetAboveTaskbar(target);
                }
            };

            _hookFg = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_OUTOFCONTEXT);
            _hookMenu = SetWinEventHook(EVENT_SYSTEM_MENUEND, EVENT_SYSTEM_MENUEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_OUTOFCONTEXT);
            _hookCapture = SetWinEventHook(EVENT_SYSTEM_CAPTUREEND, EVENT_SYSTEM_CAPTUREEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_OUTOFCONTEXT);
        }

        public static void UninstallHooks()
        {
            if (_hookFg != IntPtr.Zero) { UnhookWinEvent(_hookFg); _hookFg = IntPtr.Zero; }
            if (_hookMenu != IntPtr.Zero) { UnhookWinEvent(_hookMenu); _hookMenu = IntPtr.Zero; }
            if (_hookCapture != IntPtr.Zero) { UnhookWinEvent(_hookCapture); _hookCapture = IntPtr.Zero; }
            _winEventProc = null;
        }

        private static bool IsTaskbarAboveWidget(IntPtr widgetHwnd, IntPtr taskbarHwnd)
        {
            IntPtr cur = widgetHwnd;
            int guard = 0;
            while (cur != IntPtr.Zero && guard++ < 64)
            {
                cur = GetWindow(cur, GW_HWNDPREV);
                if (cur == taskbarHwnd)
                    return true;
            }
            return false;
        }

        public static void EnsureWidgetAboveTaskbar(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            IntPtr taskbarHwnd = FindWindow("Shell_TrayWnd", null);
            if (taskbarHwnd == IntPtr.Zero || IsTaskbarAboveWidget(handle, taskbarHwnd))
            {
                SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
            }
        }

        public static void ForceTopMostAboveTaskbar(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
        }

        public static bool IsFullscreenAppActive()
        {
            if (SHQueryUserNotificationState(out var state) == 0)
            {
                return state == QUERY_USER_NOTIFICATION_STATE.QUNS_RUNNING_D3D_FULL_SCREEN
                    || state == QUERY_USER_NOTIFICATION_STATE.QUNS_PRESENTATION_MODE;
            }
            return false;
        }

        public static bool IsWindowsTaskbarDark()
        {
            try
            {
                using var key = Registry.CurrentUser.OpenSubKey(@"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize");
                object? val = key?.GetValue("SystemUsesLightTheme");
                if (val is int intVal) return intVal == 0;
            }
            catch { }
            return true;
        }

        public static void AnchorToTaskbarLeft(Window window, int leftOffsetPx)
        {
            IntPtr taskbarHwnd = FindWindow("Shell_TrayWnd", null);
            if (taskbarHwnd == IntPtr.Zero || !GetWindowRect(taskbarHwnd, out RECT rect))
                return;

            var source = PresentationSource.FromVisual(window);
            double scaleX = source?.CompositionTarget?.TransformToDevice.M11 ?? 1.0;
            double scaleY = source?.CompositionTarget?.TransformToDevice.M22 ?? 1.0;

            double taskbarLeftDip = rect.Left / scaleX;
            double taskbarTopDip = rect.Top / scaleY;
            double taskbarHeightDip = (rect.Bottom - rect.Top) / scaleY;

            double targetLeft = taskbarLeftDip + leftOffsetPx;
            double targetTop = taskbarTopDip + Math.Max(2, (taskbarHeightDip - window.Height) / 2.0);

            if (Math.Abs(window.Left - targetLeft) >= 1.0)
                window.Left = targetLeft;
            if (Math.Abs(window.Top - targetTop) >= 1.0)
                window.Top = targetTop;

            EnsureWidgetAboveTaskbar(window);
        }

        public static void SetAutoStart(bool enable)
        {
            const string runKeyPath = @"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
            using var key = Registry.CurrentUser.OpenSubKey(runKeyPath, true);
            if (key == null) return;
            if (enable)
            {
                string? exePath = Environment.ProcessPath;
                if (!string.IsNullOrEmpty(exePath))
                    key.SetValue("LibreTaskbar", $"\\"{exePath}\\"");
            }
            else
            {
                key.DeleteValue("LibreTaskbar", false);
            }
        }
    }
}
`;

  const widgetXaml = `<Window x:Class="LibreTaskbar.Views.TaskbarWidgetWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Width="196" Height="38"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        Topmost="True"
        ShowInTaskbar="False"
        ShowActivated="False"
        Focusable="False"
        ResizeMode="NoResize"
        MouseLeftButtonUp="OnWidgetClick">
    <Window.ContextMenu>
        <ContextMenu>
            <MenuItem Header="Otevřít LibreBar 11" Click="OnMenuOpenData"/>
            <MenuItem x:Name="MenuAckAlarm" Header="Odložit alarm" Click="OnMenuAckAlarm"/>
            <MenuItem Header="Nastavení" Click="OnMenuOpenSettings"/>
            <Separator/>
            <MenuItem Header="Obnovit ihned" Click="OnMenuRefresh"/>
            <MenuItem Header="Ukončit" Click="OnMenuExit"/>
        </ContextMenu>
    </Window.ContextMenu>
    <Border x:Name="PillBorder"
            CornerRadius="8"
            BorderThickness="1.2"
            Padding="10,4"
            Cursor="Hand"
            Background="#E81C2128"
            BorderBrush="#33FFFFFF">
        <Grid>
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto"/>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="Auto"/>
                <ColumnDefinition Width="Auto"/>
            </Grid.ColumnDefinitions>
            <Ellipse x:Name="StatusDot" Width="8" Height="8" Fill="#10B981" VerticalAlignment="Center" Margin="0,0,7,0"/>
            <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                <TextBlock x:Name="ValueText" Text="--.-" FontSize="15" FontWeight="Bold" Foreground="#F8FAFC" VerticalAlignment="Center"/>
                <TextBlock x:Name="UnitText" Text="mmol/l" FontSize="10" Foreground="#94A3B8" Margin="4,3,0,0" VerticalAlignment="Center"/>
            </StackPanel>
            <TextBlock x:Name="TrendText" Grid.Column="2" Text="→" FontSize="15" FontWeight="Bold" Foreground="#10B981" VerticalAlignment="Center" Margin="5,0,0,0"/>
            <TextBlock x:Name="AgeText" Grid.Column="3" Text="· 0m" FontSize="10" Foreground="#94A3B8" VerticalAlignment="Center" Margin="6,1,0,0"/>
        </Grid>
    </Border>
</Window>
`;

  const widgetCs = `using System;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using LibreTaskbar.Services;

namespace LibreTaskbar.Views
{
    public partial class TaskbarWidgetWindow : Window
    {
        public event Action? Clicked;
        public event Action? OpenSettingsRequested;
        public event Action? AcknowledgeAlarmRequested;
        public event Action? RefreshRequested;
        public event Action? ExitRequested;

        public TaskbarWidgetWindow()
        {
            InitializeComponent();
            Loaded += (_, _) =>
            {
                Win32TaskbarHelper.ConfigureTaskbarOverlayStyles(this);
                Win32TaskbarHelper.InstallForegroundZOrderHook(this);
                Win32TaskbarHelper.ForceTopMostAboveTaskbar(this);
            };
            Deactivated += (_, _) => Win32TaskbarHelper.EnsureWidgetAboveTaskbar(this);
        }

        public void UpdateDisplay(
            string valueStr,
            string unitStr,
            string trendArrow,
            string compactAge,
            Color statusColor,
            bool showUnit,
            bool showAge,
            bool darkTheme,
            bool alarmFlashInvert,
            bool hasUnackAlarm)
        {
            ValueText.Text = valueStr;
            UnitText.Text = unitStr;
            UnitText.Visibility = showUnit ? Visibility.Visible : Visibility.Collapsed;
            TrendText.Text = trendArrow;
            AgeText.Text = $"· {compactAge}";
            AgeText.Visibility = showAge ? Visibility.Visible : Visibility.Collapsed;
            MenuAckAlarm.IsEnabled = hasUnackAlarm;

            double targetWidth = 108 + (showUnit ? 42 : 0) + (showAge ? 36 : 0);
            if (Math.Abs(Width - targetWidth) >= 1.0)
                Width = targetWidth;

            if (alarmFlashInvert)
            {
                PillBorder.Background = new SolidColorBrush(statusColor);
                PillBorder.BorderBrush = new SolidColorBrush(Colors.White);
                StatusDot.Fill = new SolidColorBrush(Color.FromRgb(15, 23, 42));
                ValueText.Foreground = new SolidColorBrush(Color.FromRgb(15, 23, 42));
                UnitText.Foreground = new SolidColorBrush(Color.FromRgb(30, 41, 59));
                TrendText.Foreground = new SolidColorBrush(Color.FromRgb(15, 23, 42));
                AgeText.Foreground = new SolidColorBrush(Color.FromRgb(30, 41, 59));
                return;
            }

            StatusDot.Fill = new SolidColorBrush(statusColor);
            TrendText.Foreground = new SolidColorBrush(statusColor);

            if (darkTheme)
            {
                PillBorder.Background = new SolidColorBrush(Color.FromArgb(236, 28, 33, 40));
                PillBorder.BorderBrush = hasUnackAlarm
                    ? new SolidColorBrush(statusColor)
                    : new SolidColorBrush(Color.FromArgb(52, 255, 255, 255));
                ValueText.Foreground = new SolidColorBrush(Color.FromRgb(248, 250, 252));
                UnitText.Foreground = new SolidColorBrush(Color.FromRgb(148, 163, 184));
                AgeText.Foreground = new SolidColorBrush(Color.FromRgb(148, 163, 184));
            }
            else
            {
                PillBorder.Background = new SolidColorBrush(Color.FromArgb(245, 255, 255, 255));
                PillBorder.BorderBrush = hasUnackAlarm
                    ? new SolidColorBrush(statusColor)
                    : new SolidColorBrush(Color.FromArgb(45, 15, 23, 42));
                ValueText.Foreground = new SolidColorBrush(Color.FromRgb(15, 23, 42));
                UnitText.Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139));
                AgeText.Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139));
            }
        }

        private void OnWidgetClick(object sender, MouseButtonEventArgs e) => Clicked?.Invoke();
        private void OnMenuOpenData(object sender, RoutedEventArgs e) => Clicked?.Invoke();
        private void OnMenuOpenSettings(object sender, RoutedEventArgs e) => OpenSettingsRequested?.Invoke();
        private void OnMenuAckAlarm(object sender, RoutedEventArgs e) => AcknowledgeAlarmRequested?.Invoke();
        private void OnMenuRefresh(object sender, RoutedEventArgs e) => RefreshRequested?.Invoke();
        private void OnMenuExit(object sender, RoutedEventArgs e) => ExitRequested?.Invoke();
    }
}
`;

  const alarmMenuXaml = `<Window x:Class="LibreTaskbar.Views.AlarmMenuWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Width="292" SizeToContent="Height"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        Topmost="True"
        ShowInTaskbar="False">
    <Window.Resources>
        <Style x:Key="MenuBtn" TargetType="Button">
            <Setter Property="Background" Value="#252B36"/>
            <Setter Property="Foreground" Value="#F1F5F9"/>
            <Setter Property="BorderBrush" Value="#363E4D"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="12,8"/>
            <Setter Property="HorizontalContentAlignment" Value="Left"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                CornerRadius="7"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#303846"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.86"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <Border Background="#181C24" BorderBrush="#33FFFFFF" BorderThickness="1" CornerRadius="10" Margin="14" Padding="12">
        <Border.Effect>
            <DropShadowEffect BlurRadius="12" ShadowDepth="2" Opacity="0.28" Color="Black"/>
        </Border.Effect>
        <StackPanel>
            <TextBlock x:Name="HeaderText" Text="Alarm glykémie" FontSize="12.5" FontWeight="SemiBold" Foreground="#F59E0B" Margin="2,0,2,8"/>

            <Button Click="OnAckUntilNormalClick" Style="{StaticResource MenuBtn}" Margin="0,0,0,6">
                <StackPanel>
                    <TextBlock Text="Odložit alarm" FontSize="12.5" FontWeight="SemiBold"/>
                    <TextBlock Text="Do návratu do cílového rozmezí" FontSize="10.5" Foreground="#94A3B8" Margin="0,1,0,0"/>
                </StackPanel>
            </Button>

            <Button Click="OnSnoozeMinutesClick" Style="{StaticResource MenuBtn}" Margin="0,0,0,6">
                <StackPanel>
                    <TextBlock x:Name="SnoozeMinutesTitle" Text="Odložit alarm na 15 min" FontSize="12.5" FontWeight="SemiBold"/>
                    <TextBlock Text="Znovu upozorní, pokud hodnota zůstane mimo rozmezí" FontSize="10.5" Foreground="#94A3B8" Margin="0,1,0,0"/>
                </StackPanel>
            </Button>

            <Button Click="OnOpenDashboardClick" Style="{StaticResource MenuBtn}">
                <TextBlock Text="Otevřít LibreBar 11" FontSize="12.5" FontWeight="SemiBold"/>
            </Button>
        </StackPanel>
    </Border>
</Window>
`;

  const alarmMenuCs = `using System;
using System.Windows;
using System.Windows.Media;

namespace LibreTaskbar.Views
{
    public partial class AlarmMenuWindow : Window
    {
        public event Action? AckUntilNormalRequested;
        public event Action? SnoozeMinutesRequested;
        public event Action? OpenDashboardRequested;
        public event Action? ClosedOrHidden;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;

        public AlarmMenuWindow()
        {
            InitializeComponent();
            Deactivated += (_, _) =>
            {
                LastDeactivatedUtc = DateTime.UtcNow;
                Hide();
                ClosedOrHidden?.Invoke();
            };
        }

        public void Configure(string title, Color accentColor, int snoozeMinutes)
        {
            HeaderText.Text = title;
            HeaderText.Foreground = new SolidColorBrush(accentColor);
            SnoozeMinutesTitle.Text = $"Odložit alarm na {snoozeMinutes} min";
        }

        private void OnAckUntilNormalClick(object sender, RoutedEventArgs e)
        {
            Hide();
            AckUntilNormalRequested?.Invoke();
            ClosedOrHidden?.Invoke();
        }

        private void OnSnoozeMinutesClick(object sender, RoutedEventArgs e)
        {
            Hide();
            SnoozeMinutesRequested?.Invoke();
            ClosedOrHidden?.Invoke();
        }

        private void OnOpenDashboardClick(object sender, RoutedEventArgs e)
        {
            Hide();
            OpenDashboardRequested?.Invoke();
        }
    }
}
`;

  const flyoutXaml = `<Window x:Class="LibreTaskbar.Views.FlyoutWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="LibreBar 11"
        Width="604" Height="592"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        ResizeMode="NoResize"
        Topmost="True"
        ShowInTaskbar="False"
        Foreground="#F8FAFC">
    <Window.Resources>
        <!-- Sleek Windows 11 Thin ScrollBar -->
        <Style TargetType="ScrollBar">
            <Setter Property="Width" Value="6"/>
            <Setter Property="MinWidth" Value="6"/>
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ScrollBar">
                        <Grid Background="Transparent" Margin="0,4,2,4">
                            <Track x:Name="PART_Track" IsDirectionReversed="True">
                                <Track.DecreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageUpCommand" Opacity="0" Focusable="False"/>
                                </Track.DecreaseRepeatButton>
                                <Track.Thumb>
                                    <Thumb>
                                        <Thumb.Template>
                                            <ControlTemplate TargetType="Thumb">
                                                <Border x:Name="ThumbBd" Background="#3B4454" CornerRadius="3"/>
                                                <ControlTemplate.Triggers>
                                                    <Trigger Property="IsMouseOver" Value="True">
                                                        <Setter TargetName="ThumbBd" Property="Background" Value="#55627A"/>
                                                    </Trigger>
                                                </ControlTemplate.Triggers>
                                            </ControlTemplate>
                                        </Thumb.Template>
                                    </Thumb>
                                </Track.Thumb>
                                <Track.IncreaseRepeatButton>
                                    <RepeatButton Command="ScrollBar.PageDownCommand" Opacity="0" Focusable="False"/>
                                </Track.IncreaseRepeatButton>
                            </Track>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11Button" TargetType="Button">
            <Setter Property="Background" Value="#2A313D"/>
            <Setter Property="Foreground" Value="#F1F5F9"/>
            <Setter Property="BorderBrush" Value="#3C4556"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Padding" Value="14,7"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="FontWeight" Value="SemiBold"/>
            <Setter Property="Cursor" Value="Hand"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                CornerRadius="6"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#363F4E"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.86"/>
                            </Trigger>
                            <Trigger Property="IsEnabled" Value="False">
                                <Setter TargetName="Bd" Property="Opacity" Value="0.5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <!-- Muted calm Steel-Teal CTA button for Windows 11 -->
        <Style x:Key="Win11PrimaryButton" TargetType="Button" BasedOn="{StaticResource Win11Button}">
            <Setter Property="Background" Value="#2D5F8B"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="BorderBrush" Value="#4782B5"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="1"
                                CornerRadius="6"
                                Padding="{TemplateBinding Padding}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#3770A3"/>
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#244E73"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11TextBox" TargetType="TextBox">
            <Setter Property="Background" Value="#141820"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="CaretBrush" Value="#60A5FA"/>
            <Setter Property="BorderBrush" Value="#333C4D"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="Padding" Value="9,0"/>
            <Setter Property="FontSize" Value="12.5"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="TextBox">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                Height="{TemplateBinding Height}"
                                CornerRadius="6">
                            <ScrollViewer x:Name="PART_ContentHost" Margin="{TemplateBinding Padding}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsKeyboardFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11PasswordBox" TargetType="PasswordBox">
            <Setter Property="Background" Value="#141820"/>
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="CaretBrush" Value="#60A5FA"/>
            <Setter Property="BorderBrush" Value="#333C4D"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="Padding" Value="9,0"/>
            <Setter Property="FontSize" Value="12.5"/>
            <Setter Property="VerticalContentAlignment" Value="Center"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="PasswordBox">
                        <Border x:Name="Bd"
                                Background="{TemplateBinding Background}"
                                BorderBrush="{TemplateBinding BorderBrush}"
                                BorderThickness="{TemplateBinding BorderThickness}"
                                Height="{TemplateBinding Height}"
                                CornerRadius="6">
                            <ScrollViewer x:Name="PART_ContentHost" Margin="{TemplateBinding Padding}" VerticalAlignment="Center"/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsKeyboardFocused" Value="True">
                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4782B5"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11ComboBoxItem" TargetType="ComboBoxItem">
            <Setter Property="Foreground" Value="#F1F5F9"/>
            <Setter Property="Background" Value="Transparent"/>
            <Setter Property="Padding" Value="10,7"/>
            <Setter Property="FontSize" Value="12"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ComboBoxItem">
                        <Border x:Name="Bd" Background="{TemplateBinding Background}" CornerRadius="5" Margin="3,1" Padding="{TemplateBinding Padding}">
                            <ContentPresenter/>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsHighlighted" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#2D3544"/>
                            </Trigger>
                            <Trigger Property="IsSelected" Value="True">
                                <Setter TargetName="Bd" Property="Background" Value="#2D5F8B"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11ComboBox" TargetType="ComboBox">
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="Background" Value="#141820"/>
            <Setter Property="BorderBrush" Value="#333C4D"/>
            <Setter Property="BorderThickness" Value="1"/>
            <Setter Property="Height" Value="34"/>
            <Setter Property="FontSize" Value="12.5"/>
            <Setter Property="ItemContainerStyle" Value="{StaticResource Win11ComboBoxItem}"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="ComboBox">
                        <Grid Height="{TemplateBinding Height}">
                            <ToggleButton IsChecked="{Binding IsDropDownOpen, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                                          Focusable="False"
                                          ClickMode="Press">
                                <ToggleButton.Template>
                                    <ControlTemplate TargetType="ToggleButton">
                                        <Border x:Name="Bd" Background="#141820" BorderBrush="#333C4D" BorderThickness="1" CornerRadius="6" Height="34" Padding="9,0">
                                            <Grid>
                                                <Grid.ColumnDefinitions>
                                                    <ColumnDefinition Width="*"/>
                                                    <ColumnDefinition Width="18"/>
                                                </Grid.ColumnDefinitions>
                                                <TextBlock Grid.Column="1" Text="▾" Foreground="#94A3B8" HorizontalAlignment="Right" VerticalAlignment="Center"/>
                                            </Grid>
                                        </Border>
                                        <ControlTemplate.Triggers>
                                            <Trigger Property="IsMouseOver" Value="True">
                                                <Setter TargetName="Bd" Property="BorderBrush" Value="#4B566B"/>
                                            </Trigger>
                                        </ControlTemplate.Triggers>
                                    </ControlTemplate>
                                </ToggleButton.Template>
                            </ToggleButton>
                            <ContentPresenter IsHitTestVisible="False"
                                              Content="{TemplateBinding SelectionBoxItem}"
                                              ContentTemplate="{TemplateBinding SelectionBoxItemTemplate}"
                                              Margin="10,0,26,0"
                                              VerticalAlignment="Center"
                                              HorizontalAlignment="Left"/>
                            <Popup x:Name="PART_Popup"
                                   Placement="Bottom"
                                   IsOpen="{TemplateBinding IsDropDownOpen}"
                                   AllowsTransparency="True"
                                   Focusable="False"
                                   PopupAnimation="Slide">
                                <Border MinWidth="{TemplateBinding ActualWidth}"
                                        MaxHeight="220"
                                        Margin="0,3,0,0"
                                        Background="#1E232D"
                                        BorderBrush="#333C4D"
                                        BorderThickness="1"
                                        CornerRadius="8"
                                        Padding="2,4">
                                    <ScrollViewer SnapsToDevicePixels="True">
                                        <ItemsPresenter/>
                                    </ScrollViewer>
                                </Border>
                            </Popup>
                        </Grid>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>

        <Style x:Key="Win11Expander" TargetType="Expander">
            <Setter Property="Foreground" Value="#F8FAFC"/>
            <Setter Property="Template">
                <Setter.Value>
                    <ControlTemplate TargetType="Expander">
                        <Border Background="#1E232D" BorderBrush="#2D3442" BorderThickness="1" CornerRadius="8">
                            <StackPanel>
                                <ToggleButton Content="{TemplateBinding Header}"
                                              ContentTemplate="{TemplateBinding HeaderTemplate}"
                                              IsChecked="{Binding IsExpanded, Mode=TwoWay, RelativeSource={RelativeSource TemplatedParent}}"
                                              Cursor="Hand"
                                              Focusable="False">
                                    <ToggleButton.Template>
                                        <ControlTemplate TargetType="ToggleButton">
                                            <Border Background="Transparent" Padding="12,10">
                                                <Grid>
                                                    <Grid.ColumnDefinitions>
                                                        <ColumnDefinition Width="*"/>
                                                        <ColumnDefinition Width="Auto"/>
                                                    </Grid.ColumnDefinitions>
                                                    <ContentPresenter ContentSource="Content" VerticalAlignment="Center"/>
                                                    <TextBlock x:Name="Arrow" Grid.Column="1" Text="▸" FontSize="12" Foreground="#94A3B8" VerticalAlignment="Center"/>
                                                </Grid>
                                            </Border>
                                            <ControlTemplate.Triggers>
                                                <Trigger Property="IsChecked" Value="True">
                                                    <Setter TargetName="Arrow" Property="Text" Value="▾"/>
                                                </Trigger>
                                            </ControlTemplate.Triggers>
                                        </ControlTemplate>
                                    </ToggleButton.Template>
                                </ToggleButton>
                                <ContentPresenter x:Name="ExpandSite" Visibility="Collapsed" Margin="12,0,12,12"/>
                            </StackPanel>
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsExpanded" Value="True">
                                <Setter TargetName="ExpandSite" Property="Visibility" Value="Visible"/>
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Setter.Value>
            </Setter>
        </Style>
    </Window.Resources>

    <!-- Margin 16 ensures BlurRadius 14 + ShadowDepth 2 is never clipped -->
    <Border Background="#181C24" BorderBrush="#30FFFFFF" BorderThickness="1" CornerRadius="12" Margin="16">
        <Border.Effect>
            <DropShadowEffect BlurRadius="14" ShadowDepth="2" Opacity="0.28" Color="Black"/>
        </Border.Effect>
        <Grid>
            <Grid.RowDefinitions>
                <RowDefinition Height="50"/>
                <RowDefinition Height="*"/>
            </Grid.RowDefinitions>

            <!-- Windows 11 Fluent Header + Tabs -->
            <Border Grid.Row="0" Background="#1E232D" BorderBrush="#2A313D" BorderThickness="0,0,0,1" CornerRadius="12,12,0,0" MouseLeftButtonDown="OnHeaderDrag">
                <Grid Margin="16,0,12,0">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="Auto"/>
                        <ColumnDefinition Width="*"/>
                        <ColumnDefinition Width="Auto"/>
                    </Grid.ColumnDefinitions>

                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                        <TextBlock Text="LibreBar 11" FontSize="14" FontWeight="Bold" Foreground="#F8FAFC" VerticalAlignment="Center"/>
                        <TextBlock x:Name="HeaderSourceText" Text="· Libre 2+" FontSize="12" Foreground="#94A3B8" Margin="8,1,0,0" VerticalAlignment="Center"/>
                    </StackPanel>

                    <Border Grid.Column="1" HorizontalAlignment="Center" VerticalAlignment="Center" Background="#12161D" CornerRadius="8" Padding="3" BorderBrush="#2A313D" BorderThickness="1">
                        <StackPanel Orientation="Horizontal">
                            <Button x:Name="TabDataBtn" Content="Data" Click="OnTabDataClick" Style="{StaticResource Win11Button}" Padding="16,5" BorderThickness="0"/>
                            <Button x:Name="TabSettingsBtn" Content="Nastavení" Click="OnTabSettingsClick" Style="{StaticResource Win11Button}" Padding="16,5" BorderThickness="0" Margin="3,0,0,0"/>
                        </StackPanel>
                    </Border>

                    <Button Grid.Column="2" Content="✕" Click="OnHideClick" Style="{StaticResource Win11Button}" Padding="10,5" Background="Transparent" BorderThickness="0"/>
                </Grid>
            </Border>

            <!-- TAB 1: DATA -->
            <Grid x:Name="DataPanel" Grid.Row="1" Margin="18,14,18,16">
                <Grid.RowDefinitions>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="Auto"/>
                    <RowDefinition Height="*"/>
                    <RowDefinition Height="Auto"/>
                </Grid.RowDefinitions>

                <Border x:Name="AlarmBanner" Grid.Row="0" Visibility="Collapsed" CornerRadius="8" BorderThickness="1" Padding="12,9" Margin="0,0,0,12">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <StackPanel VerticalAlignment="Center">
                            <TextBlock x:Name="AlarmBannerTitle" FontSize="12.5" FontWeight="Bold"/>
                            <TextBlock x:Name="AlarmBannerSub" FontSize="11" Foreground="#CBD5E1" Margin="0,2,0,0"/>
                        </StackPanel>
                        <Button x:Name="AckAlarmBtn" Grid.Column="1" Content="Odložit alarm" Click="OnAcknowledgeAlarmClick" Style="{StaticResource Win11PrimaryButton}" Padding="12,6" VerticalAlignment="Center"/>
                    </Grid>
                </Border>

                <!-- 4-Column KPI Strip -->
                <Border Grid.Row="1" Background="#1E232D" BorderBrush="#2D3442" BorderThickness="1" CornerRadius="10" Padding="14,12" Margin="0,0,0,12">
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="1.2*"/>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="*"/>
                        </Grid.ColumnDefinitions>

                        <StackPanel Grid.Column="0" Margin="0,0,10,0">
                            <TextBlock Text="Aktuální glykémie" FontSize="11" Foreground="#94A3B8"/>
                            <StackPanel Orientation="Horizontal" Margin="0,3,0,0">
                                <TextBlock x:Name="KpiValueText" Text="--.-" FontSize="26" FontWeight="Bold" Foreground="#10B981"/>
                                <TextBlock x:Name="KpiUnitText" Text="mmol/l" FontSize="11" Foreground="#94A3B8" VerticalAlignment="Bottom" Margin="4,0,0,5"/>
                                <TextBlock x:Name="KpiTrendArrowText" Text="→" FontSize="20" FontWeight="Bold" Foreground="#10B981" VerticalAlignment="Center" Margin="6,0,0,0"/>
                            </StackPanel>
                            <TextBlock x:Name="KpiStatusText" Text="Čekám na data" FontSize="11" FontWeight="SemiBold" Foreground="#10B981" Margin="0,2,0,0"/>
                        </StackPanel>

                        <Border Grid.Column="1" BorderBrush="#2D3442" BorderThickness="1,0,0,0" Padding="12,0,10,0">
                            <StackPanel>
                                <TextBlock Text="Trend a změna" FontSize="11" Foreground="#94A3B8"/>
                                <TextBlock x:Name="KpiTrendLabelText" Text="Stabilní" FontSize="14" FontWeight="SemiBold" Foreground="#F8FAFC" Margin="0,6,0,0"/>
                                <TextBlock x:Name="KpiDeltaText" Text="Delta: --" FontSize="11" Foreground="#94A3B8" Margin="0,6,0,0"/>
                            </StackPanel>
                        </Border>

                        <Border Grid.Column="2" BorderBrush="#2D3442" BorderThickness="1,0,0,0" Padding="12,0,10,0">
                            <StackPanel>
                                <TextBlock Text="Čas v rozmezí (12 h)" FontSize="11" Foreground="#94A3B8"/>
                                <TextBlock x:Name="KpiTirText" Text="-- %" FontSize="20" FontWeight="Bold" Foreground="#F8FAFC" Margin="0,4,0,0"/>
                                <TextBlock x:Name="KpiTirSubText" Text="Pod: -- % · Nad: -- %" FontSize="10.5" Foreground="#94A3B8" Margin="0,3,0,0"/>
                            </StackPanel>
                        </Border>

                        <Border Grid.Column="3" BorderBrush="#2D3442" BorderThickness="1,0,0,0" Padding="12,0,0,0">
                            <StackPanel>
                                <TextBlock Text="Stáří hodnoty" FontSize="11" Foreground="#94A3B8"/>
                                <TextBlock x:Name="KpiAgeText" Text="--" FontSize="16" FontWeight="Bold" Foreground="#60A5FA" Margin="0,5,0,0"/>
                                <TextBlock x:Name="KpiSensorText" Text="Senzor --" FontSize="10.5" Foreground="#94A3B8" Margin="0,4,0,0" TextTrimming="CharacterEllipsis"/>
                            </StackPanel>
                        </Border>
                    </Grid>
                </Border>

                <!-- 12h Glucose Chart -->
                <Border Grid.Row="2" Background="#141820" BorderBrush="#2D3442" BorderThickness="1" CornerRadius="10" Padding="12,10">
                    <Grid>
                        <Grid.RowDefinitions>
                            <RowDefinition Height="Auto"/>
                            <RowDefinition Height="*"/>
                        </Grid.RowDefinitions>
                        <TextBlock x:Name="ChartHeaderText" Text="12hodinový trend glykémie" FontSize="11.5" Foreground="#94A3B8" Margin="0,0,0,6"/>
                        <Canvas x:Name="TrendCanvas" Grid.Row="1" Width="506" Height="218" ClipToBounds="True"/>
                    </Grid>
                </Border>

                <Grid Grid.Row="3" Margin="0,12,0,0">
                    <Grid.ColumnDefinitions>
                        <ColumnDefinition Width="*"/>
                        <ColumnDefinition Width="Auto"/>
                    </Grid.ColumnDefinitions>
                    <TextBlock x:Name="DataStatusFooter" Text="Připraveno" FontSize="11.5" Foreground="#94A3B8" VerticalAlignment="Center" TextTrimming="CharacterEllipsis"/>
                    <Button Grid.Column="1" Content="Obnovit data" Click="OnRefreshClick" Style="{StaticResource Win11Button}"/>
                </Grid>
            </Grid>

            <!-- TAB 2: NASTAVENÍ -->
            <ScrollViewer x:Name="SettingsPanel" Grid.Row="1" Visibility="Collapsed" VerticalScrollBarVisibility="Auto" Padding="18,14,14,16">
                <StackPanel>
                    <!-- Collapsible Connection Section (collapsed when already connected) -->
                    <Expander x:Name="ConnectionExpander" Style="{StaticResource Win11Expander}" IsExpanded="True" Margin="0,0,0,12">
                        <Expander.Header>
                            <StackPanel Orientation="Horizontal">
                                <TextBlock Text="Připojení LibreLinkUp (účet sledujícího)" FontSize="13" FontWeight="SemiBold" Foreground="#F8FAFC"/>
                                <TextBlock x:Name="ConnectionStatusBadge" Text="· Nepřipojeno" FontSize="12" Foreground="#94A3B8" Margin="8,1,0,0"/>
                            </StackPanel>
                        </Expander.Header>

                        <StackPanel>
                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock Text="E-mail LibreLinkUp" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <TextBox x:Name="EmailBox" Style="{StaticResource Win11TextBox}"/>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock Text="Heslo" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <PasswordBox x:Name="PasswordBox" Style="{StaticResource Win11PasswordBox}"/>
                                </StackPanel>
                            </Grid>

                            <StackPanel>
                                <TextBlock Text="Region" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                <ComboBox x:Name="RegionCombo" Style="{StaticResource Win11ComboBox}">
                                    <ComboBoxItem Content="auto"/>
                                    <ComboBoxItem Content="eu"/>
                                    <ComboBoxItem Content="eu2"/>
                                    <ComboBoxItem Content="de"/>
                                    <ComboBoxItem Content="us"/>
                                </ComboBox>
                            </StackPanel>
                        </StackPanel>
                    </Expander>

                    <!-- Units & Polling -->
                    <Grid Margin="0,0,0,12">
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="10"/>
                            <ColumnDefinition Width="*"/>
                        </Grid.ColumnDefinitions>
                        <StackPanel Grid.Column="0">
                            <TextBlock Text="Jednotky" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                            <ComboBox x:Name="UnitCombo" Style="{StaticResource Win11ComboBox}" SelectionChanged="OnUnitSelectionChanged">
                                <ComboBoxItem Content="mmol/l"/>
                                <ComboBoxItem Content="mg/dl"/>
                            </ComboBox>
                        </StackPanel>
                        <StackPanel Grid.Column="2">
                            <TextBlock Text="Interval obnovy (s)" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                            <TextBox x:Name="PollBox" Style="{StaticResource Win11TextBox}"/>
                        </StackPanel>
                    </Grid>

                    <!-- Alarms & Snooze -->
                    <Border BorderBrush="#2A313D" BorderThickness="0,1,0,0" Padding="0,12,0,0" Margin="0,0,0,12">
                        <StackPanel>
                            <TextBlock Text="Alarmy a blikání na liště" FontSize="13" FontWeight="SemiBold" Foreground="#F8FAFC" Margin="0,0,0,8"/>
                            <Grid Margin="0,0,0,8">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="0.8*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock x:Name="LowAlarmLabel" Text="Alarm nízké glykémie (mmol/l)" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <TextBox x:Name="LowAlarmBox" Style="{StaticResource Win11TextBox}"/>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock x:Name="HighAlarmLabel" Text="Alarm vysoké glykémie (mmol/l)" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <TextBox x:Name="HighAlarmBox" Style="{StaticResource Win11TextBox}"/>
                                </StackPanel>
                                <StackPanel Grid.Column="4">
                                    <TextBlock Text="Odložení alarmu (min)" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <TextBox x:Name="SnoozeMinutesBox" Style="{StaticResource Win11TextBox}"/>
                                </StackPanel>
                            </Grid>
                            <CheckBox x:Name="BlinkAlarmCheck" Content="Blikat při překročení prahu alarmu" Foreground="#E2E8F0" Margin="0,2,0,4"/>
                        </StackPanel>
                    </Border>

                    <!-- Appearance & Windows 11 Taskbar -->
                    <Border BorderBrush="#2A313D" BorderThickness="0,1,0,0" Padding="0,12,0,0" Margin="0,0,0,14">
                        <StackPanel>
                            <TextBlock Text="Vzhled a umístění na liště Windows 11" FontSize="13" FontWeight="SemiBold" Foreground="#F8FAFC" Margin="0,0,0,8"/>
                            <Grid Margin="0,0,0,10">
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="1.4*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="*"/>
                                    <ColumnDefinition Width="10"/>
                                    <ColumnDefinition Width="0.7*"/>
                                </Grid.ColumnDefinitions>
                                <StackPanel Grid.Column="0">
                                    <TextBlock Text="Umístění" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <ComboBox x:Name="PlacementCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Vlevo na liště + Tray"/>
                                        <ComboBoxItem Content="Pouze vlevo na liště"/>
                                        <ComboBoxItem Content="Pouze ikona u hodin"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="2">
                                    <TextBlock Text="Motiv lišty" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <ComboBox x:Name="ThemeCombo" Style="{StaticResource Win11ComboBox}">
                                        <ComboBoxItem Content="Automaticky"/>
                                        <ComboBoxItem Content="Tmavý"/>
                                        <ComboBoxItem Content="Světlý"/>
                                    </ComboBox>
                                </StackPanel>
                                <StackPanel Grid.Column="4">
                                    <TextBlock Text="Posun zleva (px)" FontSize="11" Foreground="#94A3B8" Margin="0,0,0,4"/>
                                    <TextBox x:Name="OffsetBox" Style="{StaticResource Win11TextBox}"/>
                                </StackPanel>
                            </Grid>
                            <CheckBox x:Name="ShowNameHeaderCheck" Content="Zobrazovat jméno v horním panelu" Foreground="#E2E8F0" Margin="0,2,0,4"/>
                            <CheckBox x:Name="ShowUnitCheck" Content="Zobrazovat jednotku (mmol/l / mg/dl) přímo na liště" Foreground="#E2E8F0" Margin="0,2,0,4"/>
                            <CheckBox x:Name="ShowAgeCheck" Content="Zobrazovat stáří hodnoty (např. · 1m) na liště" Foreground="#E2E8F0" Margin="0,2,0,4"/>
                            <CheckBox x:Name="AutoStartCheck" Content="Spouštět automaticky po startu Windows 11" Foreground="#E2E8F0" Margin="0,2,0,0"/>
                        </StackPanel>
                    </Border>

                    <!-- Save Feedback + Actions -->
                    <TextBlock x:Name="SettingsSaveNotice" Text="" FontSize="11.5" Foreground="#34D399" Margin="0,0,0,6" Visibility="Collapsed"/>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="*"/>
                            <ColumnDefinition Width="10"/>
                            <ColumnDefinition Width="Auto"/>
                        </Grid.ColumnDefinitions>
                        <Button x:Name="SaveButton" Content="Uložit a připojit" Click="OnSaveClick" Style="{StaticResource Win11PrimaryButton}" Padding="16,9"/>
                        <Button Grid.Column="2" Content="Ukončit aplikaci" Click="OnExitClick" Style="{StaticResource Win11Button}" Padding="16,9"/>
                    </Grid>
                </StackPanel>
            </ScrollViewer>
        </Grid>
    </Border>
</Window>
`;

  const flyoutCs = `using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using LibreTaskbar.Models;
using LibreTaskbar.Services;

namespace LibreTaskbar.Views
{
    public partial class FlyoutWindow : Window
    {
        private readonly AppConfig _config;
        private bool _isInitializing = true;
        private bool _isAccountConnected;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;

        public event Action<bool>? ConfigSaved;
        public event Action? RefreshRequested;
        public event Action? AcknowledgeAlarmRequested;
        public event Action? ExitRequested;
        public event Action? ClosedOrHidden;

        public FlyoutWindow(AppConfig config)
        {
            InitializeComponent();
            _config = config;
            LoadFromConfig();
            _isInitializing = false;
            ShowDataTab();

            Deactivated += (_, _) =>
            {
                LastDeactivatedUtc = DateTime.UtcNow;
                Hide();
                ClosedOrHidden?.Invoke();
            };
        }

        protected override void OnClosing(CancelEventArgs e)
        {
            e.Cancel = true;
            Hide();
            ClosedOrHidden?.Invoke();
        }

        public void SetConnectionState(bool connected, string? statusText = null)
        {
            _isAccountConnected = connected;
            if (connected)
            {
                SaveButton.Content = "Uložit";
                ConnectionStatusBadge.Text = "· Připojeno";
                ConnectionStatusBadge.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
            }
            else
            {
                SaveButton.Content = "Uložit a připojit";
                ConnectionStatusBadge.Text = string.IsNullOrWhiteSpace(statusText) ? "· Nepřipojeno" : $"· {statusText}";
                ConnectionStatusBadge.Foreground = new SolidColorBrush(Color.FromRgb(248, 113, 113));
                ConnectionExpander.IsExpanded = true;
            }
        }

        public void ShowDataTab()
        {
            DataPanel.Visibility = Visibility.Visible;
            SettingsPanel.Visibility = Visibility.Collapsed;
            SettingsSaveNotice.Visibility = Visibility.Collapsed;
            TabDataBtn.Background = new SolidColorBrush(Color.FromRgb(42, 49, 61));
            TabSettingsBtn.Background = new SolidColorBrush(Colors.Transparent);
        }

        public void ShowSettingsTab()
        {
            DataPanel.Visibility = Visibility.Collapsed;
            SettingsPanel.Visibility = Visibility.Visible;
            TabSettingsBtn.Background = new SolidColorBrush(Color.FromRgb(42, 49, 61));
            TabDataBtn.Background = new SolidColorBrush(Colors.Transparent);
            ConnectionExpander.IsExpanded = !_isAccountConnected;
        }

        private void LoadFromConfig()
        {
            EmailBox.Text = _config.Email;
            PasswordBox.Password = _config.GetPassword();
            RegionCombo.SelectedIndex = _config.Region.ToLowerInvariant() switch
            {
                "eu" => 1,
                "eu2" => 2,
                "de" => 3,
                "us" => 4,
                _ => 0
            };
            UnitCombo.SelectedIndex = _config.Unit == GlucoseUnit.MmolL ? 0 : 1;
            PollBox.Text = _config.PollIntervalSeconds.ToString(CultureInfo.InvariantCulture);
            SnoozeMinutesBox.Text = _config.SnoozeMinutes.ToString(CultureInfo.InvariantCulture);
            PlacementCombo.SelectedIndex = _config.Placement switch
            {
                PlacementMode.Both => 0,
                PlacementMode.TaskbarLeftOnly => 1,
                _ => 2
            };
            ThemeCombo.SelectedIndex = _config.Theme switch
            {
                TaskbarThemeMode.Auto => 0,
                TaskbarThemeMode.Dark => 1,
                _ => 2
            };
            OffsetBox.Text = _config.LeftOffsetPx.ToString(CultureInfo.InvariantCulture);
            BlinkAlarmCheck.IsChecked = _config.BlinkOnAlarm;
            ShowNameHeaderCheck.IsChecked = _config.ShowPatientNameInHeader;
            ShowUnitCheck.IsChecked = _config.ShowUnitInTaskbar;
            ShowAgeCheck.IsChecked = _config.ShowAgeInTaskbar;
            AutoStartCheck.IsChecked = _config.StartWithWindows;
            RefreshThresholdInputs(_config.Unit == GlucoseUnit.MmolL);
        }

        private void RefreshThresholdInputs(bool useMmol)
        {
            if (useMmol)
            {
                LowAlarmLabel.Text = "Alarm nízké glykémie (mmol/l)";
                HighAlarmLabel.Text = "Alarm vysoké glykémie (mmol/l)";
                LowAlarmBox.Text = (_config.LowThresholdMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture);
                HighAlarmBox.Text = (_config.HighThresholdMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture);
            }
            else
            {
                LowAlarmLabel.Text = "Alarm nízké glykémie (mg/dl)";
                HighAlarmLabel.Text = "Alarm vysoké glykémie (mg/dl)";
                LowAlarmBox.Text = _config.LowThresholdMgDl.ToString(CultureInfo.InvariantCulture);
                HighAlarmBox.Text = _config.HighThresholdMgDl.ToString(CultureInfo.InvariantCulture);
            }
        }

        private void OnUnitSelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (_isInitializing) return;
            RefreshThresholdInputs(UnitCombo.SelectedIndex == 0);
        }

        public void RenderReading(
            GlucoseReading? reading,
            string statusNote,
            bool hasActiveAlarm,
            bool isAlarmAcknowledged,
            DateTimeOffset? snoozeUntilUtc)
        {
            DataStatusFooter.Text = statusNote;
            HeaderSourceText.Visibility = _config.ShowPatientNameInHeader ? Visibility.Visible : Visibility.Collapsed;

            if (reading == null)
            {
                AlarmBanner.Visibility = Visibility.Collapsed;
                return;
            }

            HeaderSourceText.Text = $"· {reading.PatientName}";
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string unitStr = useMmol ? "mmol/l" : "mg/dl";
            string valStr = reading.FormatValue(useMmol);

            bool isLow = reading.ValueMgDl < _config.LowThresholdMgDl;
            bool isHigh = reading.ValueMgDl > _config.HighThresholdMgDl;
            Color accent = isLow
                ? Color.FromRgb(244, 63, 94)
                : isHigh
                    ? Color.FromRgb(245, 158, 11)
                    : Color.FromRgb(16, 185, 129);
            var brush = new SolidColorBrush(accent);

            KpiValueText.Text = valStr;
            KpiValueText.Foreground = brush;
            KpiUnitText.Text = unitStr;
            KpiTrendArrowText.Text = reading.TrendSymbol;
            KpiTrendArrowText.Foreground = brush;
            KpiStatusText.Text = isLow ? "▼ Pod cílovým rozmezím" : isHigh ? "▲ Nad cílovým rozmezím" : "● V cílovém rozmezí";
            KpiStatusText.Foreground = brush;

            KpiTrendLabelText.Text = reading.TrendLabel;
            KpiDeltaText.Text = $"Delta: {reading.FormatDelta(useMmol)}";

            int total = reading.History.Count;
            if (total > 0)
            {
                int lowCnt = 0, highCnt = 0, okCnt = 0;
                foreach (var pt in reading.History)
                {
                    if (pt.MgDl < _config.LowThresholdMgDl) lowCnt++;
                    else if (pt.MgDl > _config.HighThresholdMgDl) highCnt++;
                    else okCnt++;
                }
                int okPct = (int)Math.Round(okCnt * 100.0 / total);
                int lowPct = (int)Math.Round(lowCnt * 100.0 / total);
                int highPct = (int)Math.Round(highCnt * 100.0 / total);
                KpiTirText.Text = $"{okPct} %";
                KpiTirSubText.Text = $"Pod: {lowPct} % · Nad: {highPct} %";
            }

            UpdateAgeOnly(reading);
            KpiSensorText.Text = string.IsNullOrEmpty(reading.SensorSerial)
                ? $"Den {reading.SensorDay} / 14"
                : $"Den {reading.SensorDay}/14 · {reading.SensorSerial}";

            if (hasActiveAlarm)
            {
                AlarmBanner.Visibility = Visibility.Visible;
                AlarmBanner.BorderBrush = brush;
                AlarmBanner.Background = new SolidColorBrush(Color.FromArgb(36, accent.R, accent.G, accent.B));
                AlarmBannerTitle.Foreground = brush;
                AlarmBannerTitle.Text = isLow
                    ? $"▼ Alarm nízké glykémie ({valStr} {unitStr})"
                    : $"▲ Alarm vysoké glykémie ({valStr} {unitStr})";

                if (isAlarmAcknowledged)
                {
                    AlarmBannerSub.Text = "Alarm je odložený do návratu glykémie do normy.";
                    AckAlarmBtn.Visibility = Visibility.Collapsed;
                }
                else if (snoozeUntilUtc.HasValue && snoozeUntilUtc.Value > DateTimeOffset.UtcNow)
                {
                    int remMin = Math.Max(1, (int)Math.Ceiling((snoozeUntilUtc.Value - DateTimeOffset.UtcNow).TotalMinutes));
                    AlarmBannerSub.Text = $"Alarm odložen — znovu upozorní za cca {remMin} min.";
                    AckAlarmBtn.Visibility = Visibility.Visible;
                }
                else
                {
                    AlarmBannerSub.Text = "Blikání je aktivní. Můžete jej odložit nebo kliknout na widget.";
                    AckAlarmBtn.Visibility = Visibility.Visible;
                }
            }
            else
            {
                AlarmBanner.Visibility = Visibility.Collapsed;
            }

            string lowLabel = useMmol
                ? (_config.LowThresholdMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)
                : _config.LowThresholdMgDl.ToString(CultureInfo.InvariantCulture);
            string highLabel = useMmol
                ? (_config.HighThresholdMgDl / 18.0182).ToString("0.0", CultureInfo.InvariantCulture)
                : _config.HighThresholdMgDl.ToString(CultureInfo.InvariantCulture);
            ChartHeaderText.Text = $"12hodinový trend · Cílové pásmo {lowLabel}–{highLabel} {unitStr}";

            DrawChart(reading.History, useMmol);
        }

        public void UpdateAgeOnly(GlucoseReading? reading)
        {
            if (reading == null) return;
            var age = reading.FormatAge();
            KpiAgeText.Text = age.Long;
        }

        private void DrawChart(List<(DateTimeOffset TimeUtc, int MgDl)> history, bool useMmol)
        {
            TrendCanvas.Children.Clear();
            if (history.Count < 2) return;

            double w = TrendCanvas.Width;
            double h = TrendCanvas.Height;
            const double padLeft = 36;
            const double padRight = 10;
            const double padTop = 10;
            const double padBottom = 22;
            double plotW = w - padLeft - padRight;
            double plotH = h - padTop - padBottom;

            const double minVal = 40;
            const double maxVal = 290;

            double YForMg(double mg)
            {
                double clamped = Math.Clamp(mg, minVal, maxVal);
                return padTop + plotH - ((clamped - minVal) / (maxVal - minVal) * plotH);
            }

            double lowY = YForMg(_config.LowThresholdMgDl);
            double highY = YForMg(_config.HighThresholdMgDl);

            var band = new Rectangle
            {
                Width = plotW,
                Height = Math.Max(2, lowY - highY),
                Fill = new SolidColorBrush(Color.FromArgb(26, 16, 185, 129))
            };
            Canvas.SetLeft(band, padLeft);
            Canvas.SetTop(band, highY);
            TrendCanvas.Children.Add(band);

            int[] ticks = { 54, 70, 108, 144, 180, 250 };
            foreach (int mg in ticks)
            {
                double y = YForMg(mg);
                var gridLine = new Line
                {
                    X1 = padLeft, Y1 = y, X2 = w - padRight, Y2 = y,
                    Stroke = new SolidColorBrush(Color.FromArgb(40, 148, 163, 184)),
                    StrokeThickness = 1
                };
                TrendCanvas.Children.Add(gridLine);

                var lbl = new TextBlock
                {
                    Text = useMmol ? (mg / 18.0182).ToString("0.0", CultureInfo.InvariantCulture) : mg.ToString(),
                    FontSize = 9.5,
                    Foreground = new SolidColorBrush(Color.FromRgb(148, 163, 184))
                };
                Canvas.SetLeft(lbl, 2);
                Canvas.SetTop(lbl, y - 7);
                TrendCanvas.Children.Add(lbl);
            }

            var highLine = new Line
            {
                X1 = padLeft, Y1 = highY, X2 = w - padRight, Y2 = highY,
                Stroke = new SolidColorBrush(Color.FromArgb(160, 245, 158, 11)),
                StrokeThickness = 1,
                StrokeDashArray = new DoubleCollection { 4, 4 }
            };
            TrendCanvas.Children.Add(highLine);

            var lowLine = new Line
            {
                X1 = padLeft, Y1 = lowY, X2 = w - padRight, Y2 = lowY,
                Stroke = new SolidColorBrush(Color.FromArgb(160, 244, 63, 94)),
                StrokeThickness = 1,
                StrokeDashArray = new DoubleCollection { 4, 4 }
            };
            TrendCanvas.Children.Add(lowLine);

            var poly = new Polyline
            {
                Stroke = new SolidColorBrush(Color.FromRgb(96, 165, 250)),
                StrokeThickness = 2
            };

            for (int i = 0; i < history.Count; i++)
            {
                double x = padLeft + (double)i / (history.Count - 1) * plotW;
                double y = YForMg(history[i].MgDl);
                poly.Points.Add(new Point(x, y));
            }
            TrendCanvas.Children.Add(poly);

            for (int i = 0; i < history.Count; i++)
            {
                double x = padLeft + (double)i / (history.Count - 1) * plotW;
                int mg = history[i].MgDl;
                double y = YForMg(mg);
                Color dotColor = mg < _config.LowThresholdMgDl
                    ? Color.FromRgb(244, 63, 94)
                    : mg > _config.HighThresholdMgDl
                        ? Color.FromRgb(245, 158, 11)
                        : Color.FromRgb(16, 185, 129);
                bool isLast = i == history.Count - 1;
                double r = isLast ? 4.0 : 2.2;
                var dot = new Ellipse
                {
                    Width = r * 2,
                    Height = r * 2,
                    Fill = new SolidColorBrush(dotColor)
                };
                Canvas.SetLeft(dot, x - r);
                Canvas.SetTop(dot, y - r);
                TrendCanvas.Children.Add(dot);
            }

            int step = Math.Max(1, (history.Count - 1) / 4);
            for (int i = 0; i < history.Count; i += step)
            {
                double x = padLeft + (double)i / (history.Count - 1) * plotW;
                var timeLbl = new TextBlock
                {
                    Text = history[i].TimeUtc.ToLocalTime().ToString("HH:mm"),
                    FontSize = 9.5,
                    Foreground = new SolidColorBrush(Color.FromRgb(148, 163, 184))
                };
                Canvas.SetLeft(timeLbl, Math.Max(padLeft, Math.Min(w - 36, x - 14)));
                Canvas.SetTop(timeLbl, h - 16);
                TrendCanvas.Children.Add(timeLbl);
            }
        }

        private void OnSaveClick(object sender, RoutedEventArgs e)
        {
            string prevEmail = _config.Email;
            string prevRegion = _config.Region;
            string prevPass = _config.GetPassword();

            _config.Email = EmailBox.Text.Trim();
            if (!string.IsNullOrEmpty(PasswordBox.Password))
                _config.SetPassword(PasswordBox.Password);

            if (RegionCombo.SelectedItem is ComboBoxItem regItem)
                _config.Region = regItem.Content?.ToString() ?? "auto";

            bool credentialsChanged =
                !string.Equals(prevEmail, _config.Email, StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(prevRegion, _config.Region, StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(prevPass, _config.GetPassword(), StringComparison.Ordinal);

            bool useMmol = UnitCombo.SelectedIndex == 0;
            _config.Unit = useMmol ? GlucoseUnit.MmolL : GlucoseUnit.MgDl;

            if (double.TryParse(LowAlarmBox.Text.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out double lowVal))
            {
                int lowMg = useMmol ? (int)Math.Round(lowVal * 18.0182) : (int)Math.Round(lowVal);
                _config.LowThresholdMgDl = Math.Clamp(lowMg, 45, 130);
            }
            if (double.TryParse(HighAlarmBox.Text.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out double highVal))
            {
                int highMg = useMmol ? (int)Math.Round(highVal * 18.0182) : (int)Math.Round(highVal);
                _config.HighThresholdMgDl = Math.Clamp(highMg, 120, 350);
            }
            if (int.TryParse(PollBox.Text, out int pollSec))
                _config.PollIntervalSeconds = Math.Clamp(pollSec, 30, 600);
            if (int.TryParse(SnoozeMinutesBox.Text, out int snoozeMin))
                _config.SnoozeMinutes = Math.Clamp(snoozeMin, 1, 240);

            _config.Placement = PlacementCombo.SelectedIndex switch
            {
                0 => PlacementMode.Both,
                1 => PlacementMode.TaskbarLeftOnly,
                _ => PlacementMode.TrayOnly
            };
            _config.Theme = ThemeCombo.SelectedIndex switch
            {
                0 => TaskbarThemeMode.Auto,
                1 => TaskbarThemeMode.Dark,
                _ => TaskbarThemeMode.Light
            };
            if (int.TryParse(OffsetBox.Text, out int offset))
                _config.LeftOffsetPx = Math.Clamp(offset, 0, 1200);

            _config.BlinkOnAlarm = BlinkAlarmCheck.IsChecked == true;
            _config.ShowPatientNameInHeader = ShowNameHeaderCheck.IsChecked == true;
            _config.ShowUnitInTaskbar = ShowUnitCheck.IsChecked == true;
            _config.ShowAgeInTaskbar = ShowAgeCheck.IsChecked == true;
            _config.StartWithWindows = AutoStartCheck.IsChecked == true;

            Win32TaskbarHelper.SetAutoStart(_config.StartWithWindows);
            _config.Save();

            SettingsSaveNotice.Text = "✓ Nastavení uloženo";
            SettingsSaveNotice.Visibility = Visibility.Visible;
            ConfigSaved?.Invoke(credentialsChanged || !_isAccountConnected);
        }

        private void OnHeaderDrag(object sender, MouseButtonEventArgs e)
        {
            if (e.LeftButton == MouseButtonState.Pressed)
                DragMove();
        }

        private void OnTabDataClick(object sender, RoutedEventArgs e) => ShowDataTab();
        private void OnTabSettingsClick(object sender, RoutedEventArgs e) => ShowSettingsTab();

        private void OnHideClick(object sender, RoutedEventArgs e)
        {
            Hide();
            ClosedOrHidden?.Invoke();
        }

        private void OnRefreshClick(object sender, RoutedEventArgs e) => RefreshRequested?.Invoke();
        private void OnAcknowledgeAlarmClick(object sender, RoutedEventArgs e) => AcknowledgeAlarmRequested?.Invoke();
        private void OnExitClick(object sender, RoutedEventArgs e) => ExitRequested?.Invoke();
    }
}
`;

  const appXaml = `<Application x:Class="LibreTaskbar.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             ShutdownMode="OnExplicitShutdown">
</Application>
`;

  const appCs = `using System;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Threading;
using LibreTaskbar.Models;
using LibreTaskbar.Services;
using LibreTaskbar.Views;
using Forms = System.Windows.Forms;
using Drawing = System.Drawing;
using Media = System.Windows.Media;

namespace LibreTaskbar
{
    public partial class App : Application
    {
        private enum AlarmKind { None, Low, CriticalLow, High }

        private AppConfig _config = null!;
        private LibreLinkUpClient _client = null!;
        private TaskbarWidgetWindow _widget = null!;
        private FlyoutWindow _flyout = null!;
        private AlarmMenuWindow _alarmMenu = null!;
        private Forms.NotifyIcon _trayIcon = null!;
        private DispatcherTimer _pollTimer = null!;
        private DispatcherTimer _anchorTimer = null!;
        private DispatcherTimer _ageTimer = null!;
        private DispatcherTimer _blinkTimer = null!;

        private GlucoseReading? _latestReading;
        private string _lastStatusNote = "Čekám na data...";
        private bool _isAccountConnected;
        private AlarmKind _activeAlarmKind = AlarmKind.None;
        private AlarmKind _acknowledgedAlarmKind = AlarmKind.None;
        private DateTimeOffset? _snoozeUntilUtc;
        private bool _blinkPhase;

        private bool IsActivelyBlinking =>
            _activeAlarmKind != AlarmKind.None &&
            _acknowledgedAlarmKind != _activeAlarmKind &&
            (!_snoozeUntilUtc.HasValue || DateTimeOffset.UtcNow >= _snoozeUntilUtc.Value) &&
            _config.BlinkOnAlarm;

        protected override void OnStartup(StartupEventArgs e)
        {
            base.OnStartup(e);
            _config = AppConfig.Load();
            _client = new LibreLinkUpClient();

            _widget = new TaskbarWidgetWindow();
            _flyout = new FlyoutWindow(_config);
            _alarmMenu = new AlarmMenuWindow();

            _widget.Clicked += HandlePrimaryOverlayClick;
            _widget.OpenSettingsRequested += () => { _flyout.ShowSettingsTab(); ShowFlyout(); };
            _widget.AcknowledgeAlarmRequested += AcknowledgeUntilNormal;
            _widget.RefreshRequested += async () => await RefreshDataAsync();
            _widget.ExitRequested += ShutdownApp;

            _flyout.ConfigSaved += async (shouldReconnect) =>
            {
                if (shouldReconnect)
                    _client.ResetSession();
                RenderVisualState();
                await RefreshDataAsync();
            };
            _flyout.RefreshRequested += async () => await RefreshDataAsync();
            _flyout.AcknowledgeAlarmRequested += AcknowledgeUntilNormal;
            _flyout.ExitRequested += ShutdownApp;
            _flyout.ClosedOrHidden += () => Win32TaskbarHelper.EnsureWidgetAboveTaskbar(_widget);

            _alarmMenu.AckUntilNormalRequested += AcknowledgeUntilNormal;
            _alarmMenu.SnoozeMinutesRequested += SnoozeForConfiguredMinutes;
            _alarmMenu.OpenDashboardRequested += () => { _flyout.ShowDataTab(); ShowFlyout(); };
            _alarmMenu.ClosedOrHidden += () => Win32TaskbarHelper.EnsureWidgetAboveTaskbar(_widget);

            _trayIcon = new Forms.NotifyIcon
            {
                Visible = true,
                Text = "LibreBar 11 — Čekám na data",
                Icon = TrayIconRenderer.RenderGlucoseIcon("--", Drawing.Color.MediumSeaGreen, _config.TrayStyle)
            };
            _trayIcon.MouseClick += (_, args) =>
            {
                if (args.Button == Forms.MouseButtons.Left)
                    Dispatcher.Invoke(HandlePrimaryOverlayClick);
            };

            var menu = new Forms.ContextMenuStrip();
            menu.Items.Add("Otevřít LibreBar 11", null, (_, _) => Dispatcher.Invoke(() => { _flyout.ShowDataTab(); ShowFlyout(); }));
            menu.Items.Add("Odložit alarm", null, (_, _) => Dispatcher.Invoke(AcknowledgeUntilNormal));
            menu.Items.Add("Nastavení", null, (_, _) => Dispatcher.Invoke(() => { _flyout.ShowSettingsTab(); ShowFlyout(); }));
            menu.Items.Add(new Forms.ToolStripSeparator());
            menu.Items.Add("Obnovit ihned", null, async (_, _) => await RefreshDataAsync());
            menu.Items.Add("Ukončit", null, (_, _) => Dispatcher.Invoke(ShutdownApp));
            _trayIcon.ContextMenuStrip = menu;

            _anchorTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
            _anchorTimer.Tick += (_, _) => UpdateTaskbarPosition();
            _anchorTimer.Start();

            _ageTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            _ageTimer.Tick += (_, _) => OnOneSecondTick();
            _ageTimer.Start();

            _blinkTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(600) };
            _blinkTimer.Tick += (_, _) =>
            {
                _blinkPhase = !_blinkPhase;
                RenderTaskbarAndTrayOnly();
            };

            _pollTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(Math.Max(30, _config.PollIntervalSeconds)) };
            _pollTimer.Tick += async (_, _) => await RefreshDataAsync();
            _pollTimer.Start();

            UpdateTaskbarPosition();

            bool hasSavedCreds = !string.IsNullOrWhiteSpace(_config.Email) && !string.IsNullOrWhiteSpace(_config.GetPassword());
            if (!hasSavedCreds)
            {
                _isAccountConnected = false;
                _flyout.SetConnectionState(false);
                _flyout.ShowSettingsTab();
                ShowFlyout();
            }
            else
            {
                _ = RefreshDataAsync();
            }
        }

        private void UpdateTaskbarPosition()
        {
            bool showWidget = _config.Placement != PlacementMode.TrayOnly && !Win32TaskbarHelper.IsFullscreenAppActive();
            if (showWidget)
            {
                if (!_widget.IsVisible)
                    _widget.Show();
                Win32TaskbarHelper.AnchorToTaskbarLeft(_widget, _config.LeftOffsetPx);
            }
            else if (_widget.IsVisible)
            {
                _widget.Hide();
            }

            _trayIcon.Visible = _config.Placement != PlacementMode.TaskbarLeftOnly;
        }

        private AlarmKind EvaluateAlarm(int mgdl)
        {
            if (mgdl < 54) return AlarmKind.CriticalLow;
            if (mgdl < _config.LowThresholdMgDl) return AlarmKind.Low;
            if (mgdl > _config.HighThresholdMgDl) return AlarmKind.High;
            return AlarmKind.None;
        }

        private void AcknowledgeUntilNormal()
        {
            if (_activeAlarmKind == AlarmKind.None) return;
            _acknowledgedAlarmKind = _activeAlarmKind;
            _snoozeUntilUtc = null;
            _blinkPhase = false;
            _blinkTimer.Stop();
            RenderVisualState();
        }

        private void SnoozeForConfiguredMinutes()
        {
            if (_activeAlarmKind == AlarmKind.None) return;
            _acknowledgedAlarmKind = AlarmKind.None;
            _snoozeUntilUtc = DateTimeOffset.UtcNow.AddMinutes(Math.Max(1, _config.SnoozeMinutes));
            _blinkPhase = false;
            _blinkTimer.Stop();
            RenderVisualState();
        }

        private async Task RefreshDataAsync()
        {
            _pollTimer.Interval = TimeSpan.FromSeconds(Math.Max(30, _config.PollIntervalSeconds));
            string password = _config.GetPassword();
            if (string.IsNullOrWhiteSpace(_config.Email) || string.IsNullOrWhiteSpace(password))
            {
                _isAccountConnected = false;
                _flyout.SetConnectionState(false);
                _lastStatusNote = "Vyplňte prosím přihlašovací údaje LibreLinkUp v záložce Nastavení.";
                _flyout.RenderReading(null, _lastStatusNote, false, false, null);
                return;
            }

            try
            {
                _latestReading = await _client.FetchLatestAsync(_config.Email, password, _config.Region);
                _isAccountConnected = true;
                _flyout.SetConnectionState(true);

                AlarmKind newAlarm = EvaluateAlarm(_latestReading.ValueMgDl);
                if (newAlarm == AlarmKind.None)
                {
                    _acknowledgedAlarmKind = AlarmKind.None;
                    _snoozeUntilUtc = null;
                }
                _activeAlarmKind = newAlarm;

                _lastStatusNote = $"Aktualizováno {_latestReading.TimestampUtc.ToLocalTime():HH:mm:ss} · Senzor {_latestReading.SensorSerial}";
                RenderVisualState();
                UpdateTaskbarPosition();
            }
            catch (Exception ex)
            {
                _isAccountConnected = false;
                _flyout.SetConnectionState(false, "Chyba připojení");
                _lastStatusNote = $"Chyba: {ex.Message}";
                _flyout.RenderReading(_latestReading, _lastStatusNote, _activeAlarmKind != AlarmKind.None, _activeAlarmKind == _acknowledgedAlarmKind, _snoozeUntilUtc);
                _trayIcon.Text = "LibreBar 11 — Chyba připojení";
            }
        }

        private void OnOneSecondTick()
        {
            if (_snoozeUntilUtc.HasValue && DateTimeOffset.UtcNow >= _snoozeUntilUtc.Value)
            {
                _snoozeUntilUtc = null;
                RenderVisualState();
            }

            if (_latestReading == null) return;
            _flyout.UpdateAgeOnly(_latestReading);
            RenderTaskbarAndTrayOnly();
        }

        private void RenderVisualState()
        {
            bool hasAlarm = _activeAlarmKind != AlarmKind.None;
            bool isAck = hasAlarm && _activeAlarmKind == _acknowledgedAlarmKind;
            bool shouldBlink = IsActivelyBlinking;

            if (shouldBlink && !_blinkTimer.IsEnabled)
                _blinkTimer.Start();
            else if (!shouldBlink && _blinkTimer.IsEnabled)
            {
                _blinkTimer.Stop();
                _blinkPhase = false;
            }

            _flyout.RenderReading(_latestReading, _lastStatusNote, hasAlarm, isAck, _snoozeUntilUtc);
            RenderTaskbarAndTrayOnly();
        }

        private void RenderTaskbarAndTrayOnly()
        {
            if (_latestReading == null) return;

            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string valueStr = _latestReading.FormatValue(useMmol);
            string unitStr = useMmol ? "mmol/l" : "mg/dl";
            var age = _latestReading.FormatAge();

            bool isLow = _latestReading.ValueMgDl < _config.LowThresholdMgDl;
            bool isHigh = _latestReading.ValueMgDl > _config.HighThresholdMgDl;
            bool hasUnackAlarm = _activeAlarmKind != AlarmKind.None && _activeAlarmKind != _acknowledgedAlarmKind;
            bool flashInvert = IsActivelyBlinking && _blinkPhase;

            Media.Color wpfColor = isLow
                ? Media.Color.FromRgb(244, 63, 94)
                : isHigh
                    ? Media.Color.FromRgb(245, 158, 11)
                    : Media.Color.FromRgb(16, 185, 129);

            Drawing.Color trayColor = isLow
                ? Drawing.Color.FromArgb(244, 63, 94)
                : isHigh
                    ? Drawing.Color.FromArgb(245, 158, 11)
                    : Drawing.Color.FromArgb(16, 185, 129);

            bool darkTaskbar = _config.Theme switch
            {
                TaskbarThemeMode.Dark => true,
                TaskbarThemeMode.Light => false,
                _ => Win32TaskbarHelper.IsWindowsTaskbarDark()
            };

            _widget.UpdateDisplay(
                valueStr,
                unitStr,
                _latestReading.TrendSymbol,
                age.Compact,
                wpfColor,
                _config.ShowUnitInTaskbar,
                _config.ShowAgeInTaskbar,
                darkTaskbar,
                flashInvert,
                hasUnackAlarm);

            var oldIcon = _trayIcon.Icon;
            _trayIcon.Icon = TrayIconRenderer.RenderGlucoseIcon(valueStr, trayColor, _config.TrayStyle, flashInvert);
            oldIcon?.Dispose();

            string tooltip = $"{valueStr} {unitStr} {_latestReading.TrendSymbol} ({age.Long})";
            _trayIcon.Text = tooltip.Length > 63 ? tooltip[..63] : tooltip;
        }

        private void HandlePrimaryOverlayClick()
        {
            if ((DateTime.UtcNow - _flyout.LastDeactivatedUtc).TotalMilliseconds < 250)
                return;
            if ((DateTime.UtcNow - _alarmMenu.LastDeactivatedUtc).TotalMilliseconds < 250)
                return;

            if (IsActivelyBlinking)
            {
                ShowAlarmMenu();
                return;
            }

            if (_flyout.IsVisible)
            {
                _flyout.Hide();
                Win32TaskbarHelper.EnsureWidgetAboveTaskbar(_widget);
            }
            else
            {
                _flyout.ShowDataTab();
                ShowFlyout();
            }
        }

        private void ShowAlarmMenu()
        {
            if (_latestReading == null) return;
            bool useMmol = _config.Unit == GlucoseUnit.MmolL;
            string val = _latestReading.FormatValue(useMmol);
            string unit = useMmol ? "mmol/l" : "mg/dl";
            bool isLow = _latestReading.ValueMgDl < _config.LowThresholdMgDl;
            Media.Color color = isLow ? Media.Color.FromRgb(244, 63, 94) : Media.Color.FromRgb(245, 158, 11);
            string prefix = isLow ? "Alarm nízké glykémie" : "Alarm vysoké glykémie";

            _alarmMenu.Configure($"{prefix} · {val} {unit}", color, _config.SnoozeMinutes);
            var area = SystemParameters.WorkArea;
            double desiredLeft = _config.Placement == PlacementMode.TrayOnly
                ? area.Right - _alarmMenu.Width - 6
                : Math.Max(6, Math.Min(_widget.Left - 8, area.Right - _alarmMenu.Width - 6));
            _alarmMenu.Left = desiredLeft;
            _alarmMenu.Show();
            _alarmMenu.UpdateLayout();
            _alarmMenu.Top = Math.Max(6, area.Bottom - _alarmMenu.ActualHeight - 4);
            _alarmMenu.Activate();
        }

        private void ShowFlyout()
        {
            var area = SystemParameters.WorkArea;
            double desiredLeft = _config.Placement == PlacementMode.TrayOnly
                ? area.Right - _flyout.Width - 6
                : Math.Max(4, Math.Min(_widget.Left - 12, area.Right - _flyout.Width - 6));
            _flyout.Left = desiredLeft;
            _flyout.Top = Math.Max(6, area.Bottom - _flyout.Height - 4);
            _flyout.Show();
            _flyout.Activate();
        }

        private void ShutdownApp()
        {
            _pollTimer.Stop();
            _anchorTimer.Stop();
            _ageTimer.Stop();
            _blinkTimer.Stop();
            Win32TaskbarHelper.UninstallHooks();
            _trayIcon.Visible = false;
            _trayIcon.Dispose();
            _client.Dispose();
            Shutdown();
        }
    }
}
`;

  const buildBat = `@echo off
chcp 65001 >nul
echo ====================================================
echo   LibreBar 11 - Kompilace samostatneho .EXE souboru
echo ====================================================
where dotnet >nul 2>nul
if %errorlevel% neq 0 (
    echo [CHYBA] Nenalezen .NET 8 SDK.
    echo Nainstalujte jej v Terminalu Windows prikazem:
    echo   winget install Microsoft.DotNet.SDK.8
    echo nebo stahnete z https://dotnet.microsoft.com/download/dotnet/8.0
    pause
    exit /b 1
)

echo Kompiluji samostatny win-x64 EXE soubor...
dotnet publish LibreTaskbar.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o .\\dist-exe

if %errorlevel% neq 0 (
    echo [CHYBA] Kompilace selhala.
    pause
    exit /b 1
)

echo.
echo [HOTOVO] Soubor byl uspesne vytvoren zde:
echo   %cd%\\dist-exe\\LibreTaskbar.exe
echo.
pause
`;

  const readmeTxt = `LibreBar 11 — Návod k vytvoření funkčního .EXE na Windows 11
============================================================

1. PŘÍPRAVA ÚČTU LIBRELINKUP (POVINNÉ)
   - LibreLinkUp API používá účet sledujícího (Follower), ne přímý upload z LibreView.
   - V mobilní aplikaci FreeStyle LibreLink otevřete Menu -> Sdílení / Propojené aplikace -> LibreLinkUp.
   - Pozvěte svůj sekundární e-mail (nebo účet vytvořený v mobilní aplikaci LibreLinkUp).
   - Otevřete mobilní aplikaci LibreLinkUp, potvrďte pozvánku a přijměte podmínky použití.

2. KOMPILACE DO SAMOSTATNÉHO .EXE SOUBORU
   - Na Windows 11 otevřete Terminál (Win+X -> Terminál) a nainstalujte .NET 8 SDK:
       winget install Microsoft.DotNet.SDK.8
   - Rozbalte tento ZIP archiv do libovolné složky.
   - Dvakrát klikněte na soubor: build-exe.bat
   - Za cca 20–40 sekund vznikne ve složce "dist-exe" jediný spustitelný soubor:
       LibreTaskbar.exe

3. FUNKCE APLIKACE
   - Při prvním spuštění se otevře karta Nastavení s tlačítkem "Uložit a připojit".
   - Po úspěšném připojení se sekce připojení automaticky sbalí a okno se zavírá i kliknutím mimo něj.
   - Plovoucí widget vlevo na liště je chráněn WinEventHookem proti probliknutí při kliknutí na hlavní panel.
   - Při blikajícím alarmu klik na widget nabídne: Odložit alarm (do normy), Odložit na X min, nebo Otevřít LibreBar 11.
`;

  return [
    {
      path: 'LibreTaskbar.csproj',
      language: 'xml',
      description: 'Projektový soubor .NET 8 WPF + WinForms s konfigurací pro single-file .EXE',
      content: csproj,
    },
    {
      path: 'app.manifest',
      language: 'xml',
      description: 'Manifest s deklarací PerMonitorV2 DPI ostrosti pro Windows 11',
      content: manifest,
    },
    {
      path: 'App.xaml',
      language: 'xml',
      description: 'Vstupní XAML aplikace s režimem běhu na pozadí (OnExplicitShutdown)',
      content: appXaml,
    },
    {
      path: 'App.xaml.cs',
      language: 'csharp',
      description: 'Řízení stavu připojení, 1s odpočet odložení alarmu, menu při blikání a koordinace oken',
      content: appCs,
    },
    {
      path: 'Models/AppConfig.cs',
      language: 'csharp',
      description: 'Konfigurace aplikace včetně odložení alarmu, zobrazení jména a DPAPI šifrování hesla',
      content: appConfigCs,
    },
    {
      path: 'Services/LibreLinkUpClient.cs',
      language: 'csharp',
      description: 'Klient LibreLinkUp API v4.17.0 s UTC časem FactoryTimestamp, SHA-256 Account-Id a přesměrováním',
      content: lluClientCs,
    },
    {
      path: 'Services/TrayIconRenderer.cs',
      language: 'csharp',
      description: 'Generátor dynamické GDI+ ikony do oznamovací oblasti včetně režimu blikání při alarmu',
      content: trayRendererCs,
    },
    {
      path: 'Services/Win32TaskbarHelper.cs',
      language: 'csharp',
      description: 'Win32 SetWinEventHook + Z-order kontrola proti probliknutí při kliknutí na hlavní panel',
      content: win32HelperCs,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml',
      language: 'xml',
      description: 'Plovoucí widget pro levou část lišty se stářím hodnoty a kontextovým menu',
      content: widgetXaml,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml.cs',
      language: 'csharp',
      description: 'Aktualizace widgetu, blikání při alarmu a ochrana Z-orderu',
      content: widgetCs,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml',
      language: 'xml',
      description: 'Vyskakovací Windows 11 menu při kliku na blikající widget (Odložit / Odložit na X min / Otevřít)',
      content: alarmMenuXaml,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml.cs',
      language: 'csharp',
      description: 'Logika výběru akce u blikajícího alarmu s automatickým zavřením klikem mimo okno',
      content: alarmMenuCs,
    },
    {
      path: 'Views/FlyoutWindow.xaml',
      language: 'xml',
      description: 'Windows 11 Fluent okno s jemným posuvníkem, sbalitelným připojením, jednotnou výškou prvků a měkkým stínem',
      content: flyoutXaml,
    },
    {
      path: 'Views/FlyoutWindow.xaml.cs',
      language: 'csharp',
      description: 'Karty Data/Nastavení, zavírání klikem mimo okno, správa stavu připojení a 12h graf',
      content: flyoutCs,
    },
    {
      path: 'build-exe.bat',
      language: 'batch',
      description: 'Jednoklikací skript pro vytvoření samostatného LibreTaskbar.exe',
      content: buildBat,
    },
    {
      path: 'NASTAVENI_A_BUILD.txt',
      language: 'text',
      description: 'Kompletní postup nastavení LibreLinkUp a kompilace na Windows 11',
      content: readmeTxt,
    },
  ];
}

export async function downloadWindowsProjectZip(config: WindowsAppConfig): Promise<void> {
  const files = generateWindowsProjectFiles(config);
  const zip = new JSZip();
  const folder = zip.folder('LibreTaskbar-Win11');
  if (!folder) return;

  for (const file of files) {
    folder.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LibreTaskbar-Win11-Project.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
