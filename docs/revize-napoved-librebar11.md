# Revize nápovědních textů (`?`) v desktopové aplikaci LibreBar11

*Vygenerováno ze zdrojového kódu desktopové aplikace (`src/utils/windowsProjectGenerator.ts` a `src/utils/localizationGeneratorCs.ts`, stav verze `v1.4.4`). Žádné zdrojové soubory projektu nebyly měněny.*

---

## Rychlý přehled tlačítek `?` a nápověd v aplikaci

V desktopové aplikaci (`FlyoutWindow`) existuje celkem **10 míst s tlačítkem `?`** (z toho 8 v *Nastavení*, 1 v *Průvodci* a 1 podmíněné v patičce karty *Data*) + sekce *Nápověda a tipy* na kartě *O aplikaci*:

1. **Nastavení → Připojené účty a sledované osoby** (`HelpConnectionBtn` → `SettingsHelpTopic.Connection`)
2. **Nastavení → Vlastnosti widgetu** (`HelpWidgetPropsBtn` → `SettingsHelpTopic.WidgetProps`)
3. **Nastavení → Vlastnosti widgetu → Zešednutí starých dat po (min)** (`HelpStaleMinBtn` → `SettingsHelpTopic.StaleMinutes`)
4. **Nastavení → Cílové rozmezí, graf a průběh glykémie → Interval obnovy (min)** (`HelpPollIntervalBtn` → `SettingsHelpTopic.PollInterval`)
5. **Nastavení → Cílové rozmezí, graf a průběh glykémie → Zobrazování trendových šipek** (`HelpTrendArrowModeBtn` → `SettingsHelpTopic.TrendArrowMode`)
6. **Nastavení → Alarmy** (`HelpAlarmsBtn` → `SettingsHelpTopic.Alarms`)
7. **Nastavení → Prediktivní alarmy** (`HelpPredictiveAlarmsBtn` → `SettingsHelpTopic.PredictiveAlarms`)
8. **Nastavení → Obecné, motiv a jazyk** (`HelpGeneralUpdatesBtn` → `SettingsHelpTopic.GeneralUpdates`)
9. **Průvodce prvním spuštěním → Krok 3/4 (Prediktivní alarmy)** (`WizHelpPredictiveAlarmsBtn` → sdílí `SettingsHelpTopic.PredictiveAlarms`)
10. **Karta Data → patička při chybějících datech Dexcom Share** (`FooterShareHelpBtn` → `ShareHelpOverlay`)

*(V sekci **O aplikaci → Nápověda a tipy** se navíc bez `?` zobrazuje přehled `Chytré funkce LibreBar11`.)*

---

## 1. Sekce: Připojené účty a sledované osoby

- **Tlačítko `?` v záhlaví sekce:** ✅ Ano (`HelpConnectionBtn` → `SettingsHelpTopic.Connection`)

### Pokrytí jednotlivých voleb
- **Služba (`FreeStyle Libre (LibreLinkUp)` / `Dexcom`)** — ✅ Pokryto v `?` *(navíc inline text pod přepínačem)*
- **E-mail / Uživatelské jméno a Heslo** — ✅ Pokryto v `?` *(včetně DPAPI šifrování)*
- **Vlastní název osoby (Dexcom při přihlášení)** — ❌ Není vysvětleno v `?`
- **Region (`Automaticky (doporučeno)` / `eu`, `eu2`, `de`, `us`)** — ❌ Není vysvětleno v `?` *(vysvětlivka `WizRegionNote` je jen v Průvodci)*
- **Karta připojeného účtu → `+ Přidat další účet` / `Odebrat účet`** — ⚠️ Částečně *(zmíněno více účtů, ale bez popisu správy a odebrání účtu)*
- **Karta sledované osoby → `Zobrazované jméno` (`Ze serveru` / `Vlastní`)** — ❌ Není vysvětleno v `?`
- **Karta sledované osoby → `Zobrazovat widget na hlavním panelu`** — ❌ Není vysvětleno v `?`
- **Karta sledované osoby → `Zobrazovat jméno osoby ve widgetu`** — ❌ Není vysvětleno v `?`
- **Karta sledované osoby → Pořadí osob (`▲` / `▼`)** — ❌ Není vysvětleno v `?` *(má pouze krátký hover tooltip)*
- **Zaškrtávátko `Zobrazovat jméno v horním panelu`** — ❌ Není vysvětleno v `?`
- **Tlačítko `Odhlásit se`** — ❌ Není vysvětleno v `?` *(vysvětleno až v potvrzovacím dialogu)*
- **Tlačítko `Vymazat data aplikace`** — ❌ Není vysvětleno v `?` *(vysvětleno až v potvrzovacím dialogu)*
- **Tlačítko `Spustit průvodce prvním spuštěním` (viditelné při odpojení)** — ❌ Není vysvětleno v `?`

