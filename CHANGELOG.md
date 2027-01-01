# CHANGELOG.md — Přehled změn LibreBar11

> Vývoj probíhal ve zkušební řadě `v0.1.0–v0.18.0` a s verzí `v1.0.0` přechází aplikace do první veřejné produkční řady. Tento přehled popisuje změny samotné aplikace pro Windows 11 před vydáním první veřejné produkční řady i následující aktualizace a nové funkce..

---

## [1.5.2-beta] - 2027-01-01
- **Widget na liště lze nově zobrazit i bez rámečku v plných barvách a vybrat jeho chování při alarmu**
  - Přidány výčty `WidgetFrameMode` (`Classic` / `Frameless`) a `FramelessAlarmStyle` (`BorderAndTint` / `ElementsOnly`) v `AppConfig.cs` a nové ovladače `WidgetFrameModeCombo` a `FramelessAlarmStyleCombo` v `WidgetPropsExpander`.
  - Bezrámečkový režim zachovává plné barvy motivů `Light` / `Dark` i mimo OLED režim a používá průhledný podklad s alfou `1/255` (`OledHitTestBg`), aby klikání i najetí myší fungovalo po celé ploše widgetu.
  - V režimu `ElementsOnly` se ani při alarmu nevykreslí rámeček ani podbarvení — zvýrazní se pouze tečka, čísla a trendová šipka (`PredictiveElementDarkAccent` / `PredictiveElementLightAccent`). Volba stylu alarmu je aktivní jen při zvoleném bezrámečkovém režimu (`UpdateWidgetFrameControlsEnabled`).
- **Volba pro časové odložení alarmu se přizpůsobí bezrámečkovému režimu bez rámečku a umí ponechat hlavní číslo v barvě alarmu**
  - Využívá stávající volbu `AppConfig.KeepBorderOnTimedSnooze` (žádná nová volba v konfiguraci nevzniká). Při rozpracovaném nastavení `WidgetFrameMode.Frameless` + `FramelessAlarmStyle.ElementsOnly` se popisek `KeepBorderOnTimedSnoozeCheck` okamžitě přepne na *Ponechat barevné číslo při časovém odložení* (`ChkKeepValueColorOnTimedSnooze`); u všech ostatních kombinací, po *Zrušit* i při změně jazyka (`RefreshTranslations()`) se správně zobrazí příslušný popisek (`UpdateKeepBorderOnTimedSnoozeLabel`).
  - Nová čistá metoda `WidgetLayoutPolicy.ShouldHighlightValueDuringTimedSnooze` (pokrytá jednotkovými testy v `WidgetLayoutPolicyTests.cs`) povolí barevné hlavní číslo bez blikání výhradně při kombinaci `Frameless + ElementsOnly + hasUnackAlarm + isTimedSnoozed + KeepBorderOnTimedSnooze` (s vyloučením `_wizardDemoActive`), takže v zhasnuté fázi blikání zůstává běžná barva textu a blikání je plně viditelné. Tečka a šipka se barví stejně jako dosud.
  - V `HelpAlarmsChecksB3` ve všech 7 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`, `uk`) bylo doplněno vysvětlení jak rámečku, tak barevného čísla v bezrámečkovém režimu bez rámečku.
- **Hlavní hodnota a doplňkové texty ve widgetu mají nově nezávislou velikost písma v Nastavení i v Průvodci s živým náhledem**
  - Přidány nezávislé volby `WidgetMainFontSize` (`Compact` / `Standard` / `Larger` / `Large` / `Max`, výchozí `Standard`) pro hodnotu a šipku trendu a `WidgetSecondaryFontSize` (`Small` / `Standard` / `Larger` / `Large`, výchozí `Standard`) pro jméno, stáří, jednotku a deltu.
  - Stejné dva výběry velikosti písma jsou doplněny i do `WizStep4Panel` v Průvodci prvním spuštěním (včetně živého náhledu přes `OnWizLiveWidgetChanged` a uložení přes `ApplyWizStep4ToConfig`).
  - Dvouřádkový blok delty a jednotky má pevný výškový strop spočítaný z vnitřní výšky widgetu (`WidgetLayoutPolicy.ComputeDualRowFontCap`), takže nedochází k ořezání ani při kombinaci kompaktního widgetu a největšího doplňkového písma.
- **Volba pro využití plné výšky hlavního panelu zvětší widget na maximum dostupného místa se zachováním rezervy**
  - Přidána volba `UseFullTaskbarHeight` (výchozí `false`); zachovává `PillBorder Margin="3"` a pomocí `WidgetLayoutPolicy.ComputeFullHeightWindowDip` ponechává minimální prostor `2 px` pro OLED posun plus `2 px` rezervu na horním i dolním okraji lišty na libovolném DPI.
- **Ochrana OLED displeje posouvá widgety výrazněji a společně v rámci každého monitoru**
  - Rozsah posunu se počítá ve fyzických pixelech přímo v `windows/Core/WidgetLayoutPolicy.cs` (sjednocené testy v `tests/LibreBar11.Tests/WidgetLayoutPolicyTests.cs`) a aplikuje se přímo na pozici okna v `Win32TaskbarHelper` místo `TranslateTransform` (`PillShiftTransform` zůstává na `(0, 0)`).
  - Vodorovný posun: zarovnání vlevo `0..+12 px`, vpravo `-12..0 px`, ostatní `-6..+6 px`. Svislý posun se počítá dynamicky podle volné výšky lišty na každém monitoru jako `Math.Clamp(Floor((taskbarHeightPhys - visibleWidgetHeightPhys) / 2) - 2, 2, 6)` v obou směrech (`-maxY..+maxY`).
  - Interval `4 min` zůstává beze změny; všechny widgety na jedné liště sdílejí stejný `(groupShiftPhysX, groupShiftPhysY)` oříznutý jako pevná skupina (`ClampGroupHorizontalShiftPhysPx` + `ClampVisiblePositionPhysPx`), takže se nikdy nepřekrývají ani nevyjedou z lišty. Pozice se automaticky přepočítává při změně DPI, rozlišení, velikosti widgetu, plné výšky i písma.
- **Odkaz v Novinkách otevře přímo nastavení vzhledu widgetu a aktualizuje se nápověda ochrany OLED**
  - Pod druhou odrážkou `WhatsNew_1_5_2` přibyl inline odkaz `→ Otevřít nastavení widgetu` (`WhatsNewBulletActions[("1.5.2", 1)]` → `OpenWidgetSettings`), který potvrdí `WhatsNew`, přepne na *Nastavení*, rozbalí `WidgetPropsExpander`, odscrolluje na sekci vzhledu a krátce zvýrazní `WidgetStyleHighlightOverlay`.
  - Textace nápovědy `ChkOledPixelShiftTip` byla aktualizována ve všech 7 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`, `uk`) tak, aby odpovídala novému rozsahu posunu.

## [1.5.1-beta] - 2026-12-31
- **Alarmy lze nově nastavit nezávisle pro widget na liště, zvuk i upozornění Windows 11 v nové přehledné sekci**
  - Hlavní přepínač `Používat alarmy` (`AppConfig.EnableAlarms`) řídí vyhodnocování běžných alarmů a banner v okně; vizuální i zvukové chování a systémová upozornění jsou nově vyčleněna do samostatné rozbalovací sekce *Vizuální a zvukové nastavení alarmů* (`AlarmPresentationExpander`, `AppConfig.ExpandAlarmPresentationSection`) umístěné mezi *Prediktivní alarmy* a *Obecné, motiv a jazyk*.
  - Jemná pravidla přístupnosti prvků: vizuální alarm widgetu, zvuky nízké/vysoké glykémie a jejich opakování se řídí volbou `Používat alarmy`; zvuk prediktivního alarmu a jeho ukázka se řídí volbou `Používat prediktivní alarmy`; přepínač `Pokročilá upozornění` je dostupný při zapnutí kteréhokoli z obou typů alarmů (`App.SyncAlarmAudioAndToasts`, `ToastNotificationService.ShouldBeRegistered`).
  - Migrace staršího `config.json` v `AppConfig.Load()`: zapnuté `BlinkOnAlarm` se převede na `EnableAlarms = true` a `EnableVisualAlarm = true` při zachování `AlarmVisualMode`; vypnuté zůstane vypnuté. `EnableAdvancedAlerts` i `NotifyOnUpdateToast` jsou po aktualizaci výchozí `false`. `AppConfig.Save()` zpětně synchronizuje `BlinkOnAlarm`.
  - Vizuální logika a pravidla priorit jsou vyčleněny do `windows/Core/AlertPolicy.cs` a `windows/Core/AlarmEngine.cs` (`IsAlertActive`, `IsVisualAlertActive`) s novými jednotkovými testy v `tests/LibreBar11.Tests/AlertPolicyAndToastSecurityTests.cs` a rozšířenými testy v `AlarmEngineTests.cs`.
- **Zvuková upozornění nabízejí 24 vestavěných melodií i vlastní soubory WAV nebo MP3 s ukázkou a opakováním**
  - Nová služba `AlarmAudioService` (`MediaPlayer`) automaticky rozbaluje 24 vestavěných WAV souborů (`nizka_1–9.wav`, `vysoka_1–9.wav`, `predikce_1–6.wav` jako `EmbeddedResource` v `Assets/Sounds/`). Výchozí zvuky jsou `nizka_1`, `vysoka_1` a `predikce_1` (v nabídce *Nízká 1–9*, *Vysoká 1–9*, *Predikce 1–6*; bez převodu dříve uložených voleb z vývoje).
  - Vlastní soubory WAV/MP3 se kopírují do `%AppData%\LibreBar11\Sounds` až při uložení (*Settings Draft Pattern*); při zrušení úprav se čekající soubory nekopírují, při vymazání dat se složka odstraní. Výběr vlastního souboru (`OpenFileDialog`) nově nezavírá okno aplikace při ztrátě fokusu (`_isFileDialogOpen` v `Deactivated`, `OnExternalInteractionDetected` a `HandleWindowHideOrMinimizeCleanup`). Nedostupný nebo nečitelný vlastní soubor přejde na výchozí zvuk se zobrazením upozornění.
  - Přehrávání má jediný kanál s prioritou `nízká / kriticky nízká > vysoká > predikce`, podporuje přepínatelné přehrání ukázky, plynulé ztišení (`5 s` při návratu do rozmezí, `1 s` při odložení, s okamžitým obnovením bez restartu při novém překročení) a opakování měřené od konce přehrání (nízká `5 / 10 / 15 / 30 min / Neopakovat`, výchozí `5 min`; vysoká `5 / 10 / 15 / 30 / 60 min / Neopakovat`, výchozí `Neopakovat`). U souborů delších než `60 s` se zobrazí jedna z 5 lokalizovaných poznámek.
  - Sjednocena textace v češtině (i odpovídajících překladech): `Opakovat zvuk při nízké glykémii` / `Opakovat zvuk při vysoké glykémii` místo `u nízké/vysoké`.
- **Spolehlivé přehrávání zvuku po vypršení odložení, při více sledovaných osobách i při poklesu pod 3,0 mmol/l**
  - Historie přehrání přesunuta z `Dictionary<AlertSoundChannel, DateTimeOffset>` do nové čisté třídy `AlertPlaybackTracker` (`windows/Core/AlertPolicy.cs`) klíčované podle `(ProfileId, AlertEventKind)` s rozlišením `Low`, `CriticalLow`, `High`, `PredictiveLow` a `PredictiveHigh`. Odstraněna metoda `ClearLastPlaybackEnded`.
  - Po `SnoozeProfileForMinutes`, `AcknowledgeProfileAlarm` i `AcknowledgePredictiveForProfile` se vyčistí jen záznamy daného profilu (`ClearProfileAlarms` / `ClearProfilePredictive`), takže po vypršení odložení zazní zvuk okamžitě bez ohledu na interval opakování (i při volbě `Neopakovat`) a odložení jedné osoby nikdy neutiší neodložený alarm jiné.
  - Nový alarm jiné osoby vždy zazní; pokud právě hraje zvuk stejného kanálu, nerestartuje se a nový alarm se označí jako ohlášený. Přechod z `Low` na `CriticalLow` přehraje zvuk nízké glykémie okamžitě (pokud právě hraje, nerestartuje ho), pravidla odložení zůstávají beze změny. Při návratu do rozmezí se záznam profilu smaže i během doznívání, takže `StopImmediately(recordEnded: true)` jej nikdy neobnoví; ukázka zvuku historii neovlivňuje. Přidány jednotkové testy v `tests/LibreBar11.Tests/AlertPolicyAndToastSecurityTests.cs`.
- **Upozornění Windows 11 přinášejí tlačítka pro odložení i otevření aplikace a samy se po ukončení alarmu vyčistí**
  - Nová služba `ToastNotificationService` využívá nativní WinRT toast notifikace (`net10.0-windows10.0.17763.0`, bez NuGet balíčků, bez COM serveru a bez záložního `.lnk` souboru) s `scenario="alarm"` u prahových alarmů.
  - Interakce tlačítek (`Otevřít aplikaci`, `Odložit`, `Odložit na X min`) běží přes vlastní protokol `librebar11:` v `HKCU` a lokální pojmenovanou rouru (`PipeOptions.CurrentUserOnly`) chráněnou jednorázovými kryptografickými tokeny (`ToastProtocolSecurity.cs`). Tokeny alarmu i predikce nově nemají pevné časové vypršení (`ExpiresUtc = null`) a platí po celou dobu trvání alarmu — zruší se až odložením, ukončením alarmu, nahrazením novou notifikací nebo ukončením aplikace. Po restartu aplikace klik na starou notifikaci bezpečně pouze otevře okno a nic neodkládá.
  - Volba `Zobrazovat jméno v systémové notifikaci` je výchozí zapnutá u více účtů/osob a volitelná u jednoho. Při skončení nebo odložení alarmu se odpovídající notifikace automaticky odebere z Centra oznámení (`History.Remove`).
- **O dostupné nové verzi aplikace může nově upozornit i systémová notifikace Windows 11**
  - V sekci *Obecné, motiv a jazyk* přibyla volba `NotifyOnUpdateToast` (výchozí vypnutá). Při denní kontrole aktualizací pošle informativní toast notifikaci bez přímého tlačítka pro instalaci.
  - Panel nabídky aktualizace (`UpdateAvailablePanel`) nově místo dlouhého seznamu změn zobrazuje stručnou zprávu s odkazem na přehled vydání na GitHubu; po aktualizaci se v *Novinkách* zobrazí přímý odkaz pod hlavní odrážkou (`→ Otevřít vizuální a zvukové nastavení alarmů`), který novou sekci rovnou rozbalí a zvýrazní.
  - V `.github/workflows/release.yml` se předchozí tag pro sestavení poznámek k vydání nově určuje z posledního skutečně publikovaného (`draft == false`) GitHub Release přes `gh api`, takže poznámky zahrnují i změny z mezilehlých nevydaných `-beta` verzí.
- **Průvodce prvním spuštěním zrcadlí oddělené nastavení alarmů, obsahuje výběr zvuků i testovací notifikaci**
  - Vizuální alarm, zvuky s ukázkou, intervaly opakování i volba `Zobrazovat jméno v systémové notifikaci` mají v Průvodci vlastní krok `4/5` (`WizStepPresentationPanel`, celkově kroky `1/5` až `5/5`).
  - Při režimu `Zvuk + notifikace` odešle změna přepínače jména zřetelně označenou testovací notifikaci (`[TEST]`) se vzorovým jménem nebo bez něj, jejíž tlačítka nic neodkládají.
  - Pokud uživatel Průvodce zruší nebo dokončí bez aktivní notifikace (`Zvuk + notifikace` / `NotifyOnUpdateToast`), odstraní se testovací notifikace i zápis protokolu a AUMID z `HKCU` (`UnregisterAndCleanup()`).
