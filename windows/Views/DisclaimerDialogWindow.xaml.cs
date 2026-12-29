using System;
using System.ComponentModel;
using System.IO;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using LibreBar11.Models;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class DisclaimerDialogWindow : Window
    {
        private readonly DispatcherTimer _countdownTimer;
        private int _countdownSeconds = 5;
        private bool _showingStartupInfo = true;
        private bool _accepted;

        public DisclaimerDialogWindow(ResolvedThemeKind theme)
        {
            InitializeComponent();
            TryLoadWindowIcon();
            ApplyTheme(theme);

            _countdownTimer = new DispatcherTimer
            {
                Interval = TimeSpan.FromSeconds(1)
            };
            _countdownTimer.Tick += OnCountdownTick;

            ShowStartupInfoStep();

            PreviewKeyDown += OnWindowPreviewKeyDown;
            Loaded += (_, _) => AcceptButton.Focus();
        }

        private void ShowStartupInfoStep()
        {
            _showingStartupInfo = true;
            _countdownTimer.Stop();
            Title = L.T("StartupInfoTitle");
            TitleText.Text = L.T("StartupInfoTitle");
            BodyText.Text = L.T("StartupInfoBody");
            AcceptButton.Content = L.T("StartupInfoContinueBtn");
            AcceptButton.IsEnabled = true;
        }

        private void ShowDisclaimerStep()
        {
            _showingStartupInfo = false;
            _countdownSeconds = 5;
            Title = L.T("DisclaimerModalTitle");
            TitleText.Text = L.T("DisclaimerModalTitle");
            BodyText.Text = L.T("DisclaimerModalBody");
            AcceptButton.IsEnabled = false;
            AcceptButton.Content = L.F("DisclaimerModalCountdownButton", _countdownSeconds);
            _countdownTimer.Start();
        }

        private void OnCountdownTick(object? sender, EventArgs e)
        {
            _countdownSeconds--;
            if (_countdownSeconds <= 0)
            {
                _countdownTimer.Stop();
                AcceptButton.Content = L.T("DisclaimerModalButton");
                AcceptButton.IsEnabled = true;
                AcceptButton.Focus();
            }
            else
            {
                AcceptButton.Content = L.F("DisclaimerModalCountdownButton", _countdownSeconds);
            }
        }

        private void TryLoadWindowIcon()
        {
            try
            {
                Icon = BitmapFrame.Create(new Uri("pack://application:,,,/app.ico", UriKind.Absolute));
                return;
            }
            catch
            {
                // Fallback to sidecar icon
            }

            try
            {
                string icoPath = Path.Combine(AppContext.BaseDirectory, "app.ico");
                if (File.Exists(icoPath))
                {
                    Icon = BitmapFrame.Create(new Uri(icoPath, UriKind.Absolute));
                }
            }
            catch
            {
                // Optional icon fallback
            }
        }

        private static Brush Freeze(Color c)
        {
            var b = new SolidColorBrush(c);
            b.Freeze();
            return b;
        }

        private void ApplyTheme(ResolvedThemeKind theme)
        {
            ShadowLayers.Visibility = theme == ResolvedThemeKind.Oled ? Visibility.Collapsed : Visibility.Visible;
            if (theme == ResolvedThemeKind.Oled)
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["WindowBorderBrush"] = Freeze(Color.FromRgb(31, 31, 31));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(31, 31, 31));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(212, 212, 212));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(133, 133, 133));
                Resources["PrimaryBtnBgBrush"] = Freeze(Color.FromRgb(43, 91, 158));
                Resources["PrimaryBtnHoverBrush"] = Freeze(Color.FromRgb(53, 109, 187));
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(35, 74, 130));
                Resources["PrimaryBtnBorderBrush"] = Freeze(Color.FromRgb(63, 120, 201));
                Resources["PrimaryBtnFgBrush"] = Freeze(Color.FromRgb(224, 224, 224));
            }
            else if (theme == ResolvedThemeKind.Dark)
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["WindowBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(30, 35, 45));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(45, 52, 66));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["PrimaryBtnBgBrush"] = Freeze(Color.FromRgb(45, 95, 139));
                Resources["PrimaryBtnHoverBrush"] = Freeze(Color.FromRgb(55, 112, 163));
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(36, 78, 115));
                Resources["PrimaryBtnBorderBrush"] = Freeze(Color.FromRgb(71, 130, 181));
                Resources["PrimaryBtnFgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
            }
            else
            {
                Resources["WindowBgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["WindowBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["CardBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["BorderSubtleBrush"] = Freeze(Color.FromRgb(226, 232, 240));
                Resources["TextPrimaryBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["TextSecondaryBrush"] = Freeze(Color.FromRgb(51, 65, 85));
                Resources["PrimaryBtnBgBrush"] = Freeze(Color.FromRgb(45, 95, 139));
                Resources["PrimaryBtnHoverBrush"] = Freeze(Color.FromRgb(55, 112, 163));
                Resources["PrimaryBtnPressedBrush"] = Freeze(Color.FromRgb(36, 78, 115));
                Resources["PrimaryBtnBorderBrush"] = Freeze(Color.FromRgb(71, 130, 181));
                Resources["PrimaryBtnFgBrush"] = Freeze(Color.FromRgb(248, 250, 252));
            }
        }

        private void OnWindowPreviewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Escape || (e.Key == Key.System && e.SystemKey == Key.F4))
            {
                e.Handled = true;
            }
        }

        protected override void OnClosing(CancelEventArgs e)
        {
            if (!_accepted)
            {
                e.Cancel = true;
                return;
            }
            _countdownTimer.Stop();
            base.OnClosing(e);
        }

        private void OnAcceptClick(object sender, RoutedEventArgs e)
        {
            if (_showingStartupInfo)
            {
                ShowDisclaimerStep();
                return;
            }
            if (!AcceptButton.IsEnabled)
                return;

            _countdownTimer.Stop();
            _accepted = true;
            DialogResult = true;
            Close();
        }
    }
}
