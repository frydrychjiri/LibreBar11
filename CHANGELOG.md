# CHANGELOG.md — Přehled změn LibreBar 11

> Verzování probíhá výhradně podle schématu `v0.x.0` — každá ucelená sada požadavků (1 prompt) zvyšuje minor verzi přesně o jeden krok. Tento přehled popisuje výhradně změny samotné aplikace pro Windows 11.

---

## v0.15.0 — Spolehlivá nabídka Start, volitelné okraje widgetu, lepší graf a nižší zátěž CPU/RAM
- **Spolehlivé zobrazení nad nabídkou Start a optimalizace zátěže (`CPU` / `RAM`):** Opraveno schovávání widgetu po stisknutí klávesy Windows nebo kliknutí na tlačítko Start (okna systémové nabídky Start a vyhledávání již nespouštějí falešnou celoobrazovkovou detekci a Z-order se bezpečně obnovuje s horním limitem kontroly bez zacyklení). Současně byla snížena spotřeba procesoru i paměti (vypnutím serverového GC pro lehčí pracovní sadu WPF, uvolňováním nativních Win32 GDI+ ikon, cachováním zmrazených štětců v hlavním okně i grafu a prodloužením nečinných intervalů časovačů).
- **Nová volba šířky okrajů widgetu a čistší čtení stáří na liště:** V sekci *Vlastnosti widgetu* lze nyní vybrat **Okraje widgetu** (**Úzké** `1,0 px` jako výchozí pro čisté zaoblené rohy bez vystouplého lemu, nebo **Standardní** `1,5 px`). Ze zobrazení stáří hodnoty na hlavní liště byla odstraněna úvodní oddělovací tečka před minutami.
- **Vylepšená karta *Data* a přehlednější graf bez nadbytečných teček:** Graf na kartě *Data* nově vyplňuje dostupný prostor okna, byl odstraněn horní popisný řádek nad grafem, z křivky i spodní osy X byly odstraněny bodové tečky a svislá osa Y se lépe škáluje kolem reálných dat (spodní mez neklesá na `1,0 mmol/l`, pokud naměřená hodnota neklesne pod `2,0 mmol/l`). V kartě *Čas v rozmezí* jsou nízké/vysoké podíly označeny barevnými šipkami (`↓` / `↑`) a karta *Stáří hodnoty* zobrazuje čistý údaj bez slova „před“.
- **Přichycená spodní lišta v *Nastavení* s okamžitou odezvou uložení:** Spodní lišta s tlačítky **Uložit** a **Ukončit aplikaci** je nyní trvale viditelná i při posouvání sekcí. Po kliknutí na **Uložit** se přímo na tlačítku na ~2,5 s zobrazí **„✓ Uloženo“** (případná nová úprava nastavení text ihned vrátí zpět) a přibylo upřesnění volby zobrazení widgetu při alarmu přes celou obrazovku.
- **Přepracovaná karta *O aplikaci*:** Sekce **Nápověda a tipy** je nyní sbalovací (se zjednodušeným výčtem chytrých funkcí a upravenými popisky beta verzí a aktualizací) a nově se nachází nad sbalovací sekcí **Odkazy a podpora dalšího vývoje**, která obsahuje upřesněné texty pro dobrovolnou podporu přes CZK/EUR QR kódy a IBAN.

