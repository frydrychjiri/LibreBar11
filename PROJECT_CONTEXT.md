# PROJECT_CONTEXT.md — Technická a designová paměť projektu LibreBar 11

> **Závazné pravidlo:** Tento soubor a `CHANGELOG.md` musí být přečteny před každou další úpravou kódu nebo vzhledu a aktualizovány ihned po dokončení sady požadavků.

---

## 1. Aktuální verze a pravidla verzování

- **Aktuální verze aplikace:** `v0.6.0`
- **Schéma verzování:** Výhradně `v0.x.0` (patch číslo vždy zůstává `0`, tj. `v0.1.0`, `v0.2.0`, `v0.3.0`, `v0.4.0`, `v0.5.0`, `v0.6.0`, …).
- **Pravidlo povyšování:** Každý nový uživatelský prompt (i kdyby obsahoval 10–20 dílčích úprav) je **jedna ucelená sada změn** a povyšuje minor verzi **přesně o jeden krok** (`v0.x.0` → `v0.(x+1).0`). Nikdy se nevytváří více verzí na jeden prompt ani samostatná verze pro jednotlivé body.
- **Pravidlo pro `CHANGELOG.md`:** `CHANGELOG.md` popisuje **výhradně změny samotné aplikace pro Windows 11** (`LibreBar 11`). Nikdy do něj neuvádět zmínky o webovém dashboardu, webovém simulátoru ani exportním rozhraní, protože changelog je určen koncovým uživatelům Windows aplikace.

### Závazný pracovní postup pro každý budoucí prompt
1. Přečíst `PROJECT_CONTEXT.md` a zohlednit historii v `CHANGELOG.md`.
2. Ověřit, že plánované změny nenarážejí na známé slepé uličky, neporušují designový styl a navazují na existující architekturu.
3. Implementovat kompletní sadu požadavků a povýšit verzi přesně o jeden minor krok (`v0.x.0` → `v0.(x+1).0`).
4. Zapsat novou verzi a lidsky čitelné shrnutí do `CHANGELOG.md` (nejnovější verze nahoře, pouze pro Windows aplikaci) a doplnit nová poučení, pravidla nebo změněnou verzi do `PROJECT_CONTEXT.md`.

---

## 2. Design System a jednotný styl (UI/UX)

### Jazyk a závazná terminologie (čeština)
- Název aplikace a spustitelného procesu: **`LibreBar 11`** / **`LibreBar11.exe`** (nikdy `LibreTaskbar`).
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
  - Segmentové záložky **Data** | **Nastavení** | **O aplikaci** v horní liště; volitelné zobrazení jména v hlavičce (`ShowPatientNameInHeader`).
  - Jemný tenký zaoblený `ScrollBar` (`Width="6"`, `CornerRadius="3"`).
  - **Light-dismiss:** okno se zavírá jak křížkem, tak kliknutím kamkoliv mimo něj (`Deactivated`).
  - Všechny tematické barvy v `FlyoutWindow.xaml` a `AlarmMenuWindow.xaml` jsou definovány přes `{DynamicResource ...Brush}` a přepínány centrálně v `ApplyTheme(bool isDark)`.
- **Záložka Data & graf:**
  - Tlačítko **Obnovit data** NENÍ v patičce karty *Data*, ale v kartě **Nastavení** mezi *Uložit* a *Ukončit aplikaci*.
  - Graf podporuje nastavitelný rozsah **`1–24 h`** (výchozí `12 h`, stepper `− / +`), dynamické škálování osy Y dle hodnot i rozmezí a svislé hodinové značky/tečky na časové ose.
  - Pokud je aktivní časové odložení alarmu (`snoozeUntil`), v banneru se zobrazí přesný čas konce (`do HH:mm`) a tlačítko `Odložit alarm` je skryté, aby nedošlo k nechtěnému trvalému potvrzení.
- **Záložka Nastavení:**
  - Obsahuje i `Posun zleva (px)`, `Cílové rozmezí od / do`, `Délku grafu (1–24 h)`, `Zešednutí starých dat po (min)` a `Formát stáří hodnoty` (`Po minutách` s `0 m` vs `Po vteřinách` s `23 s`).
  - *První spuštění (nebo nepřipojený účet):* startuje na kartě **Nastavení**, sekce `Připojení LibreLinkUp (účet sledujícího)` je rozbalená a hlavní tlačítko zní **`Uložit a připojit`**.
  - *Připojený účet:* sekce připojení je automaticky sbalená, hlavní tlačítko zní **`Uložit`** a vedle něj stojí **`Obnovit data`** a **`Ukončit aplikaci`**.
- **Záložka O aplikaci:**
  - Zobrazuje ikonu aplikace, název, klikací verzi **`v0.6.0`** (připraveno pro odkaz na changelog), blok o vzniku aplikace, odkazy na web/podporu a technicko-zdravotní upozornění.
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

---

## 4. Architektonická rozhodnutí a konvence

### Struktura aplikace
- **`server.ts`:** Express + Vite dev/prod server na portu `3000` (Proxy `/api/llu/connect` a `/api/llu/refresh`).
- **`src/types/glucose.ts` & `src/utils/glucoseHelpers.ts`:** Typy (`WindowsAppConfig`, `AgeDisplayMode`, `GlucosePoint`), převody (`18.0182`), 24h simulace a formátování stáří.
- **`src/utils/appIconData.ts` & `public/app.ico`:** Převedená 7-rozlišená ikona aplikace (Base64 modul pro synchronní generátor ZIP i statický asset).
- **`src/utils/windowsProjectGenerator.ts`:** Zdroj pravdy pro `.NET 8 WPF` projekt (`LibreBar11.csproj`, `app.manifest`, binární `app.ico`, `App.xaml*`, `Models/AppConfig.cs`, `Services/*`, `Views/*`, `build-exe.bat`).
- **`src/App.tsx` & komponenty (`Win11TaskbarSimulator.tsx`, `ProjectExportView.tsx`, `GlucoseChart.tsx`, `FeasibilityView.tsx`, `ConnectModal.tsx`):** Webový přehled, simulátor a export `.zip`.

### Sdílený datový a alarmový model
- **Oddělení Cílového rozmezí a Alarmů:**
  - `TargetLowMgDl` / `TargetHighMgDl`: určuje zelený pás v grafu, výpočet TIR (*Čas v rozmezí*) a barvu normální hodnoty.
  - `LowThresholdMgDl` / `HighThresholdMgDl`: určuje spuštění alarmu, blikání a banneru.
- **24h historie v paměti:** `App.MergeHistory24h` (i `App.tsx`) slévá `graphData` po minutách do 24hodinového okna v paměti, ze kterého graf a TIR následně vybírají posledních `ChartHours` (1–24 h).
- **Bezpečnost:** Ve Windows aplikaci se heslo ukládá šifrovaně přes Windows DPAPI do `%AppData%\LibreBar11\config.json`.
