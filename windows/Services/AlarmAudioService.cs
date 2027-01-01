using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;
using System.Windows.Threading;
using LibreBar11.Core;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public sealed class AlarmAudioService : IDisposable
    {
        private readonly MediaPlayer _player = new();
        private readonly DispatcherTimer _fadeTimer;
        private readonly AlertPlaybackTracker _tracker = new();

        private AlertSoundChannel _activeChannel = AlertSoundChannel.None;
        private bool _isPlaying;
        private bool _isPreview;
        private bool _isFadingOut;
        private bool _isUsingFallback;
        private DateTimeOffset _fadeStartUtc;
        private TimeSpan _fadeDuration;
        private double _fadeStartVolume = 1.0;
        private bool _disposed;

        public event Action<bool, AlertSoundChannel>? PreviewStateChanged;
        public event Action<AlertSoundChannel>? CustomSoundFallbackOccurred;
        public event Action? PlaybackEnded;

        public bool IsPlaying => _isPlaying;
        public bool IsPreviewPlaying => _isPlaying && _isPreview;
        public AlertSoundChannel ActiveChannel => _activeChannel;
        public bool IsFadingOut => _isFadingOut;

        public AlarmAudioService()
        {
            _player.MediaEnded += OnMediaEnded;
            _player.MediaFailed += OnMediaFailed;
            _fadeTimer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(50) };
            _fadeTimer.Tick += OnFadeTick;
        }

        private static string BuiltInCacheDirectory => Path.Combine(AppConfig.SoundsDirectory, "BuiltIn");

        public static string? EnsureBuiltInSoundExtracted(string soundKey, AlertSoundChannel channel)
        {
            string safeKey = ToastProtocolSecurity.NormalizeSoundKey(soundKey, channel);
            if (safeKey == "custom" || string.IsNullOrEmpty(safeKey))
                safeKey = ToastProtocolSecurity.DefaultSoundKey(channel);
            if (string.IsNullOrEmpty(safeKey)) return null;

            string fileName = safeKey + ".wav";
            string outPath = Path.Combine(BuiltInCacheDirectory, fileName);
            try
            {
                string resourceName = $"LibreBar11.Assets.Sounds.{fileName}";
                var asm = Assembly.GetExecutingAssembly();
                using var stream = asm.GetManifestResourceStream(resourceName);
                if (stream == null)
                    return File.Exists(outPath) && new FileInfo(outPath).Length >= 44 ? outPath : null;

                using var ms = new MemoryStream();
                stream.CopyTo(ms);
                byte[] embeddedBytes = ms.ToArray();

                if (File.Exists(outPath))
                {
                    var fi = new FileInfo(outPath);
                    if (fi.Length == embeddedBytes.Length && fi.Length >= 44)
                    {
                        byte[] diskBytes = File.ReadAllBytes(outPath);
                        byte[] embeddedHash = SHA256.HashData(embeddedBytes);
                        byte[] diskHash = SHA256.HashData(diskBytes);
                        if (CryptographicOperations.FixedTimeEquals(embeddedHash, diskHash))
                            return outPath;
                    }
                }

                Directory.CreateDirectory(BuiltInCacheDirectory);
                string tmpPath = outPath + ".tmp";
                using (var fs = new FileStream(tmpPath, FileMode.Create, FileAccess.Write, FileShare.None))
                {
                    fs.Write(embeddedBytes, 0, embeddedBytes.Length);
                    fs.Flush(true);
                }
                File.Move(tmpPath, outPath, overwrite: true);
                return outPath;
            }
            catch
            {
                return File.Exists(outPath) ? outPath : null;
            }
        }

        public static string? ResolveCustomSoundPath(string? relativeFileName)
        {
            string clean = Path.GetFileName((relativeFileName ?? string.Empty).Trim());
            if (string.IsNullOrEmpty(clean)) return null;
            string ext = Path.GetExtension(clean).ToLowerInvariant();
            if (ext is not (".wav" or ".mp3")) return null;
            string full = Path.GetFullPath(Path.Combine(AppConfig.SoundsDirectory, clean));
            string baseDir = Path.GetFullPath(AppConfig.SoundsDirectory) + Path.DirectorySeparatorChar;
            if (!full.StartsWith(baseDir, StringComparison.OrdinalIgnoreCase)) return null;
            return File.Exists(full) ? full : null;
        }

        public static (bool Ok, string RelativeFileName, string DisplayName) CopyCustomSoundToAppData(
            string sourcePath,
            AlertSoundChannel channel)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(sourcePath) || !File.Exists(sourcePath))
                    return (false, string.Empty, string.Empty);

                string ext = Path.GetExtension(sourcePath).ToLowerInvariant();
                if (ext is not (".wav" or ".mp3"))
                    return (false, string.Empty, string.Empty);

                Directory.CreateDirectory(AppConfig.SoundsDirectory);
                string prefix = channel switch
                {
                    AlertSoundChannel.Low => "custom_low_",
                    AlertSoundChannel.High => "custom_high_",
                    AlertSoundChannel.Predictive => "custom_pred_",
                    _ => "custom_"
                };

                string newFileName = $"{prefix}{DateTime.UtcNow:yyyyMMddHHmmssfff}{ext}";
                string destPath = Path.Combine(AppConfig.SoundsDirectory, newFileName);
                File.Copy(sourcePath, destPath, overwrite: true);

                try
                {
                    foreach (var old in Directory.EnumerateFiles(AppConfig.SoundsDirectory, prefix + "*"))
                    {
                        if (!string.Equals(Path.GetFullPath(old), Path.GetFullPath(destPath), StringComparison.OrdinalIgnoreCase))
                        {
                            try { File.Delete(old); } catch { }
                        }
                    }
                }
                catch { }

                return (true, newFileName, Path.GetFileName(sourcePath));
            }
            catch
            {
                return (false, string.Empty, string.Empty);
            }
        }

        public static string? ResolveSoundKeyForChannel(AppConfig config, AlertSoundChannel channel) => channel switch
        {
            AlertSoundChannel.Low => config.LowAlarmSound,
            AlertSoundChannel.High => config.HighAlarmSound,
            AlertSoundChannel.Predictive => config.PredictiveAlarmSound,
            _ => null
        };

        public static string? ResolveCustomFileForChannel(AppConfig config, AlertSoundChannel channel) => channel switch
        {
            AlertSoundChannel.Low => config.LowAlarmCustomSoundFile,
            AlertSoundChannel.High => config.HighAlarmCustomSoundFile,
            AlertSoundChannel.Predictive => config.PredictiveAlarmCustomSoundFile,
            _ => null
        };

        public static Task<TimeSpan?> ProbeAudioDurationAsync(string filePath)
        {
            var tcs = new TaskCompletionSource<TimeSpan?>();
            if (string.IsNullOrWhiteSpace(filePath) || !File.Exists(filePath))
            {
                tcs.SetResult(null);
                return tcs.Task;
            }

            Application.Current?.Dispatcher.BeginInvoke(() =>
            {
                MediaPlayer? probe = null;
                DispatcherTimer? timeout = null;
                bool completed = false;

                void Finish(TimeSpan? duration)
                {
                    if (completed) return;
                    completed = true;
                    try { timeout?.Stop(); } catch { }
                    if (probe != null)
                    {
                        try { probe.Close(); } catch { }
                    }
                    tcs.TrySetResult(duration);
                }

                try
                {
                    probe = new MediaPlayer { Volume = 0.0 };
                    timeout = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(2500) };
                    timeout.Tick += (_, _) => Finish(null);
                    probe.MediaOpened += (_, _) =>
                    {
                        TimeSpan? dur = probe.NaturalDuration.HasTimeSpan ? probe.NaturalDuration.TimeSpan : null;
                        Finish(dur);
                    };
                    probe.MediaFailed += (_, _) => Finish(null);
                    timeout.Start();
                    probe.Open(new Uri(Path.GetFullPath(filePath), UriKind.Absolute));
                }
                catch
                {
                    Finish(null);
                }
            });

            return tcs.Task;
        }

        public AlertPlaybackDecision EvaluatePlayback(
            bool advEnabled,
            IReadOnlyList<ActiveAlertSnapshot> profiles,
            int lowRepeatMinutes,
            int highRepeatMinutes,
            DateTimeOffset nowUtc)
        {
            return _tracker.Evaluate(
                advEnabled,
                profiles,
                isPlayingAlert: _isPlaying && !_isPreview,
                activeChannel: _activeChannel,
                isFadingOut: _isFadingOut,
                isPreviewPlaying: _isPlaying && _isPreview,
                lowRepeatMinutes: lowRepeatMinutes,
                highRepeatMinutes: highRepeatMinutes,
                nowUtc: nowUtc);
        }

        public void ClearProfileAlarms(string profileId)
        {
            _tracker.ClearProfileAlarms(profileId);
        }

        public void ClearProfilePredictive(string profileId)
        {
            _tracker.ClearProfilePredictive(profileId);
        }

        public void ClearAllPlaybackHistory()
        {
            _tracker.ClearAll();
        }

        public bool PlayAlert(AppConfig config, AlertSoundChannel channel, IEnumerable<AlertPlaybackKey>? announcedKeys = null)
        {
            if (_disposed || channel == AlertSoundChannel.None) return false;
            if (_isPlaying && !_isPreview && !AlertPolicy.ShouldInterrupt(_activeChannel, channel))
                return false;

            string key = ResolveSoundKeyForChannel(config, channel) ?? ToastProtocolSecurity.DefaultSoundKey(channel);
            string? customRel = ResolveCustomFileForChannel(config, channel);
            string? path = null;
            bool usedFallback = false;

            if (string.Equals(key, "custom", StringComparison.OrdinalIgnoreCase))
            {
                path = ResolveCustomSoundPath(customRel);
                if (path == null)
                {
                    usedFallback = true;
                    CustomSoundFallbackOccurred?.Invoke(channel);
                    path = EnsureBuiltInSoundExtracted(ToastProtocolSecurity.DefaultSoundKey(channel), channel);
                }
            }
            else
            {
                path = EnsureBuiltInSoundExtracted(key, channel);
            }

            if (path == null) return false;
            bool started = StartPlaybackInternal(path, channel, isPreview: false, usedFallback: usedFallback);
            if (started)
                _tracker.OnPlaybackStarted(channel, announcedKeys ?? Array.Empty<AlertPlaybackKey>());
            return started;
        }

        public bool PlayPreview(string soundKey, string? customFullPathOrRelative, AlertSoundChannel channel)
        {
            if (_disposed || channel == AlertSoundChannel.None) return false;

            if (_isPlaying && _isPreview && _activeChannel == channel)
            {
                StopImmediately();
                return false;
            }

            string? path = null;
            bool usedFallback = false;
            if (string.Equals(soundKey, "custom", StringComparison.OrdinalIgnoreCase))
            {
                if (!string.IsNullOrWhiteSpace(customFullPathOrRelative) &&
                    Path.IsPathRooted(customFullPathOrRelative) &&
                    File.Exists(customFullPathOrRelative))
                {
                    string ext = Path.GetExtension(customFullPathOrRelative).ToLowerInvariant();
                    if (ext is ".wav" or ".mp3")
                        path = customFullPathOrRelative;
                }
                else
                {
                    path = ResolveCustomSoundPath(customFullPathOrRelative);
                }

                if (path == null)
                {
                    usedFallback = true;
                    CustomSoundFallbackOccurred?.Invoke(channel);
                    path = EnsureBuiltInSoundExtracted(ToastProtocolSecurity.DefaultSoundKey(channel), channel);
                }
            }
            else
            {
                path = EnsureBuiltInSoundExtracted(soundKey, channel);
            }

            if (path == null) return false;
            return StartPlaybackInternal(path, channel, isPreview: true, usedFallback: usedFallback);
        }

        private bool StartPlaybackInternal(string fullPath, AlertSoundChannel channel, bool isPreview, bool usedFallback)
        {
            try
            {
                StopFadeTimer();
                bool wasPlaying = _isPlaying;
                bool wasPreview = _isPlaying && _isPreview;
                AlertSoundChannel prevChannel = _activeChannel;

                // Ukázka zvuku historii neovlivňuje; přerušený alarm nezapisujeme jako dohraný.
                if (isPreview && wasPlaying && !wasPreview)
                    _tracker.OnPlaybackEnded(DateTimeOffset.UtcNow, recordEnded: false);

                _player.Stop();
                _player.Close();
                _player.Volume = 1.0;
                _activeChannel = channel;
                _isPreview = isPreview;
                _isFadingOut = false;
                _isUsingFallback = usedFallback;
                _isPlaying = true;
                _player.Open(new Uri(Path.GetFullPath(fullPath), UriKind.Absolute));
                _player.Play();

                if (wasPreview && prevChannel != channel)
                    PreviewStateChanged?.Invoke(false, prevChannel);
                if (isPreview)
                    PreviewStateChanged?.Invoke(true, channel);
                return true;
            }
            catch
            {
                if (!usedFallback)
                {
                    CustomSoundFallbackOccurred?.Invoke(channel);
                    string? fallback = EnsureBuiltInSoundExtracted(ToastProtocolSecurity.DefaultSoundKey(channel), channel);
                    if (fallback != null)
                        return StartPlaybackInternal(fallback, channel, isPreview, usedFallback: true);
                }
                _isPlaying = false;
                _isPreview = false;
                _activeChannel = AlertSoundChannel.None;
                if (!isPreview)
                    _tracker.OnPlaybackEnded(DateTimeOffset.UtcNow, recordEnded: false);
                return false;
            }
        }

        /// <summary>Pokud se hodnota během ztišování vrátí mimo rozmezí, plynule obnoví hlasitost bez restartu skladby.</summary>
        public void CancelFadeOutAndResume()
        {
            if (!_isPlaying || !_isFadingOut) return;
            StopFadeTimer();
            _isFadingOut = false;
            try { _player.Volume = 1.0; } catch { }
        }

        public void StartFadeOut(TimeSpan duration)
        {
            if (!_isPlaying || _isPreview) return;
            if (_isFadingOut && _fadeDuration <= duration) return;

            _isFadingOut = true;
            _fadeStartUtc = DateTimeOffset.UtcNow;
            _fadeDuration = duration <= TimeSpan.Zero ? TimeSpan.FromMilliseconds(100) : duration;
            try { _fadeStartVolume = Math.Clamp(_player.Volume, 0.05, 1.0); } catch { _fadeStartVolume = 1.0; }
            if (!_fadeTimer.IsEnabled)
                _fadeTimer.Start();
        }

        public void StopImmediately(bool recordEnded = false, bool notifyEnded = false)
        {
            StopFadeTimer();
            bool wasPreview = _isPlaying && _isPreview;
            AlertSoundChannel prevChannel = _activeChannel;

            try
            {
                _player.Stop();
                _player.Close();
            }
            catch { }

            // Pokud byl profil mezitím vyčištěn (návrat do rozmezí / odložení), není už v _inFlightKeys,
            // takže OnPlaybackEnded(recordEnded: true) jeho smazaný záznam nikdy neobnoví.
            if (!wasPreview && prevChannel != AlertSoundChannel.None)
                _tracker.OnPlaybackEnded(DateTimeOffset.UtcNow, recordEnded);

            _isPlaying = false;
            _isPreview = false;
            _isFadingOut = false;
            _activeChannel = AlertSoundChannel.None;
            _isUsingFallback = false;

            if (wasPreview)
                PreviewStateChanged?.Invoke(false, prevChannel);
            else if (notifyEnded && prevChannel != AlertSoundChannel.None)
                PlaybackEnded?.Invoke();
        }

        private void StopFadeTimer()
        {
            if (_fadeTimer.IsEnabled)
                _fadeTimer.Stop();
        }

        private void OnFadeTick(object? sender, EventArgs e)
        {
            if (!_isPlaying || !_isFadingOut)
            {
                StopFadeTimer();
                return;
            }

            double elapsed = (DateTimeOffset.UtcNow - _fadeStartUtc).TotalMilliseconds;
            double total = Math.Max(50.0, _fadeDuration.TotalMilliseconds);
            double progress = Math.Clamp(elapsed / total, 0.0, 1.0);
            double nextVol = _fadeStartVolume * (1.0 - progress);
            if (nextVol <= 0.01 || progress >= 1.0)
            {
                StopImmediately(recordEnded: true, notifyEnded: true);
                return;
            }

            try { _player.Volume = nextVol; } catch { }
        }

        private void OnMediaEnded(object? sender, EventArgs e)
        {
            StopFadeTimer();
            bool wasPreview = _isPlaying && _isPreview;
            AlertSoundChannel prevChannel = _activeChannel;

            try { _player.Close(); } catch { }

            _isPlaying = false;
            _isPreview = false;
            _isFadingOut = false;
            _activeChannel = AlertSoundChannel.None;
            _isUsingFallback = false;

            if (wasPreview)
            {
                PreviewStateChanged?.Invoke(false, prevChannel);
            }
            else if (prevChannel != AlertSoundChannel.None)
            {
                _tracker.OnPlaybackEnded(DateTimeOffset.UtcNow, recordEnded: true);
                PlaybackEnded?.Invoke();
            }
        }

        private void OnMediaFailed(object? sender, ExceptionEventArgs e)
        {
            AlertSoundChannel channel = _activeChannel;
            bool isPreview = _isPreview;
            bool wasFallback = _isUsingFallback;

            StopFadeTimer();
            try { _player.Close(); } catch { }
            _isPlaying = false;
            _isPreview = false;
            _isFadingOut = false;
            _activeChannel = AlertSoundChannel.None;

            if (!wasFallback && channel != AlertSoundChannel.None)
            {
                CustomSoundFallbackOccurred?.Invoke(channel);
                string? fallback = EnsureBuiltInSoundExtracted(ToastProtocolSecurity.DefaultSoundKey(channel), channel);
                if (fallback != null)
                {
                    StartPlaybackInternal(fallback, channel, isPreview, usedFallback: true);
                    return;
                }
            }

            if (isPreview)
                PreviewStateChanged?.Invoke(false, channel);
            else if (channel != AlertSoundChannel.None)
                _tracker.OnPlaybackEnded(DateTimeOffset.UtcNow, recordEnded: false);
        }

        public void Dispose()
        {
            if (_disposed) return;
            _disposed = true;
            StopImmediately();
            _player.MediaEnded -= OnMediaEnded;
            _player.MediaFailed -= OnMediaFailed;
            _fadeTimer.Tick -= OnFadeTick;
        }
    }
}