### Současná textace `?` (`SettingsHelpTopic.Connection`)
- **Nadpis (`HelpConnectionTitle`):** Připojené účty a sledované osoby
- **Karta (`HelpConnectionLead`):** Více účtů, osob a zabezpečení hesla
- **Text (`HelpConnectionBody`):**
  > FreeStyle Libre (LibreLinkUp): Zadejte přihlašovací údaje účtu sledujícího (LibreLinkUp). Jeden účet sledujícího může zobrazovat i více sledovaných osob najednou.
  >
  > Dexcom (G6, G7, ONE+): Zadejte údaje hlavního účtu Dexcom (přihlašovací jméno, e-mail nebo telefon) se zapnutou funkcí Share a alespoň jedním pozvaným sledujícím ve Follow.
  >
  > Všechna hesla jsou bezpečně šifrována lokálně přímo ve Windows (DPAPI) a aplikace je odesílá pouze přímo na oficiální servery dané služby.

---

## 2. Sekce: Vlastnosti widgetu

- **Tlačítko `?` v záhlaví sekce:** ✅ Ano (`HelpWidgetPropsBtn` → `SettingsHelpTopic.WidgetProps`)
- **Samostatné tlačítko `?` u pole:** ✅ Ano u `Zešednutí starých dat po (min)` (`HelpStaleMinBtn` → `SettingsHelpTopic.StaleMinutes`)

### Pokrytí jednotlivých voleb
- **`Obrazovka`** — ✅ Pokryto v `?` (`HelpWidgetB1`) *(neuvádí ale chování při odpojení externího monitoru / fallback na displej notebooku)*
- **`Zobrazení widgetu` (`Na liště + ikona u hodin` / `Pouze na liště` / `Pouze ikona u hodin`)** — ✅ Pokryto v `?` (`HelpWidgetB1`)
- **`Zarovnání widgetu na liště` (`Vlevo` / `Vpravo`)** — ✅ Pokryto v `?` (`HelpWidgetB2`)
- **`Odsazení zleva (px)` / `Odsazení zprava (px)`** — ⚠️ Pokryto stručně (`HelpWidgetB2`, bez zmínky o rozsahu `0–7680 px` nebo tipu k Windows Widgetům, který je jen v Průvodci)
- **`Velikost widgetu` (`Standardní` / `Kompaktní`)** — ✅ Pokryto v `?` (`HelpWidgetB3`)
- **`Okraje widgetu` (`Úzké` / `Standardní`)** — ✅ Pokryto v `?` (`HelpWidgetB3`)
- **Zaškrtávátko `Zobrazovat jednotku (mmol/l / mg/dl)`** — ✅ Pokryto v `?` (`HelpWidgetB4`)
- **Zaškrtávátko `Zobrazovat deltu (změnu glykémie)`** — ✅ Pokryto v `?` (`HelpWidgetB5`)
- **Zaškrtávátko `Zobrazovat stáří hodnoty`** — ✅ Pokryto v `?` (`HelpWidgetB6`)
- **Zaškrtávátko `Zešednout text při staré hodnotě`** — ✅ Pokryto v `?` (`HelpWidgetB7`) *(⚠️ viz poznámku níže k expiraci senzoru)*
- **`Formát stáří hodnoty` (`Po minutách` / `Po vteřinách`)** — ✅ Pokryto v `?` (`HelpWidgetB6`)
- **`Zešednutí starých dat po (min)`** — ✅ Má vlastní `?` (`HelpStaleMinBtn`) *(⚠️ viz poznámku níže k expiraci senzoru)*

