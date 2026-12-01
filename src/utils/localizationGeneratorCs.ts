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

        public static string GetDetectedNativeName(string resolvedCode) => resolvedCode switch
        {
            "cs" => "Čeština",
            "sk" => "Slovenčina",
            "pl" => "Polski",
            "de" => "Deutsch",
            "es" => "Español",
            _ => "English"
        };

        public static StackPanel CreateLanguageChipContent(string flagCode, string label)
        {
            var panel = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                VerticalAlignment = VerticalAlignment.Center
            };
            panel.Children.Add(CreateFlagIcon(flagCode));
            panel.Children.Add(new TextBlock
            {
                Text = label,
                Margin = new Thickness(8, 0, 0, 0),
                VerticalAlignment = VerticalAlignment.Center
            });
            return panel;
        }

        public static AppLanguage ParseLanguageCode(string? code) => code switch
        {
            "cs" => AppLanguage.Cs,
            "de" => AppLanguage.De,
            "en" => AppLanguage.En,
            "es" => AppLanguage.Es,
            "pl" => AppLanguage.Pl,
            "sk" => AppLanguage.Sk,
            _ => AppLanguage.Auto
        };

        public static void PopulateLanguageCombo(ComboBox combo)
        {
            combo.Items.Clear();
            string detectedCode = ResolveLanguageCode(AppLanguage.Auto);
            string autoLabel = F("LangAutoOption", GetDetectedNativeName(detectedCode));

            var items = new (string Code, string FlagCode, string Label)[]
            {
                ("auto", detectedCode, autoLabel),
                ("cs", "cs", "Čeština"),
                ("de", "de", "Deutsch"),
                ("en", "en", "English"),
                ("es", "es", "Español"),
                ("pl", "pl", "Polski"),
                ("sk", "sk", "Slovenčina")
            };

            foreach (var (code, flagCode, label) in items)
            {
                combo.Items.Add(new ComboBoxItem
                {
                    Tag = code,
                    Content = CreateLanguageChipContent(flagCode, label)
                });
            }
        }

        public static AppLanguage GetSelectedLanguage(ComboBox combo)
        {
            if (combo.SelectedItem is ComboBoxItem item && item.Tag is string tag)
            {
                return ParseLanguageCode(tag);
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
                ["LangAutoOption"] = "Automaticky ({0})",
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
                ["DataFooterFillCreds"] = "Vyplňte přihlašovací údaje LibreLinkUP v záložce Nastavení.",
                ["DataFooterUpdated"] = "Aktualizováno {0}",
                ["DataFooterSensorDay"] = "Senzor Den {0}/14",
                ["DataFooterSensorDaySn"] = "Senzor Den {0}/14 · SN {1}",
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
                ["SecConnection"] = "Připojení LibreLinkUP (účet sledujícího)",
                ["BadgeConnected"] = "· Připojeno",
                ["BadgeDisconnected"] = "· Nepřipojeno",
                ["ConnErrShort"] = "Chyba připojení",
                ["LblEmail"] = "E-mail LibreLinkUP",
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
                ["LblPollMin"] = "Interval obnovy (min)",
                ["LblTargetLow"] = "Cílové rozmezí od ({0})",
                ["LblTargetHigh"] = "Cílové rozmezí do ({0})",
                ["LblChartHours"] = "Délka grafu (1–24 h)",
                ["SecAlarms"] = "Alarmy",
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
                ["BtnSave"] = "Uložit",
                ["BtnSaveConnect"] = "Uložit a připojit",
                ["BtnRefresh"] = "Aktualizovat hodnotu glykémie",
                ["BtnRefreshTip"] = "Okamžitě stáhne aktuální hodnotu z LibreLinkUP při výpadku nebo zpoždění.",
                ["BtnLogout"] = "Odhlásit se",
                ["MsgLoggedOut"] = "Účet byl odhlášen.",
                ["BtnExit"] = "Ukončit aplikaci",
                ["MsgSaved"] = "✓ Nastavení uloženo",
                ["MsgRefreshedTime"] = "✓ Hodnota glykémie aktualizována ({0})",
                ["AboutDesc"] = "Nativní zobrazovač glykémie ze senzoru FreeStyle Libre 2+ na hlavní lištu Windows 11.",
                ["AboutStoryTitle"] = "Jak aplikace vznikla",
                ["AboutStoryBody"] = "Aplikace vznikla pro uživatele senzorů FreeStyle Libre 2+, kteří chtějí mít aktuální hodnotu glykémie a trend neustále na očích při práci na PC s Windows 11 – bez nutnosti otevírat telefon.",
                ["AboutLinksTitle"] = "Odkazy a podpora dalšího vývoje",
                ["AboutWebBtn"] = "GitHub projektu",
                ["AboutSupportBtn"] = "Vydání a soubory (.exe)",
                ["ChkIncludeBeta"] = "Zahrnout testovací (beta) verze při kontrole aktualizací",
                ["BtnCheckUpdates"] = "Zkontrolovat aktualizace",
                ["BtnCheckingUpdates"] = "Kontroluji…",
                ["BtnDownloadUpdate"] = "Stáhnout aktualizaci ({0})",
                ["UpdateScheduleHint"] = "Automatická kontrola každý den ve 14:00 času zařízení",
                ["UpdateUpToDate"] = "✓ Používáte nejnovější verzi ({0})",
                ["UpdateAvailable"] = "★ Nová verze ke stažení: {0} ({1})",
                ["UpdateChannelStable"] = "stabilní",
                ["UpdateChannelBeta"] = "beta",
                ["UpdateRepoPrivate"] = "Repozitář aktualizací je zatím soukromý nebo bez vydání.",
                ["UpdateCheckError"] = "Kontrola aktualizací se nezdařila ({0}).",
                ["UpdateBalloonTitle"] = "Dostupná aktualizace LibreBar 11",
                ["UpdateBalloonBody"] = "Nová verze {0} je připravena ke stažení na kartě O aplikaci.",
                ["DisclaimerModalTitle"] = "Důležité upozornění před prvním použitím",
                ["DisclaimerModalBody"] = "LibreBar11 není zdravotnický prostředek a zobrazené hodnoty mohou být zpožděné nebo nedostupné. Nikdy podle nich nedávkujte inzulín – před každým léčebným rozhodnutím vždy ověřte glykémii oficiální aplikací, čtečkou nebo glukometrem. Vaše přihlašovací údaje slouží pouze pro přímé spojení se službou LibreLinkUp a nikam se neodesílají.",
                ["DisclaimerModalButton"] = "Rozumím a souhlasím",
                ["AboutNoticeTitle"] = "Právní upozornění, ochrana soukromí a vyloučení odpovědnosti",
                ["LegalMedicalLead"] = "Zdravotní upozornění: ",
                ["LegalMedicalBody"] = "LibreBar11 je nezávislý informační nástroj určený výhradně pro přehledové zobrazení dat a není certifikovaným zdravotnickým prostředkem. Aplikace nenahrazuje oficiální aplikaci FreeStyle LibreLink, čtečku ani odbornou lékařskou péči. Zobrazené hodnoty jsou přebírány ze služby LibreLinkUp a mohou být zpožděné, neúplné nebo nedostupné z důvodu výpadku sítě či služeb třetích stran. Nikdy nepoužívejte údaje z této aplikace jako jediný podklad pro rozhodování o léčbě nebo dávkování inzulínu – před každým léčebným zásahem vždy ověřte hodnotu glykémie oficiální aplikací, čtečkou nebo měřením z krve. Autor aplikace nenese žádnou odpovědnost za případnou újmu na zdraví či jiné škody vzniklé v důsledku používání tohoto softwaru nebo spoléhání se na jím zobrazená data.",
                ["LegalPrivacyLead"] = "Ochrana soukromí a zabezpečení dat: ",
                ["LegalPrivacyBody"] = "Aplikace funguje čistě lokálně na vašem počítači. Vaše přihlašovací údaje k účtu LibreLinkUp ani zdravotní data nejsou odesílány na žádné servery autora ani třetích stran (kromě přímé autentizace a komunikace se službou LibreLinkUp).",
                ["LegalTrademarksLead"] = "Ochranné známky: ",
                ["LegalTrademarksBody"] = "LibreBar11 je nezávislý projekt a není nijak spojen, sponzorován, schválen ani podporován společnostmi Abbott Laboratories nebo Microsoft Corporation. FreeStyle, Libre, LibreLink a LibreLinkUp jsou ochranné známky skupiny společností Abbott; Windows je ochranná známka společnosti Microsoft Corporation. Uvedení těchto názvů slouží výhradně k označení technické kompatibility.",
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
                ["Err429"] = "Účet LibreLinkUP je dočasně uzamčen po opakovaných pokusech. Počkejte 5 minut.",
                ["Err4"] = "Potvrďte podmínky použití v mobilní aplikaci LibreLinkUP.",
                ["Err2"] = "Neplatný e-mail nebo heslo (použijte účet sledujícího z LibreLinkUP).",
                ["ErrStatus"] = "Přihlášení selhalo (stav {0}).",
                ["ErrNoConn"] = "Na účtu LibreLinkUP není sdílen žádný senzor.",
                ["ErrWarmup"] = "Senzor zatím neposílá aktivní měření (zahřívání senzoru).",
                ["ErrMissingCreds"] = "Zadejte e-mail a heslo účtu sledujícího LibreLinkUP.",
                ["WizHeader"] = "Průvodce prvním spuštěním",
                ["WizStep1Title"] = "Vítejte v LibreBar 11",
                ["WizStep1Sub"] = "Nejprve vyberte jazyk, vzhled lišty, jednotky a zda se má aplikace spouštět s Windows.",
                ["WizStep1Btn"] = "Pokračovat k přihlášení",
                ["WizStep2Title"] = "Připojení k LibreLinkUP",
                ["WizStep2Sub"] = "Zadejte přihlašovací údaje účtu sledujícího (Follower) vytvořeného v aplikaci LibreLinkUP.",
                ["WizConnecting"] = "Připojuji se k LibreLinkUP...",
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
                ["WizStep5Sub"] = "Cílové rozmezí slouží pro výpočet TIR (% času v rozsahu) a zbarvení grafu; alarmy spouštějí blikání na liště.",
                ["WizStep6Title"] = "Krok 3/3 · Graf a obnovování",
                ["WizStep6Sub"] = "Dolaďte délku grafu, interval obnovy a zobrazování jména v horním panelu.",
                ["WizNext"] = "Další",
                ["WizFinish"] = "Uložit a dokončit",
                ["WizMoreLanguages"] = "Další jazyky"
            },
            ["sk"] = new()
            {
                ["LangAutoOption"] = "Automaticky ({0})",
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
                ["DataFooterFillCreds"] = "Vyplňte prihlasovacie údaje LibreLinkUP v záložke Nastavenia.",
                ["DataFooterUpdated"] = "Aktualizované {0}",
                ["DataFooterSensorDay"] = "Senzor Deň {0}/14",
                ["DataFooterSensorDaySn"] = "Senzor Deň {0}/14 · SN {1}",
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
                ["SecConnection"] = "Pripojenie LibreLinkUP (účet sledujúceho)",
                ["BadgeConnected"] = "· Pripojené",
                ["BadgeDisconnected"] = "· Nepripojené",
                ["ConnErrShort"] = "Chyba pripojenia",
                ["LblEmail"] = "E-mail LibreLinkUP",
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
                ["LblPollMin"] = "Interval obnovy (min)",
                ["LblTargetLow"] = "Cieľové rozmedzie od ({0})",
                ["LblTargetHigh"] = "Cieľové rozmedzie do ({0})",
                ["LblChartHours"] = "Dĺžka grafu (1–24 h)",
                ["SecAlarms"] = "Alarmy",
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
                ["BtnSave"] = "Uložiť",
                ["BtnSaveConnect"] = "Uložiť a pripojiť",
                ["BtnRefresh"] = "Aktualizovať hodnotu glykémie",
                ["BtnRefreshTip"] = "Okamžite stiahne aktuálnu hodnotu z LibreLinkUP pri výpadku.",
                ["BtnLogout"] = "Odhlásiť sa",
                ["MsgLoggedOut"] = "Účet bol odhlásený.",
                ["BtnExit"] = "Ukončiť aplikáciu",
                ["MsgSaved"] = "✓ Nastavenia uložené",
                ["MsgRefreshedTime"] = "✓ Hodnota glykémie aktualizovaná ({0})",
                ["AboutDesc"] = "Natívny zobrazovač glykémie zo senzora FreeStyle Libre 2+ na hlavnú lištu Windows 11.",
                ["AboutStoryTitle"] = "Ako aplikácia vznikla",
                ["AboutStoryBody"] = "Aplikácia vznikla pre používateľov senzorov FreeStyle Libre 2+, ktorí chcú mať aktuálnu hodnotu glykémie a trend neustále na očiach pri práci na PC s Windows 11.",
                ["AboutLinksTitle"] = "Odkazy a podpora ďalšieho vývoja",
                ["AboutWebBtn"] = "GitHub projektu",
                ["AboutSupportBtn"] = "Vydania a súbory (.exe)",
                ["ChkIncludeBeta"] = "Zahrnúť testovacie (beta) verzie pri kontrole aktualizácií",
                ["BtnCheckUpdates"] = "Skontrolovať aktualizácie",
                ["BtnCheckingUpdates"] = "Kontrolujem…",
                ["BtnDownloadUpdate"] = "Stiahnuť aktualizáciu ({0})",
                ["UpdateScheduleHint"] = "Automatická kontrola každý deň o 14:00 času zariadenia",
                ["UpdateUpToDate"] = "✓ Používate najnovšiu verziu ({0})",
                ["UpdateAvailable"] = "★ Nová verzia na stiahnutie: {0} ({1})",
                ["UpdateChannelStable"] = "stabilná",
                ["UpdateChannelBeta"] = "beta",
                ["UpdateRepoPrivate"] = "Repozitár aktualizácií je zatiaľ súkromný alebo bez vydania.",
                ["UpdateCheckError"] = "Kontrola aktualizácií zlyhala ({0}).",
                ["UpdateBalloonTitle"] = "Dostupná aktualizácia LibreBar 11",
                ["UpdateBalloonBody"] = "Nová verzia {0} je pripravená na stiahnutie na karte O aplikácii.",
                ["DisclaimerModalTitle"] = "Dôležité upozornenie pred prvým použitím",
                ["DisclaimerModalBody"] = "LibreBar11 nie je zdravotnícka pomôcka a zobrazené hodnoty môžu byť oneskorené alebo nedostupné. Nikdy podľa nich nedávkujte inzulín – pred každým liečebným rozhodnutím vždy overte glykémiu oficiálnou aplikáciou, čítačkou alebo glukomerom. Vaše prihlasovacie údaje slúžia len na priame spojenie so službou LibreLinkUp a nikam sa neodosielajú.",
                ["DisclaimerModalButton"] = "Rozumiem a súhlasím",
                ["AboutNoticeTitle"] = "Právne upozornenie, ochrana súkromia a vylúčenie zodpovednosti",
                ["LegalMedicalLead"] = "Zdravotné upozornenie: ",
                ["LegalMedicalBody"] = "LibreBar11 je nezávislý informačný nástroj určený výhradne na prehľadové zobrazenie údajov a nie je certifikovanou zdravotníckou pomôckou. Aplikácia nenahrádza oficiálnu aplikáciu FreeStyle LibreLink, čítačku ani odbornú lekársku starostlivosť. Zobrazené hodnoty sú preberané zo služby LibreLinkUp a môžu byť oneskorené, neúplné alebo nedostupné z dôvodu výpadku siete či služieb tretích strán. Nikdy nepoužívajte údaje z tejto aplikácie ako jediný podklad na rozhodovanie o liečbe alebo dávkovaní inzulínu – pred každým liečebným zásahom vždy overte hodnotu glykémie oficiálnou aplikáciou, čítačkou alebo meraním z krvi. Autor aplikácie nenesie žiadnu zodpovednosť za prípadnú ujmu na zdraví či iné škody vzniknuté v dôsledku používania tohto softvéru alebo spoliehania sa na ním zobrazené údaje.",
                ["LegalPrivacyLead"] = "Ochrana súkromia a zabezpečenie údajov: ",
                ["LegalPrivacyBody"] = "Aplikácia funguje čisto lokálne vo vašom počítači. Vaše prihlasovacie údaje k účtu LibreLinkUp ani zdravotné údaje nie sú odosielané na žiadne servery autora ani tretích strán (okrem priamej autentifikácie a komunikácie so službou LibreLinkUp).",
                ["LegalTrademarksLead"] = "Ochranné známky: ",
                ["LegalTrademarksBody"] = "LibreBar11 je nezávislý projekt a nie je nijako spojený, sponzorovaný, schválený ani podporovaný spoločnosťami Abbott Laboratories alebo Microsoft Corporation. FreeStyle, Libre, LibreLink a LibreLinkUp sú ochranné známky skupiny spoločností Abbott; Windows je ochranná známka spoločnosti Microsoft Corporation. Uvedenie týchto názvov slúži výhradne na označenie technickej kompatibility.",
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
                ["Err429"] = "Účet LibreLinkUP je dočasne uzamknutý. Počkajte prosím 5 minút.",
                ["Err4"] = "Potvrďte podmienky používania v mobilnej aplikácii LibreLinkUP.",
                ["Err2"] = "Neplatný e-mail alebo heslo (použite účet sledujúceho LibreLinkUP).",
                ["ErrStatus"] = "Prihlásenie zlyhalo (stav {0}).",
                ["ErrNoConn"] = "Na účte LibreLinkUP nie je zdieľaný žiadny senzor.",
                ["ErrWarmup"] = "Senzor zatiaľ neposiela aktívne meranie.",
                ["ErrMissingCreds"] = "Zadajte e-mail a heslo účtu sledujúceho LibreLinkUP.",
                ["WizHeader"] = "Sprievodca prvým spustením",
                ["WizStep1Title"] = "Vitajte v LibreBar 11",
                ["WizStep1Sub"] = "Najprv vyberte jazyk, vzhľad lišty, jednotky a spustenie so systémom Windows.",
                ["WizStep1Btn"] = "Pokračovať na prihlásenie",
                ["WizStep2Title"] = "Pripojenie k LibreLinkUP",
                ["WizStep2Sub"] = "Zadajte prihlasovacie údaje účtu sledujúceho (Follower) vytvoreného v aplikácii LibreLinkUP.",
                ["WizConnecting"] = "Pripájam sa k LibreLinkUP...",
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
                ["WizStep5Sub"] = "Cieľové rozmedzie slúži na výpočet TIR (% času v rozsahu) a farbu grafu; alarmy spúšťajú blikanie na lište.",
                ["WizStep6Title"] = "Krok 3/3 · Graf a obnovovanie",
                ["WizStep6Sub"] = "Dolaďte dĺžku grafu, interval obnovy a zobrazovanie mena v hornom paneli.",
                ["WizNext"] = "Ďalej",
                ["WizFinish"] = "Uložiť a dokončiť",
                ["WizMoreLanguages"] = "Ďalšie jazyky"
            },
            ["pl"] = new()
            {
                ["LangAutoOption"] = "Automatycznie ({0})",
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
                ["DataFooterFillCreds"] = "Wpisz dane logowania LibreLinkUP w zakładce Ustawienia.",
                ["DataFooterUpdated"] = "Zaktualizowano {0}",
                ["DataFooterSensorDay"] = "Sensor Dzień {0}/14",
                ["DataFooterSensorDaySn"] = "Sensor Dzień {0}/14 · SN {1}",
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
                ["SecConnection"] = "Połączenie LibreLinkUP (konto obserwującego)",
                ["BadgeConnected"] = "· Połączono",
                ["BadgeDisconnected"] = "· Rozłączono",
                ["ConnErrShort"] = "Błąd połączenia",
                ["LblEmail"] = "E-mail LibreLinkUP",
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
                ["LblPollMin"] = "Interwał odświeżania (min)",
                ["LblTargetLow"] = "Zakres docelowy od ({0})",
                ["LblTargetHigh"] = "Zakres docelowy do ({0})",
                ["LblChartHours"] = "Długość wykresu (1–24 h)",
                ["SecAlarms"] = "Alarmy",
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
                ["BtnSave"] = "Zapisz",
                ["BtnSaveConnect"] = "Zapisz i połącz",
                ["BtnRefresh"] = "Zaktualizuj wartość glikemii",
                ["BtnRefreshTip"] = "Natychmiast pobiera aktualny odczyt z LibreLinkUP przy awarii.",
                ["BtnLogout"] = "Wyloguj się",
                ["MsgLoggedOut"] = "Konto zostało wylogowane.",
                ["BtnExit"] = "Zamknij aplikację",
                ["MsgSaved"] = "✓ Zapisano ustawienia",
                ["MsgRefreshedTime"] = "✓ Zaktualizowano odczyt glikemii ({0})",
                ["AboutDesc"] = "Natywny monitor glikemii FreeStyle Libre 2+ na pasek zadań Windows 11.",
                ["AboutStoryTitle"] = "Jak powstała aplikacja",
                ["AboutStoryBody"] = "Aplikacja stworzona dla użytkowników sensorów FreeStyle Libre 2+, którzy chcą mieć glikemię i trend zawsze na oku na komputerze z Windows 11.",
                ["AboutLinksTitle"] = "Linki i wsparcie rozwoju",
                ["AboutWebBtn"] = "GitHub projektu",
                ["AboutSupportBtn"] = "Wydania i pliki (.exe)",
                ["ChkIncludeBeta"] = "Uwzględniaj wersje testowe (beta) przy sprawdzaniu aktualizacji",
                ["BtnCheckUpdates"] = "Sprawdź aktualizacje",
                ["BtnCheckingUpdates"] = "Sprawdzanie…",
                ["BtnDownloadUpdate"] = "Pobierz aktualizację ({0})",
                ["UpdateScheduleHint"] = "Automatyczne sprawdzanie codziennie o 14:00 czasu urządzenia",
                ["UpdateUpToDate"] = "✓ Używasz najnowszej wersji ({0})",
                ["UpdateAvailable"] = "★ Nowa wersja dostępna: {0} ({1})",
                ["UpdateChannelStable"] = "stabilna",
                ["UpdateChannelBeta"] = "beta",
                ["UpdateRepoPrivate"] = "Repozytorium aktualizacji jest obecnie prywatne lub bez wydań.",
                ["UpdateCheckError"] = "Sprawdzanie aktualizacji nie powiodło się ({0}).",
                ["UpdateBalloonTitle"] = "Dostępna aktualizacja LibreBar 11",
                ["UpdateBalloonBody"] = "Nowa wersja {0} jest gotowa do pobrania w zakładce O aplikacji.",
                ["DisclaimerModalTitle"] = "Ważna informacja przed pierwszym użyciem",
                ["DisclaimerModalBody"] = "LibreBar11 nie jest wyrobem medycznym, a wyświetlane wartości mogą być opóźnione lub niedostępne. Nigdy nie dawkuj insuliny na ich podstawie – przed każdą decyzją terapeutyczną zawsze sprawdź wynik w oficjalnej aplikacji, czytniku lub glukometrze. Twoje dane logowania służą wyłącznie do bezpośredniego połączenia z usługą LibreLinkUp i nie są nigdzie wysyłane.",
                ["DisclaimerModalButton"] = "Rozumiem i akceptuję",
                ["AboutNoticeTitle"] = "Nota prawna, prywatność i wyłączenie odpowiedzialności",
                ["LegalMedicalLead"] = "Ostrzeżenie medyczne: ",
                ["LegalMedicalBody"] = "LibreBar11 to niezależne narzędzie informacyjne przeznaczone wyłącznie do poglądowego wyświetlania danych i nie jest certyfikowanym wyrobem medycznym. Aplikacja nie zastępuje oficjalnej aplikacji FreeStyle LibreLink, czytnika ani profesjonalnej porady lekarskiej. Wyświetlane wartości są pobierane z usługi LibreLinkUp i mogą być opóźnione, niekompletne lub niedostępne z powodu awarii sieci lub usług podmiotów trzecich. Nigdy nie używaj danych z tej aplikacji jako jedynej podstawy do podejmowania decyzji terapeutycznych lub dawkowania insuliny – przed każdą decyzją medyczną zawsze zweryfikuj poziom glukozy za pomocą oficjalnej aplikacji, czytnika lub glukometru. Autor aplikacji nie ponosi żadnej odpowiedzialności za ewentualny uszczerbek na zdrowiu ani inne szkody wynikające z korzystania z tego oprogramowania lub polegania na wyświetlanych przez nie danych.",
                ["LegalPrivacyLead"] = "Prywatność i bezpieczeństwo danych: ",
                ["LegalPrivacyBody"] = "Aplikacja działa wyłącznie lokalnie na Twoim komputerze. Twoje dane logowania do konta LibreLinkUp ani dane zdrowotne nie są wysyłane ani przechowywane na żadnych serwerach autora ani podmiotów trzecich (poza bezpośrednim uwierzytelnianiem i komunikacją z oficjalną usługą LibreLinkUp).",
                ["LegalTrademarksLead"] = "Znaki towarowe: ",
                ["LegalTrademarksBody"] = "LibreBar11 jest projektem niezależnym i nie jest w żaden sposób powiązany, sponsorowany, zatwierdzony ani wspierany przez firmy Abbott Laboratories lub Microsoft Corporation. FreeStyle, Libre, LibreLink oraz LibreLinkUp są znakami towarowymi grupy spółek Abbott; Windows jest znakiem towarowym firmy Microsoft Corporation. Użycie tych nazw służy wyłącznie do określenia kompatybilności technicznej.",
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
                ["Err429"] = "Konto LibreLinkUP jest tymczasowo zablokowane. Odczekaj 5 minut.",
                ["Err4"] = "Zaakceptuj warunki korzystania w aplikacji mobilnej LibreLinkUP.",
                ["Err2"] = "Nieprawidłowy e-mail lub hasło (użyj konta obserwującego LibreLinkUP).",
                ["ErrStatus"] = "Logowanie nie powiodło się (status {0}).",
                ["ErrNoConn"] = "Na koncie LibreLinkUP nie udostępniono żadnego sensora.",
                ["ErrWarmup"] = "Sensor nie wysyła jeszcze aktywnych odczytów.",
                ["ErrMissingCreds"] = "Podaj e-mail i hasło konta obserwującego LibreLinkUP.",
                ["WizHeader"] = "Kreator pierwszego uruchomienia",
                ["WizStep1Title"] = "Witamy w LibreBar 11",
                ["WizStep1Sub"] = "Wybierz język, motyw, jednostki oraz uruchamianie z systemem Windows.",
                ["WizStep1Btn"] = "Przejdź do logowania",
                ["WizStep2Title"] = "Połączenie z LibreLinkUP",
                ["WizStep2Sub"] = "Wpisz dane konta obserwującego (Follower) utworzonego w aplikacji LibreLinkUP.",
                ["WizConnecting"] = "Łączenie z LibreLinkUP...",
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
                ["WizStep5Sub"] = "Zakres docelowy służy do obliczania TIR (% czasu w zakresie) i kolorów wykresu; alarmy uruchamiają miganie na pasku.",
                ["WizStep6Title"] = "Krok 3/3 · Wykres i odświeżanie",
                ["WizStep6Sub"] = "Dopasuj długość wykresu, interwał odświeżania oraz pokazywanie imienia w nagłówku.",
                ["WizNext"] = "Dalej",
                ["WizFinish"] = "Zapisz i zakończ",
                ["WizMoreLanguages"] = "Więcej języków"
            },
            ["en"] = new()
            {
                ["LangAutoOption"] = "Automatic ({0})",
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
                ["DataFooterFillCreds"] = "Enter your LibreLinkUP credentials in Settings.",
                ["DataFooterUpdated"] = "Updated {0}",
                ["DataFooterSensorDay"] = "Sensor Day {0}/14",
                ["DataFooterSensorDaySn"] = "Sensor Day {0}/14 · SN {1}",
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
                ["SecConnection"] = "LibreLinkUP Connection (follower account)",
                ["BadgeConnected"] = "· Connected",
                ["BadgeDisconnected"] = "· Disconnected",
                ["ConnErrShort"] = "Connection error",
                ["LblEmail"] = "LibreLinkUP E-mail",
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
                ["LblPollMin"] = "Refresh interval (min)",
                ["LblTargetLow"] = "Target range low ({0})",
                ["LblTargetHigh"] = "Target range high ({0})",
                ["LblChartHours"] = "Chart span (1–24 h)",
                ["SecAlarms"] = "Alarms",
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
                ["BtnSave"] = "Save",
                ["BtnSaveConnect"] = "Save & Connect",
                ["BtnRefresh"] = "Update glucose reading",
                ["BtnRefreshTip"] = "Fetches the latest LibreLinkUP reading immediately.",
                ["BtnLogout"] = "Sign out",
                ["MsgLoggedOut"] = "Account signed out.",
                ["BtnExit"] = "Exit app",
                ["MsgSaved"] = "✓ Settings saved",
                ["MsgRefreshedTime"] = "✓ Blood glucose reading updated ({0})",
                ["AboutDesc"] = "Native FreeStyle Libre 2+ glucose viewer for the Windows 11 taskbar.",
                ["AboutStoryTitle"] = "How the app started",
                ["AboutStoryBody"] = "Built for FreeStyle Libre 2+ users who want live glucose and trend visible directly on the Windows 11 desktop without reaching for a phone.",
                ["AboutLinksTitle"] = "Links & Support",
                ["AboutWebBtn"] = "Project GitHub",
                ["AboutSupportBtn"] = "Releases & (.exe)",
                ["ChkIncludeBeta"] = "Include pre-release (beta) versions when checking for updates",
                ["BtnCheckUpdates"] = "Check for updates",
                ["BtnCheckingUpdates"] = "Checking…",
                ["BtnDownloadUpdate"] = "Download update ({0})",
                ["UpdateScheduleHint"] = "Automatic daily check at 14:00 device local time",
                ["UpdateUpToDate"] = "✓ You are on the latest version ({0})",
                ["UpdateAvailable"] = "★ New version available: {0} ({1})",
                ["UpdateChannelStable"] = "stable",
                ["UpdateChannelBeta"] = "beta",
                ["UpdateRepoPrivate"] = "The update repository is currently private or has no releases yet.",
                ["UpdateCheckError"] = "Update check failed ({0}).",
                ["UpdateBalloonTitle"] = "LibreBar 11 update available",
                ["UpdateBalloonBody"] = "Version {0} is ready to download in the About tab.",
                ["DisclaimerModalTitle"] = "Important Notice Before First Use",
                ["DisclaimerModalBody"] = "LibreBar11 is not a medical device, and displayed glucose values may be delayed or unavailable. Never use this app for insulin dosing – always verify readings with an official app, reader, or blood glucose meter before making any treatment decisions. Your credentials are used solely for direct connection to LibreLinkUp and are never sent elsewhere.",
                ["DisclaimerModalButton"] = "I Understand and Agree",
                ["AboutNoticeTitle"] = "Legal Disclaimer, Privacy & Limitation of Liability",
                ["LegalMedicalLead"] = "Medical Disclaimer: ",
                ["LegalMedicalBody"] = "LibreBar11 is an independent informational utility intended solely for convenience display purposes and is not a certified medical device. This application does not replace the official FreeStyle LibreLink app, reader, or professional medical advice. Displayed values are retrieved from the LibreLinkUp service and may be delayed, incomplete, or unavailable due to network outages or third-party service disruptions. Never rely on data from this application as the sole basis for treatment decisions or insulin dosing – always verify your blood glucose levels using an official app, reader, or blood glucose meter prior to making any medical decisions. The author assumes no liability for any personal injury, health issues, or other damages resulting from the use of this software or reliance on the data displayed.",
                ["LegalPrivacyLead"] = "Privacy & Data Security: ",
                ["LegalPrivacyBody"] = "This application runs strictly locally on your computer. Your LibreLinkUp login credentials and health data are never transmitted to or stored on any servers belonging to the author or third parties (other than direct authentication and communication with the official LibreLinkUp service).",
                ["LegalTrademarksLead"] = "Trademarks: ",
                ["LegalTrademarksBody"] = "LibreBar11 is an independent project and is not affiliated with, sponsored, endorsed, or supported by Abbott Laboratories or Microsoft Corporation. FreeStyle, Libre, LibreLink, and LibreLinkUp are trademarks of the Abbott group of companies; Windows is a trademark of Microsoft Corporation. Any use of these names is strictly for descriptive purposes to indicate technical compatibility.",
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
                ["Err429"] = "LibreLinkUP account is temporarily locked. Please wait 5 minutes.",
                ["Err4"] = "Please accept Terms of Use in the LibreLinkUP mobile app.",
                ["Err2"] = "Invalid e-mail or password (use your LibreLinkUP follower account).",
                ["ErrStatus"] = "Sign-in failed (status {0}).",
                ["ErrNoConn"] = "No sensor is shared with this LibreLinkUP account.",
                ["ErrWarmup"] = "Sensor has no active readings yet (sensor warm-up).",
                ["ErrMissingCreds"] = "Enter your LibreLinkUP follower e-mail and password.",
                ["WizHeader"] = "First-Run Setup Wizard",
                ["WizStep1Title"] = "Welcome to LibreBar 11",
                ["WizStep1Sub"] = "Pick your language, theme, preferred units, and Windows startup preference.",
                ["WizStep1Btn"] = "Continue to sign in",
                ["WizStep2Title"] = "Connect to LibreLinkUP",
                ["WizStep2Sub"] = "Sign in with the follower account created in the LibreLinkUP mobile app.",
                ["WizConnecting"] = "Connecting to LibreLinkUP...",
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
                ["WizStep5Sub"] = "Target range calculates TIR (% time in range) and chart zones; alarms trigger taskbar flashing.",
                ["WizStep6Title"] = "Step 3/3 · Chart & Refresh",
                ["WizStep6Sub"] = "Adjust chart span, polling interval, and showing patient name in the header.",
                ["WizNext"] = "Next",
                ["WizFinish"] = "Save & finish",
                ["WizMoreLanguages"] = "More languages"
            },
            ["de"] = new()
            {
                ["LangAutoOption"] = "Automatisch ({0})",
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
                ["DataFooterFillCreds"] = "Bitte LibreLinkUP-Zugangsdaten unter Einstellungen eingeben.",
                ["DataFooterUpdated"] = "Aktualisiert {0}",
                ["DataFooterSensorDay"] = "Sensor Tag {0}/14",
                ["DataFooterSensorDaySn"] = "Sensor Tag {0}/14 · SN {1}",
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
                ["SecConnection"] = "LibreLinkUP-Verbindung (Follower-Konto)",
                ["BadgeConnected"] = "· Verbunden",
                ["BadgeDisconnected"] = "· Getrennt",
                ["ConnErrShort"] = "Verbindungsfehler",
                ["LblEmail"] = "LibreLinkUP E-Mail",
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
                ["LblPollMin"] = "Abrufintervall (Min.)",
                ["LblTargetLow"] = "Zielbereich von ({0})",
                ["LblTargetHigh"] = "Zielbereich bis ({0})",
                ["LblChartHours"] = "Verlaufsdauer (1–24 h)",
                ["SecAlarms"] = "Alarme",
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
                ["BtnSave"] = "Speichern",
                ["BtnSaveConnect"] = "Speichern & Verbinden",
                ["BtnRefresh"] = "Glukosewert aktualisieren",
                ["BtnRefreshTip"] = "Ruft den neuesten LibreLinkUP-Wert sofort ab.",
                ["BtnLogout"] = "Abmelden",
                ["MsgLoggedOut"] = "Konto abgemeldet.",
                ["BtnExit"] = "App beenden",
                ["MsgSaved"] = "✓ Einstellungen gespeichert",
                ["MsgRefreshedTime"] = "✓ Glukosewert aktualisiert ({0})",
                ["AboutDesc"] = "Nativer FreeStyle Libre 2+ Glukosemonitor für die Windows 11-Taskleiste.",
                ["AboutStoryTitle"] = "Wie die App entstand",
                ["AboutStoryBody"] = "Entwickelt für FreeStyle Libre 2+ Nutzer, die Glukosewert und Trend direkt am Windows 11-PC im Blick behalten möchten.",
                ["AboutLinksTitle"] = "Links & Unterstützung",
                ["AboutWebBtn"] = "Projekt-GitHub",
                ["AboutSupportBtn"] = "Releases & (.exe)",
                ["ChkIncludeBeta"] = "Vorabversionen (Beta) bei Update-Prüfung einbeziehen",
                ["BtnCheckUpdates"] = "Nach Updates suchen",
                ["BtnCheckingUpdates"] = "Suche läuft…",
                ["BtnDownloadUpdate"] = "Update herunterladen ({0})",
                ["UpdateScheduleHint"] = "Automatische Prüfung täglich um 14:00 Uhr Ortszeit",
                ["UpdateUpToDate"] = "✓ Sie nutzen die aktuellste Version ({0})",
                ["UpdateAvailable"] = "★ Neue Version verfügbar: {0} ({1})",
                ["UpdateChannelStable"] = "stabil",
                ["UpdateChannelBeta"] = "Beta",
                ["UpdateRepoPrivate"] = "Das Update-Repository ist derzeit privat oder enthält noch keine Releases.",
                ["UpdateCheckError"] = "Update-Prüfung fehlgeschlagen ({0}).",
                ["UpdateBalloonTitle"] = "LibreBar 11 Update verfügbar",
                ["UpdateBalloonBody"] = "Version {0} steht im Tab „Über“ zum Download bereit.",
                ["DisclaimerModalTitle"] = "Wichtiger Hinweis vor der ersten Verwendung",
                ["DisclaimerModalBody"] = "LibreBar11 ist kein Medizinprodukt und die angezeigten Werte können verzögert oder nicht verfügbar sein. Dosieren Sie Insulin niemals auf Grundlage dieser Anzeige – überprüfen Sie den Wert vor jeder Therapieentscheidung immer mit einer offiziellen App, einem Lesegerät oder einem Blutzuckermessgerät. Ihre Zugangsdaten dienen ausschließlich der direkten Verbindung mit LibreLinkUp und werden nirgendwohin gesendet.",
                ["DisclaimerModalButton"] = "Verstanden und akzeptieren",
                ["AboutNoticeTitle"] = "Rechtlicher Hinweis, Datenschutz und Haftungsausschluss",
                ["LegalMedicalLead"] = "Medizinischer Hinweis: ",
                ["LegalMedicalBody"] = "LibreBar11 ist ein unabhängiges Informationsprogramm, das ausschließlich zur übersichtlichen Anzeige von Daten dient, und ist kein zertifiziertes Medizinprodukt. Die Anwendung ersetzt weder die offizielle FreeStyle LibreLink App noch das Lesegerät oder eine ärztliche Beratung. Die angezeigten Werte werden über den Dienst LibreLinkUp abgerufen und können aufgrund von Netzwerkstörungen oder Ausfällen von Drittanbieterdiensten verzögert, unvollständig oder nicht verfügbar sein. Verwenden Sie die Daten dieser Anwendung niemals als alleinige Grundlage für Therapieentscheidungen oder die Insulindosierung – überprüfen Sie Ihren Glukosewert vor jeder medizinischen Maßnahme immer mit einer offiziellen App, einem Lesegerät oder durch eine Blutzuckermessung. Der Autor übernimmt keinerlei Haftung für gesundheitliche Schäden oder sonstige Verluste, die aus der Nutzung dieser Software oder dem Vertrauen auf die angezeigten Daten entstehen.",
                ["LegalPrivacyLead"] = "Datenschutz und Datensicherheit: ",
                ["LegalPrivacyBody"] = "Die Anwendung arbeitet rein lokal auf Ihrem Computer. Ihre LibreLinkUp-Zugangsdaten sowie Ihre Gesundheitsdaten werden weder an Server des Autors noch an Dritte übermittelt oder dort gespeichert (abgesehen von der direkten Authentifizierung und Kommunikation mit dem offiziellen LibreLinkUp-Dienst).",
                ["LegalTrademarksLead"] = "Markenzeichen: ",
                ["LegalTrademarksBody"] = "LibreBar11 ist ein unabhängiges Projekt und steht in keiner Verbindung zu Abbott Laboratories oder der Microsoft Corporation und wird von diesen weder gesponsert noch genehmigt oder unterstützt. FreeStyle, Libre, LibreLink und LibreLinkUp sind Marken der Abbott-Unternehmensgruppe; Windows ist eine Marke der Microsoft Corporation. Die Nennung dieser Namen dient ausschließlich der Beschreibung der technischen Kompatibilität.",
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
                ["Err429"] = "LibreLinkUP-Konto vorübergehend gesperrt. Bitte 5 Minuten warten.",
                ["Err4"] = "Bitte Nutzungsbedingungen in der LibreLinkUP-App bestätigen.",
                ["Err2"] = "Ungültige E-Mail oder Passwort (Follower-Konto verwenden).",
                ["ErrStatus"] = "Anmeldung fehlgeschlagen (Status {0}).",
                ["ErrNoConn"] = "Kein Sensor für dieses LibreLinkUP-Konto freigegeben.",
                ["ErrWarmup"] = "Sensor sendet noch keine aktiven Messwerte.",
                ["ErrMissingCreds"] = "Bitte E-Mail und Passwort des LibreLinkUP Follower-Kontos eingeben.",
                ["WizHeader"] = "Ersteinrichtungs-Assistent",
                ["WizStep1Title"] = "Willkommen bei LibreBar 11",
                ["WizStep1Sub"] = "Wählen Sie Sprache, Design, Einheit und Windows-Autostart.",
                ["WizStep1Btn"] = "Weiter zur Anmeldung",
                ["WizStep2Title"] = "Mit LibreLinkUP verbinden",
                ["WizStep2Sub"] = "Melden Sie sich mit Ihrem LibreLinkUP Follower-Konto an.",
                ["WizConnecting"] = "Verbinde mit LibreLinkUP...",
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
                ["WizStep5Sub"] = "Der Zielbereich berechnet TIR (% Zeit im Ziel) und die Chartfarbe; Alarme lösen das Taskleisten-Blinken aus.",
                ["WizStep6Title"] = "Schritt 3/3 · Verlauf & Abruf",
                ["WizStep6Sub"] = "Passen Sie Verlaufsdauer, Abrufintervall und die Anzeige des Namens in der Kopfzeile an.",
                ["WizNext"] = "Weiter",
                ["WizFinish"] = "Speichern & fertigstellen",
                ["WizMoreLanguages"] = "Weitere Sprachen"
            },
            ["es"] = new()
            {
                ["LangAutoOption"] = "Automático ({0})",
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
                ["DataFooterFillCreds"] = "Introduce tus datos de LibreLinkUP en Ajustes.",
                ["DataFooterUpdated"] = "Actualizado {0}",
                ["DataFooterSensorDay"] = "Sensor Día {0}/14",
                ["DataFooterSensorDaySn"] = "Sensor Día {0}/14 · SN {1}",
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
                ["SecConnection"] = "Conexión LibreLinkUP (cuenta de seguidor)",
                ["BadgeConnected"] = "· Conectado",
                ["BadgeDisconnected"] = "· Desconectado",
                ["ConnErrShort"] = "Error de conexión",
                ["LblEmail"] = "Correo LibreLinkUP",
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
                ["LblPollMin"] = "Intervalo de actualización (min)",
                ["LblTargetLow"] = "Rango objetivo desde ({0})",
                ["LblTargetHigh"] = "Rango objetivo hasta ({0})",
                ["LblChartHours"] = "Duración gráfica (1–24 h)",
                ["SecAlarms"] = "Alarmas",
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
                ["BtnSave"] = "Guardar",
                ["BtnSaveConnect"] = "Guardar y conectar",
                ["BtnRefresh"] = "Actualizar valor de glucosa",
                ["BtnRefreshTip"] = "Descarga inmediatamente el último dato de LibreLinkUP.",
                ["BtnLogout"] = "Cerrar sesión",
                ["MsgLoggedOut"] = "Sesión cerrada.",
                ["BtnExit"] = "Salir de la app",
                ["MsgSaved"] = "✓ Ajustes guardados",
                ["MsgRefreshedTime"] = "✓ Valor de glucosa actualizado ({0})",
                ["AboutDesc"] = "Visor nativo de glucosa FreeStyle Libre 2+ para la barra de tareas de Windows 11.",
                ["AboutStoryTitle"] = "Cómo nació la aplicación",
                ["AboutStoryBody"] = "Creada para usuarios de FreeStyle Libre 2+ que desean ver su glucosa y tendencia en tiempo real en Windows 11 sin mirar el móvil.",
                ["AboutLinksTitle"] = "Enlaces y soporte",
                ["AboutWebBtn"] = "GitHub del proyecto",
                ["AboutSupportBtn"] = "Versiones y (.exe)",
                ["ChkIncludeBeta"] = "Incluir versiones beta (pre-release) al buscar actualizaciones",
                ["BtnCheckUpdates"] = "Buscar actualizaciones",
                ["BtnCheckingUpdates"] = "Comprobando…",
                ["BtnDownloadUpdate"] = "Descargar actualización ({0})",
                ["UpdateScheduleHint"] = "Comprobación automática cada día a las 14:00 hora local",
                ["UpdateUpToDate"] = "✓ Ya tienes la versión más reciente ({0})",
                ["UpdateAvailable"] = "★ Nueva versión disponible: {0} ({1})",
                ["UpdateChannelStable"] = "estable",
                ["UpdateChannelBeta"] = "beta",
                ["UpdateRepoPrivate"] = "El repositorio de actualizaciones es privado o aún no tiene lanzamientos.",
                ["UpdateCheckError"] = "Error al comprobar actualizaciones ({0}).",
                ["UpdateBalloonTitle"] = "Actualización de LibreBar 11 disponible",
                ["UpdateBalloonBody"] = "La versión {0} está lista para descargar en la pestaña Acerca de.",
                ["DisclaimerModalTitle"] = "Aviso importante antes del primer uso",
                ["DisclaimerModalBody"] = "LibreBar11 no es un producto sanitario y los valores mostrados pueden sufrir retrasos o no estar disponibles. Nunca administre insulina basándose en estos datos; verifique siempre la glucosa con una aplicación oficial, un lector o un glucómetro antes de tomar decisiones médicas. Sus credenciales se utilizan únicamente para conectarse directamente a LibreLinkUp y no se envían a ningún otro lugar.",
                ["DisclaimerModalButton"] = "Entiendo y acepto",
                ["AboutNoticeTitle"] = "Aviso legal, privacidad y exención de responsabilidad",
                ["LegalMedicalLead"] = "Advertencia médica: ",
                ["LegalMedicalBody"] = "LibreBar11 es una herramienta informativa independiente diseñada únicamente para la visualización rápida de datos y no es un producto sanitario certificado. Esta aplicación no sustituye a la aplicación oficial FreeStyle LibreLink, al lector ni al consejo médico profesional. Los valores mostrados se obtienen del servicio LibreLinkUp y pueden sufrir retrasos, estar incompletos o no estar disponibles debido a fallos de red o interrupciones de servicios de terceros. Nunca utilice los datos de esta aplicación como única base para tomar decisiones de tratamiento o dosificación de insulina; verifique siempre sus niveles de glucosa mediante una aplicación oficial, un lector o una medición en sangre antes de tomar cualquier decisión médica. El autor no asume ninguna responsabilidad por lesiones personales, problemas de salud u otros daños derivados del uso de este software o de la confianza depositada en los datos mostrados.",
                ["LegalPrivacyLead"] = "Privacidad y seguridad de los datos: ",
                ["LegalPrivacyBody"] = "Esta aplicación funciona de forma estrictamente local en su ordenador. Sus credenciales de inicio de sesión de LibreLinkUp y sus datos de salud nunca se envían ni se almacenan en servidores del autor ni de terceros (salvo la autenticación y comunicación directa con el servicio oficial LibreLinkUp).",
                ["LegalTrademarksLead"] = "Marcas comerciales: ",
                ["LegalTrademarksBody"] = "LibreBar11 es un proyecto independiente y no está afiliado, patrocinado, aprobado ni respaldado por Abbott Laboratories ni por Microsoft Corporation. FreeStyle, Libre, LibreLink y LibreLinkUp son marcas comerciales del grupo de empresas Abbott; Windows es una marca comercial de Microsoft Corporation. El uso de estos nombres tiene como único fin indicar la compatibilidad técnica.",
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
                ["Err429"] = "Cuenta de LibreLinkUP bloqueada temporalmente. Espera 5 minutos.",
                ["Err4"] = "Acepta los términos de uso en la app móvil LibreLinkUP.",
                ["Err2"] = "Correo o contraseña incorrectos (usa tu cuenta de seguidor LibreLinkUP).",
                ["ErrStatus"] = "Error al iniciar sesión (estado {0}).",
                ["ErrNoConn"] = "No hay ningún sensor compartido en esta cuenta de LibreLinkUP.",
                ["ErrWarmup"] = "El sensor aún no envía lecturas activas.",
                ["ErrMissingCreds"] = "Introduce el correo y la contraseña de tu cuenta de seguidor LibreLinkUP.",
                ["WizHeader"] = "Asistente de configuración inicial",
                ["WizStep1Title"] = "Bienvenido a LibreBar 11",
                ["WizStep1Sub"] = "Elige tu idioma, tema, unidades e inicio automático con Windows.",
                ["WizStep1Btn"] = "Continuar al inicio de sesión",
                ["WizStep2Title"] = "Conectar con LibreLinkUP",
                ["WizStep2Sub"] = "Inicia sesión con tu cuenta de seguidor (Follower) creada en LibreLinkUP.",
                ["WizConnecting"] = "Conectando con LibreLinkUP...",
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
                ["WizStep5Sub"] = "El rango objetivo calcula el TIR (% en rango) y las zonas de la gráfica; las alarmas activan el parpadeo.",
                ["WizStep6Title"] = "Paso 3/3 · Gráfica y actualización",
                ["WizStep6Sub"] = "Ajusta la duración de la gráfica, el intervalo y si se muestra el nombre en la cabecera.",
                ["WizNext"] = "Siguiente",
                ["WizFinish"] = "Guardar y finalizar",
                ["WizMoreLanguages"] = "Más idiomas"
            }
        };
    }
}
`;