- **Přehlednější nápověda přímo u nového nastavení, u opakování zvuku i k chování režimu budíku**
  - Nová samostatná nápověda sekce *Vizuální a zvukové nastavení alarmů* (`SettingsHelpTopic.AlarmPresentation`) vysvětluje závislosti běžných a prediktivních alarmů, pravidla opakování i plynulé ztišení.
  - Přímo u volby opakování zvuku přibylo samostatné tlačítko `?` (`HelpAudioRepeatBtn`, `WizHelpAudioRepeatBtn` → `SettingsHelpTopic.AudioRepeat`), které zůstává vždy klikatelné i při vypnutých alarmech.
  - V nápovědě `HelpAudioStopBody` upraveno vysvětlení režimu budíku (`scenario="alarm"`): notifikace alarmu zůstává na obrazovce, dokud ji uživatel nezavře, a může se zobrazit i při režimu Nerušit (podle nastavení Windows). Všechny nové i upravené texty jsou v 7 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`, `uk`) včetně podpory `RefreshTranslations()`.

## [1.5.0] - 2026-12-31
- **Stabilní vydání sjednocuje všechny změny z beta verzí od verze 1.4.4 a přidává řadu drobných odladění**
  - Sloučení testovací řady `1.4.5-beta` až `1.4.10-beta` do jednoho stabilního vydání `1.5.0` a sjednocení položek přehledu novinek (`WhatsNew_1_5_0`) ve všech 7 jazycích bez duplicit.
- **Přepínač osob a účtů na kartě Data má zaoblené rohy a čitelné zvýraznění ve všech režimech vzhledu**
  - Nahrazen výchozí systémový vzhled tlačítek (`Aero2` s ostrými rohy a světle modrým hover pozadím nečitelným v tmavém režimu) vlastními styly `Win11ProfileSwitchButton` a `Win11ProfileSwitchActiveButton` (`CornerRadius="6"` uvnitř kontejneru `CornerRadius="8"`, `Padding="3"`).
  - Přidány tematické štětce `ProfileSwitchActive*` a `ProfileSwitchInactiveHover*` do `ApplyTheme` pro režimy `Dark`, `Light` i `OLED`, včetně dědění barvy textu pro hladkou změnu kontrastu při najetí myší.
  - Jednotné rozvržení pro 2 připojené účty, 2 osoby v jednom účtu LibreLinkUp i větší počet profilů; poslední lichý profil při `3+` osobách (`3, 5, 7…`) vždy vyplní celou šířku řádku.
- **Aktualizace se instalují jen po ověření digitálního podpisu**
  - Ověřování ECDSA P-256 / SHA-256 podpisu (`LibreBar11.exe.sig`) a shody `FileVersion` s verzí vydání před spuštěním aktualizace (`UpdateCheckerService.VerifyExeSignatureAsync`).
- **Pohodlnější posouvání myší, touchpadem i prstem a automatické zobrazení rozbalených sekcí**
  - Otevřené rozbalovací seznamy posouvají výhradně svůj obsah (`Win11ComboBox`), zapnuté dotykové posouvání (`PanningMode="VerticalOnly"`) a plynulé doscrollování rozbalené sekce do výřezu.
- **Přesnější odkládání alarmů podle směru**
  - Oddělené 30minutové odložení prediktivního alarmu pro nízkou a vysokou hodnotu zachované i během reálného alarmu a směrové časované odložení běžného alarmu (`AlarmState.TimedSnoozeDirection`).
- **Zprávy od autora, vylepšený silvestrovský motiv a plynulejší znovuotevření okna**
  - Podpora jednorázových zpráv od autora (`authorinformationXX`), které při čtení neruší kontrola aktualizací ani nově spuštěný alarm, jemné silvestrovské prskavky a občasné rakety v barvě aktuálního glykemického stavu a atomické znovuotevření okna bez krátkého probliknutí předchozí karty nebo grafu.
- **Několik drobných oprav, vylepšení nápovědy a vyšší celková spolehlivost**
  - Doplněná nápověda u sekce *Připojené účty a sledované osoby*, opravená čitelnost výběru jazyka ve světlém režimu, interní testy jádra pravidel (`windows/Core/`) a další drobná vizuální i provozní odladění.

## [1.4.10-beta] - 2026-12-31
- **Silvestrovský motiv má jemné prskavky a občasné rakety v barvě vaší glykémie**
  - V `FlyoutWindow.xaml.cs` přidány jemné blikající 4cípé prskavky podél okrajů `SeasonalParticleCanvas` (`IsHitTestVisible="False"`, nízká průhlednost, bez zásahu do grafu a bannerů) a občasné rakety s krátkým rozprsknutím (10 jisker + 4 tenké paprsky) po stranách okna.
  - Barva rozprsknutí se řídí aktuálním glykemickým stavem (`SeasonalGlycemicTone` v `SeasonalThemeService.cs`): nízká = červená, v cíli = zelená, vysoká = oranžová, zastaralá/chybějící data nebo chyba = neutrální tón.
  - Celá animace běží uvnitř stávajícího `_seasonalAnimTimer` bez dalších časovačů a okamžitě se zastaví a vyčistí při vypnutých sezónních motivech, skrytém/minimalizovaném okně, mimo kartu *Data* nebo v *Průvodci*. Widget na liště ani tray ikona se nemění.
- **Odložení prediktivního i běžného alarmu se už navzájem neruší**
  - V `App.xaml.cs` rozděleno 30minutové odložení predikce podle směru (`PredictiveLowCooldownUntilUtc` a `PredictiveHighCooldownUntilUtc`) a zachováno i během aktivního reálného alarmu (maže se jen při vypnuté predikci, chybějícím měření nebo potlačení/zešednutí starých dat).
  - V `AlarmEngine.cs` přidáno `TimedSnoozeDirection` (výchozí `AlarmKind.None` pro zpětnou kompatibilitu konstruktoru `AlarmState`), aby odložení nízkého alarmu neutlumilo přímý skok do vysokého (a naopak) bez průchodu normou. Doplněny jednotkové testy v `tests/LibreBar11.Tests/AlarmEngineTests.cs`.
- **Plynulejší znovuotevření okna bez probliknutí minulé karty nebo grafu**
  - V `FlyoutWindow.xaml.cs` v `ShowPositioned` se pozicování (`ApplyPopupPositionAboveSource`), `Opacity = 1` i `BringToForeground()` provádějí znovu společně v jednom kroku (`RevealAtomically`). Při přepnutí karty/overlay se okno drží mimo obrazovku (`Opacity = 0`) po 2 snímky `CompositionTarget.Rendering`, než se atomicky ukáže; při běžném znovuotevření karty *Data* se navíc nepřekresluje graf.
  - V `HandleWindowHideOrMinimizeCleanup` odstraněno zbytečné překreslování skrytého grafu a při `targetTab == null` (mimo *Průvodce*) směrováno přes `ShowDefaultOrResumedTab()`.
- **Šetrnější zobrazování zpráv od autora vůči aktualizacím a alarmům**
  - Po kliknutí na *Později* u nabídky aktualizace má při dalším otevření přednost *Slovo autora* (`_preferAuthorMessageAfterUpdateLater`, nová neodložená verze má nadále přednost).
  - Již otevřené *Slovo autora* není přebito kontrolou aktualizací ve 14:00 (aktualizace se zobrazí až při dalším otevření okna) ani nově spuštěným alarmem během čtení (při samotném otevření okna alarm nadále *Slovo autora* zcela blokuje).

## [1.4.9-beta] - 2026-12-30
- **Informace a důležitá sdělení přímo v aplikaci**
  - Zprávy od autora: Aplikace nově umožňuje zobrazovat samostatná sdělení autora, která mohou přinášet důležité informace, novinky nebo další sdělení související s LibreBar11.
  - Přidáno jednorázové oznámení řady `authorinformation01` (`Slovo autora`) se všemi 7 jazykovými mutacemi (`cs`, `sk`, `pl`, `en`, `de`, `es`, `uk`) a tlačítky `Jak podpořit` (primární) a `Zavřít zprávu` (vedlejší).
  - Kliknutí na `Jak podpořit` uloží `authorinformation01` jako uzavřené, přepne na kartu *O aplikaci*, plynule odscrolluje k sekci podpory (`AboutLinksExpander`) a krátce ji zvýrazní překryvným rámečkem bez rozbalení platebních možností (`CZK`, `EUR`, `Revolut`).
  - Zobrazení oznámení je nezávislé na přepínači `ShowWhatsNewAfterUpdate`, nikdy se nezobrazuje současně s panelem *Novinky* (`WhatsNewPanel`) ani při aktivním alarmu nízké, vysoké či prediktivní glykémie (při nástupu alarmu se okamžitě skryje a odloží).
  - Při zavření panelu *Novinky* křížkem se uloží jednorázový odklad (`AuthorMessageSkipNextOpens = 1`), takže oznámení přeskočí nejbližší otevření okna a zobrazí se až při dalším otevření po uzavření *Novinek*.
  - Do `config.json` přidány klíče `DismissedAuthorMessageIds` a `AuthorMessageSkipNextOpens` (zpětně kompatibilní výchozí hodnoty, mimo koncept *Settings Draft Pattern*).
- **V aplikaci se po aktualizaci zobrazí Novinky**
  - Přidán záznam `WhatsNew_1_4_9` ve všech 7 jazycích.
- **Verze povýšena na `v1.4.9-beta`**
  - `LibreBar11.csproj` (`1.4.9-beta`), `app.manifest` (`1.4.9.0`), `FlyoutWindow.xaml` (`WhatsNewBadgeText`, `VersionLinkBtn`), `FlyoutWindow.xaml.cs` (`AppVersionLabel`), obě hlavičky `User-Agent` v `UpdateCheckerService.cs`.

## [1.4.8-beta] - 2026-12-30
- **Opraveno sestavení aplikace (název `PlacementMode` byl nejednoznačný)**
  - Ve `FlyoutWindow.xaml.cs` se po přidání `using System.Windows.Controls.Primitives;` ve verzi `1.4.7-beta` střetával název `PlacementMode` z `LibreBar11.Models` s názvem ze systému (chyba `CS0104`, sestavení spadlo). Doplněn alias `using PlacementMode = LibreBar11.Models.PlacementMode;`.
  - Poznámka: vydání `v1.4.7-beta` vzniklo ze starší revize (kód `1.4.6-beta`), změny z `1.4.7-beta` (posouvání v seznamech, dotyk) jsou proto poprvé součástí až tohoto vydání.
- **Aplikace se chová stejně jako dosud, ale důležitá pravidla hlídají automatické testy**
  - Pravidla alarmů (prahy, odložení a potvrzení alarmu, zešednutí starých dat, vypršení senzoru), výpočet intervalu obnovy a porovnávání verzí při aktualizaci byly přesunuty z `App.xaml.cs` a `UpdateCheckerService.cs` do samostatných tříd bez závislosti na oknech: `windows/Core/AlarmEngine.cs`, `windows/Core/PollIntervalCalculator.cs`, `windows/Core/UpdateVersioning.cs`. Chování se nemění (přesun kódu bez úprav pravidel).
  - Nový testovací projekt `tests/LibreBar11.Tests` (xUnit, 108 testů) pokrývá hranice alarmů, odložení, zešednutí a expiraci senzoru, interval obnovy (včetně dřívější chyby u intervalů 3–5 minut), porovnávání verzí, kontrolu formátu kontrolního součtu a shodu verze v EXE s vydáním. Testy zachycují i současné chování, že odložení nízké hodnoty platí také pro pokles pod 3,0 mmol/l (zatím neřešeno).
  - Pravidlo zešednutí (`stará data a (zešednutí zapnuto nebo senzor vypršel)`) je nově na jednom místě (`AlarmEngine.IsVisualSuppressed`) a používá ho `App.xaml.cs` i `FlyoutWindow.xaml.cs`.
- **Chybné sestavení se už nevydá**
  - Workflow `release.yml` nově před sestavením EXE spouští `dotnet test`; při selhání testu sestavení skončí chybou a vydání (včetně podpisu) nevznikne.
- **V aplikaci se po aktualizaci zobrazí Novinky**
  - Přidán záznam `WhatsNew_1_4_8` ve všech 7 jazycích.
- **Verze povýšena na `v1.4.8-beta`**
  - `LibreBar11.csproj` (`1.4.8-beta`), `app.manifest` (`1.4.8.0`), `FlyoutWindow.xaml` (`WhatsNewBadgeText`, `VersionLinkBtn`), `FlyoutWindow.xaml.cs` (`AppVersionLabel`), obě hlavičky `User-Agent` v `UpdateCheckerService.cs`.

## [1.4.7-beta] - 2026-12-29
- **Posouvání kolečkem myši i touchpadem v rozbalovacích seznamech nyní posouvá jen samotný seznam**
  - Protože WPF `ComboBox` při `IsDropDownOpen == true` zachytává myš (`Mouse.Captured`), událost `PreviewMouseWheel` procházela vnějším `ScrollViewer`em a zachytil ji `OnScrollViewerPreviewMouseWheel` dříve než seznam uvnitř `PART_Popup`.
  - V `OnScrollViewerPreviewMouseWheel` se nově přes `FindOpenComboBoxFromElement` (`Mouse.Captured` i `e.OriginalSource` s bezpečným `GetSafeParent` přes `VisualTreeHelper`/`LogicalTreeHelper`) detekuje otevřený `ComboBox` a kolečko plynule (`e.Delta * 0.4`) posouvá pouze `PART_DropDownScrollViewer` bez posunu pozadí (i na horním/dolním okraji či bez posuvníku).
  - Do stylu `Win11ComboBox` byl přidán `<EventSetter Event="PreviewMouseWheel" Handler="OnComboBoxPreviewMouseWheel"/>`, který ošetřuje i seznamy mimo vnější `ScrollViewer` (např. `AddAccountRegionCombo` v `AddAccountOverlay`), a na `PART_DropDownScrollViewer` přibyl přímý `OnComboBoxPopupPreviewMouseWheel`. Nad poli `TextBox`/`PasswordBox` (`PART_ContentHost`) i zavřenými seznamy se nadále posouvá celá stránka.
- **Obsah okna i rozbalovacích seznamů lze plynule posouvat prstem na dotykovém displeji**
  - Na všech 7 vnějších `ScrollViewer`ech (`WhatsNewPanel`, `UpdateAvailablePanel`, `SettingsScrollViewer`, `SettingsHelpScrollViewer`, `AboutPanel`, `WizardPanel`, `WizHelpScrollViewer`) i na vnitřním `PART_DropDownScrollViewer` v `Win11ComboBox` zapnuto `PanningMode="VerticalOnly"` a potlačena zpětná vazba na okraji přes `ManipulationBoundaryFeedback` (`OnScrollViewerManipulationBoundaryFeedback` s `e.Handled = true`).
- **Rozbalená sekce se automaticky plynule posune tak, aby byla vidět celá**
  - Na všech 11 `Expander`ech (6 v *Nastavení*, 4 v *O aplikaci*, `WizMoreLanguagesExpander` v *Průvodci*) se po uživatelském rozbalení (mimo `_isInitializing`) po `DispatcherPriority.Loaded` a `sv.UpdateLayout()` spočítá poloha sekce přes `TransformToAncestor(sv)`.
  - Pokud sekce není celá ve výřezu, provede se plynulé 200 ms doscrollování (kubický ease-out přes krátkodobý 16 ms `DispatcherTimer`, bez zátěže v nečinnosti; při vypnutém `SystemParameters.ClientAreaAnimation` okamžitý skok) s okrajem `8 px` a okamžitým zrušením při ručním posuvu (kolečko, dotyk, manipulace, myš), sbalení či rozbalení jiné sekce, přepnutí záložky, spuštění průvodce nebo skrytí okna (`HandleWindowHideOrMinimizeCleanup`).

## [1.4.6-beta] - 2026-12-28
- **V aplikaci se po aktualizaci znovu zobrazí Novinky**
  - Přidán záznam `WhatsNew_1_4_6` ve všech 7 jazycích (shrnuje změny z verze `1.4.5-beta`: aktualizace instalované jen po ověření podpisu, doplněná nápověda u sekce *Připojené účty a sledované osoby*, opravená čitelnost výběru jazyka ve světlém režimu).
  - Kontrola `scripts/verify-win-project.ts` (`npm run lint`) nově vyžaduje záznam v `WhatsNewVersionIndex` pro každou verzi, včetně betaverzí (dříve ho smělo postrádat betavydání).
- **Aplikace se chová stejně jako dosud, změnilo se jen uložení zdrojového kódu**
  - C# kód a překlady aplikace přesunuty z TypeScriptových šablon (`src/utils/windowsProjectGenerator.ts`, `src/utils/localizationGeneratorCs.ts`) do skutečných souborů ve složce `windows/` (24 souborů, např. `windows/App.xaml.cs`, `windows/Services/LocalizationService.cs`).
  - `windowsProjectGenerator.ts` nyní jen skládá seznam souborů a do `windows/Models/AppConfig.cs` doplňuje výchozí hodnoty ze zástupných znaků `%%CFG_…%%`. Zdroje se načítají přes `src/utils/windowsSourcesWeb.ts` (web) a `scripts/lib/windowsSources.ts` (skripty).
  - Výstup nového generátoru byl ověřen jako bajt po bajtu shodný s verzí `1.4.5-beta` (4 různé konfigurace, 108 souborů); exportovaný projekt je shodný.
  - Soubor `src/utils/localizationGeneratorCs.ts` byl odstraněn, překlady aplikace se nyní upravují přímo v `windows/Services/LocalizationService.cs` (a pro web v `src/utils/appTranslations.ts`).
- **Verze povýšena na `v1.4.6-beta`**
  - `LibreBar11.csproj` (`1.4.6-beta`), `app.manifest` (`1.4.6.0`), `FlyoutWindow.xaml` (`WhatsNewBadgeText`, `VersionLinkBtn`), `FlyoutWindow.xaml.cs` (`AppVersionLabel`), obě hlavičky `User-Agent` v `UpdateCheckerService.cs`.

## [1.4.5-beta] - 2026-12-28
- **Aktualizace se nyní instalují jen po ověření digitálního podpisu**
  - Do `UpdateCheckerService` přidána veřejná konstanta `UpdateSigningPublicKeyBase64` (ECDSA P-256 SPKI v Base64), pole `UpdateCheckResult.ExeSignatureUrl` (hledá asset `LibreBar11.exe.sig` ve stejném vydání přes `IsAllowedGitHubUrl`, odstraněno předčasné `break;` v cyklu přes assety), metoda `VerifyExeSignatureAsync` (stažení `.sig` s limitem 1 KB, ověření 64bajtového podpisu ve formátu `IeeeP1363FixedFieldConcatenation` přes SHA-256) a kontrola `DoesExeFileVersionMatchTag` (shoda číselné části `FileVersion` s verzí vydání proti podstrčení starší verze).
  - V `App.HandleDownloadUpdateAsync` se podpis ověřuje ihned po kontrole SHA-256; při jakémkoli selhání (chybějící `.sig`, neplatný podpis, neshoda verze, chyba) se stažený `.new` soubor smaže, nic se neinstaluje, stávající verze běží dál a zobrazí se lokalizovaná chyba přes `_flyout.SetUpdateSignatureError()` (`UpdateSignatureInvalidError` ve všech 7 jazycích, zachovávaná i v `RefreshTranslations()` přes `_updateInstallStatusErrorKey`). Ověření nelze vypnout nastavením.
  - Sestavovací proces nově podepisuje `LibreBar11.exe` soukromým klíčem `UPDATE_SIGNING_KEY` (předávaným výhradně přes `env:`), vytváří a ihned ověřuje `LibreBar11.exe.sig` proti veřejnému klíči ze zdrojového kódu a přikládá podpis k vydání. GitHub Actions jsou připnuty na konkrétní SHA commity a nepoužívají `--legacy-peer-deps`.
- **U betaverzí se v celé aplikaci vždy zobrazuje přípona -beta**
  - Verze povýšena a sjednocena na `v1.4.5-beta` (`LibreBar11.csproj`: `1.4.5-beta`, `app.manifest`: `1.4.5.0`, `FlyoutWindow.xaml`: `WhatsNewBadgeText` a `VersionLinkBtn`, `FlyoutWindow.xaml.cs`: `AppVersionLabel = "v1.4.5-beta"`, obě hlavičky `User-Agent` v `UpdateCheckerService`: `LibreBar11-Updater/1.4.5-beta`).
- **Přidány vybrané nápovědní textace**
  - Doplněna sekce _Připojené účty a sledované osoby_
- **Opraveny drobné chyby**
  - Např. nečitelný text ve výběrovníku "Jazyk" ve světlém režimu aplikace

## [1.4.4] - 2026-12-27
- **Aplikace nyní mluví také ukrajinsky**
  - Přidán 7. podporovaný jazyk `uk` (`Українська`) do `enum AppLanguage`, `Services/LocalizationService.cs` (`ResolveLanguageCode` včetně autodetekce z `CultureInfo.CurrentUICulture` / `InstalledUICulture`, `ParseLanguageCode`, `SelectLanguage`, `GetDetectedNativeName`, `PopulateLanguageCombo` a `SelectPluralKey` se slovanským skloňováním `1` / `2–4` mimo `12–14` / `5+`).
  - Přidána ostrá vektorová vlajka Ukrajiny (`#0057B7` / `#FFD700`) do `LocalizationService.CreateFlagIcon`.
  - V Průvodci prvním spuštěním je `Українська` zařazena na konec sekce *Další jazyky* (`WizMoreLanguagesPanel`, pod `Deutsch`, `Español` a `Polski`); v *Nastavení* je uvedena standardně mezi ostatními jazyky bez oddělené podsekce.
  - Doplněny všechny lokalizační klíče, kontextové nápovědy `?`, chybové hlášky, alarmy, nabídky i právní upozornění do ukrajinštiny (včetně správné cyrilické terminologie `одиницю виміру`) a aktualizovány všechny zmínky o počtu a výčtu podporovaných jazyků (6 → 7) v `HelpGenLanguage`, `WhatsNew_1_4_4` a dokumentaci.

## [1.4.3] - 2026-12-26
- **Aplikace pro Windows 11 nyní běží na modernější platformě .NET 10**
  - Změněn cílový framework v `LibreBar11.csproj` z `net8.0-windows` na `net10.0-windows` a upraveny návody ke kompilaci (`build-exe.bat`, `README.txt`) na `.NET 10 SDK` (`Microsoft.DotNet.SDK.10`).
  - Ověřena kompatibilita kombinace WPF a WinForms bez kolizí typů: `MenuItem` a `ContextMenu` se používají výhradně v XAML (`TaskbarWidgetWindow.xaml`), zatímco v C# jsou WinForms a System.Drawing importovány přes aliasy (`Forms`, `Drawing`) a používají se `Forms.ContextMenuStrip` / `Forms.ToolStripMenuItem` a `Clipboard.SetText` bez zastaralých BinaryFormatter API.
  - Všechna nastavení, účty, DPAPI šifrování, aktualizace i chování aplikace zůstávají beze změny; `WhatsNew_1_4_3` doplněn do všech 6 jazyků (`cs`, `sk`, `pl`, `en`, `de`, `es`).

## [1.4.2] - 2026-12-26
- **Čerstvé hodnoty po uplynutí životnosti senzoru se dál normálně zobrazují i s alarmy**
  - Sjednoceno potlačení alarmů a zešednutí v `App.IsAlarmSuppressed`, `App.BuildProfileSummaries`, `FlyoutWindow.RenderReading` a `FlyoutWindow.UpdateAgeOnly`: `isStale = reading.AgeMinutes >= StaleMinutes`, `suppress = reading == null || (isStale && (EnableStaleGrayout || isExpired))`.
  - Dokud po vypršení senzoru chodí čerstvá data, hodnota i alarmy fungují normálně; jakmile data po expiraci přestanou chodit, vše se zešedí a alarmy se potlačí i při vypnuté volbě „Zešednout text při staré hodnotě“. Textová informace o expiraci senzoru zůstává zachována.
- **Neplatný nebo chybějící čas měření již nenahrazuje aktuální čas**
  - `DexcomShareService.ParseDexcomTimestamp` nahrazen metodou `TryParseDexcomTimestamp`, která při chybějícím nebo nečitelném čase nevrací `DateTimeOffset.UtcNow`, ale `false`. Body historie s neplatným časem se přeskočí; pokud všechna měření mají neplatný čas, aplikace ponechá poslední platnou hodnotu a zobrazí lokalizovanou chybu (`ErrInvalidTimestamp`).
  - V `LibreLinkUpClient` již `TryParseLluTimestamp` chybný čas odmítal, chování zůstává zachováno.
- **Bezpečnější zacházení s chybami přihlášení a potvrzením podmínek účtu**
  - Při neplatném hesle nebo překročení limitu pokusů přímo při přihlášení (LibreLinkUp status 2 / HTTP 429 při loginu i Dexcom auth / HTTP 429 při loginu) se automatické opakované pokusy pro daný účet pozastaví až do uložení nového hesla, nového připojení nebo restartu aplikace (`LibreLinkUpRateLimitException.IsFromLogin`, `DexcomRateLimitException.IsFromLogin`).
  - Při čekání na potvrzení podmínek nebo MFA v LibreLinkUp (status 4, `LibreLinkUpAuthException.IsTermsPending`) se účet neblokuje trvale, ale zkouší nejvýše jednou za 15 minut přes `_lluNextPollUtcByAccount`. Síťové chyby i vypršelý token zůstávají beze změny.
- **Srozumitelná hláška při požadavku služby LibreLinkUp na novější verzi aplikace**
  - Do `LibreLinkUpClient.ValidateApiStatus` přidána obsluha stavu `920` s lokalizovanou hláškou `Err920`, která uživatele upozorní, že je třeba aktualizovat LibreBar11 na nejnovější verzi (nejedná se o chybu hesla, účet se neblokuje).
- **Záloha poškozeného souboru nastavení před návratem na výchozí hodnoty**
  - V `AppConfig.Load()` se při selhání deserializace existující soubor nastavení nejprve zkopíruje do `config.json.bad-RRRRMMDD-HHMMSS` (`LastCorruptedConfigBackupPath`). Po spuštění v `App.OnStartup` aplikace zobrazí lokalizované upozornění (`ConfigCorruptedTitle` / `ConfigCorruptedBody`) s cestou k záloze a teprve poté použije výchozí nastavení.
- **Bezpečnější aktualizace s přísným ověřením kontrolního součtu a automatickou obnovou předchozí verze**
  - V `UpdateCheckerService.VerifyExeFileAsync` (přes nový helper `IsValidSha256DigestFormat`) je nyní vyžadován platný kontrolní součet `sha256:` o délce 64 hexadecimálních znaků; při chybějícím nebo neplatném digestu je aktualizace odmítnuta (`UpdateDigestMissingError`).
  - Předání řízení nové verzi po aktualizaci nově sleduje výsledek `readyEvent.WaitOne` i stav `HasExited` nového procesu. Pokud nový proces skončí bez potvrzení startu, obnoví se původní `.old` EXE, znovu se spustí časovače, aplikace zůstane běžet a zobrazí chybu (`UpdateRollbackError`). Při delším spouštění (např. kontrola Defenderem po 45 s) čeká až 120 s; proces nikdy nezabíjí a po 120 s bez signálu ukončí starou instanci bez smazání `.old`.

## [1.4.1-beta] - 2026-12-26
- **Nový motiv OLED pro skutečně černé pozadí bez šedých ploch a stínů**
  - Do `enum TaskbarThemeMode` přidána čtvrtá hodnota `Oled` na konec výčtu kvůli zpětné kompatibilitě starších `config.json`. Režim `Auto` nadále přepíná výhradně mezi `Dark` a `Light`; `Oled` se aktivuje pouze ručním výběrem uživatele (včetně plné podpory Settings Draft Pattern a náhledu v Průvodci).
  - Nahrazen parametr `bool isDark` za `enum ResolvedThemeKind { Light, Dark, Oled }` napříč `App`, `FlyoutWindow`, `TaskbarWidgetWindow`, `AlarmMenuWindow`, `DisclaimerDialogWindow`, `StartupSplashWindow` i `TrayIconRenderer`. Stávající režimy `Light` a `Dark` zůstávají vizuálně beze změny.
  - V OLED režimu použita přesná paleta bez alfa kanálu, blur efektu i stínů (`ShadowLayers` skryty při zachování `AllowsTransparency="True"` pro zaoblené rohy): pozadí `#000000`, oddělovače a rámečky karet `#1F1F1F`, rámečky vstupů/dropdownů/ghost tlačítek `#2E2E2E` (hover/fokus `#4A4A4A`), primární tlačítko `#2B5B9E` / `#356DBB` / `#3F78C9` / `#E0E0E0`, primární text `#D4D4D4`, sekundární `#858585`, neaktivní `#525252`, mřížka grafu `#141414`, cílové pásmo `#0A140E` s přerušovanými hranicemi `#1F3B28`, křivka `#4A8FE7`, predikce `#3E9B9B` a tlumené stavové barvy (`#3BA55C`, `#C98A2E`, `#C94A4A`).
  - `PillBorder` v `TaskbarWidgetWindow` je v OLED režimu v běžném i zastaralém stavu bez viditelné výplně a bez rámečku (nevytváří černý obdélník na šedé liště), přičemž pozadí používá neviditelnou alfu `1/255` (`Color.FromArgb(1, 0, 0, 0)`), aby kliknutí levým i pravým tlačítkem myši spolehlivě zachytil widget a nepropadlo skrz průhledné pixely na hlavní panel.
- **Volitelná ochrana proti vypálení OLED displeje jemným posunem widgetu na liště**
  - Přidána samostatná volba `OledPixelShift` (výchozí `true`, v `CopyFrom`/`Clone` i Settings Draft Pattern) v *Nastavení*, nezávislá na zvoleném motivu. Při vypnutí se posun okamžitě vrátí na `(0, 0)`.
  - Posunuje `PillBorder` přes `TranslateTransform` v mřížce 3×3 (`-2 / 0 / +2` fyzických pixelů, 9 pozic) bez animace každé 4 minuty s přepočtem na WPF DIPs podle DPI monitoru pro ostrý text na 100/125/150/175 %. Okno samotné se nikdy neposouvá.
  - Průhledný okraj `PillBorder` zvětšen z `1` na `3` DIP (`Height` `38`/`44`, `MinWidth="72"`), klikání i kontextové menu přesunuty na `PillBorder` a ve `Win32TaskbarHelper` i `App.UpdateTaskbarPosition` je okraj kompenzován tak, aby viditelný widget zůstal přesně na svém místě.
- **Rozšířená nápověda v sekci Obecné, motiv a jazyk**
  - Nápověda (`SettingsHelpTopic.GeneralUpdates`) přejmenována na `Obecné, motiv a jazyk` a rozšířena ze dvou karet jen o aktualizacích na 3 přehledné odrážkové karty ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`), pokrývající všechny motivy (Automaticky/Tmavý/Světlý/OLED), velikost písma, sezónní motivy, jazyk, životnost senzoru, spouštění po startu Windows, zavírání pouze křížkem, ochranu OLED posunem widgetu, beta verze, denní kontroly aktualizací i přehled novinek.
- **Vylepšené zobrazení novinek po aktualizaci na novou verzi**
  - Do `WhatsNewVersionIndex` a `LocalizationService.cs` přidána nová položka `WhatsNew_1_4_1` i chybějící `WhatsNew_1_4_0` ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`) a sjednoceno označení `v1.4.1-beta` v `.csproj`, `app.manifest`, `FlyoutWindow` i `UpdateCheckerService`.
  - Vylepšeno porovnávání verzí (`IsBetaToStableSameBase`, `ShouldShowWhatsNew`), aby se novinky spolehlivě zobrazily i při přechodu z předchozí beta verze na stabilní vydání stejného čísla.

## [1.4.0] - 2026-12-22
- **Opraveno obnovování dat při výpadku spojení u delších intervalů (3–5 minut)**
  - V `App.ComputePollInterval` byla horní mez `Math.Clamp` opravena ze `120` na `Math.Max(baseSeconds, 120)`, takže při `baseSeconds > 120` již nedochází k `ArgumentException` a následnému zastavení aktualizace chybového stavu či opakovaných pokusů po startu a probuzení. Chování pro intervaly do `120 s` zůstává beze změny.
- **První stabilní vydání po sérii testovacích verzí 1.3.x**
  - Sjednocuje a stabilizuje klíčová vylepšení z předchozích verzí `1.3.30–1.3.34` včetně plynulé predikce glykémie ihned po startu, spolehlivého načítání jmen ze serveru LibreLinkUp, ochrany proti zahlcení účtu i paralelnímu přihlášení a stabilnějšího widgetu bez problikávání při přepínání oken.
  - Přináší také odložení alarmu z kontextového menu ikony u hodin pro prioritní profil při více účtech, přesnější zobrazení chyb připojení mezi účty a jemné sezónní motivy aplikace (s možností vypnutí v Nastavení).

## [1.3.34-beta] - 2026-12-22
- **Spolehlivější odložení alarmu z kontextového menu ikony u hodin při více účtech**
  - Kliknutí na položku „Odložit alarm“ (`_menuAckItem`) v `App.xaml.cs` nově volá `AcknowledgeHighestPriorityAlarm()` přes společný helper `AcknowledgeProfileAlarm(ProfileRuntimeState? st)` místo aktivního profilu (`AcknowledgeUntilNormal()`), takže akce odpovídá stavu `Enabled` počítanému z `ResolveHighestPriorityProfile()`. U jednoho účtu zůstává chování beze změny.
