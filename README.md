<p align="center">
  <img src="docs/images/banner.jpg" alt="LibreBar11 Banner" />
</p>

<div align="center">

**🇨🇿 Čeština** &nbsp;|&nbsp; **🇬🇧 [English below](#english-version)**

</div>

<h1 align="center">LibreBar11</h1>

<p align="center">
  Widget glykémie pro hlavní panel Windows 11 napojený na služby LibreLinkUp a Dexcom Share.
</p>


> **Rychlé odkazy:** [Stáhnout nejnovější verzi](https://github.com/frydrychjiri/LibreBar11/releases/latest) · [Seznam všech verzí](https://github.com/frydrychjiri/LibreBar11/release) · [Postup instalace](#stažení-aplikace-a-návod-ke-spuštění) · [Changelog - popis změn v jednotlivých verzích](https://github.com/frydrychjiri/LibreBar11/blob/main/CHANGELOG.md) · [Web projektu](https://librebar11.fun/) · [Facebooková skupina pro uživatele](https://www.facebook.com/groups/librebar11) · [Právní a zdravotní upozornění](#právní-a-zdravotní-upozornění)


---

## Proč LibreBar11 existuje

Tuto aplikaci vyvíjím jako člověk, který **sám žije s diabetem 1. typu** (DM1). Vznikla z jednoduché každodenní potřeby: když pracuji na počítači, nechci každou chvíli odkládat ruce z klávesnice a sahat po telefonu jen proto, abych zjistil, kam se zrovna ubírá moje glykémie.

Cílem bylo mít aktuální hodnotu a trendovou šipku nenápadně přímo na očích. Protože věřím, že stejnou maličkost ocení i ostatní diabetici, rodiče dětí s DM1 či jejich blízcí, vznikl **LibreBar11**. Projekt je a navždy zůstane **zcela zdarma** pro celou komunitu.

---

## Co LibreBar11 umí

### 1. Glykémie a trend přímo na liště Windows 11

![Taskbar Preview](docs/images/taskbar-preview.png)

* **Standardní i kompaktní zobrazení:** Vyberte si klasický widget nebo kompaktní variantu na liště Windows 11. Při používání více monitorů je widget vždy na hlavní obrazovce.
* **Kde se vám to hodí:** Widget se může zobrazovat vlevo na hlavní liště, jako dynamická ikona v oznamovací oblasti u hodin (System Tray), nebo na obou místech současně.
* **Přirozený vzhled Windows 11 i OLED režim:** Automaticky respektuje tmavý i světlý režim systému (případně si vyberete napevno), při hře nebo videu přes celou obrazovku se sám skryje a nikdy nepřekáží. Nechybí ani ručně volitelný režim **OLED** s čistě černým pozadím bez stínů a průhledným widgetem na liště a samostatná ochrana proti vypálení displeje, která widget každé 4 minuty nepozorovaně posouvá o pár pixelů (funguje nezávisle na zvoleném motivu).
* **Bezpečné rozpoznání výpadku:** Pokud jsou data ze senzoru starší než vámi nastavený limit (výchozí doba je 10 min), údaj čitelně zešedne, abyste se nikdy nespoléhali na zastaralé číslo. Podporuje **`mmol/l`** i **`mg/dl`**.

### 2. Interaktivní 1–24h graf, cílové rozmezí a TIR

![Graph and Settings](docs/images/graph-settings.png)

* **Přehled po kliknutí na widget:** Otevře se čisté okno se současnou hodnotou, změnou oproti předchozímu měření, časem od posledního skenu a procentem času v cílovém rozmezí (**TIR**).
* **Nastavitelná délka grafu (1–24 h):** Plynule si zvolíte okno od 1 do 24 hodin s barevně zvýrazněným zeleným pásem vašeho cílového rozmezí.
* **Oddělené cíle a alarmy:** Cílové rozmezí (např. `3,9–10,0 mmol/l`) pro graf a TIR nastavujete zvlášť od prahů, kdy vás má aplikace aktivně varovat.
* **Info o senzoru v patičce:** V dolní liště karty *Data* vidíte na levé straně čas poslední aktualizace a vpravo stáří běžícího senzoru včetně jeho sériového čísla.

### 3. Chytré vizuální a prediktivní alarmy + 2 režimy odložení

Když glykémie překročí nastavený dolní nebo horní práh alarmu, widget na liště začne jemně, ale nepřehlédnutelně blikat. Po kliknutí máte na výběr hned ze **2 chytrých způsobů odložení**:

1. **Odložit na *X* minut:** Potřebujete se jen na chvíli soustředit? Nebo si myslíte, že se hladina po korekci sama vrátí do normálu, ale chcete to za chvíli raději ověřit? Nastavte si vlastní délku odložení — pokud glykémie po uplynutí času zůstane mimo rozmezí, widget vás znovu upozorní.
2. **Odložit do návratu do cílového rozmezí:** Už jste na výkyv zareagovali a nechcete, aby vám lišta za nějaký čas opět blikala? Alarm zůstane vypnutý, dokud se glykémie nevrátí zpět do cílového pásma (a pak se automaticky znovu aktivuje).

* **Prediktivní alarmy:** Kromě reakce na již překročené meze umí LibreBar11 na základě aktuální hodnoty a trendu upozornit i s předstihem na blížící se pokles nebo vzestup glykémie. Díky tomu máte více času zareagovat dříve, než se hodnota skutečně dostane mimo nastavený práh.

### 4. Více účtů současně a více sledovaných profilů

Ideální pro rodiče, pečující osoby i situace, kdy potřebujete mít na očích více lidí najednou:

* **Více účtů současně:** V aplikaci můžete mít připojených více účtů najednou — včetně kombinace služeb **LibreLinkUp** a **Dexcom Share** — a snadno mezi nimi přepínat podle toho, koho zrovna chcete sledovat.
* **Více sledovaných profilů/osob v účtu LibreLinkUp:** Pokud pod jedním účtem LibreLinkUp sledujete více osob (například více dětí nebo členů rodiny), LibreBar11 rozpozná všechny dostupné profily a umožní vám mezi nimi přehledně přepínat bez nutnosti se znovu přihlašovat.

### 5. Testovací kanál pro nedočkavé (Beta / Insider)

Chcete zkoušet nové funkce dříve než ostatní? V sekci **Obecné, motiv a jazyk** stačí zaškrtnout volbu **Zahrnout testovací (beta) verze při kontrole aktualizací**.

Aplikace automaticky jednou denně (ve 14:00 lokálního času zařízení) i kdykoliv na vyžádání na kartě *O aplikaci* kontroluje nová vydání přímo na GitHubu. Pokud používáte stabilní kanál, dostáváte jen ověřené verze; zapnutím beta kanálu uvidíte i předběžná (pre-release) vydání.

### 6. Sedm jazyků a 100% soukromí bez instalace

* **7 jazyků s automatickou detekcí:** Čeština, Deutsch, English, Español, Polski, Slovenčina a Українська.
* **Jediný `.exe` soubor:** Žádný instalátor, žádné služby na pozadí. Stačí spustit `LibreBar11.exe` a volitelně si zapnout spouštění po startu Windows 11.
* **Vaše data zůstávají jen u vás:** Aplikace nemá žádné vlastní servery ani telemetrii. Přihlašovací údaje k účtům LibreLinkUp a Dexcom Share jsou na vašem disku šifrovány a komunikace probíhá výhradně přímo mezi vaším počítačem a oficiálními servery příslušné služby.

### 7. Co se chystá dál (Roadmapa)

* Dlouhodobé dolaďování stability, rychlosti a nových drobností podle zpětné vazby komunity.
* Spousta dalších funkcí a vylepšení, ale o tom potom :)

---

<a id="instalace"></a>

## Stažení aplikace a návod ke spuštění

Nejnovější stabilní verzi si stáhnete **[zde na GitHubu](https://github.com/frydrychjiri/LibreBar11/releases/latest)**, případně si na stránce **[Releases na GitHubu](https://github.com/frydrychjiri/LibreBar11/releases)**, pokud chcete dostávat více aktualizací s dřívějším doručením postupných změn, stáhněte libovolnou novější verzi označenou jako _-beta_ a v aplikaci si následně zapněte beta kanál v Nastavení). Verzi si stáhnete klikem na _.exe_ soubor:
<p align="center">
  <img src="docs/images/exe_soubor.jpg" alt="Stažení .exe souboru" />
</p>

1. **Připravte si účet pro čtení dat:** LibreBar11 čte data přes **LibreLinkUp** nebo **Dexcom Share**. *(Obecné doporučení je použít samostatný/sekundární e-mail v případě sledování svých hodnot nebo účet odlišný od hlavního účtu senzoru — u obou služeb jde o doporučení z praxe a použití shodného e-mailu nebylo při vývoji LibreBar11 testováno.)*
2. **Zprovoznění zdroje dat:**
   * **LibreLinkUp:** V mobilní aplikaci FreeStyle LibreLink pošlete pozvánku na sekundární e-mail (Menu → *Propojené aplikace* → *LibreLinkUp*) a potvrďte ji. Samotnou aplikaci *LibreLinkUp* v telefonu nepotřebujete. Do LibreBar11 se následně budete přihlašovat údaji **LibreLinkUp**.
   * **Dexcom Share:** V aplikaci Dexcom je nutné mít aktivní sdílení alespoň s jedním příjemcem, aby se data odesílala na server; mobilní aplikaci *Dexcom Follow* ale pro LibreBar11 nepotřebujete. Do LibreBar11 se následně budete přihlašovat údaji **Dexcom** z aplikace, která odesílá data (nikoliv údaji z Dexcom Follow).
3. **Stáhněte `LibreBar11.exe`:** Na stránce **[Releases](https://github.com/frydrychjiri/LibreBar11/releases)** rozklikněte **[poslední stabilní vydání](https://github.com/frydrychjiri/LibreBar11/releases/latest)** nebo si zvolte novější -betaverzi, stáhněte soubor `LibreBar11.exe` viz screenshot výše a uložte ho na libovolné místo v počítači. Nestahujte soubor `LibreBar11.exe.sig`.
4. **Spusťte aplikaci:** Při prvním spuštění se může objevit modré okno **Windows SmartScreen** (*Systém Windows ochrannil váš počítač*). Je to běžné u nezávislých open-source aplikací bez komerčního podpisového certifikátu — klikněte na **Další informace** a poté na **Přesto spustit**.
5. **Projděte krátkým průvodcem:** Vyberte si jazyk, vzhled lišty, jednotky a přihlaste se účtem LibreLinkUp nebo účtem Dexcom (patřící odesílateli). Během chvíle máte glykémii na liště.

---

## Dobrovolná podpora projektu

LibreBar11 je a navždy zůstane **zcela zdarma, bez reklam a bez jakýchkoliv zamčených funkcí**. Pokud vám aplikace každodenně zpříjemňuje život s diabetem a chcete dobrovolně podpořit její další vývoj nebo mi poslat symbolické „virtuální kafe“, informace o možnostech podpory najdete přímo uvnitř aplikace na záložce **O aplikaci**.

---

## Právní a zdravotní upozornění

> **Upozornění:** LibreBar11 je nezávislý informační nástroj určený výhradně pro přehledové zobrazení dat a **není certifikovaným zdravotnickým prostředkem**.
>
> Aplikace nenahrazuje oficiální aplikaci FreeStyle LibreLink či Dexcom, čtečku/přijímač ani odbornou lékařskou péči. Zobrazené hodnoty jsou přebírány ze služeb LibreLinkUp a Dexcom Share a mohou být zpožděné, neúplné nebo nedostupné z důvodu výpadku sítě či služeb třetích stran. **Nikdy podle hodnot v této aplikaci nedávkujte inzulín** a nepoužívejte ji jako jediný podklad pro léčebná rozhodnutí — před každým zásahem vždy ověřte glykémii oficiální aplikací (FreeStyle LibreLink nebo Dexcom), čtečkou/přijímačem nebo měřením glukometrem z krve.
>
> **Ochranné známky:** LibreBar11 je nezávislý komunitní projekt a není nijak spojen, sponzorován, schválen ani podporován společnostmi Abbott Laboratories, Dexcom, Inc. nebo Microsoft Corporation. FreeStyle, Libre, LibreLink a LibreLinkUp jsou ochranné známky skupiny společností Abbott; Dexcom a Dexcom Share jsou ochranné známky společnosti Dexcom, Inc.; Windows je ochranná známka společnosti Microsoft Corporation.

---

## Licence

Tento projekt je šířen pod licencí **GNU General Public License v3.0 (GPLv3)** — viz soubor [`LICENSE`](LICENSE).

Copyright © 2026 Jiří Frydrych

---
---

<a id="english-version"></a>

<div align="center">

**🇬🇧 English** &nbsp;|&nbsp; **🇨🇿 [Zpět na českou verzi](#librebar11)**

</div>

<a id="czech-version"></a>

<h1 align="center">LibreBar11</h1>

<p align="center">
  A lightweight, portable Windows 11 taskbar glucose widget connected to LibreLinkUp and Dexcom Share.
</p>

> **Quick links:** [Download latest version](https://github.com/frydrychjiri/LibreBar11/releases/latest) · [Installation steps](#download--quick-start) · [Changelog - popis změn v jednotlivých verzích](https://github.com/frydrychjiri/LibreBar11/blob/main/CHANGELOG.md) · [Project website](https://librebar11.fun/) · [Facebook group](https://www.facebook.com/groups/librebar11) · [Legal & medical disclaimer](#legal--medical-disclaimer)

---

## Why LibreBar11 Exists

I build this application as someone who **personally lives with T1D** (Type 1 Diabetes). It started from a very simple daily frustration: while working on my computer, I hated having to take my hands off the keyboard and reach for my phone every few minutes just to see where my blood sugar was heading.

I wanted my current glucose reading and trend arrow sitting quietly in plain sight — right on the Windows 11 taskbar. Knowing that other people living with T1D, parents, and caregivers share that exact need, I decided to share **LibreBar11** publicly. It is — and will always remain — **100% free** for the entire community.

---

## Key Features

### 1. Live Glucose & Trend Directly on the Windows 11 Taskbar

![Taskbar Preview](docs/images/taskbar-preview.png)

* **Standard & Compact Modes:** Choose between a classic widget or a compact version on the Windows 11 taskbar. When using multiple monitors, the widget always appears on the main screen.
* **Flexible Placement:** The widget can appear on the left side of the main taskbar, as a dynamic icon in the system tray (near the clock), or in both locations simultaneously.
* **Native Windows 11 Look & OLED Mode:** Automatically follows Windows Dark & Light themes (or locks to your preferred mode) and hides itself automatically during fullscreen games or videos. Also includes a manually selectable **OLED** theme with pure black backgrounds, no shadows, and a transparent taskbar pill, plus independent OLED burn-in protection that subtly shifts the widget by a few pixels every 4 minutes (works regardless of the selected theme).
* **Clear Stale-Data Protection:** If sensor data becomes older than your chosen threshold (default is 10 minutes), the reading turns grey, ensuring you never rely on outdated information. Supports both **`mmol/l`** and **`mg/dl`**.

### 2. Configurable 1–24h Chart, Custom Target Range & TIR

![Graph and Settings](docs/images/graph-settings.png)

* **Full Flyout Dashboard:** Click the taskbar widget anytime to see the current reading, delta since the last scan, reading age, and Time In Range (**TIR %**).
* **Adjustable 1–24h Trend Graph:** Pick any span between 1 and 24 hours with a clean shaded band for your target range and automatic Y-axis scaling.
* **Target Range Separate from Alarms:** Keep your healthy target band (e.g., `3.9–10.0 mmol/l`) independent from the stricter low/high limits that trigger active visual alerts.
* **Sensor Age & Serial Number:** The footer of the *Data* tab shows the latest sync time (`HH:mm`) on the left and active sensor day plus serial number on the right.

### 3. Smart Visual & Predictive Alarms + 2 Snooze Modes

Whenever glucose crosses your low or high alarm limits, the taskbar widget gently flashes so you notice without noisy interruptions. Clicking it gives you **two thoughtful snooze options**:

1. **Timed Snooze (*X* minutes):** Do you expect your glucose level to return to normal on its own after a correction, but want to double-check it later? Set a custom snooze duration—if your glucose level is still outside the target range once the time is up, the widget will alert you again.
2. **Smart Snooze Until Back in Target Range:** Already treated the low or high and don't want repeated flashing while waiting for numbers to settle? Snooze until glucose returns inside your target range, and the alarm arms itself again automatically.

* **Predictive Alarms:** In addition to standard threshold alerts, LibreBar11 can warn you ahead of time when your current reading and trend indicate an approaching low or high—giving you more time to act before glucose actually crosses your limit.

### 4. Multiple Accounts & Followed Profiles

Built for parents, caregivers, and anyone keeping an eye on more than one person:

* **Multiple Accounts Simultaneously:** Connect multiple accounts at the same time—including any mix of **LibreLinkUp** and **Dexcom Share**—and switch smoothly between them whenever you need.
* **Multiple Followed Profiles in LibreLinkUp:** If a single LibreLinkUp account follows more than one person (such as multiple children or family members), LibreBar11 detects all available profiles and lets you switch between them cleanly without signing out and back in.

### 5. Beta / Insider Channel for Early Features

Want to try upcoming improvements before general release? Just tick **Include pre-release (beta) versions when checking for updates** under **General, Theme & Language**.

LibreBar11 checks GitHub Releases silently once a day at 14:00 local time (and manually anytime from the *About* tab). Stable users only see tested stable releases, while opt-in beta testers get pre-releases right away.

### 6. Seven Languages & 100% Local Privacy

* **7 Languages + Auto-Detection:** Čeština, Deutsch, English, Español, Polski, Slovenčina, and Українська.
* **Single Portable `.exe`:** Zero installer, zero background bloat. Just run portable `LibreBar11.exe` from any folder and optionally toggle automatic startup with Windows 11.
* **Your Health Data Stays Yours:** No telemetry, no analytics, and no middleman servers. Credentials for LibreLinkUp and Dexcom Share are encrypted locally on your PC, and the app communicates exclusively with the official servers of the selected service.

### 7. Planned Improvements (Roadmap)

* Ongoing polish, reliability improvements, and community-driven refinements.
* More great features :)

---

<a id="installation"></a>

## Download & Quick Start

You can download the latest stable version **[here on GitHub](https://github.com/frydrychjiri/LibreBar11/releases/latest)**. Alternatively, if you would like to receive more frequent updates with earlier access to new changes, you can download any newer version marked as _-beta_ from the **[Releases page on GitHub](https://github.com/frydrychjiri/LibreBar11/releases)** (and then enable the beta channel in the application's Settings). To download a version, simply click on the _.exe_ file:
<p align="center">
  <img src="docs/images/exe_soubor.jpg" alt="Download this .exe file" />
</p>

1. **Prepare a Data Account:** LibreBar11 reads data via **LibreLinkUp** or **Dexcom Share**. *(As a general rule, using a separate/secondary email or account distinct from the primary sensor account is recommended; using the same email address has not been tested during LibreBar11 development.)*
2. **Setting Up Your Source:**
   * **LibreLinkUp:** In the FreeStyle LibreLink mobile app, send an invitation to a secondary email address (Menu → *Connected Apps* → *LibreLinkUp*) and confirm it. You do not need the *LibreLinkUp* app itself installed on your phone. You will then log in to LibreBar11 using your **LibreLinkUp** credentials.
   * **Dexcom Share:** In the Dexcom app, you must have sharing enabled with at least one recipient to ensure data is sent to the server; however, you do not need the *Dexcom Follow* mobile app for LibreBar11. You will then log in to LibreBar11 using the **Dexcom** credentials from the app that sends the data (not the credentials from Dexcom Follow).
3. **Download `LibreBar11.exe`:** On the **[Releases](https://github.com/frydrychjiri/LibreBar11/releases)** page, select the **[latest stable release](https://github.com/frydrychjiri/LibreBar11/releases/latest)**—or choose a newer _-beta_ version—download the `LibreBar11.exe` file (see the screenshot above), and save it anywhere on your computer. Do not download the `LibreBar11.exe.sig` file.
4. **Launch & SmartScreen Note:** On first launch, Windows may show a **Windows SmartScreen** prompt (*Windows protected your PC*). That happens because independent open-source builds aren't signed with a paid commercial certificate — click **More info** and then **Run anyway**.
5. **Follow the quick setup guide:** Select your preferred language, the appearance of the bar, and your units of measurement, then sign in with your LibreLinkUp or Dexcom Share account. Within a minute, your blood glucose level will appear on the bar.

---

## Voluntary Support

LibreBar11 is and will always remain **completely free, ad-free, and without paywalled features**. If the widget helps make daily life with diabetes a little easier and you'd like to voluntarily support ongoing development or buy me a coffee, you can find the details directly inside the app's **About** tab.

---

## Legal & Medical Disclaimer

> **Important Notice:** LibreBar11 is an independent informational display utility and is **not a certified medical device**.
>
> It does not replace the official FreeStyle LibreLink or Dexcom app, reader/receiver, or professional medical advice. Glucose values are retrieved from LibreLinkUp and Dexcom Share and may be delayed, incomplete, or unavailable due to network or third-party service outages. **Never dose insulin based on readings shown in this widget** and never use it as the sole basis for treatment decisions — always verify your blood glucose using an official app (FreeStyle LibreLink or Dexcom), reader/receiver, or blood glucose meter first.
>
> **Trademarks:** LibreBar11 is an independent project and is not affiliated with, sponsored, endorsed, or supported by Abbott Laboratories, Dexcom, Inc., or Microsoft Corporation. FreeStyle, Libre, LibreLink, and LibreLinkUp are trademarks of the Abbott group of companies; Dexcom and Dexcom Share are trademarks of Dexcom, Inc.; Windows is a trademark of Microsoft Corporation.

---

## License

This project is distributed under the **GNU General Public License v3.0 (GPLv3)** — see the [`LICENSE`](LICENSE) file for the full license text.

Copyright © 2026 Jiří Frydrych
