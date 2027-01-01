import JSZip from 'jszip';
import type { WindowsAppConfig } from '../types/glucose';
import { getAppIconBytes } from './appIconData';
import { getQrCzkBytes, getQrRevolutBytes } from './qrAssetsData';

export interface GeneratedProjectFile {
  path: string;
  language: 'xml' | 'csharp' | 'batch' | 'text' | 'binary';
  description: string;
  content: string;
  binaryContent?: Uint8Array;
}

/** Zdrojové soubory Windows aplikace ze složky windows/ (cesta uvnitř projektu -> textový nebo binární obsah). */
export type WindowsSources = Record<string, string | Uint8Array>;

export const REQUIRED_SOUND_FILES = [
  'Assets/Sounds/nizka_1.wav',
  'Assets/Sounds/nizka_2.wav',
  'Assets/Sounds/nizka_3.wav',
  'Assets/Sounds/nizka_4.wav',
  'Assets/Sounds/nizka_5.wav',
  'Assets/Sounds/nizka_6.wav',
  'Assets/Sounds/nizka_7.wav',
  'Assets/Sounds/nizka_8.wav',
  'Assets/Sounds/nizka_9.wav',
  'Assets/Sounds/vysoka_1.wav',
  'Assets/Sounds/vysoka_2.wav',
  'Assets/Sounds/vysoka_3.wav',
  'Assets/Sounds/vysoka_4.wav',
  'Assets/Sounds/vysoka_5.wav',
  'Assets/Sounds/vysoka_6.wav',
  'Assets/Sounds/vysoka_7.wav',
  'Assets/Sounds/vysoka_8.wav',
  'Assets/Sounds/vysoka_9.wav',
  'Assets/Sounds/predikce_1.wav',
  'Assets/Sounds/predikce_2.wav',
  'Assets/Sounds/predikce_3.wav',
  'Assets/Sounds/predikce_4.wav',
  'Assets/Sounds/predikce_5.wav',
  'Assets/Sounds/predikce_6.wav',
] as const;

function fillTokens(template: string, values: Record<string, string>): string {
  let result = template;
  for (const [token, value] of Object.entries(values)) {
    const marker = `%%${token}%%`;
    if (!result.includes(marker)) throw new Error(`Chybí zástupný znak ${marker} ve zdrojovém souboru.`);
    result = result.split(marker).join(value);
  }
  const leftover = result.match(/%%CFG_\w+%%/);
  if (leftover) throw new Error(`Nevyplněný zástupný znak ${leftover[0]}.`);
  return result;
}