### Současná textace `?` u sekce (`SettingsHelpTopic.WidgetProps`)
- **Nadpis (`HelpWidgetTitle`):** Vlastnosti widgetu
- **Skupina 1 (`HelpWidgetDisplayLead`):** Umístění a vzhled na hlavním panelu
  - `HelpWidgetB1`: Zobrazení widgetu a obrazovka – určuje, zda se glykémie zobrazuje na hlavním panelu, v oznamovací oblasti u hodin, nebo na obou místech současně, a na kterém monitoru.
  - `HelpWidgetB2`: Zarovnání a odsazení – připne widget k levému okraji lišty nebo těsně nalevo od oznamovací oblasti s jemným posunem v pixelech.
  - `HelpWidgetB3`: Velikost a okraje – volí standardní či kompaktní výšku pilulky a tloušťku jejího ohraničení.
- **Skupina 2 (`HelpWidgetContentLead`):** Zobrazované údaje ve widgetu
  - `HelpWidgetB4`: Zobrazovat jednotku – přidá vedle hodnoty glykémie štítek jednotky (mmol/l nebo mg/dl).
  - `HelpWidgetB5`: Zobrazovat deltu (změnu glykémie) – zobrazí ve widgetu na hlavním panelu číselný rozdíl oproti předchozímu měření (např. +0,2 nebo −0,3).
  - `HelpWidgetB6`: Zobrazovat stáří hodnoty a formát – ukáže za trendovou šipkou dobu od posledního měření po minutách nebo po vteřinách.
  - `HelpWidgetB7`: Zešednout text při staré hodnotě – při výpadku nových měření po zvoleném limitu widget zašedí a dočasně potlačí alarmy.

### Současná textace `?` u `Zešednutí starých dat po (min)` (`SettingsHelpTopic.StaleMinutes`)
- **Nadpis (`HelpStaleTitle`):** Zešednutí starých dat po (min)
- **Karta 1 (`HelpStaleRuleLead`):** Proč je minimum vždy o 1 minutu vyšší než interval obnovy
  - `HelpStaleRuleBody`: Pokud je interval obnovy nastaven například na 5 minut, další měření může dorazit až po 5 minutách. Kdyby zešednutí nastalo dříve, hodnota by zbytečně šedla ještě před další běžnou aktualizací. Minimální limit je proto vždy Interval obnovy + 1 minuta (např. při 1 min je minimum 2 min, při 5 min je minimum 6 min).
- **Karta 2 (`HelpStaleEffectLead`):** Co se stane po překročení limitu
  - `HelpStaleEffectBody`: Jakmile je poslední známé měření starší než nastavený limit, hodnota na liště, u hodin i v hlavním okně zešedne a případné vizuální alarmy i blikání se pozastaví až do příchodu čerstvého údaje ze senzoru.

---

## 3. Sekce: Cílové rozmezí, graf a průběh glykémie

- **Tlačítko `?` v záhlaví sekce:** ❌ Ne
- **Samostatná tlačítka `?` u polí:**
  - `Interval obnovy (min)` → ✅ Ano (`HelpPollIntervalBtn` → `SettingsHelpTopic.PollInterval`)
  - `Zobrazování trendových šipek` → ✅ Ano (`HelpTrendArrowModeBtn` → `SettingsHelpTopic.TrendArrowMode`)

### Pokrytí jednotlivých voleb
- **`Jednotky` (`mmol/l` / `mg/dl`)** — ❌ Není vysvětleno v `?`
- **`Interval obnovy (min)` (`1–5 min`)** — ✅ Má vlastní `?` (`HelpPollIntervalBtn`)
- **`Cílové rozmezí od` / `Cílové rozmezí do`** — ⚠️ Bez `?` v této sekci *(vysvětleno až uvnitř `?` sekce Alarmy)*
- **`Délka grafu (1–24 h)`** — ❌ Není vysvětleno v `?`
- **`Zobrazování trendových šipek` (`Standardní` / `Rozšířené`)** — ✅ Má vlastní `?` (`HelpTrendArrowModeBtn`, včetně dynamické tabulky pro `mmol/l` / `mg/dl` a rozlišení LibreLinkUp vs. Dexcom)