## v0.14.0 — Stabilita na liště Windows 11, nabídka Start, Nápověda a vylepšené ovládání
- **Spolehlivá viditelnost widgetu nad nabídkou Start a přesnější vystředění:** Opraveno občasné schování widgetu za hlavní lištu při otevření a zavření nabídky Start Windows 11 (rozšířené systémové háky a zpožděné ukotvení). Zohlednění horního 1px lemu lišty dále zpřesnilo svislé vystředění widgetu a úprava průhlednosti pozadí i síly rámečku (`1,5 px`) sjednotila plynulé zaoblené rohy u světlého widgetu i při blikání alarmu.
- **Jediná instance aplikace a chytřejší celoobrazovkový režim:** Opětovné spuštění `LibreBar11.exe` již nespustí druhý proces, ale otevře stávající okno aplikace. Zpřesněna detekce celoobrazovkových oken v prohlížečích (např. YouTube bez okrajů) a do sekce *Alarmy* přidána volba **Zobrazit widget přes celou obrazovku při blikajícím alarmu** (výchozí vypnuto).
- **Chytré odložení alarmů, úsporný časovač a aktualizace dat:** Banner aktivního alarmu na kartě *Data* nově nabízí obě tlačítka současně (*Odložit na X min* i *Odložit alarm*). Ruční aktualizace v Nastavení přesně uvádí čas synchronizace (`HH:mm`) a u starších hodnot připojí čas posledního známého měření senzoru. Výchozí formát stáří je nastaven po minutách, časovač stáří šetří prostředky (1 s pouze při otevřeném okně, blikání nebo vteřinovém formátu, jinak 10 s), vylepšena horní i dolní mez osy Y grafu a souhlas s prvním upozorněním (`disclaimerAccepted`) se již po aktualizaci aplikace neopakuje.
- **Přehlednější hlavička, Nastavení a Průvodce:** Dlouhé jméno v horním panelu okna se zkracuje nad 20 znaků a při odpojeném účtu se nezobrazuje žádný zástupný text; přepínač zobrazení jména v posledním kroku průvodce se projevuje okamžitě. V Nastavení se tlačítko **Uložit** při neuložených změnách zvýrazní třetí akcentní barvou (petrolejově zelená) a sekce *Vlastnosti widgetu* řadí *Umístění* před *Velikost widgetu*. Průvodce v Kroku 1 řadí hlavní jazyky *Automaticky*, *Čeština*, *Slovenčina*, *English*, doplňuje upozornění na AI překlady a v kroku widgetu vysvětluje funkci zešednutí starých hodnot (výchozí 15 min).
- **Nová *Nápověda* a přepracovaná karta *O aplikaci*:** Přidána samostatná sekce **Nápověda a tipy** (vysvětlení hodnoty Delta, zešednutí starých dat, zapojení do testovacích beta verzí, denní kontroly aktualizací ve 14:00 i hlavních funkcí), přepracován úvodní blok i patička karty *Data* (`Senzor: den ...`), odstraněn příběh o vzniku aplikace, sekce **Odkazy a podpora dalšího vývoje** je nově sbalovací s informací o připravované dobrovolné podpoře a právní informace byly doplněny o 4. odstavec transparentnosti AI (AI Act).

## v0.13.0 — Abecední řazení jazyků, přehlednější výběr jazyka v průvodci a dvojjazyčné README
- **Abecední řazení jazyků v Nastavení:** Nabídka jazyků v sekci *Obecné, motiv a jazyk* je nyní po volbě *Automaticky* seřazena přehledně abecedně podle nativního názvu (`Čeština`, `Deutsch`, `English`, `Español`, `Polski`, `Slovenčina`).
- **Hlavní a rozbalovací jazyky v Průvodci prvním spuštěním:** V úvodním kroku průvodce jsou přímo zobrazeny hlavní volby (`Automaticky`, `Čeština`, `English`, `Slovenčina`) jako přehledné tlačítkové štítky s vlaječkou a ostatní jazyky (`Deutsch`, `Español`, `Polski`) jsou úsporně schovány v rozbalovací sekci **Další jazyky** (všech 6 jazykových mutací).
- **Dvojjazyčná dokumentace repozitáře (`README.md`):** Připraven přehledný český i anglický popis aplikace včetně příběhu vzniku, návodu ke stažení, přehledu funkcí a složky `docs/images/` pro nahrání screenshotů.

