using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.Runtime.InteropServices;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public static class TrayIconRenderer
    {
        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool DestroyIcon(IntPtr hIcon);

        public static Icon RenderGlucoseIcon(
            string text,
            Color accentColor,
            TrayIconStyle style,
            ResolvedThemeKind theme = ResolvedThemeKind.Dark,
            bool isStale = false,
            bool alarmFlashInvert = false)
        {
            bool darkTheme = theme != ResolvedThemeKind.Light;
            bool isOled = theme == ResolvedThemeKind.Oled;
            const int size = 32;
            Color effectiveAccent = (isStale && !alarmFlashInvert)
                ? (isOled ? Color.FromArgb(82, 82, 82) : darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139))
                : accentColor;

            using var bitmap = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bitmap))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
                g.Clear(Color.Transparent);

                if (alarmFlashInvert)
                {
                    using var alertBg = new SolidBrush(effectiveAccent);
                    g.FillRectangle(alertBg, 0, 0, size, size);
                }
                else if (style == TrayIconStyle.SolidCard)
                {
                    Color cardBg = isOled
                        ? Color.FromArgb(255, 0, 0, 0)
                        : darkTheme ? Color.FromArgb(245, 24, 28, 36) : Color.FromArgb(250, 255, 255, 255);
                    using var bgBrush = new SolidBrush(cardBg);
                    using var borderPen = new Pen(effectiveAccent, 2.5f);
                    g.FillRectangle(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawRectangle(borderPen, 1, 1, size - 3, size - 3);
                }
                else if (style == TrayIconStyle.RingBadge)
                {
                    Color ringBg = isOled
                        ? Color.FromArgb(255, 0, 0, 0)
                        : darkTheme ? Color.FromArgb(230, 15, 23, 42) : Color.FromArgb(250, 248, 250, 252);
                    using var bgBrush = new SolidBrush(ringBg);
                    using var ringPen = new Pen(effectiveAccent, 3f);
                    g.FillEllipse(bgBrush, 1, 1, size - 2, size - 2);
                    g.DrawEllipse(ringPen, 2, 2, size - 4, size - 4);
                }

                float fontSize = text.Length >= 4 ? 11.5f : 14f;
                using var font = new Font("Segoe UI", fontSize, FontStyle.Bold, GraphicsUnit.Pixel);
                Color textColor;
                if (alarmFlashInvert)
                {
                    textColor = isOled ? Color.FromArgb(0, 0, 0) : Color.FromArgb(15, 23, 42);
                }
                else if (isStale)
                {
                    textColor = isOled ? Color.FromArgb(82, 82, 82) : darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139);
                }
                else if (style == TrayIconStyle.TransparentNumber)
                {
                    textColor = effectiveAccent;
                }
                else
                {
                    textColor = isOled ? Color.FromArgb(212, 212, 212) : darkTheme ? Color.White : Color.FromArgb(15, 23, 42);
                }

                using var textBrush = new SolidBrush(textColor);
                using var format = new StringFormat
                {
                    Alignment = StringAlignment.Center,
                    LineAlignment = StringAlignment.Center
                };
                g.DrawString(text, font, textBrush, new RectangleF(0, 0, size, size), format);
            }

            IntPtr hIcon = bitmap.GetHicon();
            try
            {
                using var rawIcon = Icon.FromHandle(hIcon);
                return (Icon)rawIcon.Clone();
            }
            finally
            {
                DestroyIcon(hIcon);
            }
        }

        public static Icon RenderStatusDotIcon(
            Color accentColor,
            ResolvedThemeKind theme = ResolvedThemeKind.Dark,
            bool isStale = false,
            bool alarmFlashInvert = false)
        {
            bool darkTheme = theme != ResolvedThemeKind.Light;
            bool isOled = theme == ResolvedThemeKind.Oled;
            const int size = 32;
            Color effectiveAccent = (isStale && !alarmFlashInvert)
                ? (isOled ? Color.FromArgb(82, 82, 82) : darkTheme ? Color.FromArgb(148, 163, 184) : Color.FromArgb(100, 116, 139))
                : accentColor;

            using var bitmap = new Bitmap(size, size);
            using (var g = Graphics.FromImage(bitmap))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.Clear(Color.Transparent);

                if (alarmFlashInvert)
                {
                    int mixMax = isOled ? 212 : 255;
                    Color flashColor = Color.FromArgb(
                        255,
                        Math.Min(mixMax, (effectiveAccent.R + mixMax) / 2),
                        Math.Min(mixMax, (effectiveAccent.G + mixMax) / 2),
                        Math.Min(mixMax, (effectiveAccent.B + mixMax) / 2));
                    using var flashBrush = new SolidBrush(flashColor);
                    g.FillEllipse(flashBrush, 2, 2, size - 4, size - 4);
                }
                else
                {
                    using var fillBrush = new SolidBrush(effectiveAccent);
                    g.FillEllipse(fillBrush, 2, 2, size - 4, size - 4);
                }
            }

            IntPtr hIcon = bitmap.GetHicon();
            try
            {
                using var rawIcon = Icon.FromHandle(hIcon);
                return (Icon)rawIcon.Clone();
            }
            finally
            {
                DestroyIcon(hIcon);
            }
        }
    }
}