### Současná textace `?` u `Interval obnovy (min)` (`SettingsHelpTopic.PollInterval`)
- **Nadpis (`HelpPollTitle`):** Interval obnovy dat (1–5 min)
- **Karta 1 (`HelpPollRecLead`):** Doporučený interval: 1 minuta
  - `HelpPollRecBody`: Senzory FreeStyle Libre 2+ aktualizují naměřenou glykémii každou minutu (interval 1 min zajistí nejčerstvější data). Účty Dexcom Share se dotazují automaticky přibližně každých 5 minut podle času posledního měření.
- **Karta 2 (`HelpPollWhenLead`):** Kdy zvolit 2–5 minut
  - `HelpPollWhenBody`: Delší interval šetří přenos dat při připojení přes mobilní hotspot, omezuje síťové požadavky při použití více sledovacích aplikací současně nebo snižuje síťovou aktivitu při běhu na baterii.
- **Karta 3 (`HelpPollMaxLead`):** Proč je maximum 5 minut
  - `HelpPollMaxBody`: Delší prodleva než 5 minut by mohla výrazně zpozdit upozornění na rychlou změnu glykémie a zhoršit přesnost výpočtu rozšířených trendových šipek ↑↑ / ↓↓.

### Současná textace `?` u `Zobrazování trendových šipek` (`SettingsHelpTopic.TrendArrowMode`)
- **Nadpis (`HelpTrendTitle`):** Zobrazování trendových šipek
- **Karta LibreLinkUp 1 (`HelpTrendOfficialLead`, pokud je účet LLU nebo žádný):** Standardní (5stupňová škála FreeStyle Libre)
  - `HelpTrendOfficialBody`: Zobrazuje přesně tu trendovou šipku a popis, které posílá senzor přes LibreLinkUp (↑, ↗, →, ↘, ↓). Jedna šipka ↑ nebo ↓ odpovídá změně větší než ±1,7 mmol/l za 15 minut.
- **Karta LibreLinkUp 2 (`HelpTrendExtendedLead`):** Rozšířené (7stupňová škála se šipkami ↑↑ a ↓↓)
  - `HelpTrendExtendedBody`: Při velmi rychlé změně glykémie (nad +2,5 mmol/l nebo pod −2,5 mmol/l za 15 minut) aplikace rozdělí nejrychlejší trend na běžné stoupání/klesání (↑ / ↓) a rychlou změnu (↑↑ / ↓↓). Šipky ↑↑ / ↓↓ se zobrazí jen při čerstvém měření a potvrzeném sklonu křivky za posledních 5–20 minut.
- **Karta Dexcom (`HelpTrendDexcomLead`, pokud je účet Dexcom):** Nativní šipky Dexcom (7 stupňů)
  - `HelpTrendDexcomBody`: Dexcom Share dodává vlastní oficiální 7stupňové hodnocení trendu přímo ze senzoru (včetně dvojitých šipek ⇈ a ⇊). Toto nastavení proto nelze u účtů Dexcom přepnout.
- **Tabulka (`HelpTrendTableTitle`):** Přehled 7stupňové škály v rozšířeném režimu:
  - Sloupce: `Šipka` | `Význam` | `Změna za 15 min` | `Rychlost / min` *(7 řádků přepočítávaných podle `mmol/l` vs. `mg/dl`)*
- **Poznámka (`HelpTrendNote`):** *(prázdný řetězec `""` — nevykresluje se)*

---

## 4. Sekce: Alarmy

- **Tlačítko `?` v záhlaví sekce:** ✅ Ano (`HelpAlarmsBtn` → `SettingsHelpTopic.Alarms`)

### Pokrytí jednotlivých voleb
- **Zaškrtávátko `Používat alarmy`** — ✅ Pokryto v `?` (`HelpAlarmsChecksB1`)
- **Přepínač `Blikat při překročení prahu alarmu` / `Rozsvítit widget při překročení prahu alarmu`** — ✅ Pokryto v `?` (`HelpAlarmsChecksB1`)
- **`Alarm nízké glykémie` / `Alarm vysoké glykémie`** — ✅ Pokryto v `?` (`HelpAlarmsTargetB1`, `HelpAlarmsTargetB2`)
- **`Odložení alarmu (min)`** — ✅ Pokryto v `?` (`HelpAlarmsSnoozeB1`, `B2`, `B3`)
- **Zaškrtávátko `Zobrazit blikající widget s alarmem při spuštěné aplikaci přes celou obrazovku`** — ✅ Pokryto v `?` (`HelpAlarmsChecksB2`)
- **Zaškrtávátko `Nechat widget orámovaný v případě časového odložení alarmu`** — ✅ Pokryto v `?` (`HelpAlarmsChecksB3`)