## v0.12.0 — Povinné potvrzení před prvním použitím a kompletní právní informace
- **Modální upozornění před prvním spuštěním:** Pokud uživatel ještě nepotvrdil podmínky (`disclaimerAccepted`), zobrazí se před načtením widgetu, hlavního rozhraní i připojením ke službě LibreLinkUP povinné dialogové okno s upozorněním (v aktuálním jazyce aplikace nebo automaticky dle jazyka Windows s výchozím anglickým fallbackem). Okno nelze zavřít křížkem, klávesou `Esc` ani `Alt+F4` bez potvrzení a po odsouhlasení se volba trvale uloží do konfigurace včetně verze a časového razítka.
- **Rozšířené právní upozornění na kartě *O aplikaci*:** Původní krátká poznámka byla nahrazena plným textem ve všech 6 jazycích (`cs`, `sk`, `en`, `de`, `pl`, `es`) rozděleným na části *Zdravotní upozornění*, *Ochrana soukromí a zabezpečení dat* a *Ochranné známky*.

## v0.11.0 — Přesné vystředění kompaktního widgetu, časy bez vteřin a přehlednější patička
- **Vertikální vystředění kompaktního widgetu na liště:** Upraveno zarovnání plovoucího widgetu na hlavní lištu Windows 11 s přesností na pixely i vykreslování písma uvnitř kompaktní varianty (`32 px`), takže je nyní svisle přesně na středu lišty i rámečku.
- **Čas aktualizací bez vteřin (`HH:mm`):** Čas poslední aktualizace v okně aplikace i v potvrzení po ručním obnovení se nyní zobrazuje přehledně pouze v hodinách a minutách bez vteřin.
- **Čas aktualizace vlevo, stáří a SN senzoru vpravo:** Spodní lišta karty *Data* nově zobrazuje vlevo jen informaci o poslední aktualizaci a vpravo samostatně údaj o běhu senzoru včetně jeho sériového čísla (`Senzor Den X/14 · SN ...`).
- **Úklid záložky *O aplikaci*:** Ze spodního upozornění na kartě *O aplikaci* byly odstraněny nadbytečné údaje o aktivním pacientovi, dni senzoru a jeho sériovém čísle.

## v0.10.0 — Automatická kontrola aktualizací z GitHub Releases a podpora beta kanálu
- **Kontrola aktualizací na kartě *O aplikaci*:** Vedle aktuální verze (`v0.10.0`) přibylo tlačítko **Zkontrolovat aktualizace**, které ověří nová vydání na GitHubu (`frydrychjiri/LibreBar11`) a při nálezu novější verze nabídne přímé tlačítko pro stažení `LibreBar11.exe`.
- **Denní kontrola na pozadí ve 14:00:** Aplikace jednou denně po 14:00 lokálního času zařízení tiše zkontroluje dostupnost nové verze (pokud byl počítač ve 14:00 vypnutý, provede kontrolu po jeho zapnutí v daný den) a při nalezení aktualizace zobrazí nenápadné upozornění v oznamovací oblasti.
- **Volba testovacích (beta / pre-release) verzí:** V sekci *Obecné, motiv a jazyk* přibylo zaškrtávátko **Zahrnout testovací (beta) verze při kontrole aktualizací** (ve výchozím stavu vypnuto — sleduje jen stabilní vydání).
- **Propojení odkazů na GitHub projektu:** Odkaz na changelog, web projektu i přehled vydání v záložce *O aplikaci* nyní směřuje přímo na repozitář `frydrychjiri/LibreBar11`.

## v0.9.0 — Hláška nad tlačítkem aktualizace glykémie a intuitivní směr šipek sekcí
- **Hláška přímo u akčního tlačítka:** Po kliknutí na **Aktualizovat hodnotu glykémie** nebo **Odhlásit se** v první sekci nastavení se potvrzovací či chybová zpráva nově zobrazí přímo nad příslušnými tlačítky v sekci *Připojení LibreLinkUP*, nikoliv dole nad tlačítkem *Uložit*.
- **Směr šipek sbalovacích sekcí:** Sbalené sekce v Nastavení nyní ukazují šipkou dolů (rozbalit) a rozbalené sekce šipkou nahoru (sbalit).