- **Přesnější zobrazování chyb připojení a přihlášení mezi více účty i po odpojení**
  - V `App.RefreshDataCoreAsync` větev bez přihlašovacích údajů nově čistí `LastFetchFailed`, `LastFetchAuthError` a `ShareDataMissing` na všech existujících `ProfileRuntimeState` a následně volá `SyncActiveStateToLegacyFields()`, aby se při dalším překreslení nevracely zastaralé příznaky.
  - Větev `!anySuccess` již nepřepisuje legacy pole přímo, ale zapisuje chyby na příslušné `ProfileRuntimeState` (včetně profilů v `_authBlockedAccountIds` a při `!onlyDueDexcom` dotazovaných účtů v `polledAccountIds`), provede `SyncActiveStateToLegacyFields()` a do `_flyout.RenderReading(...)` předává synchronizované `_lastFetchFailed` a `_lastFetchAuthError`.
- **Jednotný reset odložení prediktivního alarmu při zastaralých datech nebo vypršení senzoru**
  - V `App.RenderVisualState()` při `st.LastVisualSuppressed == true` sjednoceno nulování `st.PredictiveCooldownUntilUtc = null` shodně s `App.OnOneSecondTick()`.

## [1.3.33] - 2026-12-21
- **Jemné sezónní motivy a sváteční dekorace v hlavním okně aplikace (ve výchozím nastavení zapnuto, lze kdykoliv vypnout v Nastavení)**
  - Přidán univerzální plánovač `Services/SeasonalThemeService.cs` s podporou každoročních i jednorázových pravidel (`SeasonalThemeRule` s volitelným `SpecificYear`, přičemž jednorázová pravidla mají vyšší prioritu a přechod přes Nový rok je korektně ošetřen). Výchozí roční okna: `21. 12. – 30. 12.` (`Christmas`) a `31. 12. – 1. 1.` (`NewYear`); mimo tato data je aktivní `SeasonalThemeId.None`.
  - Všechny dekorace jsou vykresleny čistými nativními WPF vektory (`IsHitTestVisible="False"`, `ClipToBounds="True"`) bez externích obrázků, zvuků či Win32 API. Časovač animace (`40 ms`) běží výhradně při zapnutém nastavení, aktivním svátečním okně a viditelné kartě *Data* (`IsVisible && _activeTabIndex == 0 && !_isWizardActive`). Widget na hlavním panelu i ikona u hodin zůstávají zcela beze změny.
  - Sdílená vrstva `SeasonalParticleCanvas` + `SeasonalCornerCanvas` v `<Border Grid.Row="2">` zobrazuje 22 jemných sněhových vloček a borové girlandy s matnými ozdobami (Vánoce), resp. 22 stoupajících zlatých/stříbrných bublinek, tenké zlaté rohové linky a číslo nového roku (Silvestr / Nový rok) přes graf, panel *Co je nového* i panel aktualizace (levý rohový dekor se vykresluje pouze při viditelném `TrendCanvas`).
  - Plná adaptace pro tmavý i světlý režim (ve světlém motivu použity jemné ledově modré odstíny `#60A5FA` / `#94A3B8`) a jemné sváteční detaily uvnitř `AlarmBanner` (`SeasonalBannerCanvas`): červeno-bílý cukrový proužek / třpytivý zlatý proužek (nízká), zlatá světýlka / konfety (vysoká) a rampouchy s krystalickou vločkou / modrostříbrné hvězdy (prediktivní banner).
- **Nová volba „Sezónní motivy aplikace“ v Nastavení s živým náhledem**
  - Do `AppConfig` přidána vlastnost `EnableSeasonalThemes` (výchozí `true`, kopírovaná v `CopyFrom(...)` a `Clone()`). V sekci *Nastavení → Obecné, motiv a jazyk* přibyl checkbox `EnableSeasonalThemesCheck` s nápovědou `ChkEnableSeasonalThemesTip` v souladu se Settings Draft Pattern (živý náhled okamžitě, uložení na disk až tlačítkem *Uložit*) a lokalizací ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`).

## [1.3.32] - 2026-12-21
- **Stabilnější widget na hlavním panelu bez problikávání při přepínání oken**
  - `Win32TaskbarHelper.InstallForegroundZOrderHooks` při běžných událostech `EVENT_SYSTEM_FOREGROUND`, `EVENT_SYSTEM_CAPTURESTART` a `EVENT_SYSTEM_CAPTUREEND` mezi standardními okny již nespouští 4krokový `_reanchorTimer`, ale přes `NeedsZOrderCorrection` ověřuje, zda některý widget skutečně ztratil `WS_EX_TOPMOST` nebo spadl pod hlavní panel, a zasahuje jen v takovém případě.
  - `Win32TaskbarHelper.EnsureWidgetsAboveTaskbar` odstraňuje bezpodmínečné `tbHwnd == IntPtr.Zero` vynucení zdvihu, takže nevyvolává zbytečné `SetWindowPos` operace nad panelem úloh.
- **Spolehlivější alarmy, zešednutí dat a výchozí jména při více připojených účtech**
  - `AppConfig.EnsureMigrated()` pro profily s nenastaveným `ShowNameInWidget` při `Profiles.Count >= 2` vždy nastaví výchozí `true`, takže nově přidaný profil již nedědí případné ruční `false` jiného profilu ani starší globální `ShowProfileNameInWidget`.
  - `App.OnOneSecondTick()` prochází všechny profily v `_profileStates` (nikoli jen aktivní `_latestReading`), takže expirace časového odložení (`SnoozeUntilUtc`), 30minutového cooldownu predikce (`PredictiveCooldownUntilUtc`), přechod do zastaralých/vypršelých dat (`IsAlarmSuppressed`) i změna trendové šipky se okamžitě promítnou do všech widgetů i tray ikony.
  - `App.HandleDownloadUpdateAsync` před restartem po aktualizaci zastavuje i `_dexcomPollTimer?.Stop();`.
- **Srozumitelnější chyby serveru, bezpečnější přihlašování a ochrana proti souběžnému přihlášení**
  - `LibreLinkUpClient.SendForJsonAsync` vyhodnocuje `!res.IsSuccessStatusCode` před `JsonDocument.Parse(json)` (při zachování obsluhy `401` a `429`), takže HTML chybové stránky (např. HTTP `403`/`5xx`) vrací čitelnou zprávu s HTTP kódem místo obecného `ErrNetworkConnection` z `JsonException`.
  - `LibreLinkUpClient` a `DexcomShareService` chrání obnovu relace/přihlášení lehkým zámkem `SemaphoreSlim(1, 1)` (`_sessionLock`) s dvojitou kontrolou platnosti relace i uvolněním v `Dispose()`, čímž zabraňují paralelnímu dvojitému přihlášení při souběhu ručního obnovení a časovače.
  - Ve `FlyoutWindow` jsou během probíhajícího přihlášení nebo přidání účtu deaktivovány také přepínače poskytovatele (`LibreLinkUp` / `Dexcom`) a tlačítko *Zpět* v Průvodci ve všech třech formulářích (včetně pojistek v click handlerech).
- **Sjednocené minimum zešednutí pro Dexcom a jednotná desetinná tečka**
  - `FlyoutWindow.LoadFromConfig()` sjednocuje minimální dobu zešednutí pro Dexcom účty z `10` na `11` minut v souladu s `GetMinStaleMinutes()`, `GetWizMinStaleMinutes()` a `OnSaveClick()`.
  - `FlyoutWindow.RenderHelpTopic` pro `SettingsHelpTopic.TrendArrowMode` nahrazuje všechny pevně zapsané desetinné čárky desetinnou tečkou (`.`) napříč všemi 6 jazyky.
  - Odstraněny nepoužívané pozůstatky po jednoúčtové verzi v `App.xaml.cs` (`_historyCache24h`, `MergeHistory24h`, `UpdatePredictiveAlarmState`, `UpdateAlarmStateForLatestReading`, `ReevaluateAlarmAfterThresholdChange`) a nevyužitá proměnná `credentialsChanged` ve `FlyoutWindow.OnSaveClick`; argument `staleMinutes` v `UpdateEffectiveTrend` (`LibreLinkUpClient` a `DexcomShareService`) sjednocen z `15` na `10`.

## [1.3.31] - 2026-12-21
- **Ochrana účtu proti dočasnému uzamčení a překrývání síťových dotazů**
  - Přihlašovací, ověřovací a obnovovací akce (`_isWizardConnecting`, `_isInlineLoginSubmitting`, `_isAddAccountSubmitting`, `_menuRefreshItem.IsEnabled = false`) brání vícenásobnému kliknutí během probíhajícího požadavku, aby nedošlo k vyvolání zámku účtu (`status 429`).
  - `App.RefreshDataAsync` zabraňuje překryvu manuálního obnovení s běžícím dotazem (`allowCoalesce: false`), při chybě přihlášení/MFA/podmínek (`LibreLinkUpAuthException`, `DexcomAuthException`) zařadí účet do `_authBlockedAccountIds` bez slepého opakování na pozadí (odblokování nastane při novém přihlášení, odebrání účtu, odhlášení nebo ručním obnovení) a po probuzení systému (`PowerModes.Resume`) neresetuje časovač Dexcom Share, pokud zbývá alespoň `60 s` do dalšího povoleného dotazu (`5 min + 15 s`).
  - `UpdateCheckerService` aktualizuje hlavičku `User-Agent` na `LibreBar11-Updater/1.3.31` a všechny verze sestavení (`LibreBar11.csproj`, `app.manifest`, `FlyoutWindow`) jsou sjednoceny na `1.3.31`.
- **Spolehlivé odložení modrého prediktivního banneru pro aktivní osobu**
  - `App.AcknowledgePredictiveAlarm()` zapisuje 30minutový cooldown (`PredictiveCooldownUntilUtc` a reset `ActivePredictiveDirection`) přímo do `ProfileRuntimeState` získaného přes `GetActiveProfileState()` místo legacy polí, takže následné volání `RenderVisualState()` → `SyncActiveStateToLegacyFields()` již odložení nepřepisuje zpět.
- **Jednotný formát desetinné tečky a výchozí doba zešednutí dat**
  - `FormatWidgetDelta` v `WindowsProjectGenerator` odstraňuje `.Replace('.', ',')`, takže hodnota změny (delta) ve widgetu používá desetinnou tečku napříč všemi 6 jazyky; číselné vstupy i nadále přijímají čárku i tečku.
  - Výchozí práh zešednutí zastaralých dat při exportu projektu i v dokumentaci je sjednocen na `10 min` (`LibreLinkUp`).

## [1.3.30] - 2026-12-21
- **Přesnější vykreslení grafu a plynulé napojení predikce po aktualizaci**
  - `GlucoseReading.TryComputeWeightedSlopeMgDlPerMin` a `TryComputePredictiveCurve` nově vyžadují čerstvá a souvislá data (`AgeMinutes <= 20`, minimálně 3 různé body včetně aktuálního měření, rozestup od posledního bodu historie `<= 15 min` v hlavním okně / `<= 18 min` v záložním okně a bez skokové nekonzistence mezi historií a `ValueMgDl`); při nedostatku dat se predikční křivka vůbec nevykreslí.
  - `LibreLinkUpClient.ParseGraphReading`, `FlyoutWindow.RenderReading` a `FlyoutWindow.DrawChart` deduplikují časová razítka historie, zamezují přeskočení nejnovějšího měření v intervalu do 60 s, chrání hodinové popisky osy X změřením skutečné šířky proti kolizi s `Teď` i okrajem plátna a napojují počátek predikční čáry přímo na skutečný koncový bod vykreslené křivky (`lastRenderedX`, `lastRenderedY`).
- **Spolehlivé zobrazení jména osoby ze serveru LibreLinkUp místo e-mailu**
  - `LibreLinkUpClient` přidává pomocnou metodu `TryReadFirstName` se záložním čtením `firstName` / `FirstName` z objektu `connection` v odpovědi `/graph`, neukládá zástupný text `"Libre 2+"` do `PatientName` a doplňuje `LluConnectionInfo.FirstName` i při chybějícím jméně v `/connections`.
  - `App.RefreshDataCoreAsync` a `HandleConnectOrAddAccountAsync` přebírají `conn.FirstName` i `reading.PatientName` (pouze pro `LibreLinkUp`, `DexcomShare` beze změny), ukládají je izolovaně přes `SaveOnlyProfileServerMetadata` v souladu se Settings Draft Pattern a okamžitě je synchronizují do `_draftProfiles` i `_savedSnapshot` přes `FlyoutWindow.SyncProfileServerMetadata` — výběr jména tak ukazuje přesné jméno (např. *„Ze serveru (Jiří)“*), stejně tak karta osoby, widget i záhlaví okna.
- **Čistší zobrazení průběhu aktualizace v panelu nové verze**
  - V českém překladu klíče `UpdateSkippedLaterHint` upravena formulace na *„Aktualizaci můžete spustit kdykoliv později na kartě O aplikaci.“*.
  - `FlyoutWindow.RenderUpdatePanelTexts` při zahájeném stahování, ověřování, restartu nebo chybě aktualizace skryje `UpdatePanelSkippedHintText` (`Visibility.Collapsed`), aby se text nepřekrýval se stavovou zprávou a indikátorem průběhu.
- **Predikce glykémie ihned po prvním stažení dat ze serveru**
  - `GlucoseReading.TryComputeWeightedSlopeMgDlPerMin` sjednocen na jedno souvislé okno `CollectSamples(48.0)` s průchodem od nejnovějšího bodu a zastavením na první mezeře větší než `22 min` (`maxLatestGapMin = 20`, `minSpanMin = 10`, min. 3 souvislé body), takže řidší ~15min body `graphData` z LibreLinkUp poskytují plynulou predikci hned po restartu/aktualizaci (i při prázdné paměťové `HistoryCache24h`).
  - Váha intervalů `Math.Sqrt(Math.Min(dtMin, 12.0)) * Math.Exp(-midAgeMin / 14.0)` brání tomu, aby jediný nově příchozí 1min odečet přehlušil už staženou historii `graphData`, přičemž při ustálených rovnoměrných 1min/5min datech se redukuje na čisté exponenciální vyhlazování; při skutečném nedostatku souvislých dat se predikce nevykreslí.
- **Původní jméno ze serveru zůstává vždy v záhlaví karty osoby LibreLinkUp**
  - V `FlyoutWindow.BuildProfileEditorCard` přidána pomocná funkce `ResolveCardHeaderName()`, která u profilů `LibreLinkUp` vždy zobrazuje `prof.RemoteName` (s nouzovým fallbackem na `ownerAcc.Username` / `ProfileDefaultLabel`, nikdy na `prof.CustomName`) jak při načtení karty, tak během psaní v `customBox.TextChanged` i po uložení v `applyProfilePreview`; chování pro `DexcomShare` zůstalo beze změny.
- **Oprava ztráty kurzoru a mezer při psaní vlastního názvu osoby**
  - V `FlyoutWindow.BuildProfileEditorCard` u `customBox.TextChanged` je větev *Nastavení* (`!isWizard`) obalena příznakem `_suppressProfileUiRebuild = true` (stejně jako `applyProfilePreview`), aby živý náhled (`SettingsLivePreviewRequested` → `UpdateProfilesUi`) nepřestavoval celý seznam účtů a neničil právě aktivní `TextBox` po prvním znaku.
  - Z `customBox.TextChanged` odstraněno předčasné `.Trim()`, takže lze přirozeně psát mezery mezi jménem a příjmením; ořezávání mezer `.Trim()` probíhá až v `LostFocus` a při uložení nastavení do `_config.Profiles`.

## [1.3.29] - 2026-12-20
- **Přirozenější práce s textovými poli a přihlašovacími formuláři**
  - `FlyoutWindow.UpdatePlaceholderVisibility` nyní skrývá zástupný text okamžitě po získání fokusu (`GotFocus`) a obnovuje jej pouze při opuštění prázdného pole (`LostFocus`); připojeny obsluhy pro `InlineCustomNameBox`, `WizCustomNameBox`, `AddAccountCustomNameBox` i dynamické `customBox` uvnitř `BuildProfileEditorCard`.
  - Stisknutí klávesy `Enter` odesílá přihlášení výhradně uvnitř aktivního přihlašovacího formuláře (`OnInlineLoginKeyDown`, `OnWizLoginKeyDown`, `OnAddAccountLoginKeyDown`), nikoliv globálně po okně.
  - Neúplné údaje nově zobrazují konkrétní chybovou hlášku podle vybrané služby (`ErrMissingCredsLlu` / `ErrMissingCredsDexcom`) a při přepnutí mezi LibreLinkUp a Dexcom Share se předchozí chyba ihned vymaže; patička bez přihlášeného účtu nově zobrazuje neutrální zprávu `DataFooterFillCreds` ve všech 6 jazycích.
- **Okamžitá aktualizace účtů a přehlednější přidávání dalšího účtu v Průvodci**
  - Nová metoda `FlyoutWindow.RefreshAfterAccountsChanged` volaná z `App.HandleRemoveAccountRequested` okamžitě aktualizuje `_draftProfiles`, přepínač osob i štítky pořadí `#2` bez nutnosti restartu aplikace.
  - V Kroku 2 Průvodce je tlačítko `+ Přidat další účet` přesunuto pod celý rámeček připojených účtů; po jeho otevření zůstávají již připojené účty viditelné jen ke čtení (s možností doplnit vlastní název u Dexcom Share), nový formulář se otevře pod vodorovnou `1px` linkou a tlačítko `Připojit a zobrazit hodnotu` zůstává neaktivní, dokud uživatel nevyplní login i heslo.
  - Při dodatečném doplnění vlastního jména účtu Dexcom Share v Průvodci se tlačítko přejmenuje na `Aktualizovat údaje` (`WizUpdateDetailsBtn`), po kliknutí se název ihned uloží a aktualizuje na liště bez ukládání nápovědného placeholderu; Krok 3 Průvodce (`PopulateWizardStep3Readings`) nově zobrazuje aktuální hodnoty pro všechny připojené účty.
- **Výchozí čas zešednutí dat, rozložení přepínače osob a jemnější popisky grafu**
  - Výchozí práh zešednutí starých hodnot je nastaven na `10 min` pro LibreLinkUp a `11 min` pro Dexcom Share (`GetMinStaleMinutes`, `HandleConnectOrAddAccountAsync` i uložení Nastavení).
  - `ProfileSwitcherGrid` byl převeden z `UniformGrid` na `Grid`: 2 osoby jsou zobrazeny pod sebou na celou šířku, 3 osoby jako 2 vedle sebe a 3. pod nimi přes oba sloupce (`ColumnSpan="2"`), 4+ osob v mřížce 2×2.
  - Popisek `Čas v rozmezí (12 h)` (`KpiTirTitleText`) je nastaven na jeden řádek (`TextWrapping="NoWrap"`) a budoucí popisky `+30 m` / `+1 h` na ose X grafu jsou opticky tlumené (`Opacity = 0.6`).

## [1.3.28-beta] - 2026-12-20
- **Stabilní šířka všech dynamických tlačítek bez poskakování a ořezu textu**
  - Nová metoda `FlyoutWindow.StabilizeButtonWidth` / `RefreshDynamicButtonWidths` měří přes DPI-aware `FormattedText` všechny možné stavové texty tlačítek v aktuálním jazyce a měřítku písma (`RefreshTranslations` i `ApplyFontScale`) a nastavuje jim stabilní `MinWidth` (`CheckUpdatesBtn`, `SaveButton`, `AddAccountBtn`, `AboutContactCopyBtn`, `SupportCopyRow1Btn`, `SupportCopyRow2Btn`, `SnoozeMinBtn`, `InlineLoginSubmitBtn`, `AddAccountSubmitBtn`).
  - Šířka modálního okna `AddAccountOverlay` byla zvýšena z `430 px` na `472 px`, aby se ani delší stav `WizConnecting` ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`) neořezával uvnitř párového `UniformGrid`.
- **Rychlejší obnovení spojení se serverem LibreLinkUP po startu a aktualizaci**
  - `GlucoseAccount` nově ukládá šifrovaný obnovovací token (`EncryptedAuthTokenBase64` přes Windows DPAPI), datum expirace (`AuthTokenExpiresEpoch`), `CachedAccountIdHash` a ověřený regionální server (`CachedBaseUrl`) přes `SaveOnlyAccountSession` (v přísném režimu Settings Draft Pattern bez uložení rozpracovaných voleb); `LibreLinkUpClient.RestoreSession` / `ExportSession` relaci obnoví bez zbytečného `POST /llu/auth/login` a přesměrování při každém restartu či po aktualizaci i při prvním přidání účtu (`HandleConnectOrAddAccountAsync`).
  - `App.OnStartup` spouští novou smyčku `RunStartupRefreshRetriesAsync`, která při přechodné chybě nebo timeoutu úvodního dotazu provede rychlé opakování po `5 s` a `10 s` místo čekání na celý exponenciální interval (`120–600 s`).
  - Do přehledu novinek (`WhatsNewVersionIndex` / `whatsNewEntries`) byl doplněn záznam `1.3.28` ve všech 6 jazycích a opraveny duplicitní deklarace `CS0102` i reference `OfficialTrendCode` (`CS0103`).

## [1.3.27-beta] - 2026-12-20
- **Přesnější chování oken, widgetů a ikony v oznamovací oblasti**
  - `Win32TaskbarHelper.ApplyPopupPositionAboveSource` ukotvuje okno aplikace při zarovnání hlavního panelu vlevo vždy k levému okraji monitoru (`mi.rcWork.Left + 4 px`) bez ohledu na to, na který widget uživatel klikl.
  - `App.HandlePrimaryOverlayClick` přepíná mezi více widgety jediným kliknutím bez zavření okna (obchází 250ms debounce při změně osoby a nechává okno otevřené pro nově zvolený profil); `FlyoutWindow.BringToForeground` opravuje chování volby `CloseWindowOnlyWithX` přes `BringWindowToNormalTopNoActivate` a respektuje Settings Draft Pattern bez předčasného zápisu do konfigurace.
  - Nová dávková metoda `Win32TaskbarHelper.EnsureWidgetsAboveTaskbar` udržuje všechny widgety nad hlavním panelem atomicky v jednom průchodu bez blikání a `IsTaskbarWindowClass` již nezaměňuje okno skrytých ikon (`NotifyIconOverflowWindow`) za hlavní panel.
  - `App.UpdateSingleWidgetPosition` při aktivním alarmu nad celoobrazovkovou aplikací zobrazuje pouze widget zasažené osoby (`IsWidgetAlarmVisualAlertActive`), nikoliv všechny widgety; `StartupSplashWindow` garantuje minimální dobu zobrazení `1350 ms`.
  - Při 2 a více účtech vykresluje `TrayIconRenderer.RenderStatusDotIcon` v oznamovací oblasti jednobarevný kruh bez čísla s víceřádkovým tooltipem (`SetTrayTooltipSafe` s podporou 127 znaků), kontextovým menu se seznamem aktivních osob a položkou *Zkontrolovat aktualizace* (`MenuCheckUpdates`) a prioritním řazením barvy i levého kliknutí **červená → modrá (predikce) → oranžová → zelená**.
- **Přepracovaná správa účtů a sledovaných osob s přísným dodržením Settings Draft Pattern**
  - `FlyoutWindow.RebuildSettingsAccountsAndProfiles` seskupuje sledované osoby pod jejich mateřský účet, zobrazuje tlačítko *Odebrat účet* pouze při `2+` účtech (a spodní *Odhlásit se* pouze při `1` účtu) a přidává tlačítka `▲`/`▼` s pořadovým štítkem `#N` (`MoveDraftProfile`) pro změnu pořadí osob promítanou na lištu i do přepínače.
  - Volba zobrazení jména osoby ve widgetu se přesouvá na úroveň jednotlivé osoby (`GlucoseProfile.ShowNameInWidget`, výchozí vypnuto pro 1 osobu a zapnuto pro 2+ osob) do *Nastavení* i *Kroku 2 Průvodce*; přepínače zapisují výhradně do dočasného stavu (`_draftProfiles`), okamžitě aktualizují živý náhled a ukládají se až po kliknutí na *Uložit*.
  - Spuštění Průvodce z *Nastavení* (`OnLaunchWizardClick`) předvyplní rozpracované přihlašovací údaje (poskytovatele, e-mail, heslo, region i vlastní jméno) přímo do *Kroku 2* a kliknutí na osobu či widget ukládá pouze `ActiveProfileId` (`SaveOnlyActiveProfileId`) bez nechtěného uložení neuložených změn v *Nastavení*.
