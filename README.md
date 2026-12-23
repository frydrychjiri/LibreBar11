<div align="center">

**🇨🇿 Čeština** &nbsp;|&nbsp; **🇬🇧 [English below](#english-version)**

</div>

<p align="center">
  <img src="docs/images/banner.jpg" alt="LibreBar11 Banner" />
</p>

<h1 align="center">LibreBar11</h1>

<p align="center">
  Widget glykémie pro hlavní panel Windows 11 napojený na službu LibreLinkUp.
</p>
<p align="center">
  Web projektu: https://librebar11.fun/
</p>
<p align="center">
  Facebook stránka pro komunitu uživatelů: https://www.facebook.com/groups/librebar11
</p>

---

## Proč LibreBar11 existuje

Tuto aplikaci vyvíjím jako člověk, který **sám žije s diabetem 1. typu** (DM1). Vznikla z jednoduché každodenní potřeby: když pracuji na počítači, nechci každou chvíli odkládat ruce z klávesnice a sahat po telefonu jen proto, abych zjistil, kam se zrovna ubírá moje glykémie.

Cílem bylo mít aktuální hodnotu a trendovou šipku nenápadně přímo na očích. Protože věřím, že stejnou maličkost ocení i ostatní diabetici, rodiče dětí s DM1 či jejich blízcí, vznikl **LibreBar11**. Projekt je a navždy zůstane **zcela zdarma** pro celou komunitu.

---

## Co LibreBar11 umí

### 1. Glykémie a trend přímo na liště Windows 11

![Taskbar Preview](docs/images/taskbar-preview.png)

* **Standardní i kompaktní zobrazení:** Vyberte si klasický widget nebo kompaktní variantu na liště Windows 11. Př používání více monitorů je widget vždy na hlavní obrazovce.
* **Kde se vám to hodí:** Widget se může zobrazovat vlevo na hlavní liště, jako dynamická ikona v oznamovací oblasti u hodin (System Tray), nebo na obou místech současně.
* **Přirozený vzhled Windows 11:** Automaticky respektuje tmavý i světlý režim systému (případně si vyberete napevno), při hře nebo videu přes celou obrazovku se sám skryje a nikdy nepřekáží.
* **Bezpečné rozpoznání výpadku:** Pokud jsou data ze senzoru starší než vámi nastavený limit (výchozí doba je 10 min), údaj čitelně zešedne, abyste se nikdy nespoléhali na zastaralé číslo. Podporuje **`mmol/l`** i **`mg/dl`**.

### 2. Interaktivní 1–24h graf, cílové rozmezí a TIR

![Graph and Settings](docs/images/graph-settings.png)

* **Přehled po kliknutí na widget:** Otevře se čisté okno se současnou hodnotou, změnou oproti předchozímu měření, časem od posledního skenu a procentem času v cílovém rozmezí (**TIR**).
* **Nastavitelná délka grafu (1–24 h):** Plynule si zvolíte okno od 1 do 24 hodin s barevně zvýrazněným zeleným pásem vašeho cílového rozmezí.
* **Oddělené cíle a alarmy:** Cílové rozmezí (např. `3,9–10,0 mmol/l`) pro graf a TIR nastavujete zvlášť od prahů, kdy vás má aplikace aktivně varovat.
* **Info o senzoru v patičce:** V dolní liště karty *Data* vidíte na levé straně čas poslední aktualizace a vpravo stáří běžícího senzoru včetně jeho sériového čísla.

### 3. Chytré vizuální alarmy a 2 režimy odložení

Když glykémie překročí nastavený dolní nebo horní práh alarmu, widget na liště začne jemně, ale nepřehlédnutelně blikat. Po kliknutí máte na výběr hned ze **2 chytrých způsobů odložení**:

1. **Odložit na *X* minut:** Potřebujete se jen na chvíli soustředit? Nebo si myslíte, že se hladina po korekci sama vrátí do normálu, ale chcete to za chvíli raději ověřit? Nastavte si vlastní délku odložení — pokud glykémie po uplynutí času zůstane mimo rozmezí, widget vás znovu upozorní.
2. **Odložit do návratu do cílového rozmezí:** Už jste na výkyv zareagovali a nechcete, aby vám lišta za nějaký čas opět blikala? Alarm zůstane vypnutý, dokud se glykémie nevrátí zpět do cílového pásma (a pak se automaticky znovu aktivuje).

### 4. Testovací kanál pro nedočkavé (Beta / Insider)

Chcete zkoušet nové funkce dříve než ostatní? V sekci **Obecné, motiv a jazyk** stačí zaškrtnout volbu **Zahrnout testovací (beta) verze při kontrole aktualizací**.

Aplikace automaticky jednou denně (ve 14:00 lokálního času zařízení) i kdykoliv na vyžádání na kartě *O aplikaci* kontroluje nová vydání přímo na GitHubu. Pokud používáte stabilní kanál, dostáváte jen ověřené verze; zapnutím beta kanálu uvidíte i předběžná (pre-release) vydání.

### 5. Šest jazyků a 100% soukromí bez instalace

* **6 jazyků s automatickou detekcí:** Čeština, Deutsch, English, Español, Polski a Slovenčina.
* **Jediný `.exe` soubor:** Žádný instalátor, žádné služby na pozadí. Stačí spustit `LibreBar11.exe` a volitelně si zapnout spouštění po startu Windows 11.
* **Vaše data zůstávají jen u vás:** Aplikace nemá žádné vlastní servery ani telemetrii. Heslo k účtu LibreLinkUp je na vašem disku šifrováno a komunikace probíhá výhradně přímo mezi vaším počítačem a oficiálními servery LibreLinkUp.

### 6. Co se chystá dál (Roadmap)

* Dlouhodobé dolaďování stability, rychlosti a nových drobností podle zpětné vazby komunity.
* Spousta dalších funkcí a vylepšení, ale o tom potom :)

