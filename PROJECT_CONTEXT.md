# PROJECT_CONTEXT.md — Technická a designová paměť projektu LibreBar 11

> **Závazné pravidlo:** Tento soubor a `CHANGELOG.md` musí být přečteny před každou další úpravou kódu nebo vzhledu a aktualizovány ihned po dokončení sady požadavků.

---

## 1. Aktuální verze a pravidla verzování

- **Aktuální verze aplikace:** `v0.17.0`
- **Schéma verzování:** Výhradně `v0.x.0` (patch číslo vždy zůstává `0`, tj. `v0.1.0`, `v0.2.0`, …, `v0.16.0`, `v0.17.0`, …).
- **Pravidlo povyšování:** Každý nový uživatelský prompt (i kdyby obsahoval 10–20 dílčích úprav) je **jedna ucelená sada změn** a povyšuje minor verzi **přesně o jeden krok** (`v0.x.0` → `v0.(x+1).0`). Nikdy se nevytváří více verzí na jeden prompt ani samostatná verze pro jednotlivé body.
- **Pravidlo pro `CHANGELOG.md`:** `CHANGELOG.md` popisuje **výhradně změny samotné aplikace pro Windows 11** (`LibreBar 11`). Nikdy do něj neuvádět zmínky o webovém dashboardu, webovém simulátoru ani exportním rozhraní, protože changelog je určen koncovým uživatelům Windows aplikace.

### Závazný pracovní postup pro každý budoucí prompt
1. Přečíst `PROJECT_CONTEXT.md` a zohlednit historii v `CHANGELOG.md`.
2. Ověřit, že plánované změny nenarážejí na známé slepé uličky, neporušují designový styl a navazují na existující architekturu.
3. Implementovat kompletní sadu požadavků a povýšit verzi přesně o jeden minor krok (`v0.x.0` → `v0.(x+1).0`).
4. **Povinně aktualizovat všechny 6 jazykových mutací** (`cs`, `sk`, `pl`, `en`, `de`, `es`) v `src/utils/localizationGeneratorCs.ts` i `src/utils/appTranslations.ts` u jakéhokoliv nového textu, popisku, chybové hlášky nebo funkce.
5. Zapsat novou verzi a lidsky čitelné shrnutí do `CHANGELOG.md` (nejnovější verze nahoře, pouze pro Windows aplikaci) a doplnit nová poučení, pravidla nebo změněnou verzi do `PROJECT_CONTEXT.md`.

---

## 2. Design System a jednotný styl (UI/UX)