- **Přehlednější karta Data, přerušení grafu při výpadku senzoru a konzervativnější predikce**
  - Přepínač osob (`ProfileSwitcherPanel`) na kartě *Data* je zvětšený pro snazší čitelnost a ovládání, párová tlačítka ve všech potvrzovacích dialozích i v `InlineLoginPanel` mají sjednocenou šířku (`UniformGrid Columns="2"`) a patička sjednocuje formát **`Aktualizováno HH:mm | Stáří hodnoty: před X min`** ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`).
  - `FlyoutWindow.DrawChart` přerušuje křivku grafu při mezeře mezi po sobě jdoucími měřeními delší než `20 minut` (shodně s výpočtem TIR) a izolované body vykresluje samostatnou tečkou.
  - Predikce glykémie v `GlucoseReading` byla zjemněna konzervativnějším exponenciálním útlumem (`PredictiveDampingTauMin = 18.0`, limit rychlosti `0,14 mmol/l/min`, maximální celková odchylka `3,2 mmol/l`, hladší váha `exp(-midAgeMin / 11.0)` a tlumení podle směru trendové šipky).

## [1.3.26-beta] - 2026-12-18
- **Přehlednější měřítko osy Y hlavního grafu bez pevného stropu**
  - `FlyoutWindow.DrawChart` odděluje výpočet hranic plátna grafu (`yMin`, `yMax`) od krokování vodorovné mřížky; horní okraj se počítá bez pevného stropu jako maximum ze skutečně vykreslených dat, predikce, horní hranice cílového rozmezí a horního alarmu s odstupem `+0,6 mmol/l` (`+11 mg/dl`).
  - Spodní okraj při běžných hodnotách (`minData > 3,5 mmol/l`, resp. `> 63 mg/dl`) těsně sleduje minimum z dat, cíle a dolního alarmu s odstupem `-0,5 mmol/l` (`-10 mg/dl`); při skutečné hypoglykémii (`<= 3,5 mmol/l` / `<= 63 mg/dl`) se dno ukotví na `min(2,0, minData - 0,5)` mmol/l (`min(40, minData - 10)` mg/dl).
- **Čitelné sudé čáry mřížky po 2,0 mmol/l a ochrana proti oříznutí popisků**
  - Vodorovná mřížka a popisky používají fixní sudý krok `2,0 mmol/l` (`40 mg/dl`) pro všechny násobky uvnitř `[yMin, yMax]` namísto krokování po `1,5 mmol/l`.
  - Popisky a čáry blíže než `0,3 mmol/l` (`5 mg/dl`) od horního či dolního okraje plátna se skrývají proti oříznutí (s výjimkou ukotvené hypoglykemické hranice `2,0 mmol/l` / `40 mg/dl`); skutečné hranice plátna nahoře i dole zvýrazňují jemné pomocné linky (`StrokeThickness = 0.75`, `Opacity = 0.35`).

## [1.3.25-beta] - 2026-12-20
- **Plná podpora účtů Dexcom (G6, G7, ONE+) přes Dexcom Share**
  - Nová služba `Services/DexcomShareService.cs` zajišťuje dvoukrokové přihlášení (`AuthenticatePublisherAccount` → `LoginPublisherAccountById`) pro uživatelské jméno, e-mail i telefonní číslo, výběr regionu (`Mimo USA` → `shareous1.dexcom.com` jako výchozí, `USA` → `share2.dexcom.com`), čtení živých dat přes `ReadPublisherLatestGlucoseValues` (`Value`, `Trend`, `WT`/`ST`/`DT`) a tiché obnovení session při vypršení.
  - V přímém přihlášení po odhlášení (`InlineLoginPanel`), v Kroku 2 Průvodce (`WizStep2Panel`) i v dialogu přidání účtu (`AddAccountOverlay`) bylo aktivováno tlačítko **`Dexcom`** včetně výběru regionu, pole pro vlastní pojmenování sledované osoby s viditelným zástupným textem a upozornění k fungování služby Share.
- **Adaptivní 5minutové dotazování, minimální čas zešednutí a skrytí stáří senzoru u Dexcomu**
  - `App.xaml.cs` přidává samostatný adaptivní časovač `_dexcomPollTimer` a rozvrh `DexcomAccountSchedule`, který plánuje další dotaz na ~`315 s` po posledním měření s pozvolnými opakovacími kroky (`+30 s`, `+60 s`, limit `300 s`) a automatickým resetem po probuzení počítače ze spánku (`OnPowerModeChanged`).
  - Při existenci alespoň jednoho účtu Dexcom vynucuje `FlyoutWindow` (`GetMinStaleMinutes()`) i připojení účtu minimální čas zešednutí **`10 min`**. Pro čtení typu `DexcomShare` je skryta patička se stářím senzoru (`DataSensorFooter`) a `IsSensorExpired()` vždy vrací `false`.
- **Nativní 7stupňové trendové šipky Dexcom a sjednocená nápověda**
  - `GlucoseReading` ukládá `ProviderType` a `DirectTrendCode` (rozsah `0–6`), takže u účtů Dexcom vykresluje nativní 7stupňové šipky včetně **`⇈`** a **`⇊`** (`FormatTrendSymbol()`) shodně na kartě *Data*, ve widgetu na hlavním panelu i v tooltipu ikony u hodin.
  - Volba `TrendArrowMode` v Nastavení (`UpdateTrendArrowModeControls`) se dynamicky přizpůsobuje připojeným službám (zobrazuje poznámku pro čistý Dexcom nebo smíšenou kombinaci účtů) a kontextová nápověda `?` (`SettingsHelpTopic.TrendArrowMode`) nabízí odpovídající tabulku i popis pro Libre, Dexcom i kombinované účty.
- **Upozornění při chybějících datech ze služby Dexcom Share a aktualizace všech 6 jazyků**
  - Pokud Dexcom Share dočasně nevrací žádné měření (`ShareDataMissing`), zobrazí patička grafu varovný text (`ShareMissingFooter`) spolu s tlačítkem **`?`** (`FooterShareHelpBtn`), které otevře nápovědu `ShareHelpOverlay` s postupem kontroly funkce Share a pozvání sledujícího ve Follow.
  - Všech 20 nových textových klíčů, upravené nápovědy připojení, právního souhlasu a intervalu obnovy i přehled novinek `WhatsNew_1_3_25` byly synchronně doplněny do všech 6 jazyků (`cs`, `sk`, `pl`, `en`, `de`, `es`).

## [1.3.24-beta] - 2026-12-17
- **Opětovné přihlášení po odhlášení bez restartu aplikace**
  - `App.HandleLogoutRequested` po odhlášení zastaví dotazování serveru (`_pollTimer.Stop()`), vymaže uložené účty, profily, mezipaměť i aktivní alarmy a místo automatického otevření průvodce přepne hlavní okno do sekce nastavení (`PrepareLoggedOutSettingsView`); widget na hlavním panelu zůstává zašedlý se dvěma pomlčkami (`--`) bez textu „Nepřihlášeno“.
  - `FlyoutWindow.RenderReading(null, ...)` čistě skryje křivku grafu (`TrendCanvas.Children.Clear()`), predikci, aktuální hodnotu, šipku trendu, deltu, čas v rozmezí, stáří i údaje o senzoru bez jakýchkoliv překryvných tlačítek či výzev k přihlášení.
  - V sekci účtů v Nastavení se při nulovém počtu připojených účtů zobrazí přímý přihlašovací formulář (`InlineLoginPanel`: e-mail, heslo, region a primární tlačítko **`Přihlásit se`**) spolu se sekundárním tlačítkem **`Spustit průvodce prvním spuštěním`** (`StartWizard(1)`); po úspěšném přihlášení `App.HandleConnectOrAddAccountAsync` okamžitě spustí `_pollTimer.Start()`, obnoví data na kartě *Data* i ve widgetu bez restartu aplikace.
- **Okno se samo nezavírá při kopírování přihlašovacích údajů**
  - `FlyoutWindow.IsCredentialInputFocused()` kontroluje fokus klávesnice v polích `EmailBox`, `PasswordBox`, `AddAccountEmailBox` a `AddAccountPasswordBox`; během fokusu v těchto polích události `Deactivated` i `OnExternalInteractionDetected` nezavírají hlavní okno při `Alt+Tab` ani kliknutí do správce hesel. Po přesunu fokusu mimo pole nebo po úspěšném přihlášení (`Keyboard.ClearFocus()`) se chování okna ihned vrací k normálu.
- **Přesnější texty odložení a přehlednější rozložení tlačítek u alarmů**
  - Text volby odložení v malém okénku aktivního alarmu (`AlarmSnoozeUntilNormalSub` se zapnutým `TextWrapping="Wrap"`) i popisky banneru nízkého a vysokého alarmu (`AlarmBannerBlinkingSub`, `AlarmBannerSolidSub`) byly aktualizovány a přeloženy do všech 6 jazyků (`cs`, `sk`, `pl`, `en`, `de`, `es`).
  - V `FlyoutWindow.RenderReading` byly u banneru standardního nízkého i vysokého alarmu přesunuty akční tlačítka (`AlarmBannerActions`) na samostatný řádek pod text (`Grid.Row="1"`, `Grid.ColumnSpan="2"`) a textový blok (`AlarmBannerTextPanel`) dostal plnou šířku banneru (`Grid.ColumnSpan="2"`); prediktivní banner si ponechává tlačítko *Odložit* vpravo.
  - Do přehledu novinek (`WhatsNewVersionIndex` / `whatsNewEntries`) byl doplněn záznam `1.3.24` ve všech 6 jazycích a nově přidané klíče `BtnSignIn` i `BtnLaunchWizard`.

## [1.3.23-beta] - 2026-12-19
- **Podpora více sledovaných osob i více přihlašovacích účtů současně**
  - `AppConfig` odděluje přihlašovací účty (`GlucoseAccount`: `AccountId`, `ProviderType` s hodnotami `LibreLinkUp` a přípravou pro `DexcomShare`, `Username`, `EncryptedPassword` přes DPAPI, `Region`) od jednotlivých sledovaných osob (`GlucoseProfile`: `ProfileId`, `AccountId`, `ExternalPatientId`, `RemoteName`, `NameMode`, `CustomName`, `ShowOnTaskbar`, `DisplayName`), včetně `ActiveProfileId`, `ShowProfileNameInWidget` a automatické migrace dosavadních údajů (`EnsureMigrated` / `SyncLegacyFromPrimaryAccount`).
  - `LibreLinkUpClient.DiscoverAndFetchAllAsync` provádí pro každý účet v paralelním `Task.WhenAll` přesně jedno volání `/llu/connections` na cyklus, automaticky rozpozná všechny navázané pacienty, bezpečně ukládá jejich stav izolovaně v `ProfileRuntimeState` (`_profileStates`, `_clientsByAccount`) a udržuje pro každého nezávislou 24h historii i stav standardních a prediktivních alarmů.
- **Samostatné widgety na hlavním panelu a rychlé přepínání osob na kartě Data**
  - `App.SyncWidgetInstances` vytváří nezávislé okno `TaskbarWidgetWindow` pro každou sledovanou osobu se zapnutou volbou `ShowOnTaskbar`; widgety sedí vedle sebe na zvolené straně lišty s přesnou mezerou `2 px` (`siblingOffsetPhysPx`), nezávisle blikají či svítí při alarmu, po kliknutí otevřou okno přímo na dané osobě a při zapnutém `ShowProfileNameInWidget` (automaticky aktivovaném při nalezení 2+ osob) zobrazují krátké jméno osoby.
  - Čtvrtá KPI karta na záložce *Data* se při 2 a více sledovaných osobách přepíná na segmentovaný přepínač osob (`ProfileSwitcherPanel`) a čas stáří posledního měření se čistě zobrazuje v patičce grafu (`DataFooterUpdatedWithAge`).
- **Nová sekce správy účtů a sledovaných osob v Nastavení**
  - Sekce `Připojené účty a sledované osoby` zobrazuje seznam připojených účtů s možností přidat další účet (`AddAccountOverlay`), bezpečně účet odebrat (`RemoveAccountConfirmOverlay`) i upravovat každou sledovanou osobu zvlášť (přepínač jména ze serveru vs. vlastní přezdívka, viditelnost widgetu na liště s pojistkou, aby vždy zůstal aktivní alespoň jeden widget) a v dialogu přidání účtu připravuje budoucí volbu poskytovatele `Dexcom` (označenou jako `V přípravě`).
  - V sekcích *Alarmy* a *Prediktivní alarmy* jsou zobrazeny poznámky potvrzující sdílení prahů napříč osobami (`SettingsAlarmsSharedNote`, `SettingsPredSharedNote`).
- **Aktualizovaný Průvodce prvním spuštěním a kompletní 6jazyčná lokalizace**
  - Krok 2 Průvodce obsahuje výběr poskytovatele (`FreeStyle Libre (LibreLinkUp)` aktivní, `Dexcom` neaktivní s označením `V přípravě`), po přihlášení zobrazuje všechny nalezené osoby s editací zobrazených jmen i volbou widgetu na liště, umožňuje připojit další účet (`+ Přidat další účet`) a Kroky 5 a 6 upozorňují na sdílené prahy alarmů.
  - Všech `36` nových textových klíčů, přehled novinek `WhatsNew_1_3_23` i aktualizované nápovědy připojení byly doplněny do všech 6 jazykových mutací (`cs`, `sk`, `pl`, `en`, `de`, `es`).

## [1.3.22-beta] - 2026-12-19
- **Přirozenější 60minutová predikce glykémie s plynulým útlumem rychlosti v čase**
  - `GlucoseReading.TryComputeWeightedSlopeMgDlPerMin` nahrazuje původní čistě lineární regresi váženým průměrem rychlostí změn z posledních cca `12–15 min` (řídký fallback do `32 min` pro 5–15min kadenci) s exponenciálními váhami `exp(-midAgeMin / 5.5)` bez tvrdého nulování při krátkodobém `Delta ±0.0` nebo šipce `→` a s bezpečnostním zastropováním na `±0,25 mmol/l/min` (`±4,50455 mg/dl/min`).
  - `EvaluateDampedPredictionCurve` a `TryComputePredictiveCurve` počítají `13` pětminutových bodů (`t = 0, 5, ..., 60 min`) podle exponenciálního útlumu `G(t) = G0 + v0 * 32.0 * (1 - exp(-t / 32.0))` (s omezením do fyziologického intervalu `[1,1; 27,8] mmol/l`), přičemž `FlyoutWindow.DrawChart` vykresluje predikční linii jako spojitou oříznutou `PathGeometry` přes všechny pětiminutové segmenty bez natažení svislé osy Y.
- **Shoda předpovědi mezi grafem a horním prediktivním bannerem plus upřesněná nápověda**
  - `GlucoseReading.TryEvaluatePredictiveAlert` vyhodnocuje směr a čas překročení prahu přímo lineární interpolací po pětiminutových segmentech stejné utlumené křivky `G(t)` až do `PredictiveLeadMinutes`, takže údaj `cca X mmol/l za Y min` přesně odpovídá průsečíku vykreslenému v grafu.
  - Kontextová nápověda `?` u *Prediktivních alarmů* (`HelpPredictiveMainBody` a `HelpAlarmsChecksB4`) byla ve všech 6 jazycích upřesněna tak, že vysvětluje vážený trend posledních cca 12–15 minut i postupný útlum křivky na hodinovém horizontu.
- **Přesný výpočet času v rozmezí (TIR) vážený skutečným časem**
  - `FlyoutWindow.ComputeTimeWeightedTir` počítá podíly v rozmezí, pod a nad ním z celé historie `reading.History` přísně podle uplynulého času `dt = t[i] - t[i-1]` v okně `[windowStart, reading.TimestampUtc]` s lineární interpolací přechodů přes `TargetLowMgDl` / `TargetHighMgDl`.
  - Při existenci bodu těsně před `windowStart` v odstupu `≤ 20 min` od prvního bodu uvnitř okna lineárně interpoluje počáteční hodnotu na hranici okna (jinak zpětně neextrapoluje); výpadky senzoru delší než `20 min` vylučuje z čitatele i jmenovatele, budoucí body striktně ignoruje a při nedostatku dat (`totalTime <= 0`) zobrazuje neutrální `--` místo `0 %`.

## [1.3.21-beta] - 2026-12-18
- **Přehlednější sekce v Nastavení se samostatnými prediktivními alarmy a vlastní nápovědou**
  - Sekce *Připojení LibreLinkUP* v `FlyoutWindow` má zkrácený název bez podtitulku (`SettingsConnHeader`), tlačítko kontextové nápovědy `?` (`SettingsHelpTopic.Connection`, vysvětlení účtu sledujícího a lokálního šifrování Windows DPAPI) umístěné hned za nadpisem a čistý stavový štítek `Připojeno` / `Nepřipojeno` zarovnaný doprava bez barevné tečky.
  - V sekci *Vlastnosti widgetu* byl výběr obrazovky (`MonitorPanel`) přesunut na první řádek přes celou šířku karty; při vypnuté volbě `Zobrazovat stáří hodnoty` se prvek `AgeFormatPanel` (formát stáří hodnoty) automaticky deaktivuje a zesvětlí (`Opacity = 0.45`).
  - Samostatná sekce *Průběh glykémie* byla sloučena do společné sekce *Cílové rozmezí, graf a průběh glykémie* (`TargetsChartExpander`), kde na spodku karty přibyl řádek pro volbu zobrazování trendových šipek s vlastním tlačítkem `?`.
  - Původní karta alarmů byla rozdělena na dvě samostatné sekce: *Alarmy* (s horním přepínačem `Používat alarmy`, který při vypnutí deaktivuje a ztlumí podřízené ovládací prvky v kartě, a jednotnou nápovědou `?`) a *Prediktivní alarmy* (`PredictiveAlarmsExpander` s vlastním horním přepínačem `Používat prediktivní alarmy`, výběrem zdroje hranice, předstihu upozornění a jednotnou nápovědou `?`).
- **Nový režim trvalého rozsvícení widgetu bez blikání a živá ukázka v Průvodci prvním spuštěním**
  - Do `AppConfig` přibyla vlastnost `AlarmVisualMode` (`Blink` / `Solid`, výchozí `Blink`); v Nastavení i v Kroku 2/4 Průvodce prvním spuštěním si lze nově vybrat mezi přepínači **Blikat** a **Rozsvítit widget** (nepřerušované barevné podsvícení widgetu bez blikání), přičemž se dynamicky upravuje i popisek volby zobrazení nad celoobrazovkovými aplikacemi.
  - Krok 2/4 Průvodce (`WizStep5Panel`) při zobrazení, zapnutí alarmů nebo přepnutí mezi režimy `Blikat` a `Rozsvítit widget` automaticky spustí ~2,5s živou ukázku (`StartWizardAlarmDemo` s `DispatcherTimer`) přímo na widgetu v hlavním panelu; při vypnutí alarmů, změně kroku nebo zavření okna ukázka okamžitě skončí.
  - Krok 3/4 Průvodce (`WizStep6Panel` – Prediktivní alarmy) nově sjednocuje nápovědu pod jedno tlačítko `?` umístěné hned za nadpisem kroku.
- **Jednotné barevné zvýraznění při překročení prahů alarmu i na kartě Data a kompaktnější horní banner**
  - Při aktivním vizuálním upozornění (`BlinkOnAlarm = true` a hodnota mimo prahy alarmu) zobrazuje karta *Data* hlavní hodnotu glykémie, trendovou šipku i stavový popisek (`KpiStatusText`) v barvě aktivního alarmu (červená / oranžová) bez ohledu na šířku zeleného cílového rozmezí.
  - Stavová tečka a trendová šipka ve widgetu na hlavním panelu i ikona u hodin si udržují barvu alarmu i po odložení budíku až do návratu glykémie mezi prahy alarmů (při zastaralých datech či vypnutí alarmů se vrací do neutrálního stavu).
  - Horní banner standardního i prediktivního alarmu (`AlarmBanner`) v `FlyoutWindow` používá kompaktní dvousloupcové rozvržení se svisle vycentrovanými tlačítky v pravém sloupci a u režimu `Solid` zobrazuje přizpůsobený podtitulek (`AlarmBannerSolidSub`).

## [1.3.20-beta] - 2026-12-16
- **Čitelnější popisky budoucího času v grafu bez vzájemného překrývání**
  - V pravé zóně předpovědi (15 % šířky grafu) v `FlyoutWindow.DrawChart` byl koncový popisek změněn na **`+1 h`** (s kompaktní zálohou `+1h` při nedostatku místa) zarovnaný k pravému okraji grafu a prostřední popisek na **`+30 m`** (`+30m`), posunutý mírně doleva (`x30 - 5 px`) a pevně oříznutý mezi pravý okraj štítku `Teď` (+4 px) a levý okraj `+1 h` (−4 px), takže se popisky nepřekrývají v žádném ze 6 jazyků ani při zvětšeném písmu (`AppFontSize`).
- **Okamžité přepnutí stavu aktualizace po stažení na přípravu spuštění nové verze**
  - `UpdateCheckerService.DownloadExeUpdateAsync` používá `.ConfigureAwait(false)` na všech asynchronních operacích a před návratem čistě uzavře síťový i souborový proud.
  - `App.HandleDownloadUpdateAsync` spouští stahování uvnitř `Task.Run` s pojistkou `downloadDoneFlag` (`Volatile.Read` / `Volatile.Write`), aby opožděné zprávy postupu nepřepsaly navazující stav; ihned po dokončení stažení zobrazí stav **`Připravuji spuštění nové verze`** (`UpdateStatusVerifying`, bez trojteček ve všech 6 jazycích), vykreslí UI (`DispatcherPriority.Render` + `150 ms`) a ověření podpisu/`SHA256` (`VerifyExeFileAsync`), atomickou výměnu `.old`/`.new`, uložení `DismissedUpdateVersion` i spuštění nové verze s `--after-update` provádí mimo UI vlákno v `Task.Run`.
- **Zjednodušený popisek předstihu prediktivního alarmu**
  - V sekci *Alarmy* v Nastavení i v příslušném kroku Průvodce prvním spuštěním byl dynamický popisek nahrazen jednotným stručným textem **`Upozornit s předstihem`** (`LblPredictiveLead` ve všech 6 jazycích).
- **Přehlednější správa účtu a kompletní smazání dat aplikace v Nastavení**
  - Ze sekce *Připojení LibreLinkUP* v Nastavení bylo odstraněno tlačítko ruční aktualizace hodnoty (okamžité obnovení nadále zůstává v kontextové nabídce ikony u hodin) a ponechána pouze tlačítka **`Odhlásit se`** (`LogoutBtn`, modré primární CTA) a **`Vymazat data aplikace`** (`ClearDataBtn`, vždy viditelné).
  - Kliknutí na **`Odhlásit se`** otevře potvrzovací dialog `LogoutConfirmOverlay`: po potvrzení zahodí neuložené úpravy (`DiscardUnsavedSettings`), vymaže přihlašovací údaje, mezipaměť měření i aktivní alarmy při zachování nastavení vzhledu, jednotek, regionu, jazyka a alarmů, nastaví widget na `--` a přejde do Kroku 2 Průvodce prvním spuštěním (`StartWizard(2)`).
  - Kliknutí na **`Vymazat data aplikace`** otevře potvrzovací dialog `ClearDataConfirmOverlay` s červeným tlačítkem **`Vymazat data a ukončit`** (zastaví časovače, odregistruje automatické spouštění přes `Win32TaskbarHelper.SetAutoStart(false)`, smaže celou datovou složku `AppConfig.DeleteAllAppData()` a aplikaci ukončí) a tlačítkem **`Otevřít složku se souborem`**, které otevře Průzkumníka se zvýrazněným `LibreBar11.exe` (`/select`) bez nechtěného zavření otevřeného dialogu (`_keepOpenOnExplorerLaunchUntilUtc`).

## [1.3.19-beta] - 2026-12-17
- **Snadnější odložení nebo přeskočení oznámení o nové verzi nad grafem**
  - Banner dostupné aktualizace (`UpdateAvailablePanel`) v kartě *Data* nyní nabízí tři akce: primární tlačítko **Nainstalovat** (`UpdateBtnInstall`), sekundární **Později** (`UpdateBtnLater`, skryje banner přes `_snoozedUpdateBannerForCurrentOpen` pouze do zavření/skrytí okna v `HandleWindowHideOrMinimizeCleanup`) a terciární **Přeskočit tuto verzi** (`UpdateBtnSkipVersion`, uloží `AppConfig.SkippedUpdateVersion`, obnoví `TrendCanvas` a v `DataStatusFooter` i pod tlačítky zobrazí `UpdateSkippedLaterHint` — *„Aktualizaci můžete kdykoli spustit později na kartě O aplikaci.“*).
  - Denní kontrola ve `14:00` i vyhodnocení beta kanálu v `App.xaml.cs` porovnávají `result.LatestTag` vůči `SkippedUpdateVersion` přes `UpdateCheckerService.IsVersionNewerThan`, takže případná novější verze banner opět zobrazí a ruční instalace na kartě *O aplikaci* zůstává vždy dostupná.
- **Klidnější hláška při výpadku připojení a odstranění trojteček ze stavových hlášek**
  - Síťová hláška `ErrNetworkConnection` v `Services/LocalizationService.cs` a `LibreLinkUpClient` byla ve všech 6 jazycích upravena na klidnější znění *„Navazování připojení k serveru LibreLinkUp“*.
  - Ze stavových a průběhových hlášek (`UpdateStatusVerifying`, `UpdateStatusRestarting`, `ConnCheckingShort`, `UpdateCheckChecking`, textů v `TrayIcon` i patičce) byly ve všech 6 jazycích odstraněny koncové trojtečky (`...` / `…`).
- **Čistší a těsnější automatické měřítko svislé osy Y v grafu**
  - `FlyoutWindow.DrawChart` udržuje výchozí spodní hranici osy Y na `3,0 mmol/l` (`54 mg/dl`), dokud nejnižší zobrazená či cílová hodnota neklesne pod `3,0 mmol/l` (při poklesu pod `3,0` klesá na `2,0 mmol/l`, pod `2,0` na `1,0 mmol/l`; v mg/dl analogicky `54 / 36 / 20 mg/dl`).
  - Výběr kroku porovnává kandidáty (`1,0 / 1,5 / 2,0 / 2,5 / 3,0 / 4,0 / 5,0 mmol/l`, resp. `20 / 25 / 30 / 40 / 50 / 75 / 100 mg/dl`) s předností pro `3–6` čar mřížky a nejmenším přesahem nad horní hodnotou, případně zvedne spodní hranici o jeden celý stupeň pro lepší čitelnost.
- **Zpřehledněná nápověda v Nastavení a na kartě O aplikaci**
  - Rozbalovací sekce *Nápověda a tipy* na kartě *O aplikaci* (`AboutHelpExpander`) nyní zobrazuje výhradně přehled **Chytré funkce LibreBar11** (`HelpFeaturesTitle` a 6 odrážek `HelpFeaturesBody`); vysvětlení delty a zešednutí byla odstraněna a vysvětlení testovacích (beta) verzí a kontrol aktualizací bylo přesunuto pod nové tlačítko `?` v záhlaví sekce *Obecné, motiv a jazyk* (`HelpGeneralUpdatesBtn` → `SettingsHelpTopic.GeneralUpdates` v `SettingsHelpOverlay`).
- **Srozumitelnější české texty a nová závěrečná stránka Průvodce prvním spuštěním**
  - Lokalizace zpřesnila vysvětlivky `WizRegionNote` (k volbě `RegionAuto` — *Automaticky (doporučeno)*), `WizPollIntervalNote`, `BtnDownloadNewVersion`, `WizStep4Sub`, `HelpAlarmsSnoozeB1`, `HelpAlarmsChecksB1`/`B4`, `HelpWidgetB1`/`B5`/`B6` i `WizFinalSettingsNote`.
  - Krok `4/4` Průvodce (`WizStep7Panel`) nově pokračuje tlačítkem *Další* na samostatnou závěrečnou stránku `WizStep8Panel` (*„Základní nastavení je hotové“* / `WizStep8Title`, `WizStep8Sub`, `WizFinalSettingsNote`) s potvrzovacím tlačítkem *Dokončit průvodce a zobrazit graf* (`WizStep8FinishBtn`).
- **Srozumitelnější názvy displejů včetně interní obrazovky notebooku a zkracování dlouhých názvů**
  - `Win32TaskbarHelper` pojmenovává vestavěný displej notebooku jako **Displej notebooku** (`MonitorInternalDefaultName`), rozbalovací seznamy v Nastavení a Průvodci zobrazují položky ve tvaru `Obrazovka {0} ({1})` (`MonitorModelWithNumberFmt`) a dlouhé názvy monitorů se ořezávají přes `TruncateDisplayLabel` na `28` znaků (`24` u odpojeného monitoru).

## [1.3.18-beta] - 2026-12-16
- **Přesnější a plynulejší předpověď glykémie bez planých poplachů a možnost predikci zcela vypnout**
  - `GlucoseReading.FitWeightedSlope` počítá trend pomocí vážené lineární regrese s kvadratickým vážením novějších vzorků z posledních `15–20 min` (s nouzovým rozšířením okna při řidších měřeních až do `32 min`) namísto prostého odečtu dvou sousedních 1minutových hodnot.
  - Při vypnutí volby `Povolit prediktivní alarmy` (`AppConfig.EnablePredictiveAlarms = false`) aplikace potlačí modré podbarvení widgetu, banner i notifikace a skryje i samotnou budoucí zónu a predikční křivku z grafu.
- **Rozdělený graf s hranicí „Teď“ a hodinovou předpovědí vývoje**
  - Při zapnuté predikci dělí `FlyoutWindow.DrawChart` vodorovnou osu grafu v poměru `85 %` pro naměřenou historii vlevo a `15 %` pro budoucí vývoj vpravo, oddělených svislou přerušovanou čarou se štítkem `Teď` (`ChartNowLabel`) a popisky `+30m` a `+60m`.
  - Přerušovaná predikční křivka se vždy vykresluje na `60 minut` dopředu (`PredictiveChartProjectionMinutes = 60`), přičemž přechod mimo svislý rozsah osy Y ořízne metoda `ClipSegmentToRect` (Liang–Barsky) bez umělého roztahování měřítka osy Y.
  - Při vypnuté predikci zabere historie plných `100 %` šířky grafu bez dělicí čáry i budoucí zóny.
- **Výběr hranice prediktivního alarmu, volitelný předstih, otevření grafu kliknutím a půlhodinové odložení**
  - V sekci *Alarmy* (`AlarmsExpander`) byla předchozí volba délky predikce nahrazena přepínačem `PredictiveThresholdSource` (*Prahů alarmů* výchozí vs. *Cílového rozmezí*) a výběrem předstihu `PredictiveLeadMinutes` (`10 / 15 / 20 / 30 min`, výchozí `20 min`) s kontextovým popisem; prahové vstupy alarmů se automaticky zamknou jen tehdy, jsou-li současně vypnuty prahové alarmy i predikce navázaná na prahy alarmů.
  - Kliknutí na modře podbarvený widget prediktivního alarmu v hlavním panelu (`App.HandlePrimaryOverlayClick`) otevírá přímo hlavní okno na kartě *Data* namísto nabídky `AlarmMenuWindow`.
  - Dvourádkový banner prediktivního alarmu s tlačítkem *Odložit* zapíše `App._predictiveCooldownUntilUtc` na `30 minut` odložení prediktivního upozornění, které se automaticky vynuluje při jakémkoliv standardním prahovém alarmu nebo po návratu do bezpečného pásma.
- **Nový krok o prediktivních alarmech v Průvodci prvním spuštěním**
  - Prohlídka v Průvodci prvním spuštěním byla rozšířena na 4 kroky (`WizStep6Panel` / `WizStep7Panel`): nový Krok `3/4` přináší nastavení zapnutí prediktivních alarmů, volbu hranice vyhodnocení, volbu předstihu s kontextovou nápovědou `?`, zatímco Graf a interval obnovy tvoří závěrečný Krok `4/4`.

## [1.3.17-beta] - 2026-12-15
- **Plynulé posouvání na touchpadu v Nastavení, nápovědě, přehledu novinek i kartě O aplikaci**
  - Všech šest obsahových prvků `ScrollViewer` v `FlyoutWindow.xaml` (`WhatsNewBodyList`, `UpdatePanelChangesList`, `SettingsScrollViewer`, `SettingsHelpScrollViewer`, `AboutPanel`, `WizardPanel`) nyní ošetřuje událost `PreviewMouseWheel` přes `OnScrollViewerPreviewMouseWheel`, která přepočítává posun přímo úměrně `e.Delta` (`e.Delta * 0.4`, s ořezem do `[0, ScrollableHeight]` a `e.Handled = true`), takže přesný touchpad Windows s malými kroky posouvá plynule bez skoků.
- **Zkrácená volba odložení alarmu na „Odložit“ a srozumitelnější nápověda u alarmů**
  - Dlouhý popis volby odložení do dalšího překročení prahu byl napříč bannerem, nabídkou odložení (`AlarmMenuWindow`) i kontextovou nabídkou sjednocen ve všech 6 jazycích (`Odložit` / `Odložiť` / `Odłóż` / `Snooze` / `Schlummern` / `Posponer`).
  - V nápovědě `?` u sekce *Alarmy* (`HelpAlarmsSnoozeB2Mmol` / `HelpAlarmsSnoozeB2Mgdl`) byl text nahrazen stručným vysvětlením funkce volby *Odložit* až do návratu glykémie mezi prahy alarmů a jejího opětovného překročení.
- **Přehlednější první spuštění: informace o chodu na hlavním panelu před právním upozorněním s odpočtem**
  - Modální okno `DisclaimerDialogWindow` při úplně prvním spuštění nově otevírá nejprve krok s návodem, jak LibreBar11 běží v hlavním panelu a oznamovací oblasti a jak jej ovládat (`StartupInfoTitle` / `StartupInfoBody` s okamžitě aktivním tlačítkem `Pokračovat`), a teprve po něm zobrazuje dlouhé zdravotní a právní upozornění s 5sekundovým odpočtem na tlačítku souhlasu (`DispatcherTimer`, tlačítko `AcceptButton` je během odpočtu zamknuté).
- **Kompaktní jednořádkový banner predikce se směrem, výraznější prediktivní křivka bez tečky a absolutní přednost standardních alarmů**
  - Text banneru prediktivního alarmu nově začíná obrysovým trojúhelníkem podle směru (`△` pro vysokou predikci, `▽` pro nízkou) a `AlarmBanner` v `FlyoutWindow` řadí text i tlačítko `Potvrdit` úsporně na jeden vodorovný řádek, zatímco standardní prahové alarmy si zachovávají dvouřádkové rozvržení.
  - Přerušovaná predikční křivka v `FlyoutWindow.DrawChart` používá výraznější barvy (`#06B6D4` v tmavém a `#8B5CF6` ve světlém motivu; banner a modrá pilulka widgetu zůstávají `#2D5F8B`) a vykresluje se čistě bez koncového dutého kroužku.
  - Při jakémkoliv aktivním překročení prahu standardního alarmu (`_activeAlarmKind != AlarmKind.None` — blikajícím, odloženém časově i do dalšího překročení nebo při vypnutém blikání) má standardní alarm absolutní přednost a `App.UpdatePredictiveAlarmState()` (s pojistkou v `TaskbarWidgetWindow.UpdateDisplay`) vynuluje aktivní predikci i příznaky potvrzení `_isLowPredictiveAcknowledged` / `_isHighPredictiveAcknowledged`.