## v0.8.0 — Sbalovací sekce Nastavení, krokovací tlačítka, odhlášení a vylepšený průvodce
- **Přehlednější Nastavení se 5 sbalovacími sekcemi:** Všech 5 sekcí v Nastavení (*Připojení LibreLinkUP*, *Vlastnosti widgetu*, *Cílové rozmezí a graf*, *Alarmy*, *Obecné, motiv a jazyk*) lze nově nezávisle sbalit i rozbalit a jejich stav se pamatuje mezi spuštěními.
- **Odhlášení a okamžitá aktualizace přímo v sekci Připojení LibreLinkUP:** Do první sekce přibylo tlačítko **Odhlásit se** (smaže uložené údaje, resetuje relaci a vyčistí widget), volba **Zobrazovat jméno v horním panelu** a přejmenované tlačítko **Aktualizovat hodnotu glykémie**.
- **Krokovací tlačítka `− / +` a tečka i čárka ve všech číselných polích:** Každé číselné pole v Nastavení i Průvodci má nyní ovládací tlačítka `−` a `+` a spolehlivě přijímá desetinnou tečku `.` i čárku `,`. Interval obnovy se nově zadává přehledně v minutách (`1–10 min`).
- **Bezpečné meze cílového rozmezí a alarmů (`1,0–15,0 mmol/l`):** Nelze zadat nulu ani nereálně vysoký limit nad `15,0 mmol/l` (`270 mg/dl`), přičemž osa grafu se nadále automaticky škáluje i pro vyšší naměřené hodnoty.
- **Vylepšený Průvodce prvním spuštěním:** Úvodní krok nyní obsahuje volbu **Spouštět automaticky po startu Windows 11**, výběr motivu i vlaječku a název skutečně rozpoznaného jazyka u volby *Automaticky*. Krok *Cílové rozmezí a alarmy* jasně vysvětluje rozdíl mezi výpočtem TIR a blikáním alarmů, byla odstraněna nadbytečná tlačítka *Přeskočit* i spuštění průvodce z Nastavení a sjednocen název služby **LibreLinkUP**.
- **Opravy kompilace Windows projektu:** Opraveno volání překladu kontextového menu widgetu (`RefreshTranslations`) a předávání parametru velikosti widgetu do `TaskbarWidgetWindow.UpdateDisplay`.

## v0.7.0 — Vlastnosti widgetu, 6 jazyků s vlaječkami a průvodce prvním spuštěním
- **Nová sekce *Vlastnosti widgetu* a zpřehlednění Nastavení:** Nastavení je nově přehledně rozděleno do samostatných logických sekcí (*Připojení LibreLinkUp*, *Vlastnosti widgetu*, *Cílové rozmezí a graf*, *Alarmy a blikání na liště*, *Obecné, motiv a jazyk*).
- **Velikost widgetu a odstranění mezery na širokoúhlých monitorech:** Opraveno zbytečné roztahování mezery mezi hodnotou/jednotkou a trendovou šipkou u širokých monitorů (`SizeToContent="Width"`). Nově lze volit mezi velikostí **Standardní** a menší úspornější variantou **Kompaktní**.
- **Samostatné ovládání prvků na liště:** Přidána možnost skrýt jednotku na liště (**Zobrazovat jednotku (`mmol/l` / `mg/dl`)** s dynamickým názvem dle zvolených jednotek), skrýt stáří hodnoty (**Zobrazovat stáří hodnoty**) a samostatně zapínat či vypínat **Zešednout text při staré hodnotě** spolu s výběrem minut do zešednutí.
- **Ovládání blikání alarmů:** V sekci alarmů je jasně dostupná volba **Blikat při překročení prahů alarmu** pro uživatele, kteří preferují klidné barevné zvýraznění bez blikání.
- **6 jazyků s automatickou detekcí Windows 11 a vlaječkami:** Celá aplikace (widget, hlavní okno, menu alarmu i kontextové menu v oznamovací oblasti) nově podporuje **češtinu, slovenštinu, polštinu, angličtinu, němčinu a španělštinu** včetně automatického rozpoznání jazyka operačního systému (`Automaticky (dle Windows)`) a ostrých vektorových vlaječek v nabídce jazyků.
- **Nový Průvodce prvním spuštěním (2 fáze):** Při prvním spuštění vás průvodce nejprve ve dvou rychlých krocích provede volbou jazyka, motivu a jednotek a připojením účtu LibreLinkUp, načež se na liště okamžitě zobrazí aktuální glykémie. Následně nabídne volitelnou krátkou prohlídku vlastností widgetu, rozmezí/alarmů a grafu s živým náhledem na liště; průvodce lze kdykoliv znovu spustit z Nastavení.