### Jazyk, závazná terminologie a 6jazyčná lokalizace
- **Podporované jazyky (6 mutací + autodetekce, abecední řazení v Nastavení):** po volbě **`Automaticky (<rozpoznaný jazyk>)`** (`auto`) následují jazyky abecedně podle nativního názvu: `cs` (`Čeština`), `de` (`Deutsch`), `en` (`English`), `es` (`Español`), `pl` (`Polski`), `sk` (`Slovenčina`). Autodetekce čte `CultureInfo.CurrentUICulture` / `InstalledUICulture` s fallbackem `en` a vykresluje vlaječku i nativní název skutečně rozpoznaného jazyka.
- **Výběr jazyka v Průvodci prvním spuštěním:** V Kroku 1 průvodce jsou přímo viditelné jen hlavní volby v pořadí **`Automaticky`**, **`Čeština`**, **`Slovenčina`**, **`English`**; méně časté jazyky (`Deutsch`, `Español`, `Polski`) jsou v rozbalovací sekci **`Další jazyky`** (`WizMoreLanguages`, rozbalí se automaticky, pokud je některý z nich již aktivní). Pod výběrem jazyka je krátké upozornění na překlady vytvořené s pomocí AI (`WizAiLangDisclaimer`).
- **Závazné pravidlo synchronizace překladů:** Při **každé budoucí úpravě funkcí, popisků, nabídek, tlačítek, tooltipů či chybových hlášek** musí být nové/změněné textové klíče doplněny do **všech 6 jazyků** zároveň v `src/utils/localizationGeneratorCs.ts` (`Services/LocalizationService.cs`) i `src/utils/appTranslations.ts`. Nikdy nenechávat text natvrdo v kódu XAML/C#/TSX bez klíče `L.T(...)`.
- **Vlaječky zemí:** Místo barevně nespolehlivých Unicode emoji vlajek se vždy vykreslují ostré vektorové ikony (`Services/LocalizationService.CreateFlagIcon` ve WPF a `CountryFlagIcon.tsx` na webu).
- Název aplikace a spustitelného procesu: **`LibreBar 11`** / **`LibreBar11.exe`** (nikdy `LibreTaskbar`); služba pro čtení hodnot se vždy píše **`LibreLinkUP`** (s velkými `UP` v uživatelských textech; názvy C# tříd/souborů a API hlavičky zůstávají interně `LibreLinkUpClient`).
- Jednotky glykémie vždy malým `l`: **`mmol/l`** a **`mg/dl`** (nikdy `mmol/L` ani `mg/dL`).
- Označení sekundárního účtu: **`účet sledujícího`** (malé `s`, nikdy `účet Sledujícího`).
- Názvy prahů alarmů: **`Alarm nízké glykémie (mmol/l)`** a **`Alarm vysoké glykémie (mmol/l)`**; samostatně vedle nich stojí **`Cílové rozmezí od / do`**.
- Texty odložení alarmu:
  - **`Odložit alarm`** *(do návratu do cílového rozmezí)*
  - **`Odložit alarm na X min`** *(s nastavitelnou dobou odložení a automatickým znovu-rozblikáním)*
  - **`Otevřít LibreBar 11`**
- Stav v normě na dashboardu se píše čistě jako **`V cílovém rozmezí`** (bez úvodní tečky `●`) a pod KPI kartou **Stáří hodnoty** se nezobrazuje sériové číslo senzoru.

### Barevná paleta a plný Světlý / Tmavý režim
- **Primární CTA (sdílená pro světlý i tmavý režim):** tlumená ocelově modrá `#2D5F8B` (hover `#3770A3` ve WPF / `#244E73` na webu, stisk `#244E73`, jemné ohraničení `#4782B5`, text `#F8FAFC` / `#FFFFFF`). Nepoužívat ostrou černou `#000000` ani neonovou `#0EA5E9` na tlačítka uložení.
- **3. CTA barva pro neuložené změny v Nastavení (`Win11DirtySaveButton`):** Pokud uživatel v záložce *Nastavení* upraví libovolné pole a ještě neuložil, tlačítko **`Uložit`** přejde do hlubší petrolejové (`#0F766E`, hover `#0D9488`, okraj `#14B8A6`) a po uložení se vrátí zpět na `#2D5F8B`. Tlačítka Průvodce zůstávají vždy `#2D5F8B`.
- **Tmavý motiv (`Dark`, celá aplikace včetně `FlyoutWindow` a `AlarmMenuWindow`):** okno `#181C24`, hlavička a karty `#1E232D`, vstupy/graf `#141820`, okraje `#2D3442` / `#30FFFFFF`, primární text `#F8FAFC`, sekundární `#94A3B8`.
- **Světlý motiv (`Light`, celá aplikace včetně `FlyoutWindow`, `AlarmMenuWindow` i widgetu):** okno `#F8FAFC`, hlavička a karty `#FFFFFF`, vstupy `#FFFFFF`, subpanely/graf `#F1F5F9`, okraje `#CBD5E1` / `#E2E8F0`, primární text `#0F172A`, sekundární `#64748B`.
- **Zešednutí starých hodnot (`AgeMinutes >= StaleMinutes`, výchozí 15 min):** widget na liště i ikona u hodin přecházejí do čitelné šedé (`#94A3B8` v tmavém / `#64748B` ve světlém motivu).
- **Sémantické glykemické stavy (dle Cílového rozmezí):**
  - V cílovém rozmezí: `#10B981` (WPF) / `#059669` (web)
  - Vysoká glykémie: `#F59E0B` (WPF) / `#D97706` (web)
  - Nízká / kriticky nízká glykémie: `#F43F5E` (WPF) / `#E11D48` a `#DC2626` (web)

### Typografie a metriky prvků
- **Web:** `Plus Jakarta Sans` pro UI texty, `IBM Plex Mono` (`font-mono tabular-nums`) pro glykemické hodnoty, delty, stáří hodnoty a technické štítky.
- **Windows 11 WPF:** `Segoe UI`; všechna vstupní pole a rozbalovací seznamy (`TextBox`, `PasswordBox`, `ComboBox`, stepper `− / +`) v **Nastavení** musí mít jednotnou výšku `34 px`.

### Chování a rozvržení oken (Windows 11 & Simulátor)
- **Hlavní flyout okno (`FlyoutWindow`):**
  - Zaoblené rohy (`CornerRadius="12"`), vnější `Margin="16"` pro neuseknutý měkký stín (`BlurRadius="14"`, `ShadowDepth="2"`, `Opacity="0.26"`).
  - Segmentové záložky **Data** | **Nastavení** | **O aplikaci** v horní liště; volitelné zobrazení jména pacienta v hlavičce (`ShowPatientNameInHeader`, zkrácení nad 20 znaků s `...`, skryto při odpojení — bez natvrdo zadaného `Libre 2+`).
  - Jemný tenký zaoblený `ScrollBar` (`Width="6"`, `CornerRadius="3"`).
  - **Light-dismiss:** okno se zavírá jak křížkem, tak kliknutím kamkoliv mimo něj (`Deactivated`).
  - Všechny tematické barvy v `FlyoutWindow.xaml` a `AlarmMenuWindow.xaml` jsou definovány přes `{DynamicResource ...Brush}` a přepínány centrálně v `ApplyTheme(bool isDark)`.
- **Záložka Data & graf:**
  - Tlačítko **`Aktualizovat hodnotu glykémie`** NENÍ v patičce karty *Data* ani ve spodní liště *Nastavení*, ale přímo v sekci **1. Připojení LibreLinkUP** vedle tlačítka **`Odhlásit se`**; hláška po ruční aktualizaci používá skutečný čas synchronizace (`HH:mm`), a pokud je hodnota starší než `PollIntervalSeconds`, doplní `(Poslední známá hodnota v: HH:mm)`.
  - **Časy aktualizací globálně bez vteřin (`HH:mm`):** Čas poslední aktualizace v patičce karty *Data* i potvrzovací hláška po ruční aktualizaci používají výhradně hodiny a minuty (`HH:mm`).
  - **Rozdělená patička karty *Data*:** Vlevo zůstává pouze stav/čas aktualizace (`Aktualizováno HH:mm`), vpravo se samostatně zobrazuje stáří senzoru a jeho sériové číslo (`Senzor: den X/14 · SN ...`).
  - **Bez tečky před stářím na liště a bez bodových teček v grafu:** Na liště se stáří vykresluje čistě bez úvodní tečky (`0 m`). Karta *Data* nezobrazuje nadpis nad grafem, zvětšuje plátno grafu na celou zbývající plochu (`TrendCanvas` bez teček na křivce i bez teček hodin na ose X), má těsnější škálování osy Y (spodní mez >= `2,0 mmol/l` / `36 mg/dl`, pokud reálná hodnota neklesne níž, bez umělého roztažení o prahy alarmů), v kartě TIR používá zelenou `↓` a oranžovou `↑` (`↓ X % · ↑ Y %`) a v kartě *Stáří hodnoty* zobrazuje text bez předpony „před“ (`age.NoPrefix`).
  - Graf podporuje nastavitelný rozsah **`1–24 h`** (výchozí `12 h`, stepper `− / +`) a svislé hodinové vodící čáry bez teček na ose X.
  - Banner aktivního alarmu nabízí obě možnosti současně (**`Odložit na X min`** i **`Odložit alarm`**); pokud je aktivní časové odložení (`snoozeUntil`), zobrazí přesný čas konce (`do HH:mm`) a tlačítka odložení skryje.
- **Záložka Nastavení (všech 5 sekcí jako rozbalovací `Expander` s uloženým stavem + přichycená spodní lišta):**
  - Všechna číselná pole v Nastavení i Průvodci mají krokovací tlačítka **`− / +`** a akceptují jak tečku `.`, tak čárku `,` jako desetinný oddělovač.
  - Meze pro **Cílové rozmezí** i **Alarmy** jsou bezpečně omezeny na **`1,0–15,0 mmol/l`** (**`18–270 mg/dl`**), aby nešla zadat `0` ani nesmyslně vysoká mez.
  - **Šipky sbalovacích sekcí:** U sbalené sekce směřuje šipka vždy **dolů**, u rozbalené sekce **nahoru** (`Win11Expander` v WPF i v simulátoru).
  - **Umístění stavových hlášek v Nastavení:** Hlášky z akcí v první sekci (*Aktualizovat hodnotu glykémie*, *Odhlásit se*) se zobrazují lokálně přímo nad tlačítky této sekce (`ConnectionActionNotice`). Potvrzení uložení nastavení se již nezobrazuje nad tlačítkem *Uložit*, ale přímo uvnitř přichyceného tlačítka **`Uložit`** jako **`✓ Uloženo`** (`BtnSaved`) po dobu ~`2,5 s` (při jakékoliv úpravě se okamžitě vrátí zpět).
  1. `Připojení LibreLinkUP (účet sledujícího)` (po připojení automaticky sbaleno, při odpojení rozbaleno; obsahuje E-mail, Heslo, Region, **`Zobrazovat jméno v horním panelu`**, lokální oznamovací proužek **`ConnectionActionNotice`**, **`Aktualizovat hodnotu glykémie`** a **`Odhlásit se`**)
  2. `Vlastnosti widgetu`: `Umístění` (při volbě `Pouze ikona u hodin` se zašedne a zablokuje posun), **`Posun widgetu zleva (px)`**, `Velikost widgetu` (`Standardní` vs `Kompaktní`), **`Okraje widgetu`** (`Úzké` `1,0 px` výchozí vs `Standardní` `1,5 px`), `Zobrazovat jednotku (mmol/l)` / `(mg/dl)`, `Zobrazovat stáří hodnoty`, `Zešednout text při staré hodnotě`, `Formát stáří hodnoty` (výchozí **`Po minutách`**), `Zešednutí starých dat po (min)`.
  3. `Cílové rozmezí a graf`: `Jednotky`, **`Interval obnovy (min)`** (`1–10 min` celočíselně), `Cílové rozmezí od / do` a `Délka grafu (1–24 h)`.
  4. `Alarmy`: `Alarm nízké glykémie`, `Alarm vysoké glykémie`, `Odložení alarmu (min)`, `Blikat při překročení prahů alarmu`, **`Zobrazit blikající widget s alarmem při spuštěné aplikaci přes celou obrazovku`** (`ShowOverFullscreenOnAlarm`, výchozí `false`), **`Nechat widget orámovaný v případě časového odložení alarmu`** (`KeepBorderOnTimedSnooze`, výchozí `false`; barva je dynamická dle cílového rozmezí a při odložení do návratu do rozmezí se neaplikuje).
  5. `Obecné, motiv a jazyk`: `Jazyk aplikace` (6 jazyků + vlaječky + autodetekce s rozpoznanou vlaječkou/názvem), `Motiv aplikace`, `Spouštět automaticky po startu Windows 11`, **`Zahrnout testovací (beta) verze při kontrole aktualizací`** (`IncludeBetaUpdates`, výchozí `false`). *(Tlačítko pro ruční spuštění průvodce v Nastavení není.)*
  - Spodní lišta Nastavení je trvale přichycena (`Grid.Row="1"`) pod `ScrollViewer`em a obsahuje pouze **`Uložit`** / **`Uložit a připojit`** a **`Ukončit aplikaci`**.
  - *Úplně první spuštění (povinný právní souhlas `disclaimerAccepted`):* Ještě před vytvořením hlavního rozhraní (`FlyoutWindow`, `TaskbarWidgetWindow`, `NotifyIcon`) a před připojením k LibreLinkUP se zobrazí modální okno `DisclaimerDialogWindow` (bez tlačítka zavření křížkem, s blokováním `Esc` i `Alt+F4` v aktuálním nebo autodetekovaném jazyce Windows s fallbackem `en`). Po potvrzení uloží `disclaimerAccepted = true`, `disclaimerVersion` a `disclaimerAcceptedAtUtc` do `config.json` a po dalších aktualizacích aplikace se již neopakuje.
  - *První spuštění (nebo nedokončený onboarding):* automaticky otevírá 2fázového **Průvodce prvním spuštěním** (`WizardPanel`): Fáze 1 (Krok 1 Jazyk s rozpoznanou vlaječkou + AI poznámka + Motiv + Jednotky + Autostart Windows 11; Krok 2 Připojení účtu LibreLinkUP s okamžitým zobrazením glykémie na liště), Fáze 2 (Krok 3 Potvrzení + volitelná 3kroková prohlídka bez tlačítek *Přeskočit*: Vlastnosti widgetu vč. vysvětlení zešednutí po 15 min / Cílové rozmezí pro TIR a Alarmy pro blikání / Graf, interval obnovy, živé přepínání jména v hlavičce a přepínač *Zobrazit přehled novinek po aktualizaci*). Na úplném prvním spuštění se `WhatsNewPanel` nikdy nezobrazuje (`SetWhatsNewPending(false)` v `StartWizard` + uložení `LastSeenChangelogVersion`).
- **Záložka O aplikaci & Aktualizace (`frydrychjiri/LibreBar11`):**
  - Horní karta zobrazuje v 1. řádku ikonu, název, klikací verzi **`v0.17.0`** (odkaz na `CHANGELOG.md` na GitHubu) a tlačítko **`Zkontrolovat aktualizace`**, ve 2. řádku přes celou šířku popis aplikace a 3. stavový řádek je skrytý (`Collapsed`), dokud uživatel nespustí kontrolu nebo není dostupná aktualizace.
  - Následuje sbalovací sekce **`Nápověda a tipy`** (`ExpandAboutHelpSection`, výchozí `true`), nová sbalovací sekce **`Kontakt a zpětná vazba`** (`ExpandAboutContactSection`, výchozí `true`, e-mail `librebar11@jirifrydrych.cz` s tlačítkem kopírování), pod ní sbalovací sekce **`Odkazy a podpora dalšího vývoje`** (`ExpandAboutLinksSection`, výchozí `true`) se sjednocenými neutrálními tlačítky **GitHub projektu** + **Vydání a soubory (.exe)**, aktualizovanými texty, kompaktním tlačítkem **Chci projekt podpořit** (po kliknutí se uzamkne a odhalí volby **Podpora v CZK** / **Podpora v EUR** / **Revolut**, kopírovací tlačítka vč. IBAN bez mezer, vestavěné QR obrázky `Assets/qr-czk.jpg` + `Assets/qr-revolut.jpg` a povinné údaje o provozovateli), a nakonec **4odstavcové právní upozornění** (*Zdravotní upozornění*, *Ochrana soukromí a zabezpečení dat*, *Ochranné známky*, *Transparentnost využití umělé inteligence (AI Act)*) v aktivním jazyce aplikace. Údaje o aktivním pacientovi, dni senzoru, SN senzoru ani blok *Jak aplikace vznikla* se na kartě *O aplikaci* nezobrazují.
  - **Denní kontrola ve 14:00 lokálního času zařízení:** `App.OnOneSecondTick` kontroluje `DateTime.Now.Hour >= 14` vůči uloženému `LastUpdateCheckLocalDate` (`yyyy-MM-dd`) a jednou denně tiše ověří `https://api.github.com/repos/frydrychjiri/LibreBar11/releases`. Případné `HTTP 404` u soukromého repozitáře tiše ignoruje bez obtěžování uživatele; při dostupné aktualizaci zobrazí systémovou notifikaci (balloon tip) a odkaz na kartě *O aplikaci*.
  - **Validace URL aktualizací:** Otevírají se výhradně odkazy odpovídající kořeni repozitáře `https://github.com/frydrychjiri/LibreBar11` nebo začínající `https://github.com/frydrychjiri/LibreBar11/` či `https://objects.githubusercontent.com/`.
- **Kliknutí na widget / Tray ikonu při blikajícím alarmu:**
  - Otevře širší `AlarmMenuWindow` (`Width="368"`, `TextWrapping="Wrap"`) podporující světlý i tmavý motiv se 3 volbami: *Odložit alarm*, *Odložit alarm na X min*, *Otevřít LibreBar 11*.

---

## 3. Poučení a slepé uličky (Lessons Learned & Pitfalls)

1. **Windows 11 nepodporuje DeskBands na hlavní liště:** Řešeno bezrámečkovým WPF `Topmost` oknem (`WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`) nad `Shell_TrayWnd` + automatickým skrytím při fullscreenu (`SHQueryUserNotificationState`) + GDI+ `NotifyIcon`.
2. **Mizení a probliknutí widgetu po `Alt+Tab` nebo kliknutí na lištu:** Řešeno Win32 `SetWinEventHook` + kontrolou Z-orderu přes `GetWindow(..., GW_HWNDPREV)` se statickým delegátem.
3. **Závodní stav při `Deactivated` vs. klik na widget:** Řešeno `LastDeactivatedUtc` s ochranným oknem `250 ms`.
4. **Oříznutý stín a zanořený `ContentPresenter` v WPF:** `Margin="16"` + čistý `Content="{TemplateBinding Header}"` na `ToggleButton`.
5. **Varování při kompilaci `WFAC010` a `CS0414`:**
   - *Problém:* Kombinace `<UseWindowsForms>true</UseWindowsForms>` v `.csproj` a `<dpiAware>`/`<dpiAwareness>` v `app.manifest` spouští varování `WFAC010`; nepoužité pole `_isAccountConnected` v `App.xaml.cs` zase spouští `CS0414`.
   - *Řešení:* DPI v `.csproj` nastavit přes `<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>`, odstranit DPI elementy z `app.manifest` a smazat nepoužívané pole v `App.xaml.cs`.
6. **Optimalizace RAM (~90 MB) a GDI+ alokací:**
   - *Problém:* Každosekundové překreslování Tray `Bitmap` + `GetHicon()` a vytváření nových `SolidColorBrush` objektů v WPF zatěžuje GC i paměť, i když se v minutovém režimu zobrazený text 59 sekund ze 60 nemění.
   - *Řešení:* Používat `.Freeze()` na statické i tematické WPF štětce a v `App.RenderTaskbarAndTrayOnly()` držet textový podpis stavu (`_lastWidgetSignature`, `_lastTraySignature`), takže se GDI+ ikona i WPF prvky překreslí jen při skutečné změně.
7. **Přechod ze staršího názvu `LibreTaskbar` na `LibreBar11`:**
   - Při přejmenování složky v `%AppData%` a klíče v registru `Run` musí `AppConfig.Load()` jednorázově načíst i původní `%AppData%\LibreTaskbar\config.json` a `SetAutoStart` smazat starý klíč `"LibreTaskbar"`, aby uživatel po aktualizaci nepřišel o uložené přihlašovací údaje.
8. **Vlastní vícerozlišená ikona (`app.ico`) v režimu `PublishSingleFile=true`:**
   - *Problém:* Zdrojové PNG (`1062×1053`) nebylo přesně čtvercové a `<ApplicationIcon>app.ico</ApplicationIcon>` samotné zapisuje ikonu jen do Win32 prostředků `.exe`, nikoliv vedle něj do `AppContext.BaseDirectory`, takže WPF `FlyoutWindow` by si z disku ikonu nenačetla.
   - *Řešení:* PNG vycentrovat průhledně na `1062×1062` a převést přes ImageMagick na 7-vrstvou `.ico` (`256, 128, 64, 48, 32, 24, 16 px`, `/public/app.ico` + `src/utils/appIconData.ts`). V `.csproj` přidat `<Resource Include="app.ico" />` a v `FlyoutWindow` načítat `pack://application:,,,/app.ico` (se zálohou na soubor vedle `.exe`).
9. **Escapování v generátoru a runtime prostředí bez kompilátoru Windows:**
   - Vždy zdvojovat `\\` v template literálech `windowsProjectGenerator.ts` a nikdy nepředstírat sestavení `.exe` na Linux serveru.
10. **Velká mezera před trendovou šipkou na širokoúhlých monitorech & průvodce při `Alt+Tab`:**
   - *Problém:* Pevné `Width` + `<ColumnDefinition Width="*" />` v `TaskbarWidgetWindow.xaml` způsobovalo na širokých/high-DPI monitorech zbytečnou mezeru mezi hodnotou glykémie/jednotkou a trendovou šipkou. Zároveň `FlyoutWindow.Deactivated` by při přepnutí uživatele do prohlížeče (např. pro zkopírování hesla) nečekaně zavřel Průvodce prvním spuštěním.
   - *Řešení:* `TaskbarWidgetWindow` používá `SizeToContent="Width"` (`MinWidth="68"`) + horizontální `StackPanel` s přesně definovanými rozestupy pro režim `Standard` (`Height=38`) a `Compact` (`Height=32`). `FlyoutWindow.Deactivated` je potlačen při aktivním režimu `_isWizardActive`.
11. **Oprava podpisu metod `TaskbarWidgetWindow` a ochrana stavu `Expander` při přepínání záložek:**
   - *Problém:* V `App.xaml.cs` z předchozí refaktorizace zůstalo volání neexistující metody `_widget.RefreshMenuTexts()` (správně `RefreshTranslations()`) a prohozené parametry `_widget.UpdateDisplay(..., showUnit, showAge, bool, ...)` oproti signatuře `(..., WidgetSizeMode, bool showUnit, bool showAge, ...)`. Zároveň programové rozbalení `ConnectionExpander` při odhlášení bez hlídače `_isInitializing` přepisovalo uložený stav `ExpandConnectionSection`.
   - *Řešení:* Sjednoceny signatury `RefreshTranslations()` a `UpdateDisplay(...)`; všechny programové změny `Expander.IsExpanded` a `SetConnectionState` probíhají pod hlídačem `_isInitializing`, takže uživatelský stav všech 5 sekcí zůstává věrně uložený.
12. **GitHub Actions `setup-node`, instalace bez `package-lock.json` a Node 24 akce:**
   - *Problém:* Repozitář používá `bun.lock` (nemá `package-lock.json`) a má v `package.json` kombinaci `vite@^8.3` s `esbuild@^0.25`, takže `cache: 'npm'` i `npm ci` / holý `npm install` selžou (`Dependencies lock file is not found` / `ERESOLVE`). Starší verze akcí (`@v4`, `action-gh-release@v2`) navíc na GitHub Actions vyvolávají varování o ukončení podpory Node.js 20.
   - *Řešení:* V `.github/workflows/release.yml` používat Node 24 nativní verze akcí (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-dotnet@v6`, `actions/upload-artifact@v7`, `softprops/action-gh-release@v3`), vynechat `cache: 'npm'` i `npm ci`, instalovat přes `npm install --no-audit --no-fund --legacy-peer-deps` a exportovat přes `npx --no-install tsx scripts/export-win-project.ts ./win-build`.
13. **Vertikální vystředění kompaktního widgetu, rohy pillu, nabídka Start, fullscreen & jediné spuštění (`v0.11.0–v0.14.0`):**
   - *Problém:* V kompaktní velikosti (`Height=32`) působil widget mírně nevycentrovaně (navíc lišta Windows 11 má nahoře 1px lem), poloprůhledné okraje na světlém widgetu při tmavé liště nebo blikání působily v rozích neplynule, otevření a zavření nabídky Start mohlo překrýt widget za `Shell_TrayWnd`, celoobrazovková detekce pomocí samotného `SHQueryUserNotificationState` nezachytila borderless fullscreen v prohlížečích (např. YouTube), `Mutex` nebyl vynucený pro jedinou instanci a `_ageTimer` běžel zbytečně každou sekundu i při minutovém režimu.
   - *Řešení:* `AnchorToTaskbarLeft` zohledňuje 1px horní lem lišty; `TaskbarWidgetWindow` používá `Height="40"` / `"34"`, `Margin="1"`, `BorderThickness="1.5"` a neprůhledné barvy okraje i pilulky (`#FFFFFF` / `#454D5E` / `#CBD5E1`) se `SnapsToDevicePixels="False"`. `Win32TaskbarHelper` sleduje i `EVENT_SYSTEM_MENUSTART`/`MENUEND`/`FOREGROUND`/`CAPTUREEND`/`SWITCHEND` + `120 ms` opožděné přikotvení a kontroluje borderless fullscreen přes `GetForegroundWindow` + `rcMonitor` stejného monitoru (s volitelnou výjimkou `ShowOverFullscreenOnAlarm`). `App.xaml.cs` zajišťuje jedinou instanci přes pojmenovaný `Mutex` + `EventWaitHandle` a dynamicky přepíná `_ageTimer` mezi `1 s` a `10 s`.
14. **Obrázky v repozitáři:** Úvodní banner v `README.md` a `docs/images/README.txt` používá soubor `banner.jpg`.
15. **Nabídka Start (klávesa Win / kliknutí na Start / klik na lištu) a spotřeba CPU/RAM (`v0.15.0`):**
    - *Problém:* Otevření nabídky Start (`StartMenuExperienceHost`) zvedá nad widget vrstvu `Shell_TrayWnd`; po zavření Startu klávesou `Win`, klikem na Start nebo klikem kamkoliv na lištu (kdy fokus zůstane na `Shell_TrayWnd` nebo na DWM-skrytém/cloaked okně Startu) samotné `SetWindowPos(HWND_TOPMOST)` někdy nevrátilo widget nad lištu až do kliku na okno jiné aplikace. Zároveň `250 ms` `_anchorTimer`, neuvolňovaný obal `Icon.FromHandle(hIcon)` v `TrayIconRenderer`, výchozí `RetainVMGarbageCollection` a opakované alokace štětců zbytečně zvedaly využití CPU (~0,1 %) a RAM (`63,7 → 130 MB`).
    - *Řešení:* `Win32TaskbarHelper` detekuje reálný stav nabídky Start i přes `DWMWA_CLOAKED`, během otevření Startu s ní nesoupeří a přes dočasný `_shellWatchTimer` (`180 ms`) + třístupňové re-ankorování (`80 / 220 / 480 ms`) + neaktivující `Hide(); Show();` zálohu vrací widget spolehlivě nad `Shell_TrayWnd` ihned po zavření Startu i při fokusu na liště. `TrayIconRenderer` okamžitě uvolňuje `Icon.FromHandle`, nevýznamné povrchy se v `TaskbarLeftOnly` / `TrayOnly` nepřekreslují, `.csproj` vypíná `ServerGarbageCollection` a `RetainVMGarbageCollection`, `FlyoutWindow` i `TaskbarWidgetWindow` cachují zmrazené štětce a časovače běží úsporněji (`1500 ms` / `15 s`).
16. **Citlivost antivirových skenerů, živý náhled Nastavení, potvrzení ukončení & What's New (`v0.16.0`):**
    - *Problém:* Heuristické antivirové skenery a Chrome Safe Browsing reagovaly na nepodepsaný single-file `.NET` spustitelný soubor obsahující volání `OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION)` + `QueryFullProcessImageName` a chybějící PE metadata v `.csproj`. Dále úpravy v záložce *Nastavení* vyžadovaly klikat *Uložit* po každé drobné změně, hrozilo nechtěné ukončení jedním klikem na *Ukončit aplikaci* a chyběla možnost zobrazit souhrn změn po aktualizaci bez rozbití pevné výšky `FlyoutWindow` (`Height="648"`).
    - *Řešení:* Z `Win32TaskbarHelper` byla úplně odstraněna API pro otevírání cizích procesů (nahrazena kontrolou tříd oken přes `GetClassName` + `DWMWA_CLOAKED`) a `.csproj` doplněn o PE metadata; `AppConfig` přidává DPAPI aplikační entropii s automatickým čtením starších hesel z `v0.15.0` a `CryptographicOperations.ZeroMemory` pro dočasná hesla v paměti; `LibreLinkUpClient` a `server.ts` striktně validují region a cílová URL. `FlyoutWindow` drží oddělený `_savedSnapshot`, takže změny v Nastavení živě upravují `_config` i widget bez zápisu na disk, tlačítko **Zahodit změny** (`DiscardButton`) vrátí vše zpět a `ApplyTheme` přeskakuje redundantní alokace pomocí `_hasAppliedTheme`. V prostoru `TrendCanvas` se po aktualizaci zobrazí `WhatsNewPanel` (řízeno přes `ShowWhatsNewAfterUpdate` a `LastSeenChangelogVersion`), `ExitConfirmOverlay` chrání tlačítko Ukončit a Krok 4 Průvodce doplňuje odkaz na `ms-settings:taskbar`.
17. **Zavření nabídky Start klikem na hlavní lištu, nefunkční kořenová URL GitHubu & vestavěné QR obrázky (`v0.17.0`):**
    - *Problém:* Při zavření nabídky Start kliknutím přímo na hlavní panel Windows 11 zůstává fokus na `Shell_TrayWnd` (nebo jeho XAML child okně), přičemž Start se jen DWM-skryje (`EVENT_OBJECT_CLOAKED`) místo plného přepnutí popředí do jiné aplikace; bez `OpenProcess` navíc hrozila smyčka `Hide()/Show()` nebo zmeškání konce overlaye. Zároveň `UpdateCheckerService.IsAllowedGitHubUrl` kontroloval jen prefix s koncovým lomítkem (`.../LibreBar11/`), takže blokoval klik na kořen repozitáře (`.../LibreBar11`).
    - *Řešení:* `Win32TaskbarHelper` bez přístupu k cizím procesům sleduje `EVENT_OBJECT_FOCUS` + `EVENT_OBJECT_CLOAKED`/`UNCLOAKED` (přísně filtrované na `idObject == 0`, taskbar třídy přes `GetAncestor(GA_ROOT)` a shell overlaye s nenulovými rozměry), v `EnsureWidgetAboveTaskbar` používá `SW_SHOWNOACTIVATE`, `SWP_SHOWWINDOW` a `SetWindowPos(taskbarHwnd, handle, ...)` a 4krokový časovač (`80/220/480/950 ms`). `IsAllowedGitHubUrl` povoluje i přesnou shodu bez koncového lomítka, `FlyoutWindow.StartWizard` explicitně skrývá `WhatsNewPanel` a `qrAssetsData.ts` balí QR obrázky přímo jako WPF `Resource` do `.csproj` (`Assets\qr-czk.jpg`, `Assets\qr-revolut.jpg`).

---

## 4. Architektonická rozhodnutí a konvence

### Struktura aplikace
- **`server.ts`:** Express + Vite dev/prod server na portu `3000` (Proxy `/api/llu/connect` a `/api/llu/refresh`).
- **`src/types/glucose.ts` & `src/utils/glucoseHelpers.ts`:** Typy (`WindowsAppConfig`, `WidgetSizeMode`, `AppLanguage`, `AgeDisplayMode`, `GlucosePoint`), převody (`18.0182`), 24h simulace a formátování stáří.
- **`src/utils/localizationGeneratorCs.ts` & `src/utils/appTranslations.ts` & `src/components/CountryFlagIcon.tsx`:** Kompletní 6jazyčné slovníky (`cs`, `sk`, `pl`, `en`, `de`, `es`) + autodetekce systému a vektorové vlaječky pro WPF i webový simulátor.
- **`src/utils/appIconData.ts` & `src/utils/qrAssetsData.ts` & `public/app.ico`:** Převedená 7-rozlišená ikona aplikace a binární QR obrázky pro CZK i Revolut podporu jako vestavěné WPF zdroje.
- **`src/utils/windowsProjectGenerator.ts`:** Zdroj pravdy pro `.NET 8 WPF` projekt (`LibreBar11.csproj`, `app.manifest`, binární `app.ico`, `Assets/qr-czk.jpg`, `Assets/qr-revolut.jpg`, `App.xaml*`, `Models/AppConfig.cs`, `Services/LocalizationService.cs`, `Services/UpdateCheckerService.cs`, `Services/*`, `Views/*`, `build-exe.bat`).
- **`.github/workflows/release.yml` & `scripts/export-win-project.ts`:** Cloudový CI build pro `frydrychjiri/LibreBar11` na `windows-latest` spouštěný pouze při tagu `v*` nebo ručně (`workflow_dispatch`); exportuje čistý .NET projekt z generátoru, publikuje `LibreBar11.exe` a u tagů `v0.*` / `-beta` automaticky nastavuje příznak `Pre-release`.
- **`src/App.tsx` & komponenty (`Win11TaskbarSimulator.tsx`, `ProjectExportView.tsx`, `GlucoseChart.tsx`, `FeasibilityView.tsx`, `ConnectModal.tsx`):** Webový přehled, simulátor a export `.zip`.

### Sdílený datový a alarmový model
- **Oddělení Cílového rozmezí a Alarmů:**
  - `TargetLowMgDl` / `TargetHighMgDl`: určuje zelený pás v grafu, výpočet TIR (*Čas v rozmezí*) a barvu normální hodnoty.
  - `LowThresholdMgDl` / `HighThresholdMgDl`: určuje spuštění alarmu, blikání a banneru.
- **24h historie v paměti:** `App.MergeHistory24h` (i `App.tsx`) slévá `graphData` po minutách do 24hodinového okna v paměti, ze kterého graf a TIR následně vybírají posledních `ChartHours` (1–24 h).
- **Bezpečnost:** Ve Windows aplikaci se heslo ukládá šifrovaně přes Windows DPAPI do `%AppData%\LibreBar11\config.json`.