- **Přesnější výpočet 5minutové delty glykémie**
  - `GlucoseReading.UpdateDeltaFromHistory()` (volaná v `LibreLinkUpClient.FetchLatestAsync` i `App.MergeHistory24h`) nově namísto prostého odečtu posledních dvou bodů `graphData` vybírá z historie referenční bod v okně `2,0–8,5 min` nejblíže `5,0 min` před aktuálním čtením (s nouzovým přepočtem na `5 min` při řídkých bodech do `35 min`).
- **Spolehlivější průběh aktualizace bez zasekávání na 100 % před restartem**
  - Pod tlačítkem aktualizace v banneru karty *Data* i v záložce *O aplikaci* se nově zobrazuje tenký indikátor průběhu (`UpdatePanelProgressBar`, `AboutUpdateProgressBar`), proces je rozdělen na samostatné stažení (`UpdateCheckerService.DownloadExeUpdateAsync` s ošetřením neznámé `ContentLength`), zřetelnou fázi ověření (`SetUpdateVerifyingStatus` — *Ověřuji a připravuji aktualizaci…*, sdílený přístup `FileShare.ReadWrite | FileShare.Delete` v `VerifyExeFileAsync` proti zámkům antiviru a opakování přesunů `.old`/`.new` mimo UI vlákno přes `Task.Run` a `RetryFileOperationAsync`) a následné krátce zobrazené hlášení *Restartuji aplikaci* před spuštěním `--after-update`.

## [1.3.16-beta] - 2026-12-15
- **Opraveno vykreslování oranžové a červené přerušované čáry v grafu podle skutečných prahů alarmů**
  - V `FlyoutWindow.DrawChart` byly obě vodorovné přerušované čáry dosud chybně vázány na `targetHighY` a `targetLowY`; nyní horní oranžová čára (`ChartTargetHighBrush`) odpovídá `HighThresholdMgDl` a dolní červená čára (`ChartTargetLowBrush`) odpovídá `LowThresholdMgDl` pro obě jednotky (`mmol/l` i `mg/dl`), zatímco zelené podbarvené pásmo nadále sleduje `TargetLowMgDl` / `TargetHighMgDl`.
  - Souřadnice prahů alarmů se počítají přes `UnclampedYForMg` a čára se vykreslí jen tehdy, leží-li příslušný práh uvnitř aktuálního rozsahu osy Y `[minVal, maxVal]` (takže nedochází k falešnému přilepení k hornímu nebo dolnímu okraji ani k umělému roztažení osy Y), a podpis grafu `chartSig` nově sleduje i `LowThresholdMgDl` a `HighThresholdMgDl`.
- **Spolehlivé rozpoznání konkrétních monitorů, režim Pouze druhá obrazovka a ochrana uloženého displeje před odpojením či připojením cizí obrazovky**
  - `Win32TaskbarHelper.GetConnectedDisplays` nově čte aktivní cesty zobrazení přes `GetDisplayConfigBufferSizes`, `QueryDisplayConfig` (`QDC_ONLY_ACTIVE_PATHS`) a `DisplayConfigGetDeviceInfo` (`DISPLAYCONFIG_SOURCE_DEVICE_NAME` + `DISPLAYCONFIG_TARGET_DEVICE_NAME`, bez `OpenProcess`), páruje je s `Screen.AllScreens` (`DeviceName`) a sestavuje stabilní hardwarový klíč `HardwareId` z EDID/PnP identifikátorů a části `monitorDevicePath` spolu s čitelným názvem modelu `ModelLabel` (z `monitorFriendlyDeviceName`, případně PnP/EDID kódu či lokalizovaného názvu).
  - Interní displej notebooku je identifikován podle `outputTechnology` (`INTERNAL` / `DISPLAYPORT_EMBEDDED` / `LVDS`) namísto pořadového čísla obrazovky, takže v režimu *Pouze druhá obrazovka* (kdy je interní panel vypnutý a jediný aktivní externí monitor má číslo `1`) se externí displej korektně rozpozná a zachová si svoji vazbu.
  - `AppConfig` nově ukládá `PreferredDisplayId`, `PreferredDisplayLabel` a `TemporaryFallbackToPrimary` (s jednorázovou automatickou migrací staršího `TaskbarMonitorTarget = "display:N"` při startu přes `Win32TaskbarHelper.MigrateLegacyMonitorTarget`), přičemž pořadové číslo obrazovky `(N)` slouží v rozbalovacím seznamu v Nastavení a Průvodci jen jako informativní údaj.
  - Při odpojení uloženého externího monitoru zobrazí Nastavení jen aktuálně připojené obrazovky plus jednu dočasnou položku `<název modelu> (odpojeno)`, widget se přemístí výhradně na interní/primární displej bez přepsání uloženého `PreferredDisplayId` (ani při připojení jiného cizího displeje či televize), při ručním výběru interního displeje notebooku v době odpojení se nastaví pouze dočasný příznak `TemporaryFallbackToPrimary` a po opětovném připojení původního monitoru se widget automaticky vrátí zpět.

## [1.3.15-beta] - 2026-12-14
- **Plynulejší přechod po aktualizaci a jasná zpráva při spouštění aplikace**
  - Po spuštění aktualizace zůstává dosavadní okno s textem *„Spouštím aktualizovanou aplikaci.“* (`UpdateStatusRestarting`) zobrazené až do chvíle, než nová verze spuštěná s `--after-update` dokončí start a signalizuje připravenost přes pojmenovanou událost `Local\LibreBar11_UpdateReadyEvent` (s bezpečnostním časovým limitem `45 s`), přičemž starý proces předá nové instanci oprávnění popředí přes `AllowSetForegroundWindowForProcess` a po uvolnění `Mutex`u dočasný soubor `<cesta>.old` spolehlivě uklidí ve 3 postupných pokusech (`600 / 1800 / 4000 ms`).
  - Při běžném spuštění mimo aktualizaci se ihned na začátku `App.OnStartup` (před vytvořením hlavního widgetu) zobrazí lehké neaktivující startovací okénko `StartupSplashWindow` (`WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`, ve zvoleném tmavém/světlém motivu) s lokalizovaným textem *„Spouštím aplikaci“* (`StartupSplashText`), které se automaticky zavře při vykreslení widgetu nebo okna (nejpozději za `2,5 s`).
- **Spolehlivé zavření okna s přehledem novinek po kliknutí mimo něj i bez počátečního fokusu**
  - Pokud `FlyoutWindow.BringToForeground()` při `CloseWindowOnlyWithX == false` nezíská aktivní fokus OS (`!IsActive`, typicky bezprostředně po startu s `--after-update`), okno se místo trvalého uzamčení nad ostatními aplikacemi přesune přes `Win32TaskbarHelper.BringWindowToNormalTopNoActivate` (`HWND_TOP` bez `Topmost = true`) a zapne sledování vnější interakce přes událost `Win32TaskbarHelper.ExternalInteractionDetected` napojenou na již existující Win32 `SetWinEventHook` události (bez `OpenProcess`, bez `WH_MOUSE_LL` a bez pollingového časovače).
  - Kliknutí na cizí okno, nabídku či hlavní panel tak okno spolehlivě zavře stejně jako standardní `Deactivated`, a kliknutí na ikonu widgetu či u hodin nejprve přes `IsWindowCoveredByForeignWindow` ověří, zda okno jen neleží pod cizím oknem, než ho případně skryje.

## [1.3.14-beta] - 2026-12-14
- **Jednotná ikona na hlavním panelu Windows 11 bez duplikátů po aktualizaci a otevření běžícího okna při dalším spuštění**
  - `App.OnStartup` nastavuje před vytvořením jakéhokoli okna jednotný identifikátor procesu `SetCurrentProcessExplicitAppUserModelID("LibreBar11.App")` ze `shell32.dll` (chráněný blokem `try/catch`), takže připnutá ikona na hlavním panelu Windows 11 zůstává společná napříč verzemi.
  - Sjednocený zámek jedné instance `Local\LibreBar11_SingleInstance` a pojmenovaná událost `Local\LibreBar11_ActivateEvent` registrovaná přes `EventWaitHandle` + `ThreadPool.RegisterWaitForSingleObject` bez pollingové smyčky a bez spouštění pomocných procesů při opětovném spuštění přenesou do popředí nebo otevřou stávající okno (`FlyoutWindow` včetně případně rozpracovaného Průvodce či přehledu novinek, případně úvodní upozornění před prvním použitím); při ukončení v `ShutdownApp` a `OnExit` jsou oba prostředky korektně odregistrovány a uvolněny.
- **Rychlá aktualizace přenosného programu jedním kliknutím s ověřením staženého souboru a automatickým restartem**
  - V informačním panelu o nové verzi na kartě *Data* (po kontrole ve `14:00`) i v záložce *O aplikaci* bylo tlačítko přejmenováno na **Stáhnout a nainstalovat** (`UpdatePanelDownloadBtn`, `AboutDownloadUpdateBtn`) a celý proces se spouští výhradně ručně kliknutím uživatele.
  - `UpdateCheckerService.DownloadAndVerifyExeUpdateAsync` (přes samostatný `HttpClient` s 10minutovým timeoutem) stáhne `.exe` asset z GitHub Releases API do dočasného souboru `<cesta>.new` ve složce běžícího programu za průběžného zobrazování stavu *Stahuji aktualizaci ({0} %)*, ověří nenulovou velikost, shodu velikosti se `size`, SHA-256 otisk vůči `digest` (`sha256:<hex>`) a PE hlavičku `0x4D 0x5A` (`MZ`), smaže případný starý `<cesta>.old`, přejmenuje běžící soubor na `<cesta>.old`, přesune `<cesta>.new` na původní cestu, zobrazí *Restartuji aplikaci*, spustí novou verzi s argumentem `--after-update` a ukončí původní proces.
  - Při jakékoli chybě sítě, oprávnění zápisu, kontroly integrity nebo přesunu `HandleDownloadUpdateAsync` uklidí dočasný soubor `.new`, případně vrátí `.old` zpět na původní název, ponechá stávající verzi v běhu a zobrazí lokalizovanou chybovou hlášku bez použití `.bat` či PowerShell skriptů.
- **Automatické otevření hlavního okna po dokončení aktualizace a úklid dočasného záložního souboru**
  - Nová instance spuštěná s `--after-update` vyčká na uvolnění `Mutex`u předchozího procesu (až `10 s` včetně bezpečného převzetí při `AbandonedMutexException`), po převzetí smaže zbytek `<cesta>.old` (s jednorázovým odloženým pokusem při dočasném zámku souboru) a po startu ihned otevře hlavní okno `FlyoutWindow`.

## [1.3.13-beta] - 2026-12-14
- **Rychlejší načtení čerstvých hodnot po probuzení počítače ze spánku nebo hibernace**
  - `App.OnPowerModeChanged` (`PowerModes.Resume`) nově spouští sekvenci až tří navazujících pokusů o stažení (`RunResumeRefreshRetriesAsync` ve `2,5 s`, `+3,5 s` a `+5,0 s`, chráněnou sekvenčním tokenem `_resumeRetrySequence` proti souběhu s dalším uspáním či odhlášením), která se okamžitě ukončí po prvním úspěšném načtení nebo chybě přihlášení, aby aplikace nečekala celý další interval při pomalejším naběhnutí Wi-Fi.
- **Odolnější komunikace se službou LibreLinkUP a zachování uloženého účtu při výpadku internetu**
  - `App.RefreshDataAsync` / `RefreshDataCoreAsync` sjednocuje souběžné požadavky přes `_inFlightRefreshTask` a při opakovaných chybách sítě nebo omezení požadavků ze serveru prodlužuje interval `_pollTimer` krokovým exponenciálním backoffem (`ComputePollInterval`: `2×–8×` až do `600 s`, resp. `300–900 s` při `429`), přičemž první úspěch nebo změna nastavení backoff ihned vynuluje.
  - `LibreLinkUpClient.SendForJsonAsync` a `FetchLatestAsync` explicitně detekují HTTP `429` (`LibreLinkUpRateLimitException`) i JSON pole `status` na `/llu/connections` a `/llu/connections/{id}/graph` (`ValidateApiStatus`) a oddělují chyby přihlášení (`LibreLinkUpAuthException` pro neplatné údaje či nepotvrzené podmínky použití) od dočasných výpadků sítě/API.
  - Při dočasné chybě připojení (`SetConnectionState(..., isTransientError: true)`) zůstává účet v Nastavení označen jako připojený se zachovaným tlačítkem *Odhlásit se*, bez nuceného rozbalení přihlašovacích údajů a s oranžovým odlišením od skutečné chyby přihlášení (`ConnAuthErrShort` červeně), stejně jako v patičce karty *Data*.
- **Ochrana aktivního odložení alarmu a potvrzené predikce při úpravách v Nastavení před uložením**
  - `FlyoutWindow.ApplySettingsPreviewToConfig` a `HookSettingsDirtyTracking` omezují živý náhled výhradně na vizuální vlastnosti widgetu a okna; změny prahů, doby zešednutí (`StaleMinutes`, `EnableStaleGrayout`), životnosti senzoru (`SensorDurationDays`), predikce (`EnablePredictiveAlarms`, `PredictiveHorizonMinutes`) i voleb alarmu se zapisují do živé konfigurace až po kliknutí na *Uložit* (`OnSaveClick` → `App.ConfigSaved`), takže zahození rozpracovaných úprav nikdy nezruší aktivní odložení ani potvrzení predikce.
  - `App.ConfigSaved` po uložení vždy bezpečně přehodnotí prahy i potlačení alarmů přes `ReevaluateAlarmAfterThresholdChange()` a `UpdatePredictiveAlarmState()`.

## [1.3.12-beta] - 2026-12-13
- **Spolehlivější ukládání nastavení a automatická oprava cesty pro spouštění s Windows po přesunutí programu**
  - `AppConfig.Save` zapisuje konfiguraci nejprve do dočasného souboru `config.json.tmp` přes `FileStream` s příznakem `FileOptions.WriteThrough` a `Flush(true)` a poté jej atomicky přesune přes `File.Move(..., overwrite: true)`, aby při výpadku proudu nebo pádu systému nedošlo ke ztrátě přihlášení ani nastavení.
  - Při startu se zapnutou volbou `StartWithWindows` volá `App.OnStartup` kontrolu `Win32TaskbarHelper.SetAutoStart(true)`, která idempotentně ověří a případně aktualizuje zapsanou cestu v registru `Run` podle aktuálního umístění `LibreBar11.exe`.
- **Přesnější statistika času v pásmu se součtem vždy přesně 100 %**
  - Výpočet procent *Pod cílem*, *V cíli* a *Nad cílem* v metodě `FlyoutWindow.RenderReading` nahrazuje nezávislé zaokrouhlení metodou největšího zbytku, takže součet všech tří hodnot nikdy nevychází `99 %` ani `101 %`.
