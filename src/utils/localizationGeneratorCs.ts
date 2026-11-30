export const localizationServiceCs = `using System;
using System.Collections.Generic;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using LibreBar11.Models;

namespace LibreBar11.Services
{
    public static class L
    {
        private static string _currentCode = "cs";

        public static string CurrentCode => _currentCode;

        public static string ResolveLanguageCode(AppLanguage lang)
        {
            if (lang != AppLanguage.Auto)
            {
                return lang switch
                {
                    AppLanguage.Cs => "cs",
                    AppLanguage.Sk => "sk",
                    AppLanguage.Pl => "pl",
                    AppLanguage.En => "en",
                    AppLanguage.De => "de",
                    AppLanguage.Es => "es",
                    _ => "en"
                };
            }

            string iso = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName.ToLowerInvariant();
            if (string.IsNullOrEmpty(iso) || iso == "iv")
                iso = CultureInfo.InstalledUICulture.TwoLetterISOLanguageName.ToLowerInvariant();

            return iso switch
            {
                "cs" => "cs",
                "sk" => "sk",
                "pl" => "pl",
                "de" => "de",
                "es" => "es",
                _ => "en"
            };
        }

        public static void SetLanguage(AppLanguage lang)
        {
            _currentCode = ResolveLanguageCode(lang);
        }

        public static string T(string key)
        {
            if (Strings.TryGetValue(_currentCode, out var map) && map.TryGetValue(key, out var val))
                return val;
            if (Strings["cs"].TryGetValue(key, out var fallbackCs))
                return fallbackCs;
            return key;
        }

        public static string F(string key, params object[] args)
        {
            try
            {
                return string.Format(CultureInfo.InvariantCulture, T(key), args);
            }
            catch
            {
                return T(key);
            }
        }

        public static string TrendLabel(int trendArrow) => trendArrow switch
        {
            1 => T("Trend1"),
            2 => T("Trend2"),
            4 => T("Trend4"),
            5 => T("Trend5"),
            _ => T("Trend3")
        };

        public static (string Compact, string Long) FormatAge(TimeSpan span, AgeDisplayMode mode)
        {
            if (span.TotalSeconds < 0) span = TimeSpan.Zero;

            if (mode == AgeDisplayMode.Seconds && span.TotalSeconds < 60)
            {
                int sec = (int)span.TotalSeconds;
                string c = F("AgeCompactSec", sec);
                return (c, F("AgeLongSec", sec));
            }

            if (span.TotalMinutes < 60)
            {
                int min = (int)Math.Floor(span.TotalMinutes);
                string c = F("AgeCompactMin", min);
                return (c, F("AgeLongMin", min));
            }

            int hrs = (int)span.TotalHours;
            int rem = span.Minutes;
            string compact = rem > 0 ? F("AgeCompactHrMin", hrs, rem) : F("AgeCompactHr", hrs);
            string lng = rem > 0 ? F("AgeLongHrMin", hrs, rem) : F("AgeLongHr", hrs);
            return (compact, lng);
        }

        public static void PopulateLanguageCombo(ComboBox combo)
        {
            combo.Items.Clear();
            var items = new (string Code, string Label)[]
            {
                ("auto", T("LangAutoOption")),
                ("cs", "Čeština"),
                ("sk", "Slovenčina"),
                ("pl", "Polski"),
                ("en", "English"),
                ("de", "Deutsch"),
                ("es", "Español")
            };

            foreach (var (code, label) in items)
            {
                var panel = new StackPanel
                {
                    Orientation = Orientation.Horizontal,
                    VerticalAlignment = VerticalAlignment.Center
                };
                panel.Children.Add(CreateFlagIcon(code));
                panel.Children.Add(new TextBlock
                {
                    Text = label,
                    Margin = new Thickness(8, 0, 0, 0),
                    VerticalAlignment = VerticalAlignment.Center
                });

                combo.Items.Add(new ComboBoxItem
                {
                    Tag = code,
                    Content = panel
                });
            }
        }

        public static AppLanguage GetSelectedLanguage(ComboBox combo)
        {
            if (combo.SelectedItem is ComboBoxItem item && item.Tag is string tag)
            {
                return tag switch
                {
                    "cs" => AppLanguage.Cs,
                    "sk" => AppLanguage.Sk,
                    "pl" => AppLanguage.Pl,
                    "en" => AppLanguage.En,
                    "de" => AppLanguage.De,
                    "es" => AppLanguage.Es,
                    _ => AppLanguage.Auto
                };
            }
            return AppLanguage.Auto;
        }

        public static void SelectLanguage(ComboBox combo, AppLanguage lang)
        {
            string target = lang switch
            {
                AppLanguage.Cs => "cs",
                AppLanguage.Sk => "sk",
                AppLanguage.Pl => "pl",
                AppLanguage.En => "en",
                AppLanguage.De => "de",
                AppLanguage.Es => "es",
                _ => "auto"
            };
            for (int i = 0; i < combo.Items.Count; i++)
            {
                if (combo.Items[i] is ComboBoxItem item && string.Equals(item.Tag as string, target, StringComparison.Ordinal))
                {
                    combo.SelectedIndex = i;
                    return;
                }
            }
            if (combo.Items.Count > 0) combo.SelectedIndex = 0;
        }

        private static Brush Solid(byte r, byte g, byte b)
        {
            var brush = new SolidColorBrush(Color.FromRgb(r, g, b));
            brush.Freeze();
            return brush;
        }

        public static UIElement CreateFlagIcon(string code)
        {
            var canvas = new Canvas { Width = 18, Height = 12, ClipToBounds = true };

            void Rect(double x, double y, double w, double h, Brush fill)
            {
                var rect = new Rectangle { Width = w, Height = h, Fill = fill };
                Canvas.SetLeft(rect, x);
                Canvas.SetTop(rect, y);
                canvas.Children.Add(rect);
            }

            switch (code)
            {
                case "cs":
                    Rect(0, 0, 18, 6, Solid(255, 255, 255));
                    Rect(0, 6, 18, 6, Solid(215, 20, 26));
                    canvas.Children.Add(new Polygon
                    {
                        Points = new PointCollection { new Point(0, 0), new Point(9, 6), new Point(0, 12) },
                        Fill = Solid(17, 69, 126)
                    });
                    break;
                case "sk":
                    Rect(0, 0, 18, 4, Solid(255, 255, 255));
                    Rect(0, 4, 18, 4, Solid(11, 78, 162));
                    Rect(0, 8, 18, 4, Solid(238, 28, 37));
                    Rect(3.5, 3, 4, 5.5, Solid(238, 28, 37));
                    Rect(5, 3.8, 1, 3.8, Solid(255, 255, 255));
                    Rect(4, 5.1, 3, 0.9, Solid(255, 255, 255));
                    break;
                case "pl":
                    Rect(0, 0, 18, 6, Solid(255, 255, 255));
                    Rect(0, 6, 18, 6, Solid(220, 20, 60));
                    break;
                case "en":
                    Rect(0, 0, 18, 12, Solid(1, 33, 105));
                    canvas.Children.Add(new Line { X1 = 0, Y1 = 0, X2 = 18, Y2 = 12, Stroke = Solid(255, 255, 255), StrokeThickness = 2.2 });
                    canvas.Children.Add(new Line { X1 = 18, Y1 = 0, X2 = 0, Y2 = 12, Stroke = Solid(255, 255, 255), StrokeThickness = 2.2 });
                    canvas.Children.Add(new Line { X1 = 0, Y1 = 0, X2 = 18, Y2 = 12, Stroke = Solid(200, 16, 46), StrokeThickness = 1.0 });
                    canvas.Children.Add(new Line { X1 = 18, Y1 = 0, X2 = 0, Y2 = 12, Stroke = Solid(200, 16, 46), StrokeThickness = 1.0 });
                    Rect(7.5, 0, 3, 12, Solid(255, 255, 255));
                    Rect(0, 4.5, 18, 3, Solid(255, 255, 255));
                    Rect(8.2, 0, 1.6, 12, Solid(200, 16, 46));
                    Rect(0, 5.2, 18, 1.6, Solid(200, 16, 46));
                    break;
                case "de":
                    Rect(0, 0, 18, 4, Solid(20, 24, 31));
                    Rect(0, 4, 18, 4, Solid(221, 0, 0));
                    Rect(0, 8, 18, 4, Solid(255, 206, 0));
                    break;
                case "es":
                    Rect(0, 0, 18, 3, Solid(170, 21, 27));
                    Rect(0, 3, 18, 6, Solid(241, 191, 0));
                    Rect(0, 9, 18, 3, Solid(170, 21, 27));
                    Rect(3.5, 4.3, 2.2, 3.4, Solid(170, 21, 27));
                    break;
                default:
                    Rect(0, 0, 18, 12, Solid(45, 95, 139));
                    var globe = new Ellipse { Width = 8, Height = 8, Stroke = Solid(224, 242, 254), StrokeThickness = 1 };
                    Canvas.SetLeft(globe, 5);
                    Canvas.SetTop(globe, 2);
                    canvas.Children.Add(globe);
                    canvas.Children.Add(new Line { X1 = 5, Y1 = 6, X2 = 13, Y2 = 6, Stroke = Solid(224, 242, 254), StrokeThickness = 0.9 });
                    canvas.Children.Add(new Line { X1 = 9, Y1 = 2, X2 = 9, Y2 = 10, Stroke = Solid(224, 242, 254), StrokeThickness = 0.9 });
                    break;
            }

            return new Border
            {
                Width = 18,
                Height = 12,
                CornerRadius = new CornerRadius(2),
                BorderBrush = new SolidColorBrush(Color.FromArgb(65, 148, 163, 184)),
                BorderThickness = new Thickness(0.6),
                ClipToBounds = true,
                Child = canvas,
                VerticalAlignment = VerticalAlignment.Center
            };
        }

        private static readonly Dictionary<string, Dictionary<string, string>> Strings = new()
        {
            ["cs"] = new()
            {
                ["LangAutoOption"] = "Automaticky (dle Windows)",
                ["TabData"] = "Data",
                ["TabSettings"] = "Nastavení",
                ["TabAbout"] = "O aplikaci",
                ["KpiCurrentLabel"] = "Aktuální glykémie",
                ["KpiWaiting"] = "Čekám na data",
                ["KpiTrendDeltaTitle"] = "Trend a změna",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Čas v rozmezí ({0} h)",
                ["KpiTirSub"] = "Pod: {0} % · Nad: {1} %",
                ["KpiAgeTitle"] = "Stáří hodnoty",
                ["StatusInRange"] = "V cílovém rozmezí",
                ["StatusLow"] = "▼ Pod cílovým rozmezím",
                ["StatusHigh"] = "▲ Nad cílovým rozmezím",
                ["OlderThanMin"] = "Starší než {0} min",
                ["ChartHeader"] = "{0}hodinový trend · Cílové rozmezí {1}–{2} {3}",
                ["DataFooterReady"] = "Připraveno",
                ["DataFooterFillCreds"] = "Vyplňte přihlašovací údaje LibreLinkUp v záložce Nastavení.",
                ["DataFooterUpdated"] = "Aktualizováno {0}",
                ["DataFooterUpdatedDay"] = "Aktualizováno {0} · Senzor Den {1}/14",
                ["DataFooterError"] = "Chyba: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Čekám na data",
                ["TrayError"] = "LibreBar 11 — Chyba připojení",
                ["MenuOpenApp"] = "Otevřít LibreBar 11",
                ["MenuSnoozeAlarm"] = "Odložit alarm",
                ["MenuSettings"] = "Nastavení",
                ["MenuRefreshNow"] = "Obnovit ihned",
                ["MenuExit"] = "Ukončit",
                ["AlarmLowPrefix"] = "Alarm nízké glykémie",
                ["AlarmHighPrefix"] = "Alarm vysoké glykémie",
                ["AlarmBannerLow"] = "▼ Alarm nízké glykémie ({0} {1})",
                ["AlarmBannerHigh"] = "▲ Alarm vysoké glykémie ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Do návratu do cílového rozmezí",
                ["AlarmSnoozeMinutesTitle"] = "Odložit alarm na {0} min",
                ["AlarmSnoozeMinutesSub"] = "Znovu upozorní, pokud hodnota zůstane mimo rozmezí",
                ["AlarmBannerAckSub"] = "Alarm je odložený do návratu glykémie do cílového rozmezí.",
                ["AlarmBannerSnoozedSub"] = "Alarm je aktuálně odložen do {0} (znovu upozorní za cca {1} min).",
                ["AlarmBannerBlinkingSub"] = "Blikání je aktivní. Můžete jej odložit nebo kliknout na widget.",
                ["SecConnection"] = "Připojení LibreLinkUp (účet sledujícího)",
                ["BadgeConnected"] = "· Připojeno",
                ["BadgeDisconnected"] = "· Nepřipojeno",
                ["ConnErrShort"] = "Chyba připojení",
                ["LblEmail"] = "E-mail LibreLinkUp",
                ["LblPassword"] = "Heslo",
                ["LblRegion"] = "Region",
                ["SecWidgetProps"] = "Vlastnosti widgetu",
                ["LblWidgetSize"] = "Velikost widgetu",
                ["SizeStandard"] = "Standardní",
                ["SizeCompact"] = "Kompaktní",
                ["LblPlacement"] = "Umístění",
                ["PlaceBoth"] = "Vlevo na liště + Tray",
                ["PlaceLeft"] = "Pouze vlevo na liště",
                ["PlaceTray"] = "Pouze ikona u hodin",
                ["LblOffsetPx"] = "Posun zleva (px)",
                ["ChkShowUnit"] = "Zobrazovat jednotku ({0})",
                ["ChkShowAge"] = "Zobrazovat stáří hodnoty",
                ["LblAgeFormat"] = "Formát stáří hodnoty",
                ["AgeOptMin"] = "Po minutách (např. 0 m)",
                ["AgeOptSec"] = "Po vteřinách (např. 23 s)",
                ["ChkEnableStaleGray"] = "Zešednout text při staré hodnotě",
                ["LblStaleMin"] = "Zešednutí starých dat po (min)",
                ["SecTargetsChart"] = "Cílové rozmezí a graf",
                ["LblUnits"] = "Jednotky",
                ["LblPollSec"] = "Interval obnovy (s)",
                ["LblTargetLow"] = "Cílové rozmezí od ({0})",
                ["LblTargetHigh"] = "Cílové rozmezí do ({0})",
                ["LblChartHours"] = "Délka grafu (1–24 h)",
                ["SecAlarms"] = "Alarmy a blikání na liště",
                ["LblAlarmLow"] = "Alarm nízké glykémie ({0})",
                ["LblAlarmHigh"] = "Alarm vysoké glykémie ({0})",
                ["LblSnoozeMin"] = "Odložení alarmu (min)",
                ["ChkBlinkAlarm"] = "Blikat při překročení prahů alarmu",
                ["SecGeneral"] = "Obecné, motiv a jazyk",
                ["LblLanguage"] = "Jazyk aplikace",
                ["LblTheme"] = "Motiv aplikace",
                ["ThemeAuto"] = "Automaticky",
                ["ThemeDark"] = "Tmavý",
                ["ThemeLight"] = "Světlý",
                ["ChkShowNameHeader"] = "Zobrazovat jméno v horním panelu",
                ["ChkAutoStart"] = "Spouštět automaticky po startu Windows 11",
                ["BtnRunWizard"] = "Spustit průvodce nastavením",
                ["BtnSave"] = "Uložit",
                ["BtnSaveConnect"] = "Uložit a připojit",
                ["BtnRefresh"] = "Obnovit data",
                ["BtnRefreshTip"] = "Okamžitě stáhne aktuální hodnotu z LibreLinkUp mimo pravidelný interval.",
                ["BtnExit"] = "Ukončit aplikaci",
                ["MsgSaved"] = "✓ Nastavení uloženo",
                ["AboutDesc"] = "Nativní zobrazovač glykémie ze senzoru FreeStyle Libre 2+ na hlavní lištu Windows 11.",
                ["AboutStoryTitle"] = "Jak aplikace vznikla",
                ["AboutStoryBody"] = "Aplikace vznikla pro uživatele senzorů FreeStyle Libre 2+, kteří chtějí mít aktuální hodnotu glykémie a trend neustále na očích při práci na PC s Windows 11 – bez nutnosti otevírat telefon.",
                ["AboutLinksTitle"] = "Odkazy a podpora dalšího vývoje",
                ["AboutWebBtn"] = "Web projektu (doplnit URL)",
                ["AboutSupportBtn"] = "Podpořit vývoj (doplnit odkaz)",
                ["AboutNoticeTitle"] = "Připojení a důležité upozornění",
                ["AboutSensorWaiting"] = "Senzor: čekám na připojení k LibreLinkUp",
                ["AboutSensorSummary"] = "Aktivní pacient: {0} · Den {1} / 14",
                ["AboutSensorSummarySn"] = "Aktivní pacient: {0} · Den {1} / 14 · Senzor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 slouží pouze pro informativní zobrazení hodnot přebíraných z účtu sledujícího LibreLinkUp. Nenahrazuje oficiální aplikaci FreeStyle Libre ani lékařské rozhodování a zvukové alarmy v mobilním telefonu.",
                ["Trend1"] = "Rychle klesá",
                ["Trend2"] = "Mírně klesá",
                ["Trend3"] = "Stabilní",
                ["Trend4"] = "Mírně stoupá",
                ["Trend5"] = "Rychle stoupá",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "před {0} s",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "před {0} min",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "před {0} h",
                ["AgeLongHrMin"] = "před {0} h {1} m",
                ["Err429"] = "Účet LibreLinkUp je dočasně uzamčen po opakovaných pokusech. Počkejte 5 minut.",
                ["Err4"] = "Potvrďte podmínky použití v mobilní aplikaci LibreLinkUp.",
                ["Err2"] = "Neplatný e-mail nebo heslo (použijte účet sledujícího z LibreLinkUp).",
                ["ErrStatus"] = "Přihlášení selhalo (stav {0}).",
                ["ErrNoConn"] = "Na účtu LibreLinkUp není sdílen žádný senzor.",
                ["ErrWarmup"] = "Senzor zatím neposílá aktivní měření (zahřívání senzoru).",
                ["ErrMissingCreds"] = "Zadejte e-mail a heslo účtu sledujícího LibreLinkUp.",
                ["WizHeader"] = "Průvodce prvním spuštěním",
                ["WizStep1Title"] = "Vítejte v LibreBar 11",
                ["WizStep1Sub"] = "Nejprve vyberte jazyk, vzhled lišty a preferované jednotky glykémie.",
                ["WizStep1Btn"] = "Pokračovat k přihlášení",
                ["WizStep2Title"] = "Připojení k LibreLinkUp",
                ["WizStep2Sub"] = "Zadejte přihlašovací údaje účtu sledujícího (Follower) vytvořeného v aplikaci LibreLinkUp.",
                ["WizConnecting"] = "Připojuji se k LibreLinkUp...",
                ["WizStep2Btn"] = "Připojit a zobrazit hodnotu",
                ["WizBack"] = "Zpět",
                ["WizStep3Title"] = "Skvělé! Glykémii už vidíte na liště",
                ["WizStep3Sub"] = "Aplikace již běží na hlavní liště Windows 11. Chcete si nyní v 3 krátkých krocích projít vlastnosti widgetu, alarmy a graf, nebo ji začít rovnou používat?",
                ["WizStep3Reading"] = "Aktuální hodnota: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Projít nastavení (3 kroky)",
                ["WizStep3DoneBtn"] = "Dokončit a začít používat",
                ["WizStep4Title"] = "Krok 1/3 · Vlastnosti widgetu",
                ["WizStep4Sub"] = "Změny se okamžitě projeví na liště – vyzkoušejte velikost Kompaktní vs. Standardní.",
                ["WizStep5Title"] = "Krok 2/3 · Cílové rozmezí a alarmy",
                ["WizStep5Sub"] = "Nastavte bezpečné hranice a zda má widget při překročení alarmu blikat.",
                ["WizStep6Title"] = "Krok 3/3 · Graf a spuštění se systémem",
                ["WizStep6Sub"] = "Dolaďte délku grafu, interval obnovy a automatické spuštění po startu Windows 11.",
                ["WizNext"] = "Další",
                ["WizSkip"] = "Přeskočit",
                ["WizFinish"] = "Uložit a dokončit"
            },
            ["sk"] = new()
            {
                ["LangAutoOption"] = "Automaticky (podľa Windows)",
                ["TabData"] = "Dáta",
                ["TabSettings"] = "Nastavenia",
                ["TabAbout"] = "O aplikácii",
                ["KpiCurrentLabel"] = "Aktuálna glykémia",
                ["KpiWaiting"] = "Čakám na dáta",
                ["KpiTrendDeltaTitle"] = "Trend a zmena",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Čas v rozmedzí ({0} h)",
                ["KpiTirSub"] = "Pod: {0} % · Nad: {1} %",
                ["KpiAgeTitle"] = "Vek hodnoty",
                ["StatusInRange"] = "V cieľovom rozmedzí",
                ["StatusLow"] = "▼ Pod cieľovým rozmedzím",
                ["StatusHigh"] = "▲ Nad cieľovým rozmedzím",
                ["OlderThanMin"] = "Staršie ako {0} min",
                ["ChartHeader"] = "{0}-hodinový trend · Cieľové rozmedzie {1}–{2} {3}",
                ["DataFooterReady"] = "Pripravené",
                ["DataFooterFillCreds"] = "Vyplňte prihlasovacie údaje LibreLinkUp v záložke Nastavenia.",
                ["DataFooterUpdated"] = "Aktualizované {0}",
                ["DataFooterUpdatedDay"] = "Aktualizované {0} · Senzor Deň {1}/14",
                ["DataFooterError"] = "Chyba: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Čakám na dáta",
                ["TrayError"] = "LibreBar 11 — Chyba pripojenia",
                ["MenuOpenApp"] = "Otvoriť LibreBar 11",
                ["MenuSnoozeAlarm"] = "Odložiť alarm",
                ["MenuSettings"] = "Nastavenia",
                ["MenuRefreshNow"] = "Obnoviť ihneď",
                ["MenuExit"] = "Ukončiť",
                ["AlarmLowPrefix"] = "Alarm nízkej glykémie",
                ["AlarmHighPrefix"] = "Alarm vysokej glykémie",
                ["AlarmBannerLow"] = "▼ Alarm nízkej glykémie ({0} {1})",
                ["AlarmBannerHigh"] = "▲ Alarm vysokej glykémie ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Do návratu do cieľového rozmedzia",
                ["AlarmSnoozeMinutesTitle"] = "Odložiť alarm na {0} min",
                ["AlarmSnoozeMinutesSub"] = "Znova upozorní, ak hodnota zostane mimo rozmedzia",
                ["AlarmBannerAckSub"] = "Alarm je odložený do návratu glykémie do cieľového rozmedzia.",
                ["AlarmBannerSnoozedSub"] = "Alarm je odložený do {0} (znova upozorní o cca {1} min).",
                ["AlarmBannerBlinkingSub"] = "Blikanie je aktívne. Môžete ho odložiť alebo kliknúť na widget.",
                ["SecConnection"] = "Pripojenie LibreLinkUp (účet sledujúceho)",
                ["BadgeConnected"] = "· Pripojené",
                ["BadgeDisconnected"] = "· Nepripojené",
                ["ConnErrShort"] = "Chyba pripojenia",
                ["LblEmail"] = "E-mail LibreLinkUp",
                ["LblPassword"] = "Heslo",
                ["LblRegion"] = "Región",
                ["SecWidgetProps"] = "Vlastnosti widgetu",
                ["LblWidgetSize"] = "Veľkosť widgetu",
                ["SizeStandard"] = "Štandardná",
                ["SizeCompact"] = "Kompaktná",
                ["LblPlacement"] = "Umiestnenie",
                ["PlaceBoth"] = "Vľavo na lište + Tray",
                ["PlaceLeft"] = "Iba vľavo na lište",
                ["PlaceTray"] = "Iba ikona pri hodinách",
                ["LblOffsetPx"] = "Posun zľava (px)",
                ["ChkShowUnit"] = "Zobrazovať jednotku ({0})",
                ["ChkShowAge"] = "Zobrazovať vek hodnoty",
                ["LblAgeFormat"] = "Formát veku hodnoty",
                ["AgeOptMin"] = "Po minútach (napr. 0 m)",
                ["AgeOptSec"] = "Po sekundách (napr. 23 s)",
                ["ChkEnableStaleGray"] = "Zošednúť text pri starej hodnote",
                ["LblStaleMin"] = "Zošednutie starých dát po (min)",
                ["SecTargetsChart"] = "Cieľové rozmedzie a graf",
                ["LblUnits"] = "Jednotky",
                ["LblPollSec"] = "Interval obnovy (s)",
                ["LblTargetLow"] = "Cieľové rozmedzie od ({0})",
                ["LblTargetHigh"] = "Cieľové rozmedzie do ({0})",
                ["LblChartHours"] = "Dĺžka grafu (1–24 h)",
                ["SecAlarms"] = "Alarmy a blikanie na lište",
                ["LblAlarmLow"] = "Alarm nízkej glykémie ({0})",
                ["LblAlarmHigh"] = "Alarm vysokej glykémie ({0})",
                ["LblSnoozeMin"] = "Odloženie alarmu (min)",
                ["ChkBlinkAlarm"] = "Blikať pri prekročení prahov alarmu",
                ["SecGeneral"] = "Všeobecné, motív a jazyk",
                ["LblLanguage"] = "Jazyk aplikácie",
                ["LblTheme"] = "Motív aplikácie",
                ["ThemeAuto"] = "Automaticky",
                ["ThemeDark"] = "Tmavý",
                ["ThemeLight"] = "Svetlý",
                ["ChkShowNameHeader"] = "Zobrazovať meno v hornom paneli",
                ["ChkAutoStart"] = "Spúšťať automaticky po štarte Windows 11",
                ["BtnRunWizard"] = "Spustiť sprievodcu nastavením",
                ["BtnSave"] = "Uložiť",
                ["BtnSaveConnect"] = "Uložiť a pripojiť",
                ["BtnRefresh"] = "Obnoviť dáta",
                ["BtnRefreshTip"] = "Okamžite stiahne aktuálnu hodnotu z LibreLinkUp.",
                ["BtnExit"] = "Ukončiť aplikáciu",
                ["MsgSaved"] = "✓ Nastavenia uložené",
                ["AboutDesc"] = "Natívny zobrazovač glykémie zo senzora FreeStyle Libre 2+ na hlavnú lištu Windows 11.",
                ["AboutStoryTitle"] = "Ako aplikácia vznikla",
                ["AboutStoryBody"] = "Aplikácia vznikla pre používateľov senzorov FreeStyle Libre 2+, ktorí chcú mať aktuálnu hodnotu glykémie a trend neustále na očiach pri práci na PC s Windows 11.",
                ["AboutLinksTitle"] = "Odkazy a podpora ďalšieho vývoja",
                ["AboutWebBtn"] = "Web projektu (doplniť URL)",
                ["AboutSupportBtn"] = "Podporiť vývoj (doplniť odkaz)",
                ["AboutNoticeTitle"] = "Pripojenie a dôležité upozornenie",
                ["AboutSensorWaiting"] = "Senzor: čakám na pripojenie k LibreLinkUp",
                ["AboutSensorSummary"] = "Aktívny pacient: {0} · Deň {1} / 14",
                ["AboutSensorSummarySn"] = "Aktívny pacient: {0} · Deň {1} / 14 · Senzor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 slúži len na informatívne zobrazovanie hodnôt z účtu sledujúceho LibreLinkUp. Nenahrádza oficiálnu aplikáciu FreeStyle Libre ani lekárske rozhodovanie.",
                ["Trend1"] = "Rýchlo klesá",
                ["Trend2"] = "Mierne klesá",
                ["Trend3"] = "Stabilný",
                ["Trend4"] = "Mierne stúpa",
                ["Trend5"] = "Rýchlo stúpa",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "pred {0} s",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "pred {0} min",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "pred {0} h",
                ["AgeLongHrMin"] = "pred {0} h {1} m",
                ["Err429"] = "Účet LibreLinkUp je dočasne uzamknutý. Počkajte prosím 5 minút.",
                ["Err4"] = "Potvrďte podmienky používania v mobilnej aplikácii LibreLinkUp.",
                ["Err2"] = "Neplatný e-mail alebo heslo (použite účet sledujúceho LibreLinkUp).",
                ["ErrStatus"] = "Prihlásenie zlyhalo (stav {0}).",
                ["ErrNoConn"] = "Na účte LibreLinkUp nie je zdieľaný žiadny senzor.",
                ["ErrWarmup"] = "Senzor zatiaľ neposiela aktívne meranie.",
                ["ErrMissingCreds"] = "Zadajte e-mail a heslo účtu sledujúceho LibreLinkUp.",
                ["WizHeader"] = "Sprievodca prvým spustením",
                ["WizStep1Title"] = "Vitajte v LibreBar 11",
                ["WizStep1Sub"] = "Najprv vyberte jazyk, vzhľad lišty a preferované jednotky glykémie.",
                ["WizStep1Btn"] = "Pokračovať na prihlásenie",
                ["WizStep2Title"] = "Pripojenie k LibreLinkUp",
                ["WizStep2Sub"] = "Zadajte prihlasovacie údaje účtu sledujúceho (Follower) vytvoreného v aplikácii LibreLinkUp.",
                ["WizConnecting"] = "Pripájam sa k LibreLinkUp...",
                ["WizStep2Btn"] = "Pripojiť a zobraziť hodnotu",
                ["WizBack"] = "Späť",
                ["WizStep3Title"] = "Skvelé! Glykémiu už vidíte na lište",
                ["WizStep3Sub"] = "Aplikácia už beží na hlavnej lište Windows 11. Chcete si prejsť 3 krátke kroky doladenia, alebo ju začať hneď používať?",
                ["WizStep3Reading"] = "Aktuálna hodnota: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Prejsť nastavenia (3 kroky)",
                ["WizStep3DoneBtn"] = "Dokončiť a začať používať",
                ["WizStep4Title"] = "Krok 1/3 · Vlastnosti widgetu",
                ["WizStep4Sub"] = "Zmeny sa okamžite prejavia na lište – vyskúšajte veľkosť Kompaktná vs. Štandardná.",
                ["WizStep5Title"] = "Krok 2/3 · Cieľové rozmedzie a alarmy",
                ["WizStep5Sub"] = "Nastavte bezpečné hranice a či má widget pri prekročení alarmu blikať.",
                ["WizStep6Title"] = "Krok 3/3 · Graf a spustenie so systémom",
                ["WizStep6Sub"] = "Dolaďte dĺžku grafu, interval obnovy a automatické spustenie po štarte Windows 11.",
                ["WizNext"] = "Ďalej",
                ["WizSkip"] = "Preskočiť",
                ["WizFinish"] = "Uložiť a dokončiť"
            },
            ["pl"] = new()
            {
                ["LangAutoOption"] = "Automatycznie (wg Windows)",
                ["TabData"] = "Dane",
                ["TabSettings"] = "Ustawienia",
                ["TabAbout"] = "O aplikacji",
                ["KpiCurrentLabel"] = "Aktualna glikemia",
                ["KpiWaiting"] = "Oczekiwanie na dane",
                ["KpiTrendDeltaTitle"] = "Trend i zmiana",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Czas w zakresie ({0} h)",
                ["KpiTirSub"] = "Poniżej: {0} % · Powyżej: {1} %",
                ["KpiAgeTitle"] = "Wiek odczytu",
                ["StatusInRange"] = "W zakresie docelowym",
                ["StatusLow"] = "▼ Poniżej zakresu docelowego",
                ["StatusHigh"] = "▲ Powyżej zakresu docelowego",
                ["OlderThanMin"] = "Starsze niż {0} min",
                ["ChartHeader"] = "Trend {0}-godzinny · Zakres docelowy {1}–{2} {3}",
                ["DataFooterReady"] = "Gotowe",
                ["DataFooterFillCreds"] = "Wpisz dane logowania LibreLinkUp w zakładce Ustawienia.",
                ["DataFooterUpdated"] = "Zaktualizowano {0}",
                ["DataFooterUpdatedDay"] = "Zaktualizowano {0} · Sensor Dzień {1}/14",
                ["DataFooterError"] = "Błąd: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Oczekiwanie na dane",
                ["TrayError"] = "LibreBar 11 — Błąd połączenia",
                ["MenuOpenApp"] = "Otwórz LibreBar 11",
                ["MenuSnoozeAlarm"] = "Wycisz alarm",
                ["MenuSettings"] = "Ustawienia",
                ["MenuRefreshNow"] = "Odśwież teraz",
                ["MenuExit"] = "Zamknij",
                ["AlarmLowPrefix"] = "Alarm niskiej glikemii",
                ["AlarmHighPrefix"] = "Alarm wysokiej glikemii",
                ["AlarmBannerLow"] = "▼ Alarm niskiej glikemii ({0} {1})",
                ["AlarmBannerHigh"] = "▲ Alarm wysokiej glikemii ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Do powrotu do zakresu docelowego",
                ["AlarmSnoozeMinutesTitle"] = "Wycisz alarm na {0} min",
                ["AlarmSnoozeMinutesSub"] = "Ponowi alert, jeśli wartość pozostanie poza zakresem",
                ["AlarmBannerAckSub"] = "Alarm wyciszony do powrotu glikemii do zakresu docelowego.",
                ["AlarmBannerSnoozedSub"] = "Alarm wyciszony do {0} (przypomnienie za ok. {1} min).",
                ["AlarmBannerBlinkingSub"] = "Miganie jest aktywne. Możesz je wyciszyć tutaj lub kliknąć widżet.",
                ["SecConnection"] = "Połączenie LibreLinkUp (konto obserwującego)",
                ["BadgeConnected"] = "· Połączono",
                ["BadgeDisconnected"] = "· Rozłączono",
                ["ConnErrShort"] = "Błąd połączenia",
                ["LblEmail"] = "E-mail LibreLinkUp",
                ["LblPassword"] = "Hasło",
                ["LblRegion"] = "Region",
                ["SecWidgetProps"] = "Właściwości widżetu",
                ["LblWidgetSize"] = "Rozmiar widżetu",
                ["SizeStandard"] = "Standardowy",
                ["SizeCompact"] = "Kompaktowy",
                ["LblPlacement"] = "Położenie",
                ["PlaceBoth"] = "Po lewej + zasobnik",
                ["PlaceLeft"] = "Tylko po lewej na pasku",
                ["PlaceTray"] = "Tylko ikona w zasobniku",
                ["LblOffsetPx"] = "Przesunięcie z lewej (px)",
                ["ChkShowUnit"] = "Pokaż jednostkę ({0})",
                ["ChkShowAge"] = "Pokaż wiek odczytu",
                ["LblAgeFormat"] = "Format wieku odczytu",
                ["AgeOptMin"] = "Co minutę (np. 0 m)",
                ["AgeOptSec"] = "Co sekundę (np. 23 s)",
                ["ChkEnableStaleGray"] = "Wyszarz tekst dla nieaktualnych danych",
                ["LblStaleMin"] = "Wyszarz stare dane po (min)",
                ["SecTargetsChart"] = "Zakres docelowy i wykres",
                ["LblUnits"] = "Jednostki",
                ["LblPollSec"] = "Interwał odświeżania (s)",
                ["LblTargetLow"] = "Zakres docelowy od ({0})",
                ["LblTargetHigh"] = "Zakres docelowy do ({0})",
                ["LblChartHours"] = "Długość wykresu (1–24 h)",
                ["SecAlarms"] = "Alarmy i miganie na pasku",
                ["LblAlarmLow"] = "Alarm niskiej glikemii ({0})",
                ["LblAlarmHigh"] = "Alarm wysokiej glikemii ({0})",
                ["LblSnoozeMin"] = "Drzemka alarmu (min)",
                ["ChkBlinkAlarm"] = "Migaj po przekroczeniu progów alarmu",
                ["SecGeneral"] = "Ogólne, motyw i język",
                ["LblLanguage"] = "Język aplikacji",
                ["LblTheme"] = "Motyw aplikacji",
                ["ThemeAuto"] = "Automatycznie",
                ["ThemeDark"] = "Ciemny",
                ["ThemeLight"] = "Jasny",
                ["ChkShowNameHeader"] = "Pokaż imię w górnym pasku",
                ["ChkAutoStart"] = "Uruchamiaj automatycznie ze startem Windows 11",
                ["BtnRunWizard"] = "Uruchom kreator ustawień",
                ["BtnSave"] = "Zapisz",
                ["BtnSaveConnect"] = "Zapisz i połącz",
                ["BtnRefresh"] = "Odśwież dane",
                ["BtnRefreshTip"] = "Natychmiast pobiera aktualny odczyt z LibreLinkUp.",
                ["BtnExit"] = "Zamknij aplikację",
                ["MsgSaved"] = "✓ Zapisano ustawienia",
                ["AboutDesc"] = "Natywny monitor glikemii FreeStyle Libre 2+ na pasek zadań Windows 11.",
                ["AboutStoryTitle"] = "Jak powstała aplikacja",
                ["AboutStoryBody"] = "Aplikacja stworzona dla użytkowników sensorów FreeStyle Libre 2+, którzy chcą mieć glikemię i trend zawsze na oku na komputerze z Windows 11.",
                ["AboutLinksTitle"] = "Linki i wsparcie rozwoju",
                ["AboutWebBtn"] = "Strona projektu",
                ["AboutSupportBtn"] = "Wesprzyj rozwój",
                ["AboutNoticeTitle"] = "Połączenie i ważne ostrzeżenie",
                ["AboutSensorWaiting"] = "Sensor: oczekiwanie na połączenie z LibreLinkUp",
                ["AboutSensorSummary"] = "Aktywny pacjent: {0} · Dzień {1} / 14",
                ["AboutSensorSummarySn"] = "Aktywny pacjent: {0} · Dzień {1} / 14 · Sensor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 służy wyłącznie do celów informacyjnych z konta obserwującego LibreLinkUp. Nie zastępuje oficjalnej aplikacji FreeStyle Libre ani alarmów w telefonie.",
                ["Trend1"] = "Szybko spada",
                ["Trend2"] = "Lekko spada",
                ["Trend3"] = "Stabilny",
                ["Trend4"] = "Lekko rośnie",
                ["Trend5"] = "Szybko rośnie",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "{0} s temu",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "{0} min temu",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "{0} h temu",
                ["AgeLongHrMin"] = "{0} h {1} m temu",
                ["Err429"] = "Konto LibreLinkUp jest tymczasowo zablokowane. Odczekaj 5 minut.",
                ["Err4"] = "Zaakceptuj warunki korzystania w aplikacji mobilnej LibreLinkUp.",
                ["Err2"] = "Nieprawidłowy e-mail lub hasło (użyj konta obserwującego LibreLinkUp).",
                ["ErrStatus"] = "Logowanie nie powiodło się (status {0}).",
                ["ErrNoConn"] = "Na koncie LibreLinkUp nie udostępniono żadnego sensora.",
                ["ErrWarmup"] = "Sensor nie wysyła jeszcze aktywnych odczytów.",
                ["ErrMissingCreds"] = "Podaj e-mail i hasło konta obserwującego LibreLinkUp.",
                ["WizHeader"] = "Kreator pierwszego uruchomienia",
                ["WizStep1Title"] = "Witamy w LibreBar 11",
                ["WizStep1Sub"] = "Wybierz najpierw język, motyw oraz preferowane jednostki glikemii.",
                ["WizStep1Btn"] = "Przejdź do logowania",
                ["WizStep2Title"] = "Połączenie z LibreLinkUp",
                ["WizStep2Sub"] = "Wpisz dane konta obserwującego (Follower) utworzonego w aplikacji LibreLinkUp.",
                ["WizConnecting"] = "Łączenie z LibreLinkUp...",
                ["WizStep2Btn"] = "Połącz i pokaż wynik",
                ["WizBack"] = "Wstecz",
                ["WizStep3Title"] = "Świetnie! Wynik jest już widoczny na pasku",
                ["WizStep3Sub"] = "Aplikacja działa już na pasku Windows 11. Możesz przejść przez 3 krótkie kroki konfiguracji lub zacząć korzystać od razu.",
                ["WizStep3Reading"] = "Aktualny wynik: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Dostosuj ustawienia (3 kroki)",
                ["WizStep3DoneBtn"] = "Zakończ i zacznij używać",
                ["WizStep4Title"] = "Krok 1/3 · Właściwości widżetu",
                ["WizStep4Sub"] = "Zmiany widać od razu na pasku – porównaj rozmiar Kompaktowy i Standardowy.",
                ["WizStep5Title"] = "Krok 2/3 · Zakres docelowy i alarmy",
                ["WizStep5Sub"] = "Ustaw bezpieczne granice oraz czy widżet ma migać przy alarmie.",
                ["WizStep6Title"] = "Krok 3/3 · Wykres i autostart",
                ["WizStep6Sub"] = "Dopasuj długość wykresu, interwał oraz automatyczne uruchamianie w Windows 11.",
                ["WizNext"] = "Dalej",
                ["WizSkip"] = "Pomiń",
                ["WizFinish"] = "Zapisz i zakończ"
            },
            ["en"] = new()
            {
                ["LangAutoOption"] = "Automatic (Windows language)",
                ["TabData"] = "Data",
                ["TabSettings"] = "Settings",
                ["TabAbout"] = "About",
                ["KpiCurrentLabel"] = "Current glucose",
                ["KpiWaiting"] = "Waiting for data",
                ["KpiTrendDeltaTitle"] = "Trend & change",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Time in range ({0} h)",
                ["KpiTirSub"] = "Low: {0} % · High: {1} %",
                ["KpiAgeTitle"] = "Reading age",
                ["StatusInRange"] = "In target range",
                ["StatusLow"] = "▼ Below target range",
                ["StatusHigh"] = "▲ Above target range",
                ["OlderThanMin"] = "Older than {0} min",
                ["ChartHeader"] = "{0}-hour trend · Target range {1}–{2} {3}",
                ["DataFooterReady"] = "Ready",
                ["DataFooterFillCreds"] = "Enter your LibreLinkUp credentials in Settings.",
                ["DataFooterUpdated"] = "Updated {0}",
                ["DataFooterUpdatedDay"] = "Updated {0} · Sensor Day {1}/14",
                ["DataFooterError"] = "Error: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Waiting for data",
                ["TrayError"] = "LibreBar 11 — Connection error",
                ["MenuOpenApp"] = "Open LibreBar 11",
                ["MenuSnoozeAlarm"] = "Snooze alarm",
                ["MenuSettings"] = "Settings",
                ["MenuRefreshNow"] = "Refresh now",
                ["MenuExit"] = "Exit",
                ["AlarmLowPrefix"] = "Low glucose alarm",
                ["AlarmHighPrefix"] = "High glucose alarm",
                ["AlarmBannerLow"] = "▼ Low glucose alarm ({0} {1})",
                ["AlarmBannerHigh"] = "▲ High glucose alarm ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Until glucose returns to target range",
                ["AlarmSnoozeMinutesTitle"] = "Snooze alarm for {0} min",
                ["AlarmSnoozeMinutesSub"] = "Alerts again if reading remains out of range",
                ["AlarmBannerAckSub"] = "Alarm is snoozed until glucose returns to target range.",
                ["AlarmBannerSnoozedSub"] = "Alarm snoozed until {0} (alerts again in ~{1} min).",
                ["AlarmBannerBlinkingSub"] = "Flashing is active. Snooze it here or click the widget.",
                ["SecConnection"] = "LibreLinkUp Connection (follower account)",
                ["BadgeConnected"] = "· Connected",
                ["BadgeDisconnected"] = "· Disconnected",
                ["ConnErrShort"] = "Connection error",
                ["LblEmail"] = "LibreLinkUp E-mail",
                ["LblPassword"] = "Password",
                ["LblRegion"] = "Region",
                ["SecWidgetProps"] = "Widget Properties",
                ["LblWidgetSize"] = "Widget size",
                ["SizeStandard"] = "Standard",
                ["SizeCompact"] = "Compact",
                ["LblPlacement"] = "Placement",
                ["PlaceBoth"] = "Left taskbar + Tray",
                ["PlaceLeft"] = "Left taskbar only",
                ["PlaceTray"] = "System tray only",
                ["LblOffsetPx"] = "Left offset (px)",
                ["ChkShowUnit"] = "Show unit ({0})",
                ["ChkShowAge"] = "Show reading age",
                ["LblAgeFormat"] = "Reading age format",
                ["AgeOptMin"] = "Minutes (e.g. 0 m)",
                ["AgeOptSec"] = "Seconds (e.g. 23 s)",
                ["ChkEnableStaleGray"] = "Gray out text on stale readings",
                ["LblStaleMin"] = "Gray out stale data after (min)",
                ["SecTargetsChart"] = "Target Range & Chart",
                ["LblUnits"] = "Units",
                ["LblPollSec"] = "Refresh interval (s)",
                ["LblTargetLow"] = "Target range low ({0})",
                ["LblTargetHigh"] = "Target range high ({0})",
                ["LblChartHours"] = "Chart span (1–24 h)",
                ["SecAlarms"] = "Alarms & Taskbar Flashing",
                ["LblAlarmLow"] = "Low glucose alarm ({0})",
                ["LblAlarmHigh"] = "High glucose alarm ({0})",
                ["LblSnoozeMin"] = "Alarm snooze (min)",
                ["ChkBlinkAlarm"] = "Blink when alarm threshold is exceeded",
                ["SecGeneral"] = "General, Theme & Language",
                ["LblLanguage"] = "Language",
                ["LblTheme"] = "App theme",
                ["ThemeAuto"] = "Automatic",
                ["ThemeDark"] = "Dark",
                ["ThemeLight"] = "Light",
                ["ChkShowNameHeader"] = "Show patient name in header",
                ["ChkAutoStart"] = "Start automatically with Windows 11",
                ["BtnRunWizard"] = "Run setup wizard",
                ["BtnSave"] = "Save",
                ["BtnSaveConnect"] = "Save & Connect",
                ["BtnRefresh"] = "Refresh data",
                ["BtnRefreshTip"] = "Fetches the latest LibreLinkUp reading immediately.",
                ["BtnExit"] = "Exit app",
                ["MsgSaved"] = "✓ Settings saved",
                ["AboutDesc"] = "Native FreeStyle Libre 2+ glucose viewer for the Windows 11 taskbar.",
                ["AboutStoryTitle"] = "How the app started",
                ["AboutStoryBody"] = "Built for FreeStyle Libre 2+ users who want live glucose and trend visible directly on the Windows 11 desktop without reaching for a phone.",
                ["AboutLinksTitle"] = "Links & Support",
                ["AboutWebBtn"] = "Project website",
                ["AboutSupportBtn"] = "Support development",
                ["AboutNoticeTitle"] = "Connection & Important Notice",
                ["AboutSensorWaiting"] = "Sensor: waiting for LibreLinkUp connection",
                ["AboutSensorSummary"] = "Active patient: {0} · Day {1} / 14",
                ["AboutSensorSummarySn"] = "Active patient: {0} · Day {1} / 14 · Sensor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 is an informational viewer powered by a LibreLinkUp follower account. It does not replace the official FreeStyle Libre app, medical advice, or mobile alarms.",
                ["Trend1"] = "Falling fast",
                ["Trend2"] = "Falling slowly",
                ["Trend3"] = "Stable",
                ["Trend4"] = "Rising slowly",
                ["Trend5"] = "Rising fast",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "{0} s ago",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "{0} min ago",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "{0} h ago",
                ["AgeLongHrMin"] = "{0} h {1} m ago",
                ["Err429"] = "LibreLinkUp account is temporarily locked. Please wait 5 minutes.",
                ["Err4"] = "Please accept Terms of Use in the LibreLinkUp mobile app.",
                ["Err2"] = "Invalid e-mail or password (use your LibreLinkUp follower account).",
                ["ErrStatus"] = "Sign-in failed (status {0}).",
                ["ErrNoConn"] = "No sensor is shared with this LibreLinkUp account.",
                ["ErrWarmup"] = "Sensor has no active readings yet (sensor warm-up).",
                ["ErrMissingCreds"] = "Enter your LibreLinkUp follower e-mail and password.",
                ["WizHeader"] = "First-Run Setup Wizard",
                ["WizStep1Title"] = "Welcome to LibreBar 11",
                ["WizStep1Sub"] = "First choose your language, taskbar theme, and preferred glucose units.",
                ["WizStep1Btn"] = "Continue to sign in",
                ["WizStep2Title"] = "Connect to LibreLinkUp",
                ["WizStep2Sub"] = "Sign in with the follower account created in the LibreLinkUp mobile app.",
                ["WizConnecting"] = "Connecting to LibreLinkUp...",
                ["WizStep2Btn"] = "Connect & show reading",
                ["WizBack"] = "Back",
                ["WizStep3Title"] = "Great! Your reading is now live on the taskbar",
                ["WizStep3Sub"] = "LibreBar 11 is already running on your Windows 11 taskbar. Would you like a quick 3-step walkthrough of widget size, alarms & chart, or start right away?",
                ["WizStep3Reading"] = "Current reading: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Walk through settings (3 steps)",
                ["WizStep3DoneBtn"] = "Finish & start using",
                ["WizStep4Title"] = "Step 1/3 · Widget Properties",
                ["WizStep4Sub"] = "Changes apply live on the taskbar — compare Compact vs. Standard size.",
                ["WizStep5Title"] = "Step 2/3 · Target Range & Alarms",
                ["WizStep5Sub"] = "Set your target bounds and whether the widget flashes during alarms.",
                ["WizStep6Title"] = "Step 3/3 · Chart & Startup",
                ["WizStep6Sub"] = "Adjust chart span, polling interval, and automatic start with Windows 11.",
                ["WizNext"] = "Next",
                ["WizSkip"] = "Skip",
                ["WizFinish"] = "Save & finish"
            },
            ["de"] = new()
            {
                ["LangAutoOption"] = "Automatisch (Windows-Sprache)",
                ["TabData"] = "Daten",
                ["TabSettings"] = "Einstellungen",
                ["TabAbout"] = "Über",
                ["KpiCurrentLabel"] = "Aktuelle Glukose",
                ["KpiWaiting"] = "Warte auf Daten",
                ["KpiTrendDeltaTitle"] = "Trend & Änderung",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Zeit im Ziel ({0} h)",
                ["KpiTirSub"] = "Unter: {0} % · Über: {1} %",
                ["KpiAgeTitle"] = "Messwert-Alter",
                ["StatusInRange"] = "Im Zielbereich",
                ["StatusLow"] = "▼ Unter Zielbereich",
                ["StatusHigh"] = "▲ Über Zielbereich",
                ["OlderThanMin"] = "Älter als {0} Min.",
                ["ChartHeader"] = "{0}-Stunden-Verlauf · Zielbereich {1}–{2} {3}",
                ["DataFooterReady"] = "Bereit",
                ["DataFooterFillCreds"] = "Bitte LibreLinkUp-Zugangsdaten unter Einstellungen eingeben.",
                ["DataFooterUpdated"] = "Aktualisiert {0}",
                ["DataFooterUpdatedDay"] = "Aktualisiert {0} · Sensor Tag {1}/14",
                ["DataFooterError"] = "Fehler: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Warte auf Daten",
                ["TrayError"] = "LibreBar 11 — Verbindungsfehler",
                ["MenuOpenApp"] = "LibreBar 11 öffnen",
                ["MenuSnoozeAlarm"] = "Alarm schlummern",
                ["MenuSettings"] = "Einstellungen",
                ["MenuRefreshNow"] = "Jetzt aktualisieren",
                ["MenuExit"] = "Beenden",
                ["AlarmLowPrefix"] = "Niedrig-Alarm",
                ["AlarmHighPrefix"] = "Hoch-Alarm",
                ["AlarmBannerLow"] = "▼ Niedrig-Alarm ({0} {1})",
                ["AlarmBannerHigh"] = "▲ Hoch-Alarm ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Bis zur Rückkehr in den Zielbereich",
                ["AlarmSnoozeMinutesTitle"] = "Alarm für {0} Min. schlummern",
                ["AlarmSnoozeMinutesSub"] = "Erinnert erneut, falls der Wert außerhalb bleibt",
                ["AlarmBannerAckSub"] = "Alarm ist bis zur Rückkehr in den Zielbereich pausiert.",
                ["AlarmBannerSnoozedSub"] = "Alarm pausiert bis {0} (erneute Erinnerung in ca. {1} Min.).",
                ["AlarmBannerBlinkingSub"] = "Blinken ist aktiv. Hier pausieren oder Widget anklicken.",
                ["SecConnection"] = "LibreLinkUp-Verbindung (Follower-Konto)",
                ["BadgeConnected"] = "· Verbunden",
                ["BadgeDisconnected"] = "· Getrennt",
                ["ConnErrShort"] = "Verbindungsfehler",
                ["LblEmail"] = "LibreLinkUp E-Mail",
                ["LblPassword"] = "Passwort",
                ["LblRegion"] = "Region",
                ["SecWidgetProps"] = "Widget-Eigenschaften",
                ["LblWidgetSize"] = "Widget-Größe",
                ["SizeStandard"] = "Standard",
                ["SizeCompact"] = "Kompakt",
                ["LblPlacement"] = "Position",
                ["PlaceBoth"] = "Links + Infobereich",
                ["PlaceLeft"] = "Nur links auf Taskleiste",
                ["PlaceTray"] = "Nur Infobereich",
                ["LblOffsetPx"] = "Abstand links (px)",
                ["ChkShowUnit"] = "Einheit anzeigen ({0})",
                ["ChkShowAge"] = "Messwert-Alter anzeigen",
                ["LblAgeFormat"] = "Altersformat",
                ["AgeOptMin"] = "Minuten (z. B. 0 m)",
                ["AgeOptSec"] = "Sekunden (z. B. 23 s)",
                ["ChkEnableStaleGray"] = "Veraltete Werte grau darstellen",
                ["LblStaleMin"] = "Ausgrauen nach (Min.)",
                ["SecTargetsChart"] = "Zielbereich & Verlauf",
                ["LblUnits"] = "Einheiten",
                ["LblPollSec"] = "Abrufintervall (s)",
                ["LblTargetLow"] = "Zielbereich von ({0})",
                ["LblTargetHigh"] = "Zielbereich bis ({0})",
                ["LblChartHours"] = "Verlaufsdauer (1–24 h)",
                ["SecAlarms"] = "Alarme & Blinken",
                ["LblAlarmLow"] = "Niedrig-Alarm ({0})",
                ["LblAlarmHigh"] = "Hoch-Alarm ({0})",
                ["LblSnoozeMin"] = "Alarm-Schlummerzeit (Min.)",
                ["ChkBlinkAlarm"] = "Bei Überschreitung der Alarmgrenzen blinken",
                ["SecGeneral"] = "Allgemein, Design & Sprache",
                ["LblLanguage"] = "Sprache",
                ["LblTheme"] = "App-Design",
                ["ThemeAuto"] = "Automatisch",
                ["ThemeDark"] = "Dunkel",
                ["ThemeLight"] = "Hell",
                ["ChkShowNameHeader"] = "Namen in der Kopfzeile anzeigen",
                ["ChkAutoStart"] = "Automatisch mit Windows 11 starten",
                ["BtnRunWizard"] = "Assistenten starten",
                ["BtnSave"] = "Speichern",
                ["BtnSaveConnect"] = "Speichern & Verbinden",
                ["BtnRefresh"] = "Daten aktualisieren",
                ["BtnRefreshTip"] = "Ruft den neuesten LibreLinkUp-Wert sofort ab.",
                ["BtnExit"] = "App beenden",
                ["MsgSaved"] = "✓ Einstellungen gespeichert",
                ["AboutDesc"] = "Nativer FreeStyle Libre 2+ Glukosemonitor für die Windows 11-Taskleiste.",
                ["AboutStoryTitle"] = "Wie die App entstand",
                ["AboutStoryBody"] = "Entwickelt für FreeStyle Libre 2+ Nutzer, die Glukosewert und Trend direkt am Windows 11-PC im Blick behalten möchten.",
                ["AboutLinksTitle"] = "Links & Unterstützung",
                ["AboutWebBtn"] = "Projekt-Website",
                ["AboutSupportBtn"] = "Entwicklung unterstützen",
                ["AboutNoticeTitle"] = "Verbindung & Wichtiger Hinweis",
                ["AboutSensorWaiting"] = "Sensor: Warte auf LibreLinkUp-Verbindung",
                ["AboutSensorSummary"] = "Aktiver Patient: {0} · Tag {1} / 14",
                ["AboutSensorSummarySn"] = "Aktiver Patient: {0} · Tag {1} / 14 · Sensor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 dient ausschließlich zur Information über ein LibreLinkUp Follower-Konto und ersetzt nicht die offizielle FreeStyle Libre App oder medizinische Alarme.",
                ["Trend1"] = "Fällt schnell",
                ["Trend2"] = "Fällt langsam",
                ["Trend3"] = "Stabil",
                ["Trend4"] = "Steigt langsam",
                ["Trend5"] = "Steigt schnell",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "vor {0} s",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "vor {0} Min.",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "vor {0} h",
                ["AgeLongHrMin"] = "vor {0} h {1} m",
                ["Err429"] = "LibreLinkUp-Konto vorübergehend gesperrt. Bitte 5 Minuten warten.",
                ["Err4"] = "Bitte Nutzungsbedingungen in der LibreLinkUp-App bestätigen.",
                ["Err2"] = "Ungültige E-Mail oder Passwort (Follower-Konto verwenden).",
                ["ErrStatus"] = "Anmeldung fehlgeschlagen (Status {0}).",
                ["ErrNoConn"] = "Kein Sensor für dieses LibreLinkUp-Konto freigegeben.",
                ["ErrWarmup"] = "Sensor sendet noch keine aktiven Messwerte.",
                ["ErrMissingCreds"] = "Bitte E-Mail und Passwort des LibreLinkUp Follower-Kontos eingeben.",
                ["WizHeader"] = "Ersteinrichtungs-Assistent",
                ["WizStep1Title"] = "Willkommen bei LibreBar 11",
                ["WizStep1Sub"] = "Wählen Sie zunächst Sprache, Design und bevorzugte Einheit.",
                ["WizStep1Btn"] = "Weiter zur Anmeldung",
                ["WizStep2Title"] = "Mit LibreLinkUp verbinden",
                ["WizStep2Sub"] = "Melden Sie sich mit Ihrem LibreLinkUp Follower-Konto an.",
                ["WizConnecting"] = "Verbinde mit LibreLinkUp...",
                ["WizStep2Btn"] = "Verbinden & Wert anzeigen",
                ["WizBack"] = "Zurück",
                ["WizStep3Title"] = "Super! Ihr Wert erscheint jetzt auf der Taskleiste",
                ["WizStep3Sub"] = "LibreBar 11 läuft bereits. Möchten Sie Widget, Alarme & Verlauf in 3 kurzen Schritten anpassen oder direkt starten?",
                ["WizStep3Reading"] = "Aktueller Wert: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Einstellungen durchgehen (3 Schritte)",
                ["WizStep3DoneBtn"] = "Abschließen & direkt starten",
                ["WizStep4Title"] = "Schritt 1/3 · Widget-Eigenschaften",
                ["WizStep4Sub"] = "Änderungen wirken sofort – vergleichen Sie Kompakt und Standard.",
                ["WizStep5Title"] = "Schritt 2/3 · Zielbereich & Alarme",
                ["WizStep5Sub"] = "Legen Sie Grenzen und das Blinkverhalten bei Alarmen fest.",
                ["WizStep6Title"] = "Schritt 3/3 · Verlauf & Autostart",
                ["WizStep6Sub"] = "Passen Sie Verlaufsdauer, Intervall und Windows-Autostart an.",
                ["WizNext"] = "Weiter",
                ["WizSkip"] = "Überspringen",
                ["WizFinish"] = "Speichern & fertigstellen"
            },
            ["es"] = new()
            {
                ["LangAutoOption"] = "Automático (idioma de Windows)",
                ["TabData"] = "Datos",
                ["TabSettings"] = "Ajustes",
                ["TabAbout"] = "Acerca de",
                ["KpiCurrentLabel"] = "Glucosa actual",
                ["KpiWaiting"] = "Esperando datos",
                ["KpiTrendDeltaTitle"] = "Tendencia y cambio",
                ["KpiDeltaPrefix"] = "Delta: {0}",
                ["KpiTirTitle"] = "Tiempo en rango ({0} h)",
                ["KpiTirSub"] = "Bajo: {0} % · Alto: {1} %",
                ["KpiAgeTitle"] = "Antigüedad",
                ["StatusInRange"] = "En rango objetivo",
                ["StatusLow"] = "▼ Por debajo del rango",
                ["StatusHigh"] = "▲ Por encima del rango",
                ["OlderThanMin"] = "Mayor de {0} min",
                ["ChartHeader"] = "Tendencia {0} h · Rango objetivo {1}–{2} {3}",
                ["DataFooterReady"] = "Listo",
                ["DataFooterFillCreds"] = "Introduce tus datos de LibreLinkUp en Ajustes.",
                ["DataFooterUpdated"] = "Actualizado {0}",
                ["DataFooterUpdatedDay"] = "Actualizado {0} · Sensor Día {1}/14",
                ["DataFooterError"] = "Error: {0}",
                ["TrayWaiting"] = "LibreBar 11 — Esperando datos",
                ["TrayError"] = "LibreBar 11 — Error de conexión",
                ["MenuOpenApp"] = "Abrir LibreBar 11",
                ["MenuSnoozeAlarm"] = "Posponer alarma",
                ["MenuSettings"] = "Ajustes",
                ["MenuRefreshNow"] = "Actualizar ahora",
                ["MenuExit"] = "Salir",
                ["AlarmLowPrefix"] = "Alarma de glucosa baja",
                ["AlarmHighPrefix"] = "Alarma de glucosa alta",
                ["AlarmBannerLow"] = "▼ Alarma de glucosa baja ({0} {1})",
                ["AlarmBannerHigh"] = "▲ Alarma de glucosa alta ({0} {1})",
                ["AlarmSnoozeUntilNormalSub"] = "Hasta volver al rango objetivo",
                ["AlarmSnoozeMinutesTitle"] = "Posponer alarma {0} min",
                ["AlarmSnoozeMinutesSub"] = "Volverá a avisar si sigue fuera de rango",
                ["AlarmBannerAckSub"] = "Alarma pospuesta hasta que la glucosa vuelva al rango objetivo.",
                ["AlarmBannerSnoozedSub"] = "Alarma pospuesta hasta las {0} (nuevo aviso en ~{1} min).",
                ["AlarmBannerBlinkingSub"] = "El parpadeo está activo. Puedes posponerlo aquí o pulsar el widget.",
                ["SecConnection"] = "Conexión LibreLinkUp (cuenta de seguidor)",
                ["BadgeConnected"] = "· Conectado",
                ["BadgeDisconnected"] = "· Desconectado",
                ["ConnErrShort"] = "Error de conexión",
                ["LblEmail"] = "Correo LibreLinkUp",
                ["LblPassword"] = "Contraseña",
                ["LblRegion"] = "Región",
                ["SecWidgetProps"] = "Propiedades del widget",
                ["LblWidgetSize"] = "Tamaño del widget",
                ["SizeStandard"] = "Estándar",
                ["SizeCompact"] = "Compacto",
                ["LblPlacement"] = "Ubicación",
                ["PlaceBoth"] = "Izquierda + Bandeja",
                ["PlaceLeft"] = "Solo izquierda de la barra",
                ["PlaceTray"] = "Solo icono en bandeja",
                ["LblOffsetPx"] = "Desplazamiento izq. (px)",
                ["ChkShowUnit"] = "Mostrar unidad ({0})",
                ["ChkShowAge"] = "Mostrar antigüedad",
                ["LblAgeFormat"] = "Formato de antigüedad",
                ["AgeOptMin"] = "Por minutos (ej. 0 m)",
                ["AgeOptSec"] = "Por segundos (ej. 23 s)",
                ["ChkEnableStaleGray"] = "Atenuar en gris datos antiguos",
                ["LblStaleMin"] = "Atenuar tras (min)",
                ["SecTargetsChart"] = "Rango objetivo y gráfica",
                ["LblUnits"] = "Unidades",
                ["LblPollSec"] = "Intervalo de actualización (s)",
                ["LblTargetLow"] = "Rango objetivo desde ({0})",
                ["LblTargetHigh"] = "Rango objetivo hasta ({0})",
                ["LblChartHours"] = "Duración gráfica (1–24 h)",
                ["SecAlarms"] = "Alarmas y parpadeo",
                ["LblAlarmLow"] = "Alarma glucosa baja ({0})",
                ["LblAlarmHigh"] = "Alarma glucosa alta ({0})",
                ["LblSnoozeMin"] = "Posponer alarma (min)",
                ["ChkBlinkAlarm"] = "Parpadear al superar los límites de alarma",
                ["SecGeneral"] = "General, tema e idioma",
                ["LblLanguage"] = "Idioma",
                ["LblTheme"] = "Tema de la app",
                ["ThemeAuto"] = "Automático",
                ["ThemeDark"] = "Oscuro",
                ["ThemeLight"] = "Claro",
                ["ChkShowNameHeader"] = "Mostrar nombre en la cabecera",
                ["ChkAutoStart"] = "Iniciar automáticamente con Windows 11",
                ["BtnRunWizard"] = "Ejecutar asistente",
                ["BtnSave"] = "Guardar",
                ["BtnSaveConnect"] = "Guardar y conectar",
                ["BtnRefresh"] = "Actualizar datos",
                ["BtnRefreshTip"] = "Descarga inmediatamente el último dato de LibreLinkUp.",
                ["BtnExit"] = "Salir de la app",
                ["MsgSaved"] = "✓ Ajustes guardados",
                ["AboutDesc"] = "Visor nativo de glucosa FreeStyle Libre 2+ para la barra de tareas de Windows 11.",
                ["AboutStoryTitle"] = "Cómo nació la aplicación",
                ["AboutStoryBody"] = "Creada para usuarios de FreeStyle Libre 2+ que desean ver su glucosa y tendencia en tiempo real en Windows 11 sin mirar el móvil.",
                ["AboutLinksTitle"] = "Enlaces y soporte",
                ["AboutWebBtn"] = "Web del proyecto",
                ["AboutSupportBtn"] = "Apoyar el desarrollo",
                ["AboutNoticeTitle"] = "Conexión y aviso importante",
                ["AboutSensorWaiting"] = "Sensor: esperando conexión con LibreLinkUp",
                ["AboutSensorSummary"] = "Paciente activo: {0} · Día {1} / 14",
                ["AboutSensorSummarySn"] = "Paciente activo: {0} · Día {1} / 14 · Sensor {2}",
                ["AboutDisclaimer"] = "LibreBar 11 es una herramienta informativa conectada mediante cuenta de seguidor LibreLinkUp. No sustituye la aplicación oficial FreeStyle Libre ni las alarmas médicas del teléfono.",
                ["Trend1"] = "Bajando rápido",
                ["Trend2"] = "Bajando despacio",
                ["Trend3"] = "Estable",
                ["Trend4"] = "Subiendo despacio",
                ["Trend5"] = "Subiendo rápido",
                ["AgeCompactSec"] = "{0} s",
                ["AgeLongSec"] = "hace {0} s",
                ["AgeCompactMin"] = "{0} m",
                ["AgeLongMin"] = "hace {0} min",
                ["AgeCompactHr"] = "{0} h",
                ["AgeCompactHrMin"] = "{0} h {1} m",
                ["AgeLongHr"] = "hace {0} h",
                ["AgeLongHrMin"] = "hace {0} h {1} m",
                ["Err429"] = "Cuenta de LibreLinkUp bloqueada temporalmente. Espera 5 minutos.",
                ["Err4"] = "Acepta los términos de uso en la app móvil LibreLinkUp.",
                ["Err2"] = "Correo o contraseña incorrectos (usa tu cuenta de seguidor LibreLinkUp).",
                ["ErrStatus"] = "Error al iniciar sesión (estado {0}).",
                ["ErrNoConn"] = "No hay ningún sensor compartido en esta cuenta de LibreLinkUp.",
                ["ErrWarmup"] = "El sensor aún no envía lecturas activas.",
                ["ErrMissingCreds"] = "Introduce el correo y la contraseña de tu cuenta de seguidor LibreLinkUp.",
                ["WizHeader"] = "Asistente de configuración inicial",
                ["WizStep1Title"] = "Bienvenido a LibreBar 11",
                ["WizStep1Sub"] = "Elige primero tu idioma, tema y unidades de glucosa preferidas.",
                ["WizStep1Btn"] = "Continuar al inicio de sesión",
                ["WizStep2Title"] = "Conectar con LibreLinkUp",
                ["WizStep2Sub"] = "Inicia sesión con tu cuenta de seguidor (Follower) creada en LibreLinkUp.",
                ["WizConnecting"] = "Conectando con LibreLinkUp...",
                ["WizStep2Btn"] = "Conectar y mostrar lectura",
                ["WizBack"] = "Atrás",
                ["WizStep3Title"] = "¡Genial! Ya ves tu lectura en la barra",
                ["WizStep3Sub"] = "La app ya funciona en la barra de Windows 11. ¿Quieres ajustar tamaño, alarmas y gráfica en 3 pasos rápidos o empezar ahora?",
                ["WizStep3Reading"] = "Lectura actual: {0} {1} {2}",
                ["WizStep3TourBtn"] = "Recorrer ajustes (3 pasos)",
                ["WizStep3DoneBtn"] = "Finalizar y usar ahora",
                ["WizStep4Title"] = "Paso 1/3 · Propiedades del widget",
                ["WizStep4Sub"] = "Los cambios se aplican al instante: prueba el tamaño Compacto o Estándar.",
                ["WizStep5Title"] = "Paso 2/3 · Rango objetivo y alarmas",
                ["WizStep5Sub"] = "Define límites seguros y si el widget debe parpadear durante las alarmas.",
                ["WizStep6Title"] = "Paso 3/3 · Gráfica e inicio automático",
                ["WizStep6Sub"] = "Ajusta la duración de la gráfica, el intervalo y el inicio automático con Windows 11.",
                ["WizNext"] = "Siguiente",
                ["WizSkip"] = "Omitir",
                ["WizFinish"] = "Guardar y finalizar"
            }
        };
    }
}
`;
