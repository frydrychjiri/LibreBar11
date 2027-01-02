using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Pipes;
using System.Linq;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using Microsoft.Win32;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;
using LibreBar11.Core;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    /// <summary>
    /// Nativní Windows 11 toast notifikace přes vestavěné WinRT API bez NuGet balíčků, bez COM serveru a bez .lnk zástupce.
    /// Registrace používá výhradně HKCU a protokol librebar11: s kryptograficky náhodným jednorázovým tokenem.
    /// </summary>
    public sealed class ToastNotificationService : IDisposable
    {
        public const string AppUserModelId = "LibreBar11.App";
        private const string AumidRegistryPath = @"Software\Classes\AppUserModelId\LibreBar11.App";
        private const string ProtocolRegistryPath = @"Software\Classes\librebar11";
        private const string ToastGroupAlarm = "alarm";
        private const string ToastGroupPredictive = "pred";
        private const string ToastGroupUpdate = "update";
        private const string ToastGroupTest = "test";
        private const string ToastTagUpdate = "update-avail";
        private const string ToastTagTest = "wizard-test";

        private readonly object _tokenLock = new();
        private readonly Dictionary<string, ToastTokenEntry> _tokens = new(StringComparer.Ordinal);
        private readonly HashSet<string> _activeToastKeys = new(StringComparer.Ordinal);
        private readonly Action<string> _logError;
        private CancellationTokenSource? _pipeCts;
        private Task? _pipeServerTask;
        private bool _isRegistered;
        private bool _disposed;

        public bool HasActiveToasts
        {
            get
            {
                lock (_tokenLock)
                {
                    return _activeToastKeys.Count > 0;
                }
            }
        }

        public event Action<ToastProtocolCommand, ToastTokenEntry?>? ProtocolCommandReceived;

        public ToastNotificationService(Action<string>? logError = null)
        {
            _logError = logError ?? (_ => { });
        }

        private static string GetUserScopedPipeName()
        {
            string sid = WindowsIdentity.GetCurrent()?.User?.Value ?? Environment.UserName;
            byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes(sid));
            string hex = Convert.ToHexString(hash).Substring(0, 16);
            return $"LibreBar11_Ipc_{hex}";
        }

        public static bool TrySendToRunningInstance(string message)
        {
            if (string.IsNullOrEmpty(message) || message.Length > ToastProtocolSecurity.MaxUriLength)
                return false;
            try
            {
                using var client = new NamedPipeClientStream(".", GetUserScopedPipeName(), PipeDirection.Out, PipeOptions.CurrentUserOnly);
                client.Connect(1500);
                byte[] bytes = Encoding.UTF8.GetBytes(message.Trim() + "\n");
                client.Write(bytes, 0, bytes.Length);
                client.Flush();
                return true;
            }
            catch
            {
                return false;
            }
        }

        public void StartIpcServer()
        {
            if (_pipeCts != null || _disposed) return;
            _pipeCts = new CancellationTokenSource();
            var ct = _pipeCts.Token;
            string pipeName = GetUserScopedPipeName();

            _pipeServerTask = Task.Run(async () =>
            {
                while (!ct.IsCancellationRequested)
                {
                    try
                    {
                        using var server = new NamedPipeServerStream(
                            pipeName,
                            PipeDirection.In,
                            1,
                            PipeTransmissionMode.Byte,
                            PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);

                        await server.WaitForConnectionAsync(ct).ConfigureAwait(false);
                        using var ms = new MemoryStream();
                        byte[] buf = new byte[512];
                        int total = 0;
                        while (total < ToastProtocolSecurity.MaxUriLength + 8)
                        {
                            int read = await server.ReadAsync(buf, 0, Math.Min(buf.Length, (ToastProtocolSecurity.MaxUriLength + 8) - total), ct).ConfigureAwait(false);
                            if (read <= 0) break;
                            ms.Write(buf, 0, read);
                            total += read;
                            if (buf.AsSpan(0, read).IndexOf((byte)'\n') >= 0)
                                break;
                        }

                        if (total > 0 && total <= ToastProtocolSecurity.MaxUriLength + 8)
                        {
                            string line = Encoding.UTF8.GetString(ms.ToArray()).Trim();
                            if (!string.IsNullOrEmpty(line))
                                HandleIncomingIpcMessage(line);
                        }
                    }
                    catch (OperationCanceledException)
                    {
                        break;
                    }
                    catch (Exception ex)
                    {
                        _logError($"ToastNotificationService.IpcServer: {ex.Message}");
                        try { await Task.Delay(500, ct).ConfigureAwait(false); } catch { break; }
                    }
                }
            }, ct);
        }

        public void HandleIncomingIpcMessage(string rawMessage)
        {
            if (_disposed || string.IsNullOrWhiteSpace(rawMessage)) return;
            string trimmed = rawMessage.Trim();
            if (string.Equals(trimmed, "OPEN", StringComparison.OrdinalIgnoreCase))
            {
                ProtocolCommandReceived?.Invoke(new ToastProtocolCommand(ToastActionKind.Open, string.Empty), null);
                return;
            }

            var cmd = ToastProtocolSecurity.ParseUri(trimmed);
            if (cmd.Action == ToastActionKind.Invalid)
            {
                ProtocolCommandReceived?.Invoke(new ToastProtocolCommand(ToastActionKind.Open, string.Empty), null);
                return;
            }

            ToastTokenEntry? consumed = null;
            if (cmd.Action is ToastActionKind.SnoozeTimed or ToastActionKind.SnoozeUntilNextCross or ToastActionKind.SnoozePredictive)
            {
                if (!TryConsumeToken(cmd.Token, cmd.Action, out consumed))
                {
                    // Expired, invalid, or post-restart token: open main window without snoozing anything.
                    ProtocolCommandReceived?.Invoke(new ToastProtocolCommand(ToastActionKind.Open, string.Empty), null);
                    return;
                }
            }
            else if (cmd.Action == ToastActionKind.Open && !string.IsNullOrEmpty(cmd.Token))
            {
                // Resolve profile-scoped Open token without consuming it so repeated clicks work while alert stays active.
                if (!TryResolveOpenToken(cmd.Token, out consumed))
                    consumed = null;
            }

            ProtocolCommandReceived?.Invoke(cmd, consumed);
        }

        private static string GetToastIconFilePath() => Path.Combine(AppConfig.AppDataDirectory, "toast-icon.ico");

        private string? EnsureToastIconExtracted()
        {
            try
            {
                string iconPath = GetToastIconFilePath();
                Directory.CreateDirectory(AppConfig.AppDataDirectory);
                var uri = new Uri("pack://application:,,,/app.ico", UriKind.Absolute);
                var info = Application.GetResourceStream(uri);
                if (info?.Stream == null) return File.Exists(iconPath) ? iconPath : null;
                using (info.Stream)
                {
                    string tmp = iconPath + ".tmp";
                    using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None))
                    {
                        info.Stream.CopyTo(fs);
                        fs.Flush(true);
                    }
                    File.Move(tmp, iconPath, overwrite: true);
                }
                return iconPath;
            }
            catch
            {
                return null;
            }
        }

        public bool EnsureRegistered()
        {
            try
            {
                string? exePath = Environment.ProcessPath;
                if (string.IsNullOrWhiteSpace(exePath) || !File.Exists(exePath))
                    return false;

                string? iconPath = EnsureToastIconExtracted();
                using (var aumidKey = Registry.CurrentUser.CreateSubKey(AumidRegistryPath, writable: true))
                {
                    aumidKey.SetValue("DisplayName", "LibreBar11", RegistryValueKind.String);
                    aumidKey.SetValue("IconBackgroundColor", "FF181C24", RegistryValueKind.String);
                    aumidKey.SetValue("ShowInSettings", 1, RegistryValueKind.DWord);
                    if (!string.IsNullOrEmpty(iconPath))
                        aumidKey.SetValue("IconUri", iconPath, RegistryValueKind.String);
                }

                using (var protoKey = Registry.CurrentUser.CreateSubKey(ProtocolRegistryPath, writable: true))
                {
                    protoKey.SetValue(string.Empty, "URL:LibreBar11 Protocol", RegistryValueKind.String);
                    protoKey.SetValue("URL Protocol", string.Empty, RegistryValueKind.String);
                    using var defaultIconKey = protoKey.CreateSubKey("DefaultIcon", writable: true);
                    defaultIconKey.SetValue(string.Empty, $"\"{exePath}\",0", RegistryValueKind.String);
                    using var commandKey = protoKey.CreateSubKey(@"shell\open\command", writable: true);
                    commandKey.SetValue(string.Empty, $"\"{exePath}\" \"%1\"", RegistryValueKind.String);
                }

                _isRegistered = true;
                return true;
            }
            catch (Exception ex)
            {
                _logError($"ToastNotificationService.EnsureRegistered: {ex.Message}");
                return false;
            }
        }

        public void UnregisterAndCleanup()
        {
            try { RemoveAllToasts(); } catch { }
            try { Registry.CurrentUser.DeleteSubKeyTree(AumidRegistryPath, throwOnMissingSubKey: false); } catch { }
            try { Registry.CurrentUser.DeleteSubKeyTree(ProtocolRegistryPath, throwOnMissingSubKey: false); } catch { }
            try
            {
                string iconPath = GetToastIconFilePath();
                if (File.Exists(iconPath))
                    File.Delete(iconPath);
            }
            catch { }
            lock (_tokenLock)
            {
                _tokens.Clear();
                _activeToastKeys.Clear();
            }
            _isRegistered = false;
        }

        public static bool ShouldBeRegistered(AppConfig config) =>
            config.NotifyOnUpdateToast ||
            ((config.EnableAlarms || config.EnablePredictiveAlarms) && config.EnableAdvancedAlerts && config.AdvancedAlertMode == AdvancedAlertMode.SoundAndToast);

        public void SyncRegistrationForConfig(AppConfig config)
        {
            if (ShouldBeRegistered(config))
                EnsureRegistered();
            else if (_isRegistered)
                UnregisterAndCleanup();
        }

        private string IssueToken(ToastActionKind action, string profileId, AlarmKind alarmKind, int predictiveDirection, TimeSpan? ttl = null)
        {
            var now = DateTimeOffset.UtcNow;
            string token = ToastProtocolSecurity.CreateToken();
            lock (_tokenLock)
            {
                PruneExpiredTokensLocked(now);
                _tokens[token] = new ToastTokenEntry
                {
                    Token = token,
                    Action = action,
                    ProfileId = profileId ?? string.Empty,
                    AlarmKind = alarmKind,
                    PredictiveDirection = predictiveDirection,
                    ExpiresUtc = ttl.HasValue ? now.Add(ttl.Value) : null
                };
            }
            return token;
        }

        private bool TryConsumeToken(string token, ToastActionKind expectedAction, out ToastTokenEntry? entry)
        {
            entry = null;
            if (string.IsNullOrEmpty(token)) return false;
            var now = DateTimeOffset.UtcNow;
            lock (_tokenLock)
            {
                PruneExpiredTokensLocked(now);
                string? matchedKey = null;
                ToastTokenEntry? matchedEntry = null;
                foreach (var kv in _tokens)
                {
                    if (ToastProtocolSecurity.ConstantTimeEquals(kv.Key, token))
                    {
                        matchedKey = kv.Key;
                        matchedEntry = kv.Value;
                        break;
                    }
                }
                if (matchedKey == null || matchedEntry == null)
                    return false;
                _tokens.Remove(matchedKey);
                if (matchedEntry.Action != expectedAction || matchedEntry.IsExpired(now))
                    return false;
                entry = matchedEntry;
                return true;
            }
        }

        private bool TryResolveOpenToken(string token, out ToastTokenEntry? entry)
        {
            entry = null;
            if (string.IsNullOrEmpty(token)) return false;
            var now = DateTimeOffset.UtcNow;
            lock (_tokenLock)
            {
                PruneExpiredTokensLocked(now);
                foreach (var kv in _tokens)
                {
                    if (ToastProtocolSecurity.ConstantTimeEquals(kv.Key, token))
                    {
                        if (kv.Value.Action != ToastActionKind.Open || kv.Value.IsExpired(now))
                            return false;
                        entry = kv.Value;
                        return true;
                    }
                }
                return false;
            }
        }

        private void PruneExpiredTokensLocked(DateTimeOffset nowUtc)
        {
            var expired = _tokens.Where(kv => kv.Value.IsExpired(nowUtc)).Select(kv => kv.Key).ToList();
            foreach (string k in expired)
                _tokens.Remove(k);
        }

        private void RevokeTokensForProfile(string profileId, bool predictiveOnly)
        {
            lock (_tokenLock)
            {
                var keys = _tokens
                    .Where(kv => string.Equals(kv.Value.ProfileId, profileId, StringComparison.OrdinalIgnoreCase) &&
                                 (!predictiveOnly ||
                                  kv.Value.Action == ToastActionKind.SnoozePredictive ||
                                  (kv.Value.Action == ToastActionKind.Open && kv.Value.AlarmKind == AlarmKind.None)))
                    .Select(kv => kv.Key)
                    .ToList();
                foreach (string k in keys)
                    _tokens.Remove(k);
            }
        }

        private static string ProfileTag(string prefix, string profileId)
        {
            byte[] hash = SHA256.HashData(Encoding.UTF8.GetBytes(profileId ?? string.Empty));
            return prefix + Convert.ToHexString(hash).Substring(0, 12);
        }

        public bool ShowAlarmToast(string profileId, AlarmKind alarmKind, string title, string body, int snoozeMinutes, string snoozeTimedText, string snoozeCrossText, bool timedOnly = false)
        {
            if (_disposed || !EnsureRegistered()) return false;
            RevokeTokensForProfile(profileId, predictiveOnly: false);

            string openToken = IssueToken(ToastActionKind.Open, profileId, alarmKind, 0, ttl: null);
            string timedToken = IssueToken(ToastActionKind.SnoozeTimed, profileId, alarmKind, 0, ttl: null);
            string launchUri = ToastProtocolSecurity.BuildUri(ToastActionKind.Open, openToken);
            string timedUri = ToastProtocolSecurity.BuildUri(ToastActionKind.SnoozeTimed, timedToken);

            string actionsXml = $"<action content=\"{ToastProtocolSecurity.XmlEscape(snoozeTimedText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(timedUri)}\" activationType=\"protocol\"/>";
            if (!timedOnly)
            {
                string crossToken = IssueToken(ToastActionKind.SnoozeUntilNextCross, profileId, alarmKind, 0, ttl: null);
                string crossUri = ToastProtocolSecurity.BuildUri(ToastActionKind.SnoozeUntilNextCross, crossToken);
                actionsXml += $"<action content=\"{ToastProtocolSecurity.XmlEscape(snoozeCrossText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(crossUri)}\" activationType=\"protocol\"/>";
            }

            string xml =
                $"<toast launch=\"{ToastProtocolSecurity.XmlEscape(launchUri)}\" activationType=\"protocol\" scenario=\"alarm\">" +
                "<visual><binding template=\"ToastGeneric\">" +
                $"<text>{ToastProtocolSecurity.XmlEscape(title)}</text>" +
                $"<text>{ToastProtocolSecurity.XmlEscape(body)}</text>" +
                "</binding></visual>" +
                "<actions>" +
                actionsXml +
                "</actions>" +
                "<audio silent=\"true\"/>" +
                "</toast>";

            return ShowRawToast(xml, ProfileTag("a", profileId), ToastGroupAlarm, removeExistingFirst: true);
        }

        public bool ShowPredictiveToast(string profileId, int predictiveDirection, string title, string body, string snoozeText)
        {
            if (_disposed || !EnsureRegistered()) return false;
            RevokeTokensForProfile(profileId, predictiveOnly: true);

            string openToken = IssueToken(ToastActionKind.Open, profileId, AlarmKind.None, predictiveDirection, ttl: null);
            string predToken = IssueToken(ToastActionKind.SnoozePredictive, profileId, AlarmKind.None, predictiveDirection, ttl: null);
            string launchUri = ToastProtocolSecurity.BuildUri(ToastActionKind.Open, openToken);
            string snoozeUri = ToastProtocolSecurity.BuildUri(ToastActionKind.SnoozePredictive, predToken);

            string xml =
                $"<toast launch=\"{ToastProtocolSecurity.XmlEscape(launchUri)}\" activationType=\"protocol\">" +
                "<visual><binding template=\"ToastGeneric\">" +
                $"<text>{ToastProtocolSecurity.XmlEscape(title)}</text>" +
                $"<text>{ToastProtocolSecurity.XmlEscape(body)}</text>" +
                "</binding></visual>" +
                "<actions>" +
                $"<action content=\"{ToastProtocolSecurity.XmlEscape(snoozeText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(snoozeUri)}\" activationType=\"protocol\"/>" +
                "</actions>" +
                "<audio silent=\"true\"/>" +
                "</toast>";

            return ShowRawToast(xml, ProfileTag("p", profileId), ToastGroupPredictive);
        }

        public bool ShowUpdateToast(string title, string body, string openText, string laterText)
        {
            if (_disposed || !EnsureRegistered()) return false;
            string openUri = ToastProtocolSecurity.BuildUri(ToastActionKind.UpdateOpen);
            string laterUri = ToastProtocolSecurity.BuildUri(ToastActionKind.UpdateLater);

            string xml =
                $"<toast launch=\"{ToastProtocolSecurity.XmlEscape(openUri)}\" activationType=\"protocol\">" +
                "<visual><binding template=\"ToastGeneric\">" +
                $"<text>{ToastProtocolSecurity.XmlEscape(title)}</text>" +
                $"<text>{ToastProtocolSecurity.XmlEscape(body)}</text>" +
                "</binding></visual>" +
                "<actions>" +
                $"<action content=\"{ToastProtocolSecurity.XmlEscape(openText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(openUri)}\" activationType=\"protocol\"/>" +
                $"<action content=\"{ToastProtocolSecurity.XmlEscape(laterText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(laterUri)}\" activationType=\"protocol\"/>" +
                "</actions>" +
                "<audio silent=\"true\"/>" +
                "</toast>";

            return ShowRawToast(xml, ToastTagUpdate, ToastGroupUpdate);
        }

        public bool ShowWizardTestToast(string title, string body, string dismissText)
        {
            if (_disposed || !EnsureRegistered()) return false;
            string dismissUri = ToastProtocolSecurity.BuildUri(ToastActionKind.TestDismiss);
            string xml =
                $"<toast launch=\"{ToastProtocolSecurity.XmlEscape(dismissUri)}\" activationType=\"protocol\">" +
                "<visual><binding template=\"ToastGeneric\">" +
                $"<text>{ToastProtocolSecurity.XmlEscape(title)}</text>" +
                $"<text>{ToastProtocolSecurity.XmlEscape(body)}</text>" +
                "</binding></visual>" +
                "<actions>" +
                $"<action content=\"{ToastProtocolSecurity.XmlEscape(dismissText)}\" arguments=\"{ToastProtocolSecurity.XmlEscape(dismissUri)}\" activationType=\"protocol\"/>" +
                "</actions>" +
                "<audio silent=\"true\"/>" +
                "</toast>";

            return ShowRawToast(xml, ToastTagTest, ToastGroupTest);
        }

        private static string ToastKey(string tag, string group) => $"{group}:{tag}";

        private bool ShowRawToast(string xmlString, string tag, string group, bool removeExistingFirst = false)
        {
            try
            {
                var doc = new XmlDocument();
                doc.LoadXml(xmlString);
                string key = ToastKey(tag, group);
                var toast = new ToastNotification(doc)
                {
                    Tag = tag,
                    Group = group
                };
                toast.Dismissed += (_, args) =>
                {
                    if (args.Reason is ToastDismissalReason.UserCanceled or ToastDismissalReason.TimedOut)
                    {
                        lock (_tokenLock)
                        {
                            _activeToastKeys.Remove(key);
                        }
                    }
                };
                lock (_tokenLock)
                {
                    _activeToastKeys.Add(key);
                }
                if (removeExistingFirst)
                {
                    // Remove any previous entry for this profile so Action Center never accumulates duplicates
                    // and Windows pops the repeated alarm banner back onto screen.
                    try { ToastNotificationManager.History.Remove(tag, group, AppUserModelId); } catch { }
                }
                var notifier = ToastNotificationManager.CreateToastNotifier(AppUserModelId);
                notifier.Show(toast);
                return true;
            }
            catch (Exception ex)
            {
                lock (_tokenLock)
                {
                    _activeToastKeys.Remove(ToastKey(tag, group));
                }
                _logError($"ToastNotificationService.ShowRawToast: {ex.Message}");
                return false;
            }
        }

        public void RemoveAlarmToast(string profileId)
        {
            RevokeTokensForProfile(profileId, predictiveOnly: false);
            RemoveToastSafe(ProfileTag("a", profileId), ToastGroupAlarm);
        }

        public void RemovePredictiveToast(string profileId)
        {
            RevokeTokensForProfile(profileId, predictiveOnly: true);
            RemoveToastSafe(ProfileTag("p", profileId), ToastGroupPredictive);
        }

        public void RemoveUpdateToast() => RemoveToastSafe(ToastTagUpdate, ToastGroupUpdate);

        public void RemoveTestToast() => RemoveToastSafe(ToastTagTest, ToastGroupTest);

        public void RemoveAllToasts()
        {
            lock (_tokenLock)
            {
                _activeToastKeys.Clear();
            }
            try
            {
                ToastNotificationManager.History.Clear(AppUserModelId);
            }
            catch { }
        }

        private void RemoveToastSafe(string tag, string group)
        {
            lock (_tokenLock)
            {
                _activeToastKeys.Remove(ToastKey(tag, group));
            }
            try
            {
                ToastNotificationManager.History.Remove(tag, group, AppUserModelId);
            }
            catch { }
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            try
            {
                _pipeCts?.Cancel();
                _pipeCts?.Dispose();
            }
            catch { }
            lock (_tokenLock)
            {
                _tokens.Clear();
                _activeToastKeys.Clear();
            }
            _pipeCts = null;
        }
    }
}