- **Okamžité přepnutí vzhledu i před prvním měřením a spolehlivější chování oken při zavření přes Alt+F4 nebo změně motivu Windows**
  - `App.RenderTaskbarAndTrayOnly` nyní i při `_latestReading == null` aktualizuje widgety a ikonu `--` v oznamovací oblasti při změně motivu, stylu ikony či rozvržení widgetu, přičemž ikona `--` při spuštění sjednoceně používá neutrální šedé zbarvení.
  - `App.OnOneSecondTick` kontroluje `ResolveIsDarkTheme()` proti otevřenému `FlyoutWindow.ApplyTheme` (nově vrací `bool`) pro okamžité přepnutí otevřeného okna při změně systémového motivu v režimu `Auto`, a `FlyoutWindow.OnClosing` po skrytí volá `Win32TaskbarHelper.RefreshForegroundLocationHook()` stejně jako `HideSafely()`.
- **Aktualizována kompatibilita připojení ke službě LibreLinkUP**
  - Klientská HTTP hlavička `version` v `LibreLinkUpClient` byla zvýšena ze `4.17.0` na aktuální `5.2.0` pro dlouhodobou kompatibilitu se servery Abbott.

## [1.3.11-beta] - 2026-12-13
- **Přidána možnost zobrazovat aktuální změnu glykémie (deltu) přímo ve widgetu na hlavním panelu bez zvětšení jeho výšky**
  - V sekci *Vlastnosti widgetu* v Nastavení přibylo zaškrtávací pole *Zobrazovat deltu (změnu glykémie)* (`AppConfig.ShowDeltaInTaskbar`, výchozí `false`).
  - `GlucoseReading.FormatDeltaWidget` sdílí výpočet `DeltaMgDl` z posledních dvou měření v historii (`LibreLinkUpClient`), formátuje rozdíl bez jednotky s desetinnou čárkou pro `mmol/l` (`+0,2`, `−0,3`, `±0,0`) a celočíselně pro `mg/dl` (`+4`, `−5`, `±0`).
  - `TaskbarWidgetWindow.UpdateDisplay` skládá při současném zobrazení jednotky a dostupné čerstvé delty oba údaje do dvousložkové svislé mřížky `UnitDeltaSlot` (`DeltaText` nahoře, `UnitText` dole) při zachování původní výšky lištového widgetu (`40 px` / `34 px`), při vypnuté jednotce vycentruje samotnou deltu svisle a při nedostupné deltě nebo zastaralých datech či skončeném senzoru (`!HasDelta || isGrayed`) deltu automaticky skryje a jednotku vrátí na střed.
- **Doplněna nápověda (?) pro celou sekci Vlastnosti widgetu**
  - Záhlaví sekce *Vlastnosti widgetu* (`WidgetPropsExpander`) nově obsahuje kulaté tlačítko `?` (`OnHelpWidgetPropsClick` s `e.Handled = true`), které otevírá kartu `SettingsHelpTopic.WidgetProps` v integrovaném panelu `SettingsHelpOverlay` s vysvětlením umístění, velikosti, ohraničení, jednotek, delty, stáří hodnoty i zašednutí starých dat ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`), a zároveň byl doplněn přehled novinek `WhatsNew_1_3_11`.

## [1.3.10-beta] - 2026-12-13
- **Přidány prediktivní alarmy s modrým zvýrazněním widgetu na liště a upozorněním s potvrzením na kartě Data**
  - V sekci *Alarmy* v Nastavení přibylo zaškrtávací pole *Prediktivní alarmy* (`AppConfig.EnablePredictiveAlarms`, výchozí `true`) a krokové pole *Predikční horizont (min)* (`AppConfig.PredictiveHorizonMinutes`, `5–30 min`, krok `5 min`, výchozí `20 min`), které se zablokuje a zašedí pouze při odškrtnutí *Prediktivní alarmy*.
  - Vypnutí *Blikat při překročení prahu alarmu* již nezablokuje prediktivní alarmy ani prahy alarmů (`AlarmThresholdsPanel` se zašedí pouze tehdy, jsou-li vypnuty obě volby současně, zatímco `BlinkAlarmOptionsPanel` s minutovým odložením a volbami nad fullscreenem se řídí výhradně volbou blikání).
  - `GlucoseReading.TryComputePrediction` vybere z `History` referenční bod v okně `5–20 min` nejblíže `10 min`, vypočte směrnici `slope` a lineární predikci na nastavený horizont; prediktivní varování se aktivuje výhradně při čerstvých datech, platném senzoru a před dosažením skutečného prahu alarmu (`_activeAlarmKind == AlarmKind.None`).
  - Nepotvrzený prediktivní alarm přepne pozadí widgetu na hlavní liště na ocelově modrou (`#2D5F8B` s okrajem `#4782B5` a světlým písmem `#F8FAFC`/`#E2E8F0`), nebliká, nevynucuje zobrazení nad celoobrazovkovou aplikací, po kliknutí otevře kartu *Data*, zachovává běžnou sémantickou barvu ikony u hodin a v kartě *Data* zobrazí modrý banner s jediným tlačítkem *Potvrdit* (`AckPredictiveBtn`), které drží potvrzení pro daný směr až do odeznění predikce, výpadku/zastaralosti dat, skončení senzoru či přepnutí pacienta.
- **V grafu na kartě Data se nově vykresluje přerušovaná predikční křivka vývoje glykémie**
  - Při čerstvých datech a dostupném výpočtu trendu z nejméně dvou bodů vykresluje `FlyoutWindow.DrawChart` (nezávisle na zapnutí samotných prediktivních alarmů) přímou přerušovanou čáru (`#60A5FA` v tmavém / `#2D5F8B` ve světlém motivu) z posledního měření do bodu predikovaného za nastavený horizont s dutým koncovým kroužkem a plynule rozšiřuje časovou osu X o daný horizont.
- **Doplněna nápověda sekce Alarmy o vysvětlení prediktivních alarmů a nezávislého chování při vypnutém blikání**
  - Kontextová nápověda `?` v sekci *Alarmy* i lokalizovaný přehled novinek `WhatsNew_1_3_10` byly rozšířeny ve všech 6 jazycích (`cs`, `sk`, `pl`, `en`, `de`, `es`) pomocí nových klíčů `HelpAlarmsChecksB4` a `HelpAlarmsChecksB5`.

## [1.3.9-beta] - 2026-12-12
- **Správná barva widgetu, ikony u hodin a upozornění při hraničních hodnotách alarmu**
  - Při aktivním a nepotvrzeném alarmu (`hasUnackAlarm`) má v `App.xaml.cs` (`UpdateWidgetDisplay` a `RenderTaskbarAndTrayOnly`) barva směru alarmu (`RoseAccent` pro dolní/kritický, `AmberAccent` pro horní) přednost před barvou cílového rozmezí, takže se při shodě prahu s cílovým rozmezím (např. `3,9` / `10,0 mmol/l`) nebo při včasném varování nezobrazuje zelená tečka či zelený banner.
- **Úpravy nastavení již nechtěně neruší běžící odložení alarmu ani nerozhazují náhled před uložením**
  - Přepisování prahů v Nastavení ani živé přepnutí jednotek (`mmol/l` ↔ `mg/dl`) před stisknutím tlačítka *Uložit* již nemění uložené prahy alarmů a neruší aktivní odložení; při opuštění políčka dolního prahu (`LostFocus`) se případný vyšší dolní práh ihned promítne do horního prahu (`SyncThresholdBoxesOnLostFocus`).
  - Po uložení změněných prahů se v `ConfigSaved` (`ReevaluateAlarmAfterThresholdChange`) bezpečně vyhodnotí aktuální stav bez resetování platného minutového odložení nebo odložení na téže straně prahu.
- **Důsledné zneaktivnění alarmů a souvisejících voleb při vypnutí blikání**
  - Při vypnuté volbě *Blikat při překročení prahu alarmu* (`BlinkOnAlarm == false`) se v `FlyoutWindow.RenderReading` a `App.xaml.cs` nezobrazuje ani banner alarmu v hlavním okně, nezůstává dřívější barevné orámování widgetu a v Nastavení se zašedí a uzamkne celý blok zbývajících voleb sekce *Alarmy* (`AlarmOptionsPanel`) včetně minutového odložení a obou přepínačů.
  - Text kontextové nápovědy `HelpAlarmsChecksB1` ve všech 6 jazycích nově výslovně zmiňuje skrytí banneru v hlavním okně i zneaktivnění závislých voleb sekce.
- **Okamžité obnovení dat a přikotvení widgetu po probuzení počítače ze spánku**
  - Událost `PowerModes.Resume` v `App.OnPowerModeChanged` okamžitě spustí kontrolu stáří poslední hodnoty (`OnOneSecondTick` pro případné zašednutí), resetuje interval stahování (`_pollTimer`), naplánuje brzké stažení čerstvých dat (`2,5 s` po probuzení) a vynutí přepočet pozice widgetu na liště (`UpdateTaskbarPosition(forceAnchor: true)`).
- **Spolehlivější zobrazení okna, Průvodce a widgetu po restartu Průzkumníka či změně monitorů**
  - Hák systémové zprávy `"TaskbarCreated"` v `Win32TaskbarHelper.EnsureTaskbarCreatedHook` je trvale ukotven na `FlyoutWindow`, takže spolehlivě přečká znovuvytvoření widgetu i režim *Pouze ikona u hodin*; v režimu zavírání okna pouze křížkem (`CloseWindowOnlyWithX`) se při opětovném přenesení do popředí hlídá výška nad pracovní plochou (`RepositionPopupTopAboveTaskbar`).
  - Aktivní Průvodce prvním spuštěním již při změně monitorů ani při skrytí okna předčasně neztrácí svůj stav (`_isWizardActive`).
- **Okamžitá reakce zobrazení widgetu přes celou obrazovku po odložení nebo vypršení alarmu**
  - Metody `AcknowledgeUntilNormal`, `SnoozeForConfiguredMinutes` i vypršení časového odložení v `OnOneSecondTick` okamžitě volají `UpdateTaskbarPosition()`, aby widget bez čekání na další interval zmizel z celoobrazovkové aplikace (nebo se po vypršení odložení ihned vrátil do popředí při zapnuté volbě `ShowOverFullscreenOnAlarm`).
- **Zachování dvojitých šipek trendu (↑↑ / ↓↓) u starých dat, tiché obnovení relace a přesný odpočet životnosti senzoru**
  - Výpočet rozšířených trendových šipek `ComputeEffectiveTrendCode` již při zašednutí starých dat nebo skončení senzoru nedegraduje dvojité šipky (`↑↑` / `↓↓`) na jednoduchou šipku, ale zachovává skutečný trend posledního známého měření.
  - Při odpovědi `401 Unauthorized` z `LibreLinkUP` provede `LibreLinkUpClient.FetchLatestAsync` nejprve jedno tiché obnovení tokenu (`AuthenticateAsync`) bez odhlášení uživatele; při síťovém výpadku zůstává v bublinové nápovědě ikony u hodin chybová hláška (`_lastFetchFailed`) zachována až do dalšího úspěšného stažení.
  - Změna životnosti senzoru (`14` vs `15` dní) se okamžitě promítá do výpočtu zbývajících dnů, hodin i stavu vypršení přímo podle data aktivace senzoru.
- **Hladší vykreslování křivky glykémie v grafu bez zubatých schodků**
  - Lomená čára (`Polyline`) v metodě `FlyoutWindow.DrawChart` byla nahrazena plynulou cestou (`System.Windows.Shapes.Path` s `PathGeometry` a segmenty `BezierSegment`) počítanou pomocí Steffenovy monotónní kubické Hermiteovy interpolace, která garantuje hladkost $C^1$ bez přestřelování mimo lokální extrémy, přičemž plátno `TrendCanvas` i samotná křivka mají explicitně vypnuté přichytávání k pixelové mřížce (`SnapsToDevicePixels="False"`, `UseLayoutRounding="False"`, `EdgeMode.Unspecified`).
  - Husté 1minutové živé shluky nasbírané z `glucoseMeasurement` v `_historyCache24h` se čistě pro vykreslení grafu seskupují do vodorovných košů (`max(6 px, plotW / 90)`) a na sousedních bodech s rozestupem pod `210 s` se zjemní kvantizační šum ±1–3 mg/dl filtrem `[0.2, 0.6, 0.2]`, aniž by se měnila surová data v `History` pro výpočet TIR nebo šipek `↑↑` / `↓↓`.

## [1.3.8-beta] - 2026-12-11
- **Sjednocená velikost písma vysvětlivek v Průvodci prvním spuštěním pro lepší čitelnost**
  - Všech vysvětlujících popisků a tipů v `FlyoutWindow.xaml` (`WizAiLangDisclaimerText`, `WizStaleGrayNoteText` a `WizTaskbarAlignNoteText`) byla velikost písma sjednocena s podnadpisy jednotlivých kroků (`WizStep1SubText`–`WizStep6SubText`) z `FsLabel` (`11 pt`) + `LhBody` na `FsControl` (`12 pt`) + `LhControl` (`18 pt`), aby texty napříč celým průvodcem respektovaly jednotné měřítko zvoleného režimu písma.
- **Přidán závěrečný tip na konci Průvodce s doporučením projít podrobné možnosti v Nastavení**
  - Pod zaškrtávací volby v posledním kroku Průvodce (`WizStep6Panel` v `FlyoutWindow.xaml`) přibyl orámovaný informační box (`WizFinalSettingsNoteText`) lokalizovaný do všech 6 jazyků (`WizFinalSettingsNote` v `Services/LocalizationService.cs`), který uživatele upozorňuje na další volby přizpůsobení a kontextové nápovědy v Nastavení.

## [1.3.7-beta] - 2026-12-11
- **Opraveno opětovné spouštění již odloženého alarmu při kolísání glykémie na stejné hranici**
  - V `App.xaml.cs` a `GlucoseHelper.GetAlarmDirection` jsou prahy alarmů porovnávány včetně (`mgdl <= LowThresholdMgDl` a `mgdl >= HighThresholdMgDl`) a stav odložení do dalšího překročení se sleduje odděleně pro dolní a horní mez (`_lowAlarmSnoozedUntilNextCross`, `_highAlarmSnoozedUntilNextCross`).
  - Při čerstvých měřeních (včetně stejné nebo oscilující hodnoty za již odloženou hranicí) zůstává odložení aktivní a vynuluje se až tehdy, když čerstvé čtení opustí danou stranu prahu (`none` nebo opačná mez), což platí i pro ztrátu připojení či přepnutí sledované osoby.
- **Odložený alarm se po výpadku dat nebo skončení senzoru bezpečně obnoví**
  - Při přechodu do stavu potlačených vizuálních alarmů (`isSuppressed`: zastaralá data při zapnutém zešednutí nebo vypršený senzor) se v `App.xaml.cs` automaticky vynulují příznaky odložení do dalšího překročení i běžící časové odložení (`_snoozeUntilUtc`), takže jakmile dorazí čerstvá hodnota nad/pod prahem, alarm okamžitě znovu upozorní.
- **Přehlednější uspořádání sekce Alarmy, zašednutí prahů při vypnutém blikání a jasnější popisky odložení**
  - Volba `Odložit alarm` / `Odložit do návratu do cílového rozmezí` byla ve všech 6 jazycích sjednocena na **„Odložit do dalšího překročení prahu alarmu“** (v banneru hlavního okna, v `AlarmMenuWindow` s přirozeným zalamováním tlačítek i v nápovědě), a popisek zaškrtávacího pole na **„Blikat při překročení prahu alarmu“**.
  - V sekci *Alarmy* v Nastavení (`FlyoutWindow.xaml`) je zaškrtávací pole *Blikat při překročení prahu alarmu* nově na prvním místě, prahy nízké a vysoké glykémie (`AlarmThresholdsPanel`) se při jeho vypnutí zašedí (`Opacity = 0.45`) a uzamknou (`IsEnabled = false`), zatímco pole *Odložení alarmu (min)* zůstává pod nimi vždy aktivní.
- **Přidána souhrnná nápověda (?) k sekci Alarmy v Nastavení**
  - U nadpisu sekce *Alarmy* (`AlarmsExpander`) přibylo kulaté tlačítko `?`, které otevírá novou kartu `SettingsHelpTopic.Alarms` v integrovaném panelu `SettingsHelpOverlay` (vysvětlení rozdílu mezi *Cílovým rozmezím* a *Alarmy*, obou způsobů odložení včetně resetu po výpadku dat a významu všech tří zaškrtávacích voleb v 6 jazycích).

## [1.3.6-beta] - 2026-12-10
- **Přehled novinek po aktualizaci zobrazuje pouze změny novější než vaše předchozí verze**
  - Místo jednoho nerozděleného souhrnu všech minulých úprav používá `Services/LocalizationService.cs` strukturovaný seznam verzovaných záznamů `WhatsNew_1_1_0` až `WhatsNew_1_3_6` ve všech 6 jazycích (`WhatsNewVersionEntry` se záhlavím `Verze {0}` a odsazenými odrážkami `WhatsNewBodyList` v `FlyoutWindow.xaml`).
  - Při spuštění porovnává `App.xaml.cs` základní trojčíslí verze (`Major.Minor.Patch` bez přípony `-beta` přes `L.TryParseBaseVersion` a `L.CompareBaseVersion`) s hodnotou `LastSeenWhatsNewVersion` v `AppConfig`: při čisté první instalaci ji tiše nastaví na aktuální základní verzi bez otevření panelu, stávajícím uživatelům přecházejícím ze starších verzí ji jednorázově migruje ze staršího pole `LastSeenChangelogVersion` v `AppConfig.Load()` a zobrazí výhradně záznamy splňující `lastSeen < entry <= current` seřazené od nejnovější verze po nejstarší.
- **Novinky po aktualizaci zůstávají zobrazené, dokud je nepotvrdíte tlačítkem v panelu**
  - Hodnota `LastSeenWhatsNewVersion` se zapisuje na disk a `WhatsNewPanel` se skryje výhradně po kliknutí na potvrzovací tlačítko přímo uvnitř panelu (`OnWhatsNewDismissClick`); zavření hlavního okna křížkem, kliknutí mimo okno ani případné zobrazení tichého banneru nové aktualizace (`SyncDataOverlayVisibility`) stav neoznačí jako přečtený, takže se neodsouhlasené novinky při dalším otevření okna znovu ukážou.

## [1.3.5-beta] - 2026-12-11
- **Přidána možnost nechat hlavní okno otevřené na pozadí a zavírat ho pouze křížkem**
  - V sekci *Obecné, motiv a jazyk* přibyla nová volba `CloseWindowOnlyWithX` (*„Zavírat hlavní okno aplikace pouze křížkem“*, výchozí `false`) s nápovědným popisem ve všech 6 jazycích.
  - Při aktivní volbě událost `FlyoutWindow.Deactivated` ignoruje ztrátu fokusu při kliknutí mimo okno, okno dynamicky přepne `Topmost` na `false` (přes `SyncWindowTopmost()`) tak, aby přirozeně ustupovalo jiným aplikacím, a případné přetažení myší (`OnHeaderDrag`) se neukládá do konfigurace, takže se okno po zavření křížkem příště znovu ukotví nad widget nebo oznamovací oblast.
  - Opětovné kliknutí na widget na liště nebo ikonu u hodin při již otevřeném okně v tomto režimu okno nezavře ani neduplikuje, ale přenese ho zpět do popředí (`BringToForeground()` s obnovou případné minimalizace).
- **Bezpečné automatické zavření okna při odpojení monitoru, změně rozlišení nebo uspání počítače**
  - Okno `FlyoutWindow` sleduje systémovou zprávu `WM_DISPLAYCHANGE` (`0x007E`) přes `HwndSourceHook` vedle stávající události `SystemEvents.DisplaySettingsChanged` a současně `App.OnPowerModeChanged` reaguje na `PowerModes.Suspend` i `PowerModes.Resume` okamžitým zavřením otevřených vyskakovacích oken (`HideForDisplayChange()` / `CloseOpenPopupsOnDisplayChange()`), aby žádné okno nezůstalo mimo viditelnou obrazovku nebo se špatným DPI měřítkem.

## [1.3.4-beta] - 2026-12-10
- **Odstraněno krátké probliknutí hlavního okna a nabídky alarmu v levém horním rohu obrazovky při jejich otevření**
  - Okna `FlyoutWindow` a `AlarmMenuWindow` mají v XAML explicitně nastaveno `WindowStartupLocation="Manual"`, `Left="-10000"`, `Top="-10000"` a `Opacity="0"`, takže se při zobrazení nikdy na zlomek sekundy nevykreslí na výchozí pozici `(0, 0)` ani na provizorních souřadnicích pracovního prostoru.
  - Nová metoda `FlyoutWindow.ShowPositioned` (a obdobně `Win32TaskbarHelper.PositionPopupAboveSource`) nejprve přepne cílovou záložku (*Data*, *Nastavení*, *O aplikaci*), provede skryté `Show()` + `UpdateLayout()` mimo viditelnou plochu, teprve v `Dispatcher.BeginInvoke(DispatcherPriority.Loaded, ...)` spočítá dvoufázové souřadnice nad widgetem či oznamovací oblastí včetně korekce různých DPI (`ApplyPopupPositionAboveSource`) a až po přesunu nastaví `Opacity = 1` a aktivuje okno (s ochranou `_showSequence` proti souběžnému skrytí a metodami `PrepareOffscreenHide` / `HideSafely`).
  - Obsluha `FlyoutWindow.OnWindowSizeChanged` průběžně hlídá případnou změnu výšky okna za běhu (např. při zobrazení či skrytí banneru alarmu) a přes `Win32TaskbarHelper.RepositionPopupTopAboveTaskbar` ukotví spodní hranu okna těsně nad hlavní panel bez skoku k levému hornímu rohu.
  - Položky kontextové nabídky ikony u hodin (*Otevřít aplikaci* a *Nastavení* v `App.xaml.cs`) otevírají `FlyoutWindow` asynchronně přes `Dispatcher.BeginInvoke(DispatcherPriority.Background, ...)`, aby zavírající se `ContextMenuStrip` nesebral hlavnímu oknu fokus ani nespustil předčasné `Deactivated`.

## [1.3.3-beta] - 2026-12-09
- **Přesnější výpočet a jednotné zobrazení rozšířených trendových šipek (↑↑ / ↓↓) v celé aplikaci**
  - Výpočet rozšířených trendových šipek v režimu *Rozšířené* se řídí metodikou xDrip+: z historických bodů v okně `5–20` minut před aktuálním měřením vybere bod nejblíže `10` minutám, vypočte průměrnou rychlost změny (`ratePerMin`) a současně ověří rychlost posledního bezprostředního kroku (`lastStepRatePerMin >= 0,111 mmol/l/min`, resp. `<= -0,111 mmol/l/min`), aby se dvojité šipky (`↑↑` / `↓↓`) nezobrazovaly při zpomalování nebo obratu trendu a nebyly omezeny pouze na oficiální kódy `5` a `1`.
  - Vypočtený trendový kód `EffectiveTrendCode` se ukládá přímo na modelu `GlucoseReading` (`LibreLinkUpClient.FetchLatestAsync` nejprve chronologicky seřadí `History` a `App.MergeHistory24h` / `RenderVisualState` / `OnOneSecondTick` aktualizují `EffectiveTrendCode`), takže přehled v kartě *Data*, widget na hlavní liště i bublinová nápověda ikony u hodin vždy čtou jednotnou hodnotu.
- **Modré zvýraznění řádků rychlého trendu ↑↑ a ↓↓ v tabulce nápovědy**
  - Oba řádky rychlých změn (`↑↑` a `↓↓`) v kontextové nápovědě trendových šipek (`?`) jsou nově ve všech čtyřech sloupcích zvýrazněny hlavní modrou barvou aplikace (`#60A5FA` v tmavém a `#2D5F8B` ve světlém motivu) místo dřívější oranžové barvy pouze u samotné šipky.
- **Spolehlivější porovnávání verzí při kontrole aktualizací**
  - Parser verzí v `UpdateCheckerService` nově sjednocuje čtyřčlenná čísla sestavení se zkrácenými tagy (`1.3.1.0` == `v1.3.1`), porovnává přípony pre-release bez ohledu na velikost písmen a při nečitelném zápisu vrací `false`, takže se již nainstalovaná verze nikdy znovu nenabízí jako aktualizace.
- **Vylepšené ovládání aktualizací a reset stavu v záložce O aplikaci**
  - Tlačítko **Zkontrolovat aktualizace** si v záložce *O aplikaci* trvale zachovává svůj název i vzhled a při nálezu novější verze zobrazuje zelené oznámení `★ Nová verze ke stažení: <verze>` spolu se samostatným modrým tlačítkem **Stáhnout novou verzi** hned vedle textu.
  - Při zavření, skrytí nebo minimalizaci okna aplikace se výsledek ruční kontroly i modré tlačítko v záložce *O aplikaci* kompletně vymažou (zatímco tiché oznámení automatické kontroly ve 14:00 v kartě *Data* zůstává zachováno až do stažení).