### Současná textace `?` (`SettingsHelpTopic.Alarms`)
- **Nadpis (`HelpAlarmsTitle`):** Alarmy a způsoby odložení
- **Skupina 1 (`HelpAlarmsTargetLead`):** Cílové rozmezí vs. prahy alarmů
  - `HelpAlarmsTargetB1`: Cílové rozmezí určuje barevný pás v grafu, zelený stav hodnoty glykémie a statistiku TIR (čas v rozmezí), ale samo o sobě alarm nespouští.
  - `HelpAlarmsTargetB2`: Prahy alarmů jsou zcela nezávislé — můžete si je nastavit těsně před hranice cílového rozmezí (např. jako včasné varování při poklesu/nárůstu) nebo naopak s rezervou mimo něj.
- **Skupina 2 (`HelpAlarmsSnoozeLead`):** Jak funguje odložení alarmu
  - `HelpAlarmsSnoozeB1`: Časové odložení (např. 15 min): ztlumí alarm na nastavený počet minut. Po vypršení této doby se alarm znovu spustí, pokud je glykémie stále za nastaveným prahem alarmu.
  - `HelpAlarmsSnoozeB2Mmol` / `HelpAlarmsSnoozeB2Mgdl`: Odložit – ztiší aktuální alarm až do chvíle, kdy se glykémie vrátí zpět mezi prahy alarmů a následně znovu překročí práh alarmu.
  - `HelpAlarmsSnoozeB3`: Bezpečnostní reset po výpadku dat: pokud dojde ke ztrátě signálu a data zešednou (nebo skončí senzor), případné odložení alarmu se automaticky zruší, aby po obnovení spojení kritický stav znovu včas upozornil.
- **Skupina 3 (`HelpAlarmsChecksLead`):** Význam voleb alarmů
  - `HelpAlarmsChecksB1`: Používat alarmy a režim zobrazení — hlavní volbou zapínáte nebo vypínáte standardní alarmy (při vypnutí se skryje i banner alarmu a zneaktivní volby v sekci Alarmy). Zvolit můžete buď režim Blikat při překročení prahu alarmu (widget přerušovaně bliká), nebo Rozsvítit widget při překročení prahu alarmu (widget trvale svítí barvou výstrahy bez blikání).
  - `HelpAlarmsChecksB2`: Zobrazení při spuštěné aplikaci přes celou obrazovku — umožňuje dočasně zobrazit blikající nebo rozsvícený widget s alarmem i přes video nebo hru na celou obrazovku, pokud je alarm právě aktivní.
  - `HelpAlarmsChecksB3`: Nechat widget orámovaný v případě časového odložení alarmu — ponechá kolem widgetu barevný alarmový rámeček během minutového odložení, abyste viděli, že je alarm pouze dočasně pozastaven.

---

## 5. Sekce: Prediktivní alarmy

- **Tlačítko `?` v záhlaví sekce:** ✅ Ano (`HelpPredictiveAlarmsBtn` → `SettingsHelpTopic.PredictiveAlarms`)
- **Stejný `?` v Průvodci (Krok 3/4):** ✅ Ano (`WizHelpPredictiveAlarmsBtn`)

### Pokrytí jednotlivých voleb
- **Zaškrtávátko `Používat prediktivní alarmy`** — ✅ Pokryto v `?` (`HelpPredictiveMainBody`)
- **`Spouštět prediktivní alarm podle` (`Prahů alarmů` / `Cílového rozmezí`)** — ✅ Pokryto v `?` (`HelpPredictiveSourceBody`)
- **`Upozornit s předstihem` (`10 / 15 / 20 / 30 min`)** — ✅ Pokryto v `?` (`HelpPredictiveLeadBody`)