---

## Stažení aplikace a návod ke spuštění

Nejnovější verzi si vždy stáhnete přímo na stránce **[Releases na GitHubu](https://github.com/frydrychjiri/LibreBar11/releases)**.

1. **Připravte si účet sledujícího (Follower):** LibreBar11 čte data přes **LibreLinkUp**. Proto si ji prosím nainstalujte.
2. **Zprovoznění aplikace LibreLinkUp:** V mobilní aplikaci FreeStyle LibreLink (v té aplikaci, kterou skenujete senzor) pošlete e-mailovou pozvánku na svůj jiný (sekundární) e-mail (Menu → *Propojené aplikace* → *LibreLinkUp*) a pozvánku potvrďte v e-mailu a mobilní aplikaci LibreLinkUp. *(Použití jiné e-mailové adresy, než která je použita pro registraci účtu LibreLink, je přímé doporučení poskytovatelů aplikace. Provázání se shodnou e-mailovou adresou v obou aplikacích při vývoji LibreBar11 netestováno.)*
3. **Stáhněte `LibreBar11.exe`:** Na stránce **[Releases](https://github.com/frydrychjiri/LibreBar11/releases)** rozklikněte poslední vydání, stáhněte soubor `LibreBar11.exe` (nebo ZIP s ním) a uložte ho na libovolné místo v počítači.
4. **Spusťte aplikaci:** Při prvním spuštění se může objevit modré okno **Windows SmartScreen** (*Systém Windows ochrannil váš počítač*). Je to běžné u nezávislých open-source aplikací bez komerčního podpisového certifikátu — klikněte na **Další informace** a poté na **Přesto spustit**.
5. **Projděte krátkým průvodcem:** Vyberte si jazyk, vzhled lišty, jednotky a přihlaste se účtem sledujícího LibreLinkUp. Během minuty máte glykémii na liště.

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

**🇬🇧 English** &nbsp;|&nbsp; **🇨🇿 [Zpět na českou verzi](#librebar-11)**

</div>

<h1 align="center">LibreBar11</h1>

<p align="center">
  A lightweight, portable Windows 11 taskbar glucose widget connected to LibreLinkUp.
</p>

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
* **Native Windows 11 Look & Behavior:** Automatically follows Windows Dark & Light themes (or locks to your preferred mode) and hides itself automatically during fullscreen games or videos.
* **Clear Stale-Data Protection:** If sensor data becomes older than your chosen threshold (default is 10 minutes), the reading turns grey, ensuring you never rely on outdated information. Supports both **`mmol/l`** and **`mg/dl`**.

### 2. Configurable 1–24h Chart, Custom Target Range & TIR

![Graph and Settings](docs/images/graph-settings.png)

* **Full Flyout Dashboard:** Click the taskbar widget anytime to see the current reading, delta since the last scan, reading age, and Time In Range (**TIR %**).
* **Adjustable 1–24h Trend Graph:** Pick any span between 1 and 24 hours with a clean shaded band for your target range and automatic Y-axis scaling.
* **Target Range Separate from Alarms:** Keep your healthy target band (e.g., `3.9–10.0 mmol/l`) independent from the stricter low/high limits that trigger active visual alerts.
* **Sensor Age & Serial Number:** The footer of the *Data* tab shows the latest sync time (`HH:mm`) on the left and active sensor day plus serial number on the right.

### 3. Smart Visual Alarms & 2 Snooze Modes

Whenever glucose crosses your low or high alarm limits, the taskbar widget gently flashes so you notice without noisy interruptions. Clicking it gives you **two thoughtful snooze options**:

1. **Timed Snooze (*X* minutes):** Do you expect your glucose level to return to normal on its own after a correction, but want to double-check it later? Set a custom snooze duration—if your glucose level is still outside the target range once the time is up, the widget will alert you again.
2. **Smart Snooze Until Back in Target Range:** Already treated the low or high and don't want repeated flashing while waiting for numbers to settle? Snooze until glucose returns inside your target range, and the alarm arms itself again automatically.

### 4. Beta / Insider Channel for Early Features

Want to try upcoming improvements before general release? Just tick **Include pre-release (beta) versions when checking for updates** under **General, Theme & Language**.

LibreBar11 checks GitHub Releases silently once a day at 14:00 local time (and manually anytime from the *About* tab). Stable users only see tested stable releases, while opt-in beta testers get pre-releases right away.

### 5. Six Languages & 100% Local Privacy

* **6 Languages + Auto-Detection:** Čeština, Deutsch, English, Español, Polski, and Slovenčina.
* **Single Portable `.exe`:** Zero installer, zero background bloat. Just run portable `LibreBar11.exe` from any folder and optionally toggle automatic startup with Windows 11.
* **Your Health Data Stays Yours:** No telemetry, no analytics, and no middleman servers. Your LibreLinkUp password is encrypted locally on your PC, and the app communicates exclusively with official LibreLinkUp servers.

### 6. Planned Improvements (Roadmap)

* Ongoing polish, reliability improvements, and community-driven refinements.
* More great features :)

---

## Download & Quick Start

Grab the latest build directly from the **[GitHub Releases page](https://github.com/frydrychjiri/LibreBar11/releases)**.

1. **Prepare a Follower Account:** LibreBar11 reads data via **LibreLinkUp**. Please install this application.
2. **Setting up LibreLinkUp:** In the FreeStyle LibreLink mobile app (the app you use to scan your sensor), send an email invitation to a different (secondary) email address (Menu → *Connected Apps* → *LibreLinkUp*). Then, confirm the invitation via the email received and within the LibreLinkUp mobile app. *(The apps developers specifically recommend using an email address different from the one used for your main LibreLink account. Using the same email address for both applications has not been tested during LibreBar11 development.)*
3. **Download `LibreBar11.exe`:** Open **[Releases](https://github.com/frydrychjiri/LibreBar11/releases)**, download `LibreBar11.exe` (or the release ZIP), and place it in any folder you like on your computer.
4. **Launch & SmartScreen Note:** On first launch, Windows may show a **Windows SmartScreen** prompt (*Windows protected your PC*). That happens because independent open-source builds aren't signed with a paid commercial certificate — click **More info** and then **Run anyway**.
5. **Follow the quick setup guide:** Select your preferred language, the appearance of the bar, and your units of measurement, then log in using your LibreLinkUp follower account. Within a minute, your blood glucose level will appear on the bar.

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
