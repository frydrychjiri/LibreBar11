using System;
using System.Windows;
using System.Windows.Media;
using LibreBar11.Models;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class AlarmMenuWindow : Window
    {
        public event Action? AckUntilNormalRequested;
        public event Action? SnoozeMinutesRequested;
        public event Action? OpenDashboardRequested;
        public event Action? ClosedOrHidden;

        public DateTime LastDeactivatedUtc { get; private set; } = DateTime.MinValue;
        private ResolvedThemeKind? _lastThemeKind;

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

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        public void ApplyTheme(ResolvedThemeKind theme)
        {
            if (_lastThemeKind == theme) return;
            _lastThemeKind = theme;
            ShadowLayers.Visibility = theme == ResolvedThemeKind.Oled ? Visibility.Collapsed : Visibility.Visible;

            if (theme == ResolvedThemeKind.Oled)
            {
                Resources["MenuWindowBgBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["MenuWindowBorderBrush"] = Freeze(Color.FromRgb(31, 31, 31));
                Resources["MenuItemBgBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["MenuItemHoverBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["MenuItemBorderBrush"] = Freeze(Color.FromRgb(46, 46, 46));
                Resources["MenuItemHoverBorderBrush"] = Freeze(Color.FromRgb(74, 74, 74));
                Resources["MenuPrimaryTextBrush"] = Freeze(Color.FromRgb(212, 212, 212));
                Resources["MenuSecondaryTextBrush"] = Freeze(Color.FromRgb(133, 133, 133));
            }
            else if (theme == ResolvedThemeKind.Dark)
            {
                Resources["MenuWindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["MenuWindowBorderBrush"] = Freeze(Color.FromArgb(51, 255, 255, 255));
                Resources["MenuItemBgBrush"] = Freeze(Color.FromRgb(37, 43, 54));
                Resources["MenuItemHoverBrush"] = Freeze(Color.FromRgb(48, 56, 70));
                Resources["MenuItemBorderBrush"] = Freeze(Color.FromRgb(54, 62, 77));
                Resources["MenuItemHoverBorderBrush"] = Freeze(Color.FromRgb(54, 62, 77));
                Resources["MenuPrimaryTextBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["MenuSecondaryTextBrush"] = Freeze(Color.FromRgb(148, 163, 184));
            }
            else
            {
                Resources["MenuWindowBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["MenuWindowBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["MenuItemBgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["MenuItemHoverBrush"] = Freeze(Color.FromRgb(241, 245, 249));
                Resources["MenuItemBorderBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["MenuItemHoverBorderBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["MenuPrimaryTextBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["MenuSecondaryTextBrush"] = Freeze(Color.FromRgb(100, 116, 139));
            }
        }

        public void Configure(string title, Color accentColor, int snoozeMinutes, ResolvedThemeKind theme, string? personName = null, bool timedOnly = false, string? snoozeMinutesSubOverride = null)
        {
            ApplyTheme(theme);
            HeaderText.Text = title;
            HeaderText.Foreground = Freeze(accentColor);
            if (!string.IsNullOrWhiteSpace(personName))
            {
                ProfileNameText.Text = L.F("AlarmPersonLabel", personName);
                ProfileNameText.Visibility = Visibility.Visible;
            }
            else
            {
                ProfileNameText.Text = string.Empty;
                ProfileNameText.Visibility = Visibility.Collapsed;
            }
            AckMenuBtn.Visibility = timedOnly ? Visibility.Collapsed : Visibility.Visible;
            AckTitleText.Text = L.T("MenuSnoozeAlarm");
            AckSubText.Text = L.T("AlarmSnoozeUntilNormalSub");
            SnoozeMinutesTitle.Text = L.F("AlarmSnoozeMinutesTitle", snoozeMinutes);
            SnoozeMinutesSub.Text = !string.IsNullOrWhiteSpace(snoozeMinutesSubOverride)
                ? snoozeMinutesSubOverride
                : L.T("AlarmSnoozeMinutesSub");
            OpenAppTitleText.Text = L.T("MenuOpenApp");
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
