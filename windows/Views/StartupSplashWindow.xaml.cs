using System;
using System.Windows;
using System.Windows.Media;
using LibreBar11.Models;
using LibreBar11.Services;

namespace LibreBar11.Views
{
    public partial class StartupSplashWindow : Window
    {
        public StartupSplashWindow(ResolvedThemeKind theme)
        {
            InitializeComponent();
            ApplyTheme(theme);
            StatusText.Text = L.T("StartupSplashText");
            SourceInitialized += (_, _) => Win32TaskbarHelper.ConfigureTaskbarOverlayStyles(this);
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
                Resources["SplashBgBrush"] = Freeze(Color.FromRgb(0, 0, 0));
                Resources["SplashBorderBrush"] = Freeze(Color.FromRgb(31, 31, 31));
                Resources["SplashTextBrush"] = Freeze(Color.FromRgb(212, 212, 212));
                Resources["SplashSubBrush"] = Freeze(Color.FromRgb(133, 133, 133));
                Resources["SplashAccentBrush"] = Freeze(Color.FromRgb(74, 143, 231));
            }
            else if (theme == ResolvedThemeKind.Dark)
            {
                Resources["SplashBgBrush"] = Freeze(Color.FromRgb(24, 28, 36));
                Resources["SplashBorderBrush"] = Freeze(Color.FromArgb(48, 255, 255, 255));
                Resources["SplashTextBrush"] = Freeze(Color.FromRgb(248, 250, 252));
                Resources["SplashSubBrush"] = Freeze(Color.FromRgb(148, 163, 184));
                Resources["SplashAccentBrush"] = Freeze(Color.FromRgb(45, 95, 139));
            }
            else
            {
                Resources["SplashBgBrush"] = Freeze(Color.FromRgb(255, 255, 255));
                Resources["SplashBorderBrush"] = Freeze(Color.FromRgb(203, 213, 225));
                Resources["SplashTextBrush"] = Freeze(Color.FromRgb(15, 23, 42));
                Resources["SplashSubBrush"] = Freeze(Color.FromRgb(100, 116, 139));
                Resources["SplashAccentBrush"] = Freeze(Color.FromRgb(45, 95, 139));
            }
        }
    }
}