## v0.6.0 — Vlastní ikona aplikace pro Windows 11
- **Vícerozlišená ikona aplikace (`app.ico`):** Nahraný grafický motiv aplikace se senzorem a widgetem lišty byl zarovnán na čtvercový formát a převeden do nativní Windows ikony se 7 rozlišeními (`256×256`, `128×128`, `64×64`, `48×48`, `32×32`, `24×24`, `16×16` RGBA) pro ostré zobrazení v Průzkumníku, na ploše i při vysokém DPI.
- **Ikona přímo uvnitř `LibreBar11.exe` a oken aplikace:** Ikona je nyní vložena nejen jako systémová ikona `.exe` souboru, ale i jako vestavěný WPF zdroj (`Resource`) uvnitř samostatného souboru, takže se spolehlivě zobrazuje v záhlaví hlavního okna i na kartě *O aplikaci*.

## v0.5.0 — Plný světlý motiv, zešednutí starých dat, 1–24h graf a přejmenování na LibreBar11
- **Název procesu a `.exe` souboru sjednocen na `LibreBar11`:** Ve Správci úloh i po sestavení nyní aplikace nese název `LibreBar11` (`LibreBar11.exe`) a automaticky přenáší dříve uložené nastavení ze složky `LibreTaskbar`. Přibyla výchozí ikona `app.ico` připravená ke snadné náhradě vlastní ikonou.
- **Kompletní světlý i tmavý režim celého GUI:** Při volbě světlého motivu (nebo automatického přepnutí podle Windows) se nyní přebarví nejen widget na liště, ale kompletně celé okno — záložky Data, Nastavení, O aplikaci i menu alarmu.
- **Zešednutí zastaralých hodnot při výpadku:** Pokud jsou data starší než uživatelem nastavená doba (výchozí 15 minut), widget na liště, ikona u hodin i přehled automaticky zešednou do dobře čitelného odstínu.
- **Chytřejší graf glykémie a cílové rozmezí:** Osa Y se dynamicky přizpůsobuje reálným hodnotám (včetně extrémně vysokých hodnot), na časové ose přibyly hodinové značky/tečky a délku grafu lze plynule měnit v rozsahu 1–24 hodin krokem po 1 hodině. Cílové rozmezí lze nově nastavit samostatně nezávisle na prazích alarmů.
- **Formát stáří hodnoty a čistší dashboard:** V Nastavení lze zvolit zobrazení stáří hodnoty po minutách (výchozí, např. `0 m`) nebo po vteřinách (`23 s`), případně kdykoliv upravit odsazení widgetu zleva (`Posun zleva`). Z přehledu bylo odstraněno sériové číslo senzoru pod stářím i tečka před textem `V cílovém rozmezí`.
- **Nová záložka „O aplikaci“ a úklid ovládání:** Do horní lišty přibyla třetí záložka *O aplikaci* s klikací verzí `v0.5.0` a připravenými sekcemi pro web a podporu. Tlačítko *Obnovit data* se přesunulo do Nastavení mezi *Uložit* a *Ukončit aplikaci*.
- **Opravy alarmů, varování při buildu a úspora paměti:** Opraveno oříznutí textu v menu alarmu (`AlarmMenuWindow`), při časovém odložení alarmu se v banneru zobrazí přesný čas konce bez tlačítka pro nechtěné trvalé odložení. Odstraněna varování kompilátoru (`CS0414`, `WFAC010`) a omezeno zbytečné překreslování GDI+/WPF štětců pro nižší zátěž paměti.