### Současná textace `?` (`SettingsHelpTopic.PredictiveAlarms`)
- **Nadpis (`HelpPredictiveTitle`):** Prediktivní alarmy
- **Karta 1 (`HelpPredictiveMainLead`):** Používat prediktivní alarmy
  - `HelpPredictiveMainBody`: Vychází z váženého trendu posledních měření (cca 12–15 minut) a do pravé zóny za čárou „Teď“ vykresluje předpověď na 60 minut dopředu s postupným zpomalením (útlumem) v čase, aby v prvních minutách reagovala včas, ale na hodinovém horizontu nepromítala nereálné extrémy. Pokud tato křivka míří k překročení zvolené hranice v nastaveném předstihu, widget zmodrá (kliknutím otevřete rovnou graf) a na kartě Data se zobrazí upozornění s možností Odložit na 30 minut. Po vypnutí se skryje i křivka predikce v grafu a standardní alarm má vždy přednost.
- **Karta 2 (`HelpPredictiveSourceLead`):** Spouštět prediktivní alarm podle
  - `HelpPredictiveSourceBody`: Určuje, vůči jakým hranicím se predikce vyhodnocuje. Obě možnosti přebírají hodnoty, které jste si sami nastavili v sekci Nastavení – buď vaše prahy vysokého a nízkého alarmu, nebo hranice vašeho cílového rozmezí.
- **Karta 3 (`HelpPredictiveLeadLead`):** Upozornit s předstihem (10–30 min)
  - `HelpPredictiveLeadBody`: Určuje, kolik minut před předpokládaným překročením zvolené hranice se má zobrazit modré prediktivní upozornění.

---

## 6. Sekce: Obecné, motiv a jazyk

- **Tlačítko `?` v záhlaví sekce:** ✅ Ano (`HelpGeneralUpdatesBtn` → `SettingsHelpTopic.GeneralUpdates`)

### Pokrytí jednotlivých voleb (100 % pokryto)
- **`Jazyk aplikace`** — ✅ Pokryto v `?` (`HelpGenLanguage`)
- **`Motiv aplikace` (`Automaticky` / `Tmavý` / `Světlý` / `OLED`)** — ✅ Pokryto v `?` (`HelpGenThemeAutoDarkLight`, `HelpGenThemeOled`)
- **`Velikost písma` (`Minimalistická` / `Větší` / `Největší`)** — ✅ Pokryto v `?` (`HelpGenFontSize`)
- **`Životnost senzoru` (`15 dní` / `14 dní`)** — ✅ Pokryto v `?` (`HelpGenSensorDuration`)
- **Zaškrtávátko `Spouštět automaticky po startu Windows 11`** — ✅ Pokryto v `?` (`HelpGenAutoStart`)
- **Zaškrtávátko `Zahrnout testovací (beta) verze při kontrole aktualizací`** — ✅ Pokryto v `?` (`HelpBetaLead` + `HelpBetaBody`)
- **Zaškrtávátko `Zobrazit přehled novinek po aktualizaci aplikace`** — ✅ Pokryto v `?` (`HelpGenWhatsNew`)
- **Zaškrtávátko `Zavírat hlavní okno aplikace pouze křížkem`** — ✅ Pokryto v `?` (`HelpGenCloseOnlyX`) *(+ hover tooltip)*
- **Zaškrtávátko `Sezónní motivy aplikace`** — ✅ Pokryto v `?` (`HelpGenSeasonal`) *(+ hover tooltip)*
- **Zaškrtávátko `Ochrana proti vypálení OLED displeje (posun widgetu)`** — ✅ Pokryto v `?` (`HelpGenOledShift`) *(+ hover tooltip)*
- *(Navíc: informace o denní kontrole aktualizací ve 14:00 — `HelpUpdatesLead` + `HelpUpdatesBody`)*