## [1.3.2-beta] - 2026-12-10
- **Volitelná životnost senzoru (15 nebo 14 dní), přesný odpočet posledního dne a stav skončení senzoru**
  - Do sekce *Obecné, motiv a jazyk* v Nastavení i do Kroku 1 Průvodce prvním spuštěním přibyla volba `Životnost senzoru` (`SensorDurationDays`: výchozí `15` dní pro Libre 2+ / Libre 3+, nebo `14` dní pro Libre 2 / Libre 3).
  - Patička karty *Data* i sekce *O aplikaci* / widget logika používají `GlucoseHelper.FormatSensorStatus`: nad 24 hodin zbývající doby ukazují `den X/15` (resp. `X/14`), v posledních 24 hodinách přecházejí na přesný zbývající počet hodin (`2–24`), v poslední hodině na minuty (`1–60`, s plným skloňováním v 6 jazycích via `SelectPluralKey`) a po vypršení (`Remaining <= 0`) zobrazí bez sériového čísla `Senzor: skončil`.
- **Potlačení alarmů, blikání i dvojitých trendových šipek při starých datech nebo po skončení senzoru**
  - Jakmile je hodnota zastaralá (`enableStaleGrayout && AgeMinutes >= StaleMinutes`, např. po probuzení počítače ze spánku) nebo je senzor po konci životnosti (`IsSensorExpired`), `App.IsAlarmSuppressed` i `ComputeEffectiveTrendCode` automaticky potlačí aktivní alarmy, blikání widgetu, hlášky v banneru i rozšířené šipky `↑↑` / `↓↓` a přepnou zobrazení hodnot do šedého stavu.
- **Zobrazení celého data u starší poslední aktualizace v kartě Data**
  - Funkce `FlyoutWindow.FormatReadingTimeForFooter` zobrazuje u čtení ze stejného místního kalendářního dne čistý čas `HH:mm`, ale pokud poslední známé měření pochází z předchozího dne (např. po spánku PC), vypíše `dd.MM.yyyy HH:mm`.
- **Vazba minimálního času zešednutí na interval obnovy a nová kontextová nápověda**
  - Dolní mez pole *Zešednutí starých hodnot (min)* je pevně svázána s `PollIntervalSeconds / 60 + 1` (`AppConfig.ClampStaleMinutes` / `Normalize`): při zvýšení intervalu obnovy se případná nižší prahová hodnota zešednutí automaticky navýší.
  - K poli přibylo tlačítko `?` otevírající v ploše Nastavení nové téma nápovědy `HelpTopic.StaleMinutes` vysvětlující účel zešednutí i důvod spodní hranice.
- **Ochrana Průvodce prvním spuštěním před nechtěným zavřením nebo přepnutím okna**
  - Pokud je aktivní Průvodce prvním spuštěním (`IsWizardActive`), kliknutí na widget na liště, ikonu u hodin ani položky kontextové nabídky u hodin průvodce nezavřou ani nepřepnou do jiné karty; místo toho zobrazí ochranný tooltip `WizActiveTooltip` s pokynem dokončit průvodce a případně průvodce opět přenesou do popředí.
- **Srozumitelné lokalizované chybové hlášky při výpadku připojení ke službě LibreLinkUP**
  - Metoda `LibreLinkUpClient.SendForJsonAsync` zachytává síťové a časové chyby (`HttpRequestException`, `TaskCanceledException`, `OperationCanceledException`, `JsonException` či prázdnou odpověď) a předává uživatelsky čitelný lokalizovaný text `ErrNetworkConnection` místo anglických výjimek .NET runtime.
- **Vylepšené chování tlačítka Uložit a přehlednější odrážkové seznamy v nápovědě i oznámeních**
  - Tlačítko **Uložit** v Nastavení používá jednotný primární styl (`#2D5F8B`), je aktivní pouze při neuložených změnách (`dirty || _showingSavedFeedback`) a po uložení drží potvrzení `✓ Uloženo` po dobu `1,5 s`.
  - Seznamy v panelech *Novinky ve verzi*, *Dostupná aktualizace* a *Nápověda a tipy* využívají odsazené odrážky se zarovnáním druhého řádku (`ItemsControl` s odsazenou mřížkou) namísto prostého zalomeného textu.
- **Plné šipky ↑↑ a ↓↓ v bublinové nápovědě ikony u hodin**
  - `GlucoseHelper.GetTrayTrendSymbol` vrací pro rozšířené trendové kódy `6` a `0` plné znaky `↑↑` a `↓↓` přímo v tooltipu oznamovací ikony u hodin (dřívější poznámka o jednoznakové šipce `HelpTrendNote` byla odstraněna).

## [1.3.1-beta] - 2026-12-09
- **Zpřehledněný výsledek ruční kontroly aktualizací v záložce O aplikaci (včetně upozornění na dostupnou beta verzi)**
  - Při ručním kliknutí na *Zkontrolovat aktualizace* v záložce *O aplikaci* nyní aplikace vyhodnocuje jak nejnovější stabilní vydání, tak nejnovější dostupnou verzi včetně testovacích (`pre-release`).
  - Pokud máte vypnuté testovací verze, používáte nejnovější hlavní verzi a na GitHubu existuje novější beta vydání, zobrazí se zelené potvrzení *Používáte nejnovější hlavní verzi ({0}).* a pod ním klidný informační řádek s ikonou `ℹ` bez odkazů či tlačítek, že je k dispozici testovací verze a lze ji zapnout v Nastavení.
  - Pokud používáte nejnovější verzi se zapnutým beta kanálem, běžíte přímo na nejnovější beta verzi nebo žádná novější beta verze neexistuje, zobrazí se nadále pouze jeden zelený řádek *Používáte nejnovější verzi ({0}).*.
  - Automatická denní kontrola aktualizací ve `14:00` zůstává tichá a uživatele stabilního kanálu oznámením o beta verzi nijak neruší.
- **Přejmenování výchozího režimu trendových šipek z „Oficiální“ na „Standardní“**
  - V sekci Nastavení *Průběh glykémie* i v připojené kontextové nápovědě (`?`) se výchozí 5stupňový režim FreeStyle Libre nově nazývá **Standardní** (ve všech 6 jazycích).
  - Uložené nastavení v `config.json` nadále používá původní interní klíč `"official"`, takže stávající konfigurace z předchozích verzí zůstávají plně kompatibilní.
- **Čistý formát názvů testovacích verzí `-beta`**
  - Testovací vydání nově používají přehlednější označení bez koncového `.1` (např. `v1.3.1-beta`), přičemž porovnávání sémantických verzí při kontrole aktualizací plně podporuje jak nový tvar `-beta`, tak dřívější vydání `-beta.1` (`1.3.0 < 1.3.1-beta < 1.3.1`).

## [1.3.0-beta.1] - 2026-12-08
- **Nová sekce Nastavení „Průběh glykémie“ a rozšířené 7stupňové trendové šipky (`↑↑` / `↓↓`)**
  - Mezi sekci *Cílové rozmezí a graf* a *Alarmy* v záložce *Nastavení* přibyla nová rozbalovací sekce *Průběh glykémie* (se zapamatováním stavu rozbalení `ExpandGlycemicCourseSection`) a volba *Zobrazování trendových šipek* (`Oficiální` 5stupňová škála vs. `Rozšířené` 7stupňové zobrazení).
  - V rozšířeném režimu aplikace přidává šipky `↑↑` (*Rychle stoupá*) při rychlosti změny nad `+2,5 mmol/l` (`+45 mg/dl`) za 15 minut a `↓↓` (*Rychle klesá*) pod `−2,5 mmol/l` (`−45 mg/dl`) za 15 minut, přičemž původní stupně `↑` / `↓` označuje jako *Stoupá* / *Klesá*.
  - Proti falešnému přepínání při senzorovém šumu je aktivní ochrana: `↑↑` / `↓↓` se zobrazí pouze tehdy, když oficiální API trend hlásí nejvyšší stupeň (`5` nebo `1`), hodnota není zastaralá a historický bod z okna `5–20` minut zpět (nejblíže `15` minutám) rychlost změny potvrzuje.
- **Zúžení intervalu obnovy dat na `1–5 min`**
  - Rozsah volby *Interval obnovy (min)* byl sjednocen na `1–5 min` (výchozí hodnota zůstává `1 min`).
  - Dříve uložené konfigurace s intervalem nad `5 min` se při načtení bezpečně upraví na maximálních `5 min`.
- **Integrovaná kontextová nápověda (`?`) přímo uvnitř Nastavení**
  - Vedle vybraných položek v Nastavení (*Zobrazování trendových šipek* a *Interval obnovy (min)*) přibylo nenápadné tlačítko `?`, které otevírá vestavěný posuvný panel nápovědy přímo v ploše Nastavení bez vyskakovacích oken či otevírání prohlížeče.
  - Nápověda pro trendové šipky obsahuje dynamicky přepočítávanou 7řádkovou přehledovou tabulku rychlostí změny podle aktuálně zvolených jednotek (`mmol/l` nebo `mg/dl`) a z panelu se lze kdykoliv vrátit tlačítkem *← Zpět do nastavení*; při přepnutí karty, spuštění průvodce nebo skrytí/minimalizaci okna se panel automaticky zavře.

## [1.2.9-beta.1] - 2026-12-05
- **Vymazání hlášky po kontrole aktualizací při zavření okna aplikace**
  - Text se stavem kontroly aktualizací v záložce *O aplikaci* (např. *Používáte nejnovější verzi*) se při zavření, skrytí nebo minimalizaci okna automaticky vymaže, aby při příštím otevření nevyvolával dojem, že právě proběhla nová kontrola.
  - Stavová hláška se nově zobrazuje výhradně po ručním kliknutí na *Zkontrolovat aktualizace* při otevřeném okně; automatické denní kontroly na pozadí ani přepnutí beta kanálu ji samovolně nevyplňují (při dostupném vydání nadále zobrazí tlačítko *Stáhnout novou verzi* a panel na kartě *Data*).

## [1.2.8-beta.1] - 2026-12-05
- **Spolehlivá automatická kontrola aktualizací ve 14:00 (včetně beta verzí i probuzení ze spánku)**
  - Denní kontrola aktualizací ve `14:00` lokálního času používá samostatný časovač nezávislý na ručních kontrolách a nově hlídá i probuzení počítače ze spánku (`SystemEvents.PowerModeChanged`), takže se nepropásne ani při spuštěné aplikaci přes noc nebo po uspání notebooku.
  - Ruční kontrola tlačítkem *Zkontrolovat aktualizace* v záložce *O aplikaci* již neblokuje denní kontrolu ve `14:00` (`LastAutoUpdateCheckDate` se zapisuje pouze při úspěšné denní kontrole nebo dostupném vydání).
  - Porovnání verzí nově podporuje plné sémantické porovnání pre-release štítků (např. `1.2.8-beta.1` → `1.2.9-beta.1` → `1.2.9`), takže uživatelé se zapnutými beta verzemi spolehlivě dostávají novější testovací vydání.
- **Tiché oznámení nové verze s přehledem změn přímo na kartě Data**
  - Pokud denní kontrola ve `14:00` nebo změna kanálu najde novou verzi, aplikace tiše připraví oznámení v kartě *Data* namísto grafu bez samovolného otevírání hlavního okna či rušivých bublin — zobrazí se až ve chvíli, kdy okno sami otevřete.
  - Oznámení přehledně vypíše dostupnou verzi, seznam hlavních změn z GitHub Release a modré tlačítko **Stáhnout novou verzi**.
  - Pokud by zároveň čekal přehled novinek po předchozí aktualizaci (`WhatsNewPanel`), automaticky se odsouhlasí a přednost dostane nabídka novější aktualizace.
- **Okamžité vyhodnocení beta kanálu na pozadí a jednotné stažení nejnovější verze**
  - Zaškrtnutí nebo odškrtnutí volby *Zahrnout testovací (beta) verze při kontrole aktualizací* v *Nastavení* okamžitě na pozadí přehodnotí dostupnost vydání bez nutnosti restartu nebo ručního klikání v kartě *O aplikaci*.
  - Tlačítko v záložce *O aplikaci* se při dostupné aktualizaci rovnou přepne na **Stáhnout novou verzi** a po kliknutí vždy během krátké živé kontroly (max. ~3 s) ověří a otevře skutečně nejnovější dostupné vydání, uloží jeho verzi (`DismissedUpdateVersion`) a okamžitě vrátí graf i tlačítko do výchozího stavu.

## [1.2.7-beta.1] - 2026-12-05
- **Plynulý pohyb kurzoru myši bez zadrhávání i po delší prodlevě nad oknem aplikace**
  - Odstraněno krátké skokové zadrhnutí kurzoru myši po 5–10 sekundách nečinnosti při najetí nad kartu *Nastavení*, otevřený rozbalovací seznam nebo kartu *Data* — první pohyb myší po pauze je okamžitě plynulý.
  - Sledování polohy oken bylo omezeno výhradně na hlavní lištu a aktuální cizí okno v popředí (s vynecháním vlastního procesu aplikace), okna používají lehčí vrstvené stíny bez rozostřovacích shaderů a rozbalovací seznamy se otevírají bez zpožďovací animace.
- **Jednoznačný výběr obrazovky (`Obrazovka 1`, `Obrazovka 2`, …) v Nastavení i Průvodci**
  - V sekci *Vlastnosti widgetu* (v *Nastavení* i v *Průvodci prvním spuštěním* při více připojených monitorech) lze zvolit konkrétní displej přesně podle jeho systémového čísla ve Windows 11 — bez duplicitních položek *Hlavní obrazovka* nebo *Všechny obrazovky*.
  - Při prvním spuštění aplikace se automaticky předvybere aktuální primární monitor systému.
- **Plynulé přepínání mezi obrazovkami s různým měřítkem (DPI) a přesné vertikální vystředění**
  - Opraveno zamrznutí okna a zmizení widgetu při přepnutí mezi notebookem a externím (případně hlavním) monitorem s rozdílným měřítkem (DPI).
  - Zpřesněno vertikální vystředění widgetu na hlavní i záložní obrazovce při opakovaném přepínání mezi displeji i při dočasném pádu po odpojení monitoru.
- **Zachování volby odpojeného monitoru, automatický návrat a bezpečné zavření otevřeného okna**
  - Při dočasném odpojení zvoleného monitoru aplikace uloženou volbu zachová (`Obrazovka N (odpojeno)` s možností výběr kdykoliv změnit), widget dočasně vykreslí na hlavní obrazovce a po opětovném připojení jej automaticky vrátí zpět.
  - Při připojení nebo odpojení monitoru se případné otevřené hlavní okno či nabídka alarmu ihned bezpečně zavře (s automatickým zahozením neuložených změn), aby nezůstalo posunuté na nesprávném displeji.
- **Otevírání přehledu novinek, grafu i nabídek vždy přímo nad aktivním widgetem**
  - Hlavní okno (včetně zobrazení přehledu novinek nebo Průvodce ihned po spuštění), graf i nabídka odložení alarmu se otevírají přímo nad aktivním widgetem uvnitř pracovní plochy dané obrazovky — ať je widget vlevo nebo vpravo.
  - Nad oznamovací oblastí u hodin se okna otevírají výhradně při kliknutí na tray ikonu nebo v režimu *Pouze ikona u hodin*.
- **Podpora sekundárních hlavních panelů, skrývání při celé obrazovce na jednotlivých monitorech a spolehlivý start**
  - Plná podpora primární i sekundární lišty Windows 11 (`Shell_TrayWnd` i `Shell_SecondaryTrayWnd`) včetně pravého zarovnání těsně nalevo od hodin a přehledněji uspořádané sekce *Vlastnosti widgetu*.
  - Celoobrazovkové skrývání při hrách a videích funguje nezávisle pouze na monitoru s celoobrazovkovou aplikací a spuštění aplikace je chráněno proti pozastavení procesu během inicializace widgetů.

## [1.1.0-beta.1] - 2026-12-04
- **Nová volba „Zarovnání widgetu na liště“ (*Vlevo* / *Vpravo*) v Nastavení i Průvodci:** Widget lze nyní nativně usadit nejen k levému okraji hlavního panelu Windows 11, ale nově i vpravo těsně nalevo od šipky se skrytými ikonami a oznamovací oblasti (`TrayNotifyWnd`). Pozice se dynamicky přizpůsobuje šířce oznamovací oblasti i aktuální šířce samotného widgetu (např. při změně délky hodnoty nebo skrytí jednotky).
- **Samostatná pole „Odsazení zleva (px)“ a „Odsazení zprava (px)“ s limitem `0–7680 px`:** Horní limit posunu byl navýšen z původních `1200 px` na `7680 px` pro pohodlné umístění i na širokoúhlých či 8K monitorech. Neaktivní směr i výběr zarovnání se v uživatelském rozhraní automaticky zašednou (při zarovnání *Vlevo* je aktivní odsazení zleva, při zarovnání *Vpravo* odsazení zprava s výchozí mezerou `8 px` před šipkou oznamovací oblasti, a v režimu *Pouze ikona u hodin* se oba posuny i zarovnání zamknou).
- **Sjednocené názvosloví zobrazení widgetu:** Volba *Umístění* v *Nastavení* i v *Průvodci prvním spuštěním* byla zpřehledněna na **Zobrazení widgetu** s jasnými možnostmi **Na liště + ikona u hodin**, **Pouze na liště** a **Pouze ikona u hodin**.
- **Zarovnání oken nad pravým okrajem lišty:** Při ukotvení widgetu vpravo se hlavní okno aplikace i nabídka odložení alarmu otevírají zarovnaně nad pravou částí hlavního panelu přímo nad widgetem.

## [1.0.0] - 2026-12-04
- **Automatické zahození neuložených změn při zavření okna:** Pokud uživatel v záložce *Nastavení* upraví libovolná pole (která se okamžitě promítají do živého náhledu) a poté zavře, skryje nebo minimalizuje okno aplikace bez stisknutí tlačítka **Uložit**, všechny neuložené změny se automaticky zahodí a okno, widget na liště i ikona u hodin se ihned vrátí do posledního uloženého stavu.
- **První stabilní veřejné vydání (`v1.0.0`):** Zahrnuje kompletní sadu funkcí a optimalizací z testovacího cyklu (živý náhled Nastavení, sbalovací sekce, 24h cache grafu, okamžité skrytí ve fullscreenu, nulovou zátěž CPU v klidu, volitelnou velikost písma, zabezpečení DPAPI i 6 jazykových mutací).

## [0.18.0] - 2026-11-30
- **Sjednocené písmo v *O aplikaci* a nová volba „Velikost písma“:** V záložce *O aplikaci* jsou nyní všechny popisky nad spodním právním upozorněním (včetně úvodního popisu i údajů o provozovateli) sjednoceny do jednotné velikosti. Do sekce *Obecné, motiv a jazyk* přibyla nová volba **Velikost písma** (**Minimalistická** / **Větší** / **Největší**) s živým náhledem i možností zahození změn, která plynule zvětší celé otevřené okno aplikace (KPI karty, osy grafu, Nastavení, O aplikaci, Průvodce i potvrzení ukončení) bez jakéhokoliv ovlivnění widgetu na liště či ikony u hodin.
- **Obnovení sekce dobrovolné podpory a tlačítko „Otevřít e-mailový klient“:** Jakmile se hlavní okno zavře nebo minimalizuje, blok **Chci projekt podpořit** v *O aplikaci* se automaticky vrátí do výchozího sbaleného stavu. V sekci *Kontakt a zpětná vazba* nově přibylo tlačítko **Otevřít e-mailový klient** s předvyplněným předmětem a adresou `librebar11@jirifrydrych.cz`.
- **Návrat na stejnou záložku po otevření odkazu:** Pokud uživatel z okna aplikace otevře externí odkaz (GitHub, vydání, changelog, stažení aktualizace nebo e-mailového klienta), příští otevření okna se automaticky vrátí na stejnou záložku a pozici posuvníku; při běžném zavření se nadále otevírá karta *Data*.
- **Okamžité skrytí při videu na celou obrazovku a konec pravidelného 1,5s dotazování (`~0 %` CPU v klidu):** Byl odstraněn pravidelný 1,5sekundový časovač (`_anchorTimer`), který způsoboval drobné periodické probouzení procesoru při zavřeném okně. Detekce celoobrazovkového režimu i změn geometrie hlavního panelu nově běží čistě událostně přes Win32 háky (`EVENT_OBJECT_LOCATIONCHANGE` filtrovaný výhradně na okno v popředí, `EVENT_SYSTEM_MINIMIZESTART`, `DisplaySettingsChanged`, `TaskbarCreated`), takže widget mizí i vrací se okamžitě bez sekundového zpoždění a v klidu nezatěžuje CPU.
- **Čistý start widgetu bez probliknutí v rohu obrazovky:** `TaskbarWidgetWindow` se ještě před prvním zobrazením předem spočítá na přesné DPI souřadnice hlavního panelu (`PrePositionForTaskbarLeft`, `WindowStartupLocation="Manual"`, počáteční `Opacity="0"`) a po ukotvení plynule zobrazí, čímž zcela mizí dřívější krátké probliknutí v levém horním rohu `(0, 0)`.
- **Kontrola výpočtu stáří senzoru (`LibreLinkUpClient`):** Ověřeno, že den senzoru se počítá ze skutečného aktivačního času (`sensor.a` v UTC po 24hodinových intervalech, nikoliv od půlnoci), a přidána ochrana proti nulové/chybné hodnotě `sensor.a` či milisekundovému formátu s dohledáním přes `activeSensors`, aby nevalidní údaj neskákal na `den 14/14`.

## [0.17.0] - 2026-11-28
- **Spolehlivé zobrazení widgetu po zavření nabídky Start klikem přímo na hlavní panel:** Vylepšena obnova Z-pořadí v `Win32TaskbarHelper` bez použití systémových volání pro cizí procesy (`OpenProcess`) — přidáno sledování událostí `EVENT_OBJECT_FOCUS`, `EVENT_OBJECT_CLOAKED` / `EVENT_OBJECT_UNCLOAKED`, kontrola kořenového okna přes `GetAncestor`, čtvrtý stupeň zpožděného ukotvení (`950 ms`) a šetrné přeřazení vrstvy přímo pod widget (`SetWindowPos`) bez nechtěného probliknutí.
- **Chytré zobrazení novinek a volba v Průvodci prvním spuštěním:** Přehled novinek po aktualizaci (`WhatsNewPanel`) se nově zobrazuje pouze stávajícím uživatelům po přechodu na vyšší verzi — novým uživatelům při prvním spuštění se nezobrazuje. Zaškrtávátko **Zobrazit přehled novinek po aktualizaci aplikace** přibylo i do posledního kroku Průvodce a posuvník přehledu se zobrazuje jen při přetečení obsahu.
- **Nová sbalovací sekce *Kontakt a zpětná vazba* a sjednocení tlačítek v *O aplikaci*:** Mezi *Nápovědu a tipy* a *Odkazy a podporu dalšího vývoje* přibyla sbalovací sekce **Kontakt a zpětná vazba** (`ExpandAboutContactSection`, výchozí rozbaleno) s e-mailem **librebar11@jirifrydrych.cz** a tlačítkem **Kopírovat e-mail**. Opraven validační filtr odkazu **GitHub projektu** (`https://github.com/frydrychjiri/LibreBar11`) a tlačítko **Vydání a soubory (.exe)** dostalo shodný neutrální styl jako sousední tlačítko.
- **Interaktivní volba dobrovolné podpory a vestavěné QR kódy:** V sekci *Odkazy a podpora dalšího vývoje* jsou aktualizované průvodní texty a kompaktní tlačítko **Chci projekt podpořit**, po jehož kliknutí se zobrazí volby **Podpora v CZK**, **Podpora v EUR**, **Revolut** a povinné údaje o provozovateli. Každá vybraná metoda přehledně nabídne číslo účtu / IBAN (kopírování bez mezer) či Revolut URL s okamžitým potvrzením *✓ Zkopírováno* a vestavěné offline QR kódy pro CZK i Revolut (`Assets/qr-czk.jpg`, `Assets/qr-revolut.jpg`).