## v0.4.0 — Doladění chování Windows 11, odložení alarmu a sjednocení textů
- **Stabilní widget bez probliknutí:** Přidána ochrana Z-orderu přes Win32 `SetWinEventHook`, takže plovoucí widget vlevo na liště po otevření a zavření okna ani po kliknutí na hlavní panel neproblikne.
- **Chytré menu při blikajícím alarmu:** Kliknutí na blikající widget nebo ikonu u hodin nyní otevře nabídku se třemi možnostmi — *Odložit alarm* (do návratu do rozmezí), *Odložit alarm na X min* (s konfigurovatelnou dobou v Nastavení a automatickým znovu-rozblikáním po vypršení) a *Otevřít LibreBar 11*.
- **Přirozenější vzhled a ovládání okna:** Nahrazen posuvník tenkou zaoblenou verzí, opraven oříznutý stín pod oknem, sjednocena výška všech vstupních polí a selectboxů a přidáno zavírání dashboardu kliknutím kamkoliv mimo okno.
- **Vylepšený tok Nastavení a prvního spuštění:** Při úplně prvním spuštění aplikace rovnou otevře Nastavení s tlačítkem *Uložit a připojit*; po úspěšném připojení se sekce *Připojení LibreLinkUp (účet sledujícího)* automaticky sbalí, tlačítko se změní na *Uložit* a po uložení zůstává uživatel na kartě Nastavení.
- **Nové volby a jemnější CTA:** Přidána možnost skrýt jméno v horním panelu, použita decentnější ocelově modrá barva hlavních tlačítek pro světlý i tmavý režim a sjednoceny popisky (*Alarm nízké/vysoké glykémie*, jednotky *mmol/l* a *mg/dl*).

## v0.3.0 — Fluent záložky Data/Nastavení, stáří hodnoty a alarmy s potvrzením
- **Okno ve stylu Windows 11:** Přepracovány ovládací prvky a hlavička do zaobleného Fluent designu s přepínačem záložek **Data** (plný přehled hodnot, trendu, času v rozmezí a grafu) a **Nastavení**.
- **Trvalá viditelnost po `Alt+Tab`:** Widget na levé straně lišty získal příznaky `WS_EX_NOACTIVATE` a `HWND_TOPMOST`, aby po přepínání oken přes `Alt+Tab` nemizel.
- **Stáří naměřené hodnoty:** Na lištu i do přehledu přidán živý odpočet stáří posledního měření ze senzoru.
- **Blikající alarmy a jejich potvrzení:** Přidáno nastavení prahů alarmů, přepínač blikání při překročení limitu a možnost alarm potvrdit, aby při dalším vysokém měření přestal blikat.

## v0.2.0 — Oprava přihlášení a komunikace s LibreLinkUp API
- **Aktualizace protokolu LibreLinkUp:** Nasazena aktuální hlavička klienta (`v4.17.0`) a povinná SHA-256 hlavička `Account-Id` odvozená z ID přihlášeného uživatele.
- **Automatická detekce regionu:** Zaveden výchozí globální host `auto` s automatickým vícenásobným přesměrováním na správný regionální server (`eu`, `eu2`, `de` apod.).
- **Česká diagnostika chyb:** Doplněno srozumitelné hlášení příčin selhání (dočasné uzamčení účtu `429`, nutné potvrzení podmínek / MFA `4`, neplatné údaje nebo jiný než účet sledujícího `2`).

## v0.1.0 — První verze aplikace pro Windows 11 a napojení na LibreLinkUp
- **Zobrazení glykémie na liště Windows 11:** Vytvořena nativní `.NET 8 WPF` aplikace kombinující plovoucí widget vlevo na hlavní liště a dynamickou ikonu v oznamovací oblasti u hodin (System Tray).
- **Bezpečné čtení dat ze senzoru Libre 2+:** Implementováno přihlášení přes účet sledujícího LibreLinkUp a bezpečné lokální ukládání hesla šifrovaného pomocí Windows DPAPI.
- **Sestavení samostatného spustitelného souboru:** Přidán projektový základ a jednoklikací skript `build-exe.bat` pro kompilaci do samostatného `.exe` souboru.