### Současná textace `?` (`SettingsHelpTopic.GeneralUpdates`)
- **Nadpis (`HelpGeneralUpdatesTitle`):** Obecné, motiv a jazyk
- **Skupina 1 (`HelpGenAppearanceLead`):** Vzhled a motivy
  - `HelpGenThemeAutoDarkLight`: Automaticky / Tmavý / Světlý: Volba Automaticky přepíná mezi světlým a tmavým vzhledem podle nastavení Windows (nikdy sama nezapíná OLED). Tmavý a Světlý nastaví zvolený vzhled napevno.
  - `HelpGenThemeOled`: OLED: Ručně volitelné čistě černé pozadí (#000000) bez stínů a poloprůhledných ploch, s jemnějším kontrastem textů i tlumenějšími barvami stavů pro OLED displeje. Widget na hlavním panelu je v běžném stavu bez viditelné výplně a rámečku (kliknutí zůstává aktivní).
  - `HelpGenFontSize`: Velikost písma: Upravuje velikost písma (Minimalistická, Větší, Největší) pouze uvnitř otevřeného okna aplikace. Widget na liště ani ikona u hodin se nemění.
  - `HelpGenSeasonal`: Sezónní motivy aplikace: Během vybraných dní v roce přidává jemné sváteční detaily do grafu a bannerů (např. Vánoce nebo Silvestr). Widget na liště i ikona u hodin zůstávají beze změny.
- **Skupina 2 (`HelpGenAppLead`):** Jazyk, senzor a chování
  - `HelpGenLanguage`: Jazyk aplikace: Vyberte jeden ze 7 jazyků (Čeština, Slovenština, Polština, Angličtina, Němčina, Španělština, Ukrajinština) nebo automatickou detekci podle jazyka systému Windows (s angličtinou jako zálohou).
  - `HelpGenSensorDuration`: Životnost senzoru: Určuje délku životnosti senzoru (15 dní pro Libre 2+/3+ nebo 14 dní pro Libre 2/3) pro přesný odpočet zbývající doby v patičce karty Data.
  - `HelpGenAutoStart`: Spouštět automaticky po startu Windows 11: Automaticky spustí LibreBar11 po přihlášení do systému, abyste měli glykémii hned na očích.
  - `HelpGenCloseOnlyX`: Zavírat hlavní okno pouze křížkem: Pokud je zapnuto, okno se nezavře samo při kliknutí mimo něj, ale zůstane otevřené, dokud nekliknete na ×. Otevřené okno s aplikací tak zůstane vždy viditelné na ploše, ale nikdy nepřekrývá běžící aplikace či okna.
  - `HelpGenOledShift`: Ochrana OLED displeje (posun widgetu): Funguje nezávisle na zvoleném motivu. Každé 4 minuty nepatrně posune widget na hlavním panelu v mřížce 3×3 (-2 / 0 / +2 px), aby se snížilo riziko vypálení OLED obrazovky. Po vypnutí se vrátí do výchozí polohy.
- **Skupina 3 (`HelpGenUpdatesLead`):** Aktualizace a novinky
  - `HelpBetaLead` + `HelpBetaBody`: Testovací (beta) verze: Zaškrtnutím v sekci Obecné se zapojíte do testování chystaných funkcí před finálním vydáním. Beta verze mohou obsahovat nedodělané prvky nebo drobné chyby, vždy je ale i tato verze vyvíjena s cílem maximální možné funkčnosti. Předem děkuji za případné hlášení těchto nedostatků a zpětnou vazbu na GitHubu nebo e-mailem.
  - `HelpUpdatesLead` + `HelpUpdatesBody`: Kontrola aktualizací: Aplikace jednou denně ve 14:00 lokálního času ověří nová vydání na GitHubu. O nic se tak nemusíte starat a nová verze vám neunikne. Kdykoliv je ale možné ověřit aktualizaci ručně v záložce "O aplikaci".
  - `HelpGenWhatsNew`: Přehled novinek po aktualizaci: Po nainstalování nové verze zobrazí stručné shrnutí provedených změn přímo na kartě Data.

---

## 7. Další nápovědy mimo Nastavení

### Karta Data → patička při chybějících datech Dexcom Share (`FooterShareHelpBtn` → `ShareHelpOverlay`)
- **Nadpis (`ShareHelpTitle`):** Proč nejsou k dispozici data z Dexcom Share?
- **Text (`ShareHelpBody`):**
  > 1. V mobilní aplikaci Dexcom ověřte, že je zapnutá funkce Share.
  > 2. Ujistěte se, že máte pozvaného a aktivního alespoň jednoho sledujícího v aplikaci Dexcom Follow.
  > 3. Zkontrolujte připojení telefonu k internetu a zda senzor právě neměří první zahřívací úsek.

### Karta O aplikaci → rozbalovací sekce `Nápověda a tipy` (`AboutHelpExpander`, bez tlačítka `?`)
- **Nadpis (`HelpFeaturesTitle`):** Chytré funkce LibreBar11
- **Obsah (`HelpFeaturesBody`):**
  - Stálý přehled přímo na hlavním panelu Windows 11 – aktuální glykémie, směr trendu i barevný stav máte neustále na očích bez nutnosti otevírat prohlížeč nebo telefon.
  - Predikce vývoje glykémie – výpočet budoucí křivky z aktuálního trendu a včasné upozornění ještě před překročením nastavené hranice.
  - Vizuální alarmy i přes celou obrazovku – možnost zobrazit blikající upozornění i při sledování videa nebo hraní her ve fullscreenu.
  - Chytré odložení alarmů – ztišení alarmu buď na zvolený počet minut, nebo automaticky až do návratu glykémie zpět mezi prahy.
  - Ochrana proti zastaralým datům – automatické zešednutí hodnoty při výpadku přenosu ze serveru, abyste se nikdy nespoléhali na starý údaj.
  - Maximální soukromí bez sledování – přihlašovací údaje jsou šifrovány přímo ve Windows a aplikace neodesílá žádnou analytiku ani telemetrii.

---

## 8. Nalezené nedostatky, zastaralé texty a nepoužívané klíče

1. **Chybějící nápověda v sekci `Připojené účty a sledované osoby`:**
   - Chybí vysvětlení voleb: *Region*, *Vlastní název osoby* / *Ze serveru vs. Vlastní*, *Zobrazovat widget na hlavním panelu*, *Zobrazovat jméno osoby ve widgetu*, *Pořadí osob (▲/▼)*, *Zobrazovat jméno v horním panelu*, *Odhlásit se* vs. *Vymazat data aplikace*.
2. **Chybějící nápověda v sekci `Cílové rozmezí, graf a průběh glykémie`:**
   - Sekce nemá vlastní `?` u záhlaví.
   - *Jednotky* a *Délka grafu (1–24 h)* nejsou vysvětleny vůbec.
   - *Cílové rozmezí od / do* je vysvětleno až v sekci *Alarmy*.
3. **Drobný nesoulad po úpravě expirace senzoru (`v1.4.2`):**
   - `HelpWidgetB7` ani `HelpStaleEffectBody` neuvádějí, že po vypršení životnosti senzoru čerstvá data dál normálně fungují s alarmy a vše zešedne až ve chvíli, kdy po expiraci přestanou chodit nová data (i když je volba *Zešednout text při staré hodnotě* vypnutá).
4. **Nepřesný text u `HelpPollRecBody`:**
   - Zmiňuje pouze `FreeStyle Libre 2+` (nezmiňuje `Libre 3 / 3+`, i když *Životnost senzoru* v *Obecné* uvádí `Libre 2+, Libre 3+` a `Libre 2, Libre 3`).
5. **Nepřesný text u `HelpAlarmsSnoozeB3`:**
   - Uvádí *„nebo skončí senzor“* bez upřesnění, že u čerstvých dat po expiraci senzoru se alarmy nezruší.
6. **Drobná nekonzistence u `HelpAlarmsChecksB1`:**
   - V textu je ještě napsáno *„zneaktivní volby v sekci Alarmy“* (což sedí), zatímco `Alarmy` už nepokrývají prediktivní alarmy — ty mají vlastní sekci.
7. **Nepoužívané lokalizační klíče (mrtvý text v `LocalizationService.cs`):**
   - `HelpAlarmsChecksB4` a `HelpAlarmsChecksB5` — už se v `RenderHelpTopic(Alarms)` nevykreslují (po oddělení sekce *Prediktivní alarmy*).
   - `HelpDeltaLead` / `HelpDeltaBody` — nevykreslují se v žádné nápovědě desktopové aplikace.
   - `HelpStaleLead` / `HelpStaleBody` — nevykreslují se v žádné nápovědě desktopové aplikace (nahrazeny `HelpStaleTitle` + `HelpStaleRule*` + `HelpStaleEffect*`).
   - `HelpTrendNote` — je prázdný řetězec `""` ve všech jazycích.