export function generateWindowsProjectFiles(config: WindowsAppConfig, sources: WindowsSources): GeneratedProjectFile[] {
  const read = (relativePath: string): string => {
    const content = sources[relativePath];
    if (content === undefined) throw new Error(`Chybí zdrojový soubor windows/${relativePath}`);
    if (typeof content !== 'string') throw new Error(`Zdrojový soubor windows/${relativePath} není textový.`);
    return content;
  };
  const localizationServiceCs = read('Services/LocalizationService.cs');
  const alarmEngineCs = read('Core/AlarmEngine.cs');
  const alertPolicyCs = read('Core/AlertPolicy.cs');
  const toastProtocolSecurityCs = read('Core/ToastProtocolSecurity.cs');
  const pollIntervalCs = read('Core/PollIntervalCalculator.cs');
  const updateVersioningCs = read('Core/UpdateVersioning.cs');
  const widgetLayoutPolicyCs = read('Core/WidgetLayoutPolicy.cs');
  const unitEnum = config.unit === 'mmol' ? 'MmolL' : 'MgDl';
  const placementEnum =
    config.placementMode === 'both'
      ? 'Both'
      : config.placementMode === 'taskbar_left'
        ? 'TaskbarLeftOnly'
        : 'TrayOnly';
  const taskbarAlignmentEnum = config.widgetTaskbarSide === 'right' ? 'Right' : 'Left';
  const trayStyleEnum =
    config.trayStyle === 'solid_card'
      ? 'SolidCard'
      : config.trayStyle === 'transparent_number'
        ? 'TransparentNumber'
        : 'RingBadge';
  const widgetSizeEnum = config.widgetSize === 'compact' ? 'Compact' : 'Standard';
  const borderWidthEnum = config.widgetBorderWidth === 'standard' ? 'Standard' : 'Thin';
  const themeEnum =
    config.taskbarTheme === 'dark' ? 'Dark' : config.taskbarTheme === 'light' ? 'Light' : config.taskbarTheme === 'oled' ? 'Oled' : 'Auto';
  const ageModeEnum = config.ageDisplayMode === 'seconds' ? 'Seconds' : 'Minutes';
  const languageEnum =
    config.language === 'cs'
      ? 'Cs'
      : config.language === 'sk'
        ? 'Sk'
        : config.language === 'pl'
          ? 'Pl'
          : config.language === 'en'
            ? 'En'
            : config.language === 'de'
              ? 'De'
              : config.language === 'es'
                ? 'Es'
                : config.language === 'uk'
                  ? 'Uk'
                  : 'Auto';
  const fontSizeEnum =
    config.fontSize === 'larger' ? 'Larger' : config.fontSize === 'largest' ? 'Largest' : 'Minimalist';
  const trendArrowModeEnum = config.trendArrowMode === 'extended' ? 'Extended' : 'Official';
  const alarmVisualModeEnum = config.alarmVisualMode === 'solid' ? 'Solid' : 'Blink';
  const predSourceEnum =
    config.predictiveThresholdSource === 'target_range' ? 'TargetRange' : 'AlarmThresholds';
  const allowedLeads = [10, 15, 20, 30];
  const predLeadRaw = Math.round(config.predictiveLeadMinutes ?? 20);
  const predLeadSafe = allowedLeads.reduce(
    (best, cur) => (Math.abs(cur - predLeadRaw) < Math.abs(best - predLeadRaw) ? cur : best),
    20
  );
  const monitorTargetRaw = (config.taskbarMonitorTarget || '').trim().toLowerCase();
  const monitorTargetSafe = /^display:[1-9][0-9]?$/.test(monitorTargetRaw) ? monitorTargetRaw : '';

  const csproj = read('LibreBar11.csproj');

  const manifest = read('app.manifest');

  const appConfigCs = fillTokens(read('Models/AppConfig.cs'), {
    CFG_predLeadSafe: String(predLeadSafe),
    CFG_region: String(config.region),
    CFG_unitEnum: String(unitEnum),
    CFG_placementEnum: String(placementEnum),
    CFG_monitorTargetSafe: String(monitorTargetSafe ? `"${monitorTargetSafe}"` : 'string.Empty'),
    CFG_taskbarAlignmentEnum: String(taskbarAlignmentEnum),
    CFG_trayStyleEnum: String(trayStyleEnum),
    CFG_widgetSizeEnum: String(widgetSizeEnum),
    CFG_borderWidthEnum: String(borderWidthEnum),
    CFG_themeEnum: String(themeEnum),
    CFG_languageEnum: String(languageEnum),
    CFG_fontSizeEnum: String(fontSizeEnum),
    CFG_targetLowMgDl: String(config.targetLowMgDl),
    CFG_targetHighMgDl: String(config.targetHighMgDl),
    CFG_lowThresholdMgDl: String(config.lowThresholdMgDl),
    CFG_highThresholdMgDl: String(config.highThresholdMgDl),
    CFG_pollIntervalSec: String(config.pollIntervalSec),
    CFG_snoozeMinutes: String(config.snoozeMinutes),
    CFG_enableStaleGrayout: String(config.enableStaleGrayout ? 'true' : 'false'),
    CFG_staleMinutes: String(config.staleMinutes),
    CFG_chartHours: String(config.chartHours),
    CFG_ageModeEnum: String(ageModeEnum),
    CFG_leftOffsetPx: String(config.leftOffsetPx),
    CFG_rightOffsetPx: String(config.rightOffsetPx),
    CFG_showUnitInTaskbar: String(config.showUnitInTaskbar ? 'true' : 'false'),
    CFG_showDeltaInTaskbar: String(config.showDeltaInTaskbar ? 'true' : 'false'),
    CFG_showAgeInTaskbar: String(config.showAgeInTaskbar ? 'true' : 'false'),
    CFG_showPatientNameInHeader: String(config.showPatientNameInHeader ? 'true' : 'false'),
    CFG_blinkOnAlarm: String(config.blinkOnAlarm ? 'true' : 'false'),
    CFG_alarmVisualModeEnum: String(alarmVisualModeEnum),
    CFG_showOverFullscreenOnAlarm: String(config.showOverFullscreenOnAlarm ? 'true' : 'false'),
    CFG_keepBorderOnTimedSnooze: String(config.keepBorderOnTimedSnooze ? 'true' : 'false'),
    CFG_enablePredictiveAlarms: String(config.enablePredictiveAlarms !== false ? 'true' : 'false'),
    CFG_predSourceEnum: String(predSourceEnum),
    CFG_startWithWindows: String(config.startWithWindows ? 'true' : 'false'),
    CFG_includeBetaUpdates: String(config.includeBetaUpdates ? 'true' : 'false'),
    CFG_showWhatsNewAfterUpdate: String(config.showWhatsNewAfterUpdate ? 'true' : 'false'),
    CFG_closeWindowOnlyWithX: String(config.closeWindowOnlyWithX ? 'true' : 'false'),
    CFG_enableSeasonalThemes: String(config.enableSeasonalThemes !== false ? 'true' : 'false'),
    CFG_oledPixelShift: String(config.oledPixelShift !== false ? 'true' : 'false'),
    CFG_trendArrowModeEnum: String(trendArrowModeEnum),
    CFG_sensorDurationDays: String(config.sensorDurationDays === 14 ? 14 : 15),
    CFG_expandConnectionSection: String(config.expandConnectionSection ? 'true' : 'false'),
    CFG_expandWidgetSection: String(config.expandWidgetSection ? 'true' : 'false'),
    CFG_expandTargetChartSection: String(config.expandTargetChartSection ? 'true' : 'false'),
    CFG_expandAlarmsSection: String(config.expandAlarmsSection ? 'true' : 'false'),
    CFG_expandPredictiveAlarmsSection: String(config.expandPredictiveAlarmsSection !== false ? 'true' : 'false'),
    CFG_expandGeneralSection: String(config.expandGeneralSection ? 'true' : 'false'),
    CFG_expandAboutCommunitySection: String(config.expandAboutCommunitySection !== false ? 'true' : 'false'),
    CFG_expandAboutHelpSection: String(config.expandAboutHelpSection ? 'true' : 'false'),
    CFG_expandAboutContactSection: String(config.expandAboutContactSection ? 'true' : 'false'),
    CFG_expandAboutLinksSection: String(config.expandAboutLinksSection ? 'true' : 'false'),
  });

  const lluClientCs = read('Services/LibreLinkUpClient.cs');

  const dexcomShareServiceCs = read('Services/DexcomShareService.cs');

  const updateCheckerCs = read('Services/UpdateCheckerService.cs');

  const seasonalThemeServiceCs = read('Services/SeasonalThemeService.cs');

  const alarmAudioServiceCs = read('Services/AlarmAudioService.cs');

  const toastNotificationServiceCs = read('Services/ToastNotificationService.cs');

  const trayRendererCs = read('Services/TrayIconRenderer.cs');

  const win32HelperCs = read('Services/Win32TaskbarHelper.cs');

  const widgetXaml = read('Views/TaskbarWidgetWindow.xaml');

  const widgetCs = read('Views/TaskbarWidgetWindow.xaml.cs');

  const alarmMenuXaml = read('Views/AlarmMenuWindow.xaml');

  const alarmMenuCs = read('Views/AlarmMenuWindow.xaml.cs');

  const disclaimerDialogXaml = read('Views/DisclaimerDialogWindow.xaml');

  const disclaimerDialogCs = read('Views/DisclaimerDialogWindow.xaml.cs');

  const startupSplashXaml = read('Views/StartupSplashWindow.xaml');

  const startupSplashCs = read('Views/StartupSplashWindow.xaml.cs');

  const flyoutXaml = read('Views/FlyoutWindow.xaml');

  const flyoutCs = read('Views/FlyoutWindow.xaml.cs');

  const appXaml = read('App.xaml');

  const appCs = read('App.xaml.cs');

  const buildBat = read('build-exe.bat');

  const readmeTxt = read('NASTAVENI_A_BUILD.txt');

  const iconBytes = getAppIconBytes();
  const qrCzkBytes = getQrCzkBytes();
  const qrRevolutBytes = getQrRevolutBytes();

  const soundEntries: GeneratedProjectFile[] = [];
  for (const soundPath of REQUIRED_SOUND_FILES) {
    const raw = sources[soundPath];
    if (raw instanceof Uint8Array) {
      soundEntries.push({
        path: soundPath,
        language: 'binary',
        description: `Vestavěný zvuk alarmu (${(raw.byteLength / 1024).toFixed(1)} KB)`,
        content: `[Binární zvukový soubor (.wav) · ${raw.byteLength} bajtů]`,
        binaryContent: raw,
      });
    } else if (typeof raw === 'string') {
      throw new Error(`Zvukový soubor windows/${soundPath} nesmí být načten jako text.`);
    }
  }

  return [
    {
      path: 'LibreBar11.csproj',
      language: 'xml',
      description: 'Projektový soubor .NET 10 WPF + WinForms pro sestavení LibreBar11.exe s PerMonitorV2 DPI a vestavěnou ikonou app.ico',
      content: csproj,
    },
    {
      path: 'app.manifest',
      language: 'xml',
      description: 'Manifest aplikace LibreBar11 (DPI se řídí přes ApplicationHighDpiMode bez varování WFAC010)',
      content: manifest,
    },
    {
      path: 'app.ico',
      language: 'binary',
      description: `Vícerozlišená Windows 11 ikona aplikace (16×16 až 256×256 px · ${(iconBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor ikony Windows (.ico) · ${iconBytes.byteLength} bajtů]\nObsahuje 7 čtvercových velikostí RGBA (256×256, 128×128, 64×64, 48×48, 32×32, 24×24, 16×16) převedených z nahraného PNG.\nJe automaticky zapojena do LibreBar11.exe i WPF zdrojů (pack://application:,,,/app.ico).`,
      binaryContent: iconBytes,
    },
    {
      path: 'Assets/qr-czk.jpg',
      language: 'binary',
      description: `QR kód pro dobrovolnou podporu v CZK (${(qrCzkBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor QR obrázku (.jpg) · ${qrCzkBytes.byteLength} bajtů]`,
      binaryContent: qrCzkBytes,
    },
    {
      path: 'Assets/qr-revolut.jpg',
      language: 'binary',
      description: `QR kód pro dobrovolnou podporu přes Revolut (${(qrRevolutBytes.byteLength / 1024).toFixed(1)} KB)`,
      content: `[Binární soubor QR obrázku (.jpg) · ${qrRevolutBytes.byteLength} bajtů]`,
      binaryContent: qrRevolutBytes,
    },
    {
      path: 'App.xaml',
      language: 'xml',
      description: 'Vstupní XAML aplikace s režimem běhu na pozadí (OnExplicitShutdown)',
      content: appXaml,
    },
    {
      path: 'App.xaml.cs',
      language: 'csharp',
      description: 'Řízení stavu, odhlášení, 24h cache historie, lokalizace, velikosti widgetu a spuštění průvodce prvního spuštění',
      content: appCs,
    },
    {
      path: 'Models/AppConfig.cs',
      language: 'csharp',
      description: 'Konfigurace včetně stavu sbalovacích sekcí, mezí rozmezí/alarmů, 1–5 min intervalu a DPAPI šifrování',
      content: appConfigCs,
    },
    {
      path: 'Services/LocalizationService.cs',
      language: 'csharp',
      description: '7jazyčný slovník (cs, sk, pl, en, de, es, uk), autodetekce Windows UI jazyka a vektorové vlaječky států',
      content: localizationServiceCs,
    },
    {
      path: 'Services/LibreLinkUpClient.cs',
      language: 'csharp',
      description: 'Klient LibreLinkUp API v5.2.0 s UTC časem FactoryTimestamp a lokalizovaným hlášením chyb',
      content: lluClientCs,
    },
    {
      path: 'Services/DexcomShareService.cs',
      language: 'csharp',
      description: 'Klient Dexcom Share API pro Dexcom G6, G7 a ONE+ (dvoukrokové přihlášení, OUS/US servery, obnova session, nativní 7stupňové šipky)',
      content: dexcomShareServiceCs,
    },
    {
      path: 'Services/UpdateCheckerService.cs',
      language: 'csharp',
      description: 'Kontrola aktualizací z GitHub Releases (frydrychjiri/LibreBar11) vč. podpory beta kanálu a bezpečného ošetření soukromého repozitáře',
      content: updateCheckerCs,
    },
    {
      path: 'Core/AlarmEngine.cs',
      language: 'csharp',
      description: 'Čistá pravidla alarmů (hlavní přepínač, prahy, potlačení při starých datech a vypršeném senzoru, odložení) a životnost senzoru; bez závislosti na oknech, pokrytá automatickými testy',
      content: alarmEngineCs,
    },
    {
      path: 'Core/AlertPolicy.cs',
      language: 'csharp',
      description: 'Čistá pravidla priority zvuků (Kriticky nízká / Nízká > Vysoká > Predikce), opakování od konce přehrání a formátování délky zvuku',
      content: alertPolicyCs,
    },
    {
      path: 'Core/ToastProtocolSecurity.cs',
      language: 'csharp',
      description: 'Validace URI protokolu librebar11: a kryptografické jednorázové tokeny pro tlačítka Windows notifikací',
      content: toastProtocolSecurityCs,
    },
    {
      path: 'Core/PollIntervalCalculator.cs',
      language: 'csharp',
      description: 'Výpočet doby čekání do dalšího stažení dat včetně prodloužení po opakovaných chybách; pokrytý automatickými testy',
      content: pollIntervalCs,
    },
    {
      path: 'Core/UpdateVersioning.cs',
      language: 'csharp',
      description: 'Porovnávání verzí (SemVer, beta a stabilní), kontrola formátu kontrolního součtu a shody verze v EXE s vydáním; pokrytá automatickými testy',
      content: updateVersioningCs,
    },
    {
      path: 'Core/WidgetLayoutPolicy.cs',
      language: 'csharp',
      description: 'Čistá pravidla dynamického OLED posunu na monitor, omezení v liště, automatické výšky podle písma, škálování písma, výškového stropu Delta + Jednotka a metrik vektorové trendové šipky',
      content: widgetLayoutPolicyCs,
    },
    {
      path: 'Services/AlarmAudioService.cs',
      language: 'csharp',
      description: 'Přehrávání 24 vestavěných WAV zvuků a vlastních WAV/MP3 s plynulým ztišením (5 s / 1 s), opakováním a záložním zvukem',
      content: alarmAudioServiceCs,
    },
    {
      path: 'Services/ToastNotificationService.cs',
      language: 'csharp',
      description: 'Nativní Windows 11 toast notifikace přes WinRT API, registrace HKCU/librebar11:, pojmenovaná roura a úklid Centra oznámení',
      content: toastNotificationServiceCs,
    },
    {
      path: 'Services/SeasonalThemeService.cs',
      language: 'csharp',
      description: 'Univerzální kalendářový plánovač sezónních motivů aplikace (vánoční a novoroční režim s podporou ročních i jednorázových pravidel)',
      content: seasonalThemeServiceCs,
    },
    ...soundEntries,
    {
      path: 'Services/TrayIconRenderer.cs',
      language: 'csharp',
      description: 'Generátor dynamické GDI+ ikony do oznamovací oblasti pro světlý/tmavý motiv i zešedlé staré hodnoty',
      content: trayRendererCs,
    },
    {
      path: 'Services/Win32TaskbarHelper.cs',
      language: 'csharp',
      description: 'Win32 SetWinEventHook + Z-order kontrola a autostart pod klíčem LibreBar11',
      content: win32HelperCs,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml',
      language: 'xml',
      description: 'Plovoucí widget pro levou část lišty s kontextovým menu',
      content: widgetXaml,
    },
    {
      path: 'Views/TaskbarWidgetWindow.xaml.cs',
      language: 'csharp',
      description: 'Optimalizovaná aktualizace widgetu se zmrazenými štětci, zešednutím starých dat a blikáním',
      content: widgetCs,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml',
      language: 'xml',
      description: 'Rozšířené vyskakovací menu alarmu se zalamovaným textem a podporou světlého i tmavého motivu',
      content: alarmMenuXaml,
    },
    {
      path: 'Views/AlarmMenuWindow.xaml.cs',
      language: 'csharp',
      description: 'Logika výběru akce a přepínání světlého/tmavého motivu v AlarmMenuWindow',
      content: alarmMenuCs,
    },
    {
      path: 'Views/DisclaimerDialogWindow.xaml',
      language: 'xml',
      description: 'Modální dialog prvního spuštění s povinným potvrzením právního a zdravotního upozornění (bez zavření křížkem ani ESC)',
      content: disclaimerDialogXaml,
    },
    {
      path: 'Views/DisclaimerDialogWindow.xaml.cs',
      language: 'csharp',
      description: 'Kód na pozadí modálního dialogu prvního spuštění s blokováním zavření bez souhlasu a podporou světlého/tmavého motivu',
      content: disclaimerDialogCs,
    },
    {
      path: 'Views/StartupSplashWindow.xaml',
      language: 'xml',
      description: 'Kompaktní úvodní štítek při startu aplikace bez krádeže fokusu',
      content: startupSplashXaml,
    },
    {
      path: 'Views/StartupSplashWindow.xaml.cs',
      language: 'csharp',
      description: 'Kód na pozadí úvodního štítku s podporou 7 jazyků i světlého/tmavého motivu',
      content: startupSplashCs,
    },
    {
      path: 'Views/FlyoutWindow.xaml',
      language: 'xml',
      description: 'Plně tematické Fluent okno (Data, Nastavení se 6 sbalovacími sekcemi a steppery, O aplikaci) s dynamickým světlým i tmavým vzhledem',
      content: flyoutXaml,
    },
    {
      path: 'Views/FlyoutWindow.xaml.cs',
      language: 'csharp',
      description: 'Dynamický graf 1–24 h, krokování a validace hodnot, sbalovací sekce, odhlášení a průvodce prvního spuštění',
      content: flyoutCs,
    },
    {
      path: 'build-exe.bat',
      language: 'batch',
      description: 'Jednoklikací skript pro vytvoření samostatného LibreBar11.exe',
      content: buildBat,
    },
    {
      path: 'NASTAVENI_A_BUILD.txt',
      language: 'text',
      description: 'Kompletní postup nastavení LibreLinkUp, vlastní ikony app.ico a kompilace na Windows 11',
      content: readmeTxt,
    },
  ];
}

export async function downloadWindowsProjectZip(
  config: WindowsAppConfig,
  sources: WindowsSources,
  soundAssetUrls?: Record<string, string>,
): Promise<void> {
  const files = generateWindowsProjectFiles(config, sources);
  const zip = new JSZip();
  const folder = zip.folder('LibreBar11-Win11');
  if (!folder) return;

  const includedPaths = new Set<string>();
  for (const file of files) {
    includedPaths.add(file.path);
    if (file.binaryContent) {
      folder.file(file.path, file.binaryContent);
    } else {
      folder.file(file.path, file.content);
    }
  }

  if (soundAssetUrls) {
    for (const soundPath of REQUIRED_SOUND_FILES) {
      if (includedPaths.has(soundPath)) continue;
      const url = soundAssetUrls[soundPath];
      if (!url) continue;
      const res = await fetch(url);
      if (!res.ok) continue;
      const buf = new Uint8Array(await res.arrayBuffer());
      folder.file(soundPath, buf);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LibreBar11-Win11-Project.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