## [0.16.0] - 2026-11-27
- **Nižší citlivost bezpečnostních skenerů a posílená ochrana údajů:** Z pomocníka pro hlavní panel Windows byla odstraněna kontrola cizích procesů přes systémová volání jádra (`OpenProcess` / `QueryFullProcessImageName` / `CloseHandle`), které nahradila lehká kontrola názvu třídy okna a atributu viditelnosti (`GetClassName` + `DWMWA_CLOAKED`). Do binární hlavičky `LibreBar11.exe` byla doplněna čistá identifikační metadata sestavení, šifrování hesla přes Windows DPAPI nově používá aplikační entropii s automatickou zpětnou kompatibilitou pro stávající uživatele a citlivé vyrovnávací paměti jsou po použití bezpečně nulovány.
- **Živý náhled v *Nastavení* a tlačítko „Zahodit změny“:** Všechny vzhledové, prahové, alarmové, jazykové i motivové volby v záložce *Nastavení* se nyní okamžitě promítají přímo na hlavní lištu Windows 11, do grafu a do hlavičky ještě před uložením. Vedle tlačítka **Uložit** přibylo nové tlačítko **Zahodit změny** (aktivuje se automaticky po první úpravě a po kliknutí vrátí veškeré hodnoty i živý náhled zpět na poslední uložený stav), přičemž úpravy bez uložení se nezapíší na disk.
- **Potvrzení před ukončením aplikace:** Kliknutí na **Ukončit aplikaci** v *Nastavení* nově otevře přehledný potvrzovací dialog přímo uvnitř okna (lze zrušit tlačítkem *Zůstat* nebo klávesou `Esc`), aby nedošlo k nechtěnému vypnutí sledování glykémie.
- **Přehled novinek po aktualizaci a nové nastavení:** Po aktualizaci aplikace se na kartě *Data* přímo v prostoru grafu jednorázově zobrazí stručný souhrn novinek pro novou verzi s tlačítkem **Rozumím, zobrazit graf**. Chování lze kdykoliv zapnout nebo vypnout novou volbou **Zobrazit přehled novinek po aktualizaci aplikace** v sekci *Obecné, motiv a jazyk*.
- **Tip k rozložení hlavního panelu Windows 11 v Průvodci:** Krok úpravy vlastností widgetu v Průvodci prvním spuštěním nově upozorňuje, že je widget navržen pro výchozí zarovnání ikon hlavního panelu na střed (včetně návodu pro ponechání nebo vypnutí nativních Widgetů Windows) a nabízí přímé tlačítko pro otevření systémového nastavení hlavního panelu (`ms-settings:taskbar`).

## [0.15.0] - 2026-11-25
- **Spolehlivé zobrazení nad nabídkou Start a optimalizace zátěže (`CPU` / `RAM`):** Opraveno schovávání widgetu po stisknutí klávesy Windows nebo kliknutí na tlačítko Start (okna systémové nabídky Start a vyhledávání již nespouštějí falešnou celoobrazovkovou detekci a Z-order se bezpečně obnovuje s horním limitem kontroly bez zacyklení). Současně byla snížena spotřeba procesoru i paměti (vypnutím serverového GC pro lehčí pracovní sadu WPF, uvolňováním nativních Win32 GDI+ ikon, cachováním zmrazených štětců v hlavním okně i grafu, prodloužením nečinných intervalů časovačů a vynecháním vykreslování skryté tray ikony či widgetu podle zvoleného umístění).
- **Nová volba šířky okrajů widgetu, přehlednější Vlastnosti widgetu a čistší stáří na liště:** V sekci *Vlastnosti widgetu* lze nyní vybrat **Okraje widgetu** (**Úzké** `1,0 px` jako výchozí pro čisté zaoblené rohy bez vystouplého lemu, nebo **Standardní** `1,5 px`). Pole bylo přeskupeno do logického pořadí (*Umístění*, *Posun widgetu zleva (px)*, *Velikost widgetu*, *Okraje widgetu*); při volbě *Pouze ikona u hodin* se pole **Posun widgetu zleva (px)** automaticky zašedne. Ze zobrazení stáří hodnoty na hlavní liště byla odstraněna úvodní oddělovací tečka před minutami.
- **Vylepšená karta *Data* a přehlednější graf bez nadbytečných teček:** Graf na kartě *Data* nově vyplňuje dostupný prostor okna, byl odstraněn horní popisný řádek nad grafem, z křivky i spodní osy X byly odstraněny bodové tečky a svislá osa Y se lépe škáluje kolem reálných dat (spodní mez neklesá na `1,0 mmol/l`, pokud naměřená hodnota neklesne pod `2,0 mmol/l`). V kartě *Čas v rozmezí* jsou nízké/vysoké podíly označeny barevnými šipkami (`↓` / `↑`) a karta *Stáří hodnoty* zobrazuje čistý údaj bez slova „před“.
- **Nastavení alarmů a přichycená spodní lišta v *Nastavení*:** Do sekce *Alarmy* přibyla volba **Nechat widget orámovaný v případě časového odložení alarmu** (výchozí vypnuto — po časovém odložení alarmu se rámeček zbarví dynamicky podle aktuální hodnoty pouze tehdy, pokud je tato volba zapnutá; při odložení do návratu do cílového rozmezí se rámeček neaplikuje) a upřesněný popis volby pro celoobrazovkový režim. Spodní lišta s tlačítky **Uložit** a **Ukončit aplikaci** je trvale viditelná i při posouvání sekcí a po uložení zobrazí přímo na tlačítku **„✓ Uloženo“**.
- **Přepracovaná karta *O aplikaci*:** Sekce **Nápověda a tipy** je nyní sbalovací (se zjednodušeným výčtem chytrých funkcí a upravenými popisky beta verzí a aktualizací) a nově se nachází nad sbalovací sekcí **Odkazy a podpora dalšího vývoje**, která obsahuje upřesněné texty pro dobrovolnou podporu přes CZK/EUR QR kódy a IBAN.

## [0.14.0] - 2026-11-25
- **Spolehlivá viditelnost widgetu nad nabídkou Start a přesnější vystředění:** Opraveno občasné schování widgetu za hlavní lištu při otevření a zavření nabídky Start Windows 11 (rozšířené systémové háky a zpožděné ukotvení). Zohlednění horního 1px lemu lišty dále zpřesnilo svislé vystředění widgetu a úprava průhlednosti pozadí i síly rámečku (`1,5 px`) sjednotila plynulé zaoblené rohy u světlého widgetu i při blikání alarmu.
- **Jediná instance aplikace a chytřejší celoobrazovkový režim:** Opětovné spuštění `LibreBar11.exe` již nespustí druhý proces, ale otevře stávající okno aplikace. Zpřesněna detekce celoobrazovkových oken v prohlížečích (např. YouTube bez okrajů) a do sekce *Alarmy* přidána volba **Zobrazit widget přes celou obrazovku při blikajícím alarmu** (výchozí vypnuto).
- **Chytré odložení alarmů, úsporný časovač a aktualizace dat:** Banner aktivního alarmu na kartě *Data* nově nabízí obě tlačítka současně (*Odložit na X min* i *Odložit alarm*). Ruční aktualizace v Nastavení přesně uvádí čas synchronizace (`HH:mm`) a u starších hodnot připojí čas posledního známého měření senzoru. Výchozí formát stáří je nastaven po minutách, časovač stáří šetří prostředky (1 s pouze při otevřeném okně, blikání nebo vteřinovém formátu, jinak 10 s), vylepšena horní i dolní mez osy Y grafu a souhlas s prvním upozorněním (`disclaimerAccepted`) se již po aktualizaci aplikace neopakuje.
- **Přehlednější hlavička, Nastavení a Průvodce:** Dlouhé jméno v horním panelu okna se zkracuje nad 20 znaků a při odpojeném účtu se nezobrazuje žádný zástupný text; přepínač zobrazení jména v posledním kroku průvodce se projevuje okamžitě. V Nastavení se tlačítko **Uložit** při neuložených změnách zvýrazní třetí akcentní barvou (petrolejově zelená) a sekce *Vlastnosti widgetu* řadí *Umístění* před *Velikost widgetu*. Průvodce v Kroku 1 řadí hlavní jazyky *Automaticky*, *Čeština*, *Slovenčina*, *English*, doplňuje upozornění na AI překlady a v kroku widgetu vysvětluje funkci zešednutí starých hodnot (výchozí 15 min).
- **Nová *Nápověda* a přepracovaná karta *O aplikaci*:** Přidána samostatná sekce **Nápověda a tipy** (vysvětlení hodnoty Delta, zešednutí starých dat, zapojení do testovacích beta verzí, denní kontroly aktualizací ve 14:00 i hlavních funkcí), přepracován úvodní blok i patička karty *Data* (`Senzor: den ...`), odstraněn příběh o vzniku aplikace, sekce **Odkazy a podpora dalšího vývoje** je nově sbalovací s informací o připravované dobrovolné podpoře a právní informace byly doplněny o 4. odstavec transparentnosti AI (AI Act).

## [0.13.0] - 2026-11-24
- **Abecední řazení jazyků v Nastavení:** Nabídka jazyků v sekci *Obecné, motiv a jazyk* je nyní po volbě *Automaticky* seřazena přehledně abecedně podle nativního názvu (`Čeština`, `Deutsch`, `English`, `Español`, `Polski`, `Slovenčina`).
- **Hlavní a rozbalovací jazyky v Průvodci prvním spuštěním:** V úvodním kroku průvodce jsou přímo zobrazeny hlavní volby (`Automaticky`, `Čeština`, `English`, `Slovenčina`) jako přehledné tlačítkové štítky s vlaječkou a ostatní jazyky (`Deutsch`, `Español`, `Polski`) jsou úsporně schovány v rozbalovací sekci **Další jazyky** (všech 6 jazykových mutací).
- **Dvojjazyčná dokumentace repozitáře (`README.md`):** Připraven přehledný český i anglický popis aplikace včetně příběhu vzniku, návodu ke stažení, přehledu funkcí a složky `docs/images/` pro nahrání screenshotů.

## [0.12.0] - 2026-11-24
- **Modální upozornění před prvním spuštěním:** Pokud uživatel ještě nepotvrdil podmínky (`disclaimerAccepted`), zobrazí se před načtením widgetu, hlavního rozhraní i připojením ke službě LibreLinkUP povinné dialogové okno s upozorněním (v aktuálním jazyce aplikace nebo automaticky dle jazyka Windows s výchozím anglickým fallbackem). Okno nelze zavřít křížkem, klávesou `Esc` ani `Alt+F4` bez potvrzení a po odsouhlasení se volba trvale uloží do konfigurace včetně verze a časového razítka.
- **Rozšířené právní upozornění na kartě *O aplikaci*:** Původní krátká poznámka byla nahrazena plným textem ve všech 6 jazycích (`cs`, `sk`, `en`, `de`, `pl`, `es`) rozděleným na části *Zdravotní upozornění*, *Ochrana soukromí a zabezpečení dat* a *Ochranné známky*.

## [0.11.0] - 2026-11-23
- **Vertikální vystředění kompaktního widgetu na liště:** Upraveno zarovnání plovoucího widgetu na hlavní lištu Windows 11 s přesností na pixely i vykreslování písma uvnitř kompaktní varianty (`32 px`), takže je nyní svisle přesně na středu lišty i rámečku.
- **Čas aktualizací bez vteřin (`HH:mm`):** Čas poslední aktualizace v okně aplikace i v potvrzení po ručním obnovení se nyní zobrazuje přehledně pouze v hodinách a minutách bez vteřin.
- **Čas aktualizace vlevo, stáří a SN senzoru vpravo:** Spodní lišta karty *Data* nově zobrazuje vlevo jen informaci o poslední aktualizaci a vpravo samostatně údaj o běhu senzoru včetně jeho sériového čísla (`Senzor Den X/14 · SN ...`).
- **Úklid záložky *O aplikaci*:** Ze spodního upozornění na kartě *O aplikaci* byly odstraněny nadbytečné údaje o aktivním pacientovi, dni senzoru a jeho sériovém čísle.

## [0.10.0] - 2026-11-23
- **Kontrola aktualizací na kartě *O aplikaci*:** Vedle aktuální verze (`v0.10.0`) přibylo tlačítko **Zkontrolovat aktualizace**, které ověří nová vydání na GitHubu (`frydrychjiri/LibreBar11`) a při nálezu novější verze nabídne přímé tlačítko pro stažení `LibreBar11.exe`.
- **Denní kontrola na pozadí ve 14:00:** Aplikace jednou denně po 14:00 lokálního času zařízení tiše zkontroluje dostupnost nové verze (pokud byl počítač ve 14:00 vypnutý, provede kontrolu po jeho zapnutí v daný den) a při nalezení aktualizace zobrazí nenápadné upozornění v oznamovací oblasti.
- **Volba testovacích (beta / pre-release) verzí:** V sekci *Obecné, motiv a jazyk* přibylo zaškrtávátko **Zahrnout testovací (beta) verze při kontrole aktualizací** (ve výchozím stavu vypnuto — sleduje jen stabilní vydání).
- **Propojení odkazů na GitHub projektu:** Odkaz na changelog, web projektu i přehled vydání v záložce *O aplikaci* nyní směřuje přímo na repozitář `frydrychjiri/LibreBar11`.

## [0.9.0] - 2026-11-23
- **Hláška přímo u akčního tlačítka:** Po kliknutí na **Aktualizovat hodnotu glykémie** nebo **Odhlásit se** v první sekci nastavení se potvrzovací či chybová zpráva nově zobrazí přímo nad příslušnými tlačítky v sekci *Připojení LibreLinkUP*, nikoliv dole nad tlačítkem *Uložit*.
- **Směr šipek sbalovacích sekcí:** Sbalené sekce v Nastavení nyní ukazují šipkou dolů (rozbalit) a rozbalené sekce šipkou nahoru (sbalit).

## [0.8.0] - 2026-11-21
- **Přehlednější Nastavení se 5 sbalovacími sekcemi:** Všech 5 sekcí v Nastavení (*Připojení LibreLinkUP*, *Vlastnosti widgetu*, *Cílové rozmezí a graf*, *Alarmy*, *Obecné, motiv a jazyk*) lze nově nezávisle sbalit i rozbalit a jejich stav se pamatuje mezi spuštěními.
- **Odhlášení a okamžitá aktualizace přímo v sekci Připojení LibreLinkUP:** Do první sekce přibylo tlačítko **Odhlásit se** (smaže uložené údaje, resetuje relaci a vyčistí widget), volba **Zobrazovat jméno v horním panelu** a přejmenované tlačítko **Aktualizovat hodnotu glykémie**.
- **Krokovací tlačítka `− / +` a tečka i čárka ve všech číselných polích:** Každé číselné pole v Nastavení i Průvodci má nyní ovládací tlačítka `−` a `+` a spolehlivě přijímá desetinnou tečku `.` i čárku `,`. Interval obnovy se nově zadává přehledně v minutách (`1–10 min`).
- **Bezpečné meze cílového rozmezí a alarmů (`1,0–15,0 mmol/l`):** Nelze zadat nulu ani nereálně vysoký limit nad `15,0 mmol/l` (`270 mg/dl`), přičemž osa grafu se nadále automaticky škáluje i pro vyšší naměřené hodnoty.
- **Vylepšený Průvodce prvním spuštěním:** Úvodní krok nyní obsahuje volbu **Spouštět automaticky po startu Windows 11**, výběr motivu i vlaječku a název skutečně rozpoznaného jazyka u volby *Automaticky*. Krok *Cílové rozmezí a alarmy* jasně vysvětluje rozdíl mezi výpočtem TIR a blikáním alarmů, byla odstraněna nadbytečná tlačítka *Přeskočit* i spuštění průvodce z Nastavení a sjednocen název služby **LibreLinkUP**.
- **Opravy kompilace Windows projektu:** Opraveno volání překladu kontextového menu widgetu (`RefreshTranslations`) a předávání parametru velikosti widgetu do `TaskbarWidgetWindow.UpdateDisplay`.

## [0.7.0] - 2026-11-21
- **Nová sekce *Vlastnosti widgetu* a zpřehlednění Nastavení:** Nastavení je nově přehledně rozděleno do samostatných logických sekcí (*Připojení LibreLinkUp*, *Vlastnosti widgetu*, *Cílové rozmezí a graf*, *Alarmy a blikání na liště*, *Obecné, motiv a jazyk*).
- **Velikost widgetu a odstranění mezery na širokoúhlých monitorech:** Opraveno zbytečné roztahování mezery mezi hodnotou/jednotkou a trendovou šipkou u širokých monitorů (`SizeToContent="Width"`). Nově lze volit mezi velikostí **Standardní** a menší úspornější variantou **Kompaktní**.
- **Samostatné ovládání prvků na liště:** Přidána možnost skrýt jednotku na liště (**Zobrazovat jednotku (`mmol/l` / `mg/dl`)** s dynamickým názvem dle zvolených jednotek), skrýt stáří hodnoty (**Zobrazovat stáří hodnoty**) a samostatně zapínat či vypínat **Zešednout text při staré hodnotě** spolu s výběrem minut do zešednutí.
- **Ovládání blikání alarmů:** V sekci alarmů je jasně dostupná volba **Blikat při překročení prahů alarmu** pro uživatele, kteří preferují klidné barevné zvýraznění bez blikání.
- **6 jazyků s automatickou detekcí Windows 11 a vlaječkami:** Celá aplikace (widget, hlavní okno, menu alarmu i kontextové menu v oznamovací oblasti) nově podporuje **češtinu, slovenštinu, polštinu, angličtinu, němčinu a španělštinu** včetně automatického rozpoznání jazyka operačního systému (`Automaticky (dle Windows)`) a ostrých vektorových vlaječek v nabídce jazyků.
- **Nový Průvodce prvním spuštěním (2 fáze):** Při prvním spuštění vás průvodce nejprve ve dvou rychlých krocích provede volbou jazyka, motivu a jednotek a připojením účtu LibreLinkUp, načež se na liště okamžitě zobrazí aktuální glykémie. Následně nabídne volitelnou krátkou prohlídku vlastností widgetu, rozmezí/alarmů a grafu s živým náhledem na liště; průvodce lze kdykoliv znovu spustit z Nastavení.

## [0.6.0] - 2026-11-19
- **Vícerozlišená ikona aplikace (`app.ico`):** Nahraný grafický motiv aplikace se senzorem a widgetem lišty byl zarovnán na čtvercový formát a převeden do nativní Windows ikony se 7 rozlišeními (`256×256`, `128×128`, `64×64`, `48×48`, `32×32`, `24×24`, `16×16` RGBA) pro ostré zobrazení v Průzkumníku, na ploše i při vysokém DPI.
- **Ikona přímo uvnitř `LibreBar11.exe` a oken aplikace:** Ikona je nyní vložena nejen jako systémová ikona `.exe` souboru, ale i jako vestavěný WPF zdroj (`Resource`) uvnitř samostatného souboru, takže se spolehlivě zobrazuje v záhlaví hlavního okna i na kartě *O aplikaci*.

## [0.5.0] - 2026-11-19
- **Název procesu a `.exe` souboru sjednocen na `LibreBar11`:** Ve Správci úloh i po sestavení nyní aplikace nese název `LibreBar11` (`LibreBar11.exe`) a automaticky přenáší dříve uložené nastavení ze složky `LibreTaskbar`. Přibyla výchozí ikona `app.ico` připravená ke snadné náhradě vlastní ikonou.
- **Kompletní světlý i tmavý režim celého GUI:** Při volbě světlého motivu (nebo automatického přepnutí podle Windows) se nyní přebarví nejen widget na liště, ale kompletně celé okno — záložky Data, Nastavení, O aplikaci i menu alarmu.
- **Zešednutí zastaralých hodnot při výpadku:** Pokud jsou data starší než uživatelem nastavená doba (výchozí 15 minut), widget na liště, ikona u hodin i přehled automaticky zešednou do dobře čitelného odstínu.
- **Chytřejší graf glykémie a cílové rozmezí:** Osa Y se dynamicky přizpůsobuje reálným hodnotám (včetně extrémně vysokých hodnot), na časové ose přibyly hodinové značky/tečky a délku grafu lze plynule měnit v rozsahu 1–24 hodin krokem po 1 hodině. Cílové rozmezí lze nově nastavit samostatně nezávisle na prazích alarmů.
- **Formát stáří hodnoty a čistší dashboard:** V Nastavení lze zvolit zobrazení stáří hodnoty po minutách (výchozí, např. `0 m`) nebo po vteřinách (`23 s`), případně kdykoliv upravit odsazení widgetu zleva (`Posun zleva`). Z přehledu bylo odstraněno sériové číslo senzoru pod stářím i tečka před textem `V cílovém rozmezí`.
- **Nová záložka „O aplikaci“ a úklid ovládání:** Do horní lišty přibyla třetí záložka *O aplikaci* s klikací verzí `v0.5.0` a připravenými sekcemi pro web a podporu. Tlačítko *Obnovit data* se přesunulo do Nastavení mezi *Uložit* a *Ukončit aplikaci*.
- **Opravy alarmů, varování při buildu a úspora paměti:** Opraveno oříznutí textu v menu alarmu (`AlarmMenuWindow`), při časovém odložení alarmu se v banneru zobrazí přesný čas konce bez tlačítka pro nechtěné trvalé odložení. Odstraněna varování kompilátoru (`CS0414`, `WFAC010`) a omezeno zbytečné překreslování GDI+/WPF štětců pro nižší zátěž paměti.

## [0.4.0] - 2026-11-19
- **Stabilní widget bez probliknutí:** Přidána ochrana Z-orderu přes Win32 `SetWinEventHook`, takže plovoucí widget vlevo na liště po otevření a zavření okna ani po kliknutí na hlavní panel neproblikne.
- **Chytré menu při blikajícím alarmu:** Kliknutí na blikající widget nebo ikonu u hodin nyní otevře nabídku se třemi možnostmi — *Odložit alarm* (do návratu do rozmezí), *Odložit alarm na X min* (s konfigurovatelnou dobou v Nastavení a automatickým znovu-rozblikáním po vypršení) a *Otevřít LibreBar11*.
- **Přirozenější vzhled a ovládání okna:** Nahrazen posuvník tenkou zaoblenou verzí, opraven oříznutý stín pod oknem, sjednocena výška všech vstupních polí a selectboxů a přidáno zavírání dashboardu kliknutím kamkoliv mimo okno.
- **Vylepšený tok Nastavení a prvního spuštění:** Při úplně prvním spuštění aplikace rovnou otevře Nastavení s tlačítkem *Uložit a připojit*; po úspěšném připojení se sekce *Připojení LibreLinkUp (účet sledujícího)* automaticky sbalí, tlačítko se změní na *Uložit* a po uložení zůstává uživatel na kartě Nastavení.
- **Nové volby a jemnější CTA:** Přidána možnost skrýt jméno v horním panelu, použita decentnější ocelově modrá barva hlavních tlačítek pro světlý i tmavý režim a sjednoceny popisky (*Alarm nízké/vysoké glykémie*, jednotky *mmol/l* a *mg/dl*).

## [0.3.0] - 2026-11-18
- **Okno ve stylu Windows 11:** Přepracovány ovládací prvky a hlavička do zaobleného Fluent designu s přepínačem záložek **Data** (plný přehled hodnot, trendu, času v rozmezí a grafu) a **Nastavení**.
- **Trvalá viditelnost po `Alt+Tab`:** Widget na levé straně lišty získal příznaky `WS_EX_NOACTIVATE` a `HWND_TOPMOST`, aby po přepínání oken přes `Alt+Tab` nemizel.
- **Stáří naměřené hodnoty:** Na lištu i do přehledu přidán živý odpočet stáří posledního měření ze senzoru.
- **Blikající alarmy a jejich potvrzení:** Přidáno nastavení prahů alarmů, přepínač blikání při překročení limitu a možnost alarm potvrdit, aby při dalším vysokém měření přestal blikat.

## [0.2.0] - 2026-11-18
- **Aktualizace protokolu LibreLinkUp:** Nasazena aktuální hlavička klienta (`v4.17.0`) a povinná SHA-256 hlavička `Account-Id` odvozená z ID přihlášeného uživatele.
- **Automatická detekce regionu:** Zaveden výchozí globální host `auto` s automatickým vícenásobným přesměrováním na správný regionální server (`eu`, `eu2`, `de` apod.).
- **Česká diagnostika chyb:** Doplněno srozumitelné hlášení příčin selhání (dočasné uzamčení účtu `429`, nutné potvrzení podmínek / MFA `4`, neplatné údaje nebo jiný než účet sledujícího `2`).

## [0.1.0] - 2026-11-18
- **Zobrazení glykémie na liště Windows 11:** Vytvořena nativní `.NET 8 WPF` aplikace kombinující plovoucí widget vlevo na hlavní liště a dynamickou ikonu v oznamovací oblasti u hodin (System Tray).
- **Bezpečné čtení dat ze senzoru Libre 2+:** Implementováno přihlášení přes účet sledujícího LibreLinkUp a bezpečné lokální ukládání hesla šifrovaného pomocí Windows DPAPI.
- **Sestavení samostatného spustitelného souboru:** Přidán projektový základ a jednoklikací skript `build-exe.bat` pro kompilaci do samostatného `.exe` souboru.
