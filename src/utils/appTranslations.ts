import type { AppLanguage } from '../types/glucose';

export type ResolvedLanguage = Exclude<AppLanguage, 'auto'>;

export interface WhatsNewVersionEntry {
  version: string;
  bullets: string[];
}

export interface LanguageOptionMeta {
  code: AppLanguage;
  nativeName: string;
  shortCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOptionMeta[] = [
  { code: 'auto', nativeName: 'Auto', shortCode: 'AUTO' },
  { code: 'cs', nativeName: 'Čeština', shortCode: 'CS' },
  { code: 'de', nativeName: 'Deutsch', shortCode: 'DE' },
  { code: 'en', nativeName: 'English', shortCode: 'EN' },
  { code: 'es', nativeName: 'Español', shortCode: 'ES' },
  { code: 'pl', nativeName: 'Polski', shortCode: 'PL' },
  { code: 'sk', nativeName: 'Slovenčina', shortCode: 'SK' },
  { code: 'uk', nativeName: 'Українська', shortCode: 'UK' },
];

export const PRIMARY_WIZARD_LANGUAGE_CODES: AppLanguage[] = ['auto', 'cs', 'sk', 'en'];
export const MORE_WIZARD_LANGUAGE_CODES: AppLanguage[] = ['de', 'es', 'pl', 'uk'];

export function getNativeLanguageName(resolved: ResolvedLanguage): string {
  switch (resolved) {
    case 'cs': return 'Čeština';
    case 'sk': return 'Slovenčina';
    case 'pl': return 'Polski';
    case 'de': return 'Deutsch';
    case 'es': return 'Español';
    case 'uk': return 'Українська';
    default: return 'English';
  }
}

export function resolveWebLanguage(lang: AppLanguage): ResolvedLanguage {
  if (lang !== 'auto') return lang;
  if (typeof navigator !== 'undefined') {
    const code = (navigator.language || 'cs').slice(0, 2).toLowerCase();
    if (code === 'cs' || code === 'sk' || code === 'pl' || code === 'en' || code === 'de' || code === 'es' || code === 'uk') {
      return code;
    }
    return 'en';
  }
  return 'cs';
}

export interface AppStrings {
  tabData: string;
  tabSettings: string;
  tabAbout: string;
  current: string;
  change: string;
  inRangeTitle: string;
  readingAge: string;
  inTargetRange: string;
  belowTargetRange: string;
  aboveTargetRange: string;
  olderThanMin: (m: number) => string;
  chartTrendTitle: (h: number, low: string, high: string, unit: string) => string;
  dataFooterUpdated: (time: string) => string;
  dataFooterSensorDay: (day: number, total: number) => string;
  dataFooterSensorDaySn: (day: number, total: number, sn: string) => string;
  dataFooterSensorRem: (rem: string) => string;
  dataFooterSensorRemSn: (rem: string, sn: string) => string;
  dataFooterSensorExpired: string;
  sensorRemHr1: (n: number) => string;
  sensorRemHr2_4: (n: number) => string;
  sensorRemHr5Plus: (n: number) => string;
  sensorRemMin1: (n: number) => string;
  sensorRemMin2_4: (n: number) => string;
  sensorRemMin5Plus: (n: number) => string;
  alarmLowTitle: string;
  alarmHighTitle: string;
  snoozeAlarm: string;
  snoozeUntilNormalSub: string;
  snoozeForMin: (m: number) => string;
  btnSnoozeMinutesShort: (m: number) => string;
  snoozeForMinSub: string;
  openApp: string;
  alarmSnoozedUntilNormalBanner: string;
  alarmPersonLabel: (name: string) => string;
  alarmSnoozedTimedBanner: (until: string, rem: number) => string;
  alarmBlinkingBanner: string;
  alarmBannerSolidSub: string;
  btnSignIn: string;
  btnLaunchWizard: string;
  predictiveBannerLow: (val: string, unit: string, min: number) => string;
  predictiveBannerHigh: (val: string, unit: string, min: number) => string;
  predictiveBannerSub: string;
  chartNowLabel: string;
  confirmBtn: string;
  secConnectionTitle: string;
  helpConnectionTitle: string;
  helpConnectionLead: string;
  helpConnectionBody: string;
  helpConnectionOptionsLead: string;
  helpConnectionB1: string;
  helpConnectionB2: string;
  helpConnectionB3: string;
  helpConnectionB4: string;
  helpConnectionB5: string;
  helpConnectionB6: string;
  helpConnectionB7: string;
  dataFooterUpdatedWithAge: (timeStr: string, ageStr: string) => string;
  settingsAccountsTitle: string;
  settingsProfilesTitle: string;
  settingsAddAccountBtn: string;
  settingsAddAccountShortBtn: string;
  settingsRemoveAccountBtn: string;
  removeAccountConfirmTitle: string;
  removeAccountConfirmBody: (email: string, count: number) => string;
  lblDisplayName: string;
  nameModeFromServerFmt: (remote: string) => string;
  nameModeCustom: string;
  lblCustomNameDexcom: string;
  nameCustomPlaceholder: string;
  chkShowOnTaskbar: string;
  chkShowProfileNameInWidget: string;
  errLastVisibleProfile: string;
  lblProvider: string;
  providerLibreLinkUp: string;
  providerDexcom: string;
  badgeComingSoon: string;
  providerHintLibreLinkUp: string;
  providerHintDexcom: string;
  lblDexcomUsername: string;
  regionDexcomOus: string;
  regionDexcomUs: string;
  dexcomDisclaimerOne: string;
  dexcomDisclaimerPrediction: string;
  trendArrowDexcomOnlyNote: string;
  trendArrowMixedNote: string;
  helpTrendDexcomTitle: string;
  helpTrendDexcomLead: string;
  helpTrendDexcomBody: string;
  helpTrendLibreSection: string;
  helpTrendDexcomSection: string;
  shareMissingFooter: string;
  shareHelpTitle: string;
  shareHelpBody: string;
  shareHelpCloseBtn: string;
  addAccountModalTitle: string;
  wizDiscoveredProfilesFmt: (count: number) => string;
  disclaimerSharedAlarmsMulti: string;
  disclaimerProviderOnlyLlu: string;
  disclaimerProviderOnlyDexcom: string;
  disclaimerProviderMixed: string;
  settingsSharedThresholdsNote: string;
  connected: string;
  disconnected: string;
  email: string;
  password: string;
  region: string;
  regionAuto: string;
  secWidgetProps: string;
  widgetSize: string;
  sizeStandard: string;
  sizeCompact: string;
  borderWidthLabel: string;
  borderThin: string;
  borderStandard: string;
  placement: string;
  placeBoth: string;
  placeLeft: string;
  placeTray: string;
  monitorTargetLabel: string;
  monitorDisplayFmt: (n: number) => string;
  monitorDisplayDisconnectedFmt: (n: number) => string;
  monitorModelWithNumberFmt: (model: string, n: number) => string;
  monitorModelDisconnectedFmt: (model: string) => string;
  monitorInternalDefaultName: string;
  taskbarAlignmentLabel: string;
  alignLeft: string;
  alignRight: string;
  leftOffsetPx: string;
  rightOffsetPx: string;
  showUnitLabel: (unit: string) => string;
  showDeltaLabel: string;
  showAgeLabel: (sample: string) => string;
  ageFormatLabel: string;
  ageMin: (sample: string) => string;
  ageSec: (sample: string) => string;
  enableStaleGrayout: string;
  staleMinutesLabel: string;
  secTargetsChart: string;
  units: string;
  pollInterval: string;
  targetFrom: (unit: string) => string;
  targetTo: (unit: string) => string;
  chartLength: string;
  secAlarms: string;
  secPredictiveAlarms: string;
  alarmLowLabel: (unit: string) => string;
  alarmHighLabel: (unit: string) => string;
  snoozeMinutesLabel: string;
  blinkOnAlarmLabel: string;
  radAlarmModeBlink: string;
  radAlarmModeSolid: string;
  predictiveAlarmsLabel: string;
  predictiveThresholdSourceLabel: string;
  predSourceAlarms: string;
  predSourceTarget: string;
  predictiveLeadLabel: string;
  predictiveLeadOptionFmt: (min: number) => string;
  showOverFullscreenOnAlarmLabel: string;
  showOverFullscreenOnAlarmSolidLabel: string;
  keepBorderOnTimedSnoozeLabel: string;
  secGeneral: string;
  languageLabel: string;
  themeLabel: string;
  themeAuto: string;
  themeDark: string;
  themeLight: string;
  themeOled: string;
  fontSizeLabel: string;
  fontSizeMinimalist: string;
  fontSizeLarger: string;
  fontSizeLargest: string;
  lblSensorDuration: string;
  sensorDuration15: string;
  sensorDuration14: string;
  sensorDuration10Dexcom: string;
  showNameInHeader: string;
  startWithWindows: string;
  saveBtn: string;
  savedBtnLabel: string;
  saveConnectBtn: string;
  logoutBtn: string;
  clearDataBtn: string;
  loggedOutNotice: string;
  exitBtn: string;
  savedNotice: string;
  logoutConfirmTitle: string;
  logoutConfirmBody1: string;
  logoutConfirmBody2: string;
  logoutConfirmYes: string;
  logoutConfirmCancel: string;
  clearDataConfirmTitle: string;
  clearDataConfirmBody1: string;
  clearDataConfirmBody2: string;
  clearDataConfirmYes: string;
  clearDataOpenFolderBtn: string;
  clearDataConfirmCancel: string;
  clearDataOpenFolderSimHint: string;
  aboutDesc: string;
  aboutLinksTitle: string;
  aboutLinksIntro: string;
  aboutLinksSupportNote1: string;
  aboutLinksSupportNote2: string;
  aboutLinksThanks: string;
  supportRevealBtn: string;
  supportCzkBtn: string;
  supportEurBtn: string;
  supportRevolutBtn: string;
  supportAccountLabel: string;
  supportIbanLabel: string;
  supportRevolutUrlLabel: string;
  supportCopyBtn: string;
  supportCopied: string;
  supportEurNoQrNote: string;
  supportRevolutPreferNote: string;
  supportOperatorInfo: string;
  aboutContactTitle: string;
  aboutContactBody1Pre: string;
  aboutContactEmail: string;
  aboutContactBody1Post: string;
  aboutContactBody2: string;
  aboutContactBody3: string;
  aboutContactCopyBtn: string;
  aboutContactMailBtn: string;
  aboutWebBtn: string;
  aboutSupportBtn: string;
  aboutCommunityTitle: string;
  aboutCommunityBody: string;
  aboutCommunityBtn: string;
  aboutHelpTitle: string;
  helpDeltaLead: string;
  helpDeltaBody: string;
  helpStaleLead: string;
  helpStaleBody: string;
  helpBetaLead: string;
  helpBetaBody: string;
  helpUpdatesLead: string;
  helpUpdatesBody: string;
  helpFeaturesTitle: string;
  helpFeaturesBody: string;
  helpGeneralUpdatesTitle: string;
  helpGenAppearanceLead: string;
  helpGenThemeAutoDarkLight: string;
  helpGenThemeOled: string;
  helpGenFontSize: string;
  helpGenSeasonal: string;
  helpGenAppLead: string;
  helpGenLanguage: string;
  helpGenSensorDuration: string;
  helpGenAutoStart: string;
  helpGenCloseOnlyX: string;
  helpGenOledShift: string;
  helpGenUpdatesLead: string;
  helpGenWhatsNew: string;
  includeBetaUpdatesLabel: string;
  showWhatsNewLabel: string;
  closeWindowOnlyWithXLabel: string;
  closeWindowOnlyWithXTip: string;
  enableSeasonalThemesLabel: string;
  enableSeasonalThemesTip: string;
  oledPixelShiftLabel: string;
  oledPixelShiftTip: string;
  discardChangesBtn: string;
  exitConfirmTitle: string;
  exitConfirmBody: string;
  exitConfirmYes: string;
  exitConfirmNo: string;
  wizTaskbarAlignNote: string;
  wizOpenTaskbarSettingsBtn: string;
  whatsNewBadge: (ver: string) => string;
  whatsNewTitle: string;
  whatsNewVersionHeader: (ver: string) => string;
  whatsNewEntries: WhatsNewVersionEntry[];
  whatsNewDismissBtn: string;
  err920: string;
  errInvalidTimestamp: string;
  liveNoDataLabel: string;
  checkUpdatesBtn: string;
  btnDownloadNewVersion: string;
  updateBtnInstall: string;
  updateBtnLater: string;
  updateBtnSkipVersion: string;
  updateSkippedLaterHint: string;
  updateStatusDownloading: (pct: number) => string;
  updateStatusVerifying: string;
  updateStatusRestarting: string;
  updateInstallError: string;
  updatePanelHeadline: (ver: string) => string;
  updatePanelChangesIntro: string;
  updatePanelFallbackNote: string;
  updateSimResultStable: string;
  updateSimResultBeta: string;
  updateUpToDate: (ver: string) => string;
  updateUpToDateMainOnly: (ver: string) => string;
  updateBetaAvailableHint: (betaVer: string) => string;
  updateAvailable: (ver: string) => string;
  startupInfoTitle: string;
  startupInfoBody: string;
  startupInfoContinueBtn: string;
  disclaimerModalTitle: string;
  disclaimerModalBody: string;
  disclaimerModalButton: string;
  disclaimerModalCountdownButton: (sec: number) => string;
  legalTitle: string;
  legalMedicalLead: string;
  legalMedicalBody: string;
  legalPrivacyLead: string;
  legalPrivacyBody: string;
  legalTrademarksLead: string;
  legalTrademarksBody: string;
  legalAiLead: string;
  legalAiBody: string;
  wizTitle: string;
  wizStep1Title: string;
  wizStep1Sub: string;
  wizAiLangDisclaimer: string;
  wizContinueLogin: string;
  wizStep2Title: string;
  wizStep2Sub: string;
  wizRegionNote: string;
  wizConnectBtn: string;
  wizBack: string;
  wizStep3Title: string;
  wizStep3Sub: string;
  wizStartTourBtn: string;
  wizFinishNowBtn: string;
  wizStep4Title: string;
  wizStep4Sub: string;
  wizStaleGrayNote: string;
  wizStep5Title: string;
  wizStep5Sub: string;
  wizStep6Title: string;
  wizStep6Headline: string;
  wizStep6Sub: string;
  wizStep7Title: string;
  wizStep7Sub: string;
  wizPollIntervalNote: string;
  dataFooterFillCreds: string;
  errMissingCredsLlu: string;
  errMissingCredsDexcom: string;
  wizUpdateDetailsBtn: string;
  wizStep8Title: string;
  wizStep8Sub: string;
  wizStep8FinishBtn: string;
  wizFinalSettingsNote: string;
  wizNext: string;
  wizFinishBtn: string;
  wizMoreLanguages: string;
  langAutoFmt: (detected: string) => string;
  trend1: string;
  trend2: string;
  trend3: string;
  trend4: string;
  trend5: string;
  secGlycemicCourse: string;
  trendArrowModeLabel: string;
  trendModeOfficial: string;
  trendModeExtended: string;
  trendExtUpFast: string;
  trendExtUp: string;
  trendExtDown: string;
  trendExtDownFast: string;
  helpTopicTooltip: string;
  btnBackToSettings: string;
  helpTrendTitle: string;
  helpTrendOfficialLead: string;
  helpTrendOfficialBody: string;
  helpTrendExtendedLead: string;
  helpTrendExtendedBody: string;
  helpTrendTableTitle: string;
  helpTrendColArrow: string;
  helpTrendColMeaning: string;
  helpTrendCol15Min: string;
  helpTrendColPerMin: string;
  helpTrendRangeFmt: (from: string, to: string) => string;
  helpTrendNote: string;
  helpPollTitle: string;
  helpPollRecLead: string;
  helpPollRecBody: string;
  helpPollWhenLead: string;
  helpPollWhenBody: string;
  helpPollMaxLead: string;
  helpPollMaxBody: string;
  helpStaleTitle: string;
  helpStaleRuleLead: string;
  helpStaleRuleBody: string;
  helpStaleEffectLead: string;
  helpStaleEffectBody: string;
  helpAlarmsTitle: string;
  helpAlarmsTargetLead: string;
  helpAlarmsTargetB1: string;
  helpAlarmsTargetB2: string;
  helpAlarmsSnoozeLead: string;
  helpAlarmsSnoozeB1: string;
  helpAlarmsSnoozeB2Mmol: string;
  helpAlarmsSnoozeB2Mgdl: string;
  helpAlarmsSnoozeB3: string;
  helpAlarmsChecksLead: string;
  helpAlarmsChecksB1: string;
  helpAlarmsChecksB2: string;
  helpAlarmsChecksB3: string;
  helpAlarmsChecksB4: string;
  helpAlarmsChecksB5: string;
  helpPredictiveTitle: string;
  helpPredictiveMainLead: string;
  helpPredictiveMainBody: string;
  helpPredictiveSourceLead: string;
  helpPredictiveLeadLead: string;
  helpPredictiveLeadBody: string;
  helpPredictiveEnableTitle: string;
  helpPredictiveEnableBody: string;
  helpPredictiveSourceTitle: string;
  helpPredictiveSourceBody: string;
  helpWidgetTitle: string;
  helpWidgetDisplayLead: string;
  helpWidgetB1: string;
  helpWidgetB2: string;
  helpWidgetB3: string;
  helpWidgetContentLead: string;
  helpWidgetB4: string;
  helpWidgetB5: string;
  helpWidgetB6: string;
  helpWidgetB7: string;
  errNetworkConnection: string;
  wizActiveTooltip: string;
}

const STRINGS: Record<ResolvedLanguage, AppStrings> = {
  cs: {
    tabData: 'Data',
    tabSettings: 'Nastavení',
    tabAbout: 'O aplikaci',
    current: 'Aktuální',
    change: 'Změna',
    inRangeTitle: 'Rozmezí',
    readingAge: 'Stáří hodnoty',
    inTargetRange: 'V cílovém rozmezí',
    belowTargetRange: 'Pod cílovým rozmezím',
    aboveTargetRange: 'Nad cílovým rozmezím',
    olderThanMin: (m) => `Starší než ${m} min`,
    chartTrendTitle: (h, low, high, unit) => `${h}hodinový trend · Cílové rozmezí ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Aktualizováno ${time}`,
    dataFooterSensorDay: (day, total) => `Senzor: den ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Senzor: den ${day}/${total} · SN ${sn}` : `Senzor: den ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Senzor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Senzor: ${rem} · SN ${sn}` : `Senzor: ${rem}`),
    dataFooterSensorExpired: 'Senzor: skončil',
    sensorRemHr1: (n) => `zbývá ${n} hodina`,
    sensorRemHr2_4: (n) => `zbývají ${n} hodiny`,
    sensorRemHr5Plus: (n) => `zbývá ${n} hodin`,
    sensorRemMin1: (n) => `zbývá ${n} minuta`,
    sensorRemMin2_4: (n) => `zbývají ${n} minuty`,
    sensorRemMin5Plus: (n) => `zbývá ${n} minut`,
    alarmLowTitle: 'Alarm nízké glykémie',
    alarmHighTitle: 'Alarm vysoké glykémie',
    snoozeAlarm: 'Odložit',
    snoozeUntilNormalSub: 'Alarm znovu upozorní až po návratu mezi nastavené prahy alarmu a opětovném překročení prahu alarmu',
    snoozeForMin: (m) => `Odložit alarm na ${m} min`,
    btnSnoozeMinutesShort: (m) => `Odložit na ${m} min`,
    snoozeForMinSub: 'Znovu upozorní, pokud hodnota zůstane za prahem alarmu',
    openApp: 'Otevřít LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Alarm je odložený do dalšího překročení prahu alarmu.',
    alarmPersonLabel: (name) => `Osoba: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarm je aktuálně odložen do ${u} (znovu upozorní za cca ${r} min).`,
    alarmBlinkingBanner: 'Alarm je aktivní. Odložte jej na nastavenou dobu nebo do opětovného překročení prahu alarmu.',
    alarmBannerSolidSub: 'Alarm je aktivní (widget svítí). Odložte jej na nastavenou dobu nebo do opětovného překročení prahu alarmu.',
    btnSignIn: 'Přihlásit se',
    btnLaunchWizard: 'Spustit průvodce prvním spuštěním',
    predictiveBannerLow: (val, unit, min) => `▽ Predikce nízké glykémie (cca ${val} ${unit} za ${min} min)`,
    predictiveBannerHigh: (val, unit, min) => `△ Predikce vysoké glykémie (cca ${val} ${unit} za ${min} min)`,
    predictiveBannerSub: 'Odložením se upozornění skryje na 30 minut. Při překročení prahu alarmu se zobrazí alarm jako obvykle.',
    chartNowLabel: 'Teď',
    confirmBtn: 'Potvrdit',
    secConnectionTitle: 'Připojené účty a sledované osoby',
    helpConnectionTitle: 'Připojené účty a sledované osoby',
    helpConnectionLead: 'Více účtů, osob a zabezpečení hesla',
    helpConnectionBody:
      'FreeStyle Libre (LibreLinkUp): Zadejte přihlašovací údaje účtu sledujícího (LibreLinkUp). Jeden účet sledujícího může zobrazovat i více sledovaných osob najednou.\n\nDexcom (G6, G7, ONE+): Zadejte údaje hlavního účtu Dexcom (přihlašovací jméno, e-mail nebo telefon) se zapnutou funkcí Share a alespoň jedním pozvaným sledujícím ve Follow.\n\nVšechna hesla jsou bezpečně šifrována lokálně přímo ve Windows (DPAPI) a aplikace je odesílá pouze přímo na oficiální servery dané služby.',
    helpConnectionOptionsLead: 'Možnosti zobrazení, pořadí a správy účtu',
    helpConnectionB1: 'Zobrazovat widget na hlavním panelu – zapíná nebo vypíná zobrazení glykémie dané sledované osoby přímo na hlavním panelu Windows (alespoň jedna osoba musí zůstat zobrazená).',
    helpConnectionB2: 'Zobrazovat jméno osoby ve widgetu – zobrazí krátké jméno či vlastní přezdívku přímo vedle hodnoty glykémie na liště, což usnadňuje orientaci zejména při více připojených osobách.',
    helpConnectionB3: 'Pořadí osob (▲ / ▼) – šipky (viditelné při více sledovaných osobách) umožňují měnit pořadí osob v seznamu i zleva doprava na hlavním panelu.',
    helpConnectionB4: 'Zobrazovat jméno v horním panelu – přidá jméno aktuálně zobrazené osoby do horní lišty otevřeného okna aplikace.',
    helpConnectionB5: 'Odhlásit se – odstraní uložené přihlašovací údaje z tohoto počítače, ale zachová vaše nastavení vzhledu, widgetu a alarmů. Poté vás přesměruje zpět na přihlášení.',
    helpConnectionB6: 'Vymazat data aplikace – kompletně smaže uložené přihlašovací údaje, všechna nastavení i historii měření a zruší automatické spouštění s Windows. Samotný soubor LibreBar11.exe zůstane na disku (v dialogu můžete otevřít jeho složku pro ruční smazání).',
    helpConnectionB7: 'Spustit průvodce prvním spuštěním – tlačítko (viditelné, pokud není připojen žádný účet) znovu spustí úvodního průvodce pro krok za krokem nastavení jazyka, vzhledu, připojení i alarmů.',
    dataFooterUpdatedWithAge: (t, a) => `Aktualizováno ${t} | Stáří hodnoty: ${a}`,
    settingsAccountsTitle: 'Připojené účty',
    settingsProfilesTitle: 'Sledované osoby',
    settingsAddAccountBtn: '+ Přidat další účet',
    settingsAddAccountShortBtn: '+ Přidat účet',
    settingsRemoveAccountBtn: 'Odebrat účet',
    removeAccountConfirmTitle: 'Odebrat účet?',
    removeAccountConfirmBody: (email, n) => `Opravdu chcete odebrat účet ${email} a všechny na něj navázané sledované osoby (${n})?`,
    lblDisplayName: 'Zobrazované jméno',
    nameModeFromServerFmt: (remote) => `Ze serveru (${remote})`,
    nameModeCustom: 'Vlastní',
    lblCustomNameDexcom: 'Vlastní pojmenování sledované osoby',
    nameCustomPlaceholder: 'Např. Nikolka',
    chkShowOnTaskbar: 'Zobrazovat widget na hlavním panelu',
    chkShowProfileNameInWidget: 'Zobrazovat jméno osoby ve widgetu',
    errLastVisibleProfile: 'Alespoň jedna sledovaná osoba musí zůstat zobrazená na hlavním panelu.',
    lblProvider: 'Služba',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'V přípravě',
    providerHintLibreLinkUp: 'Zadejte přihlašovací údaje účtu sledujícího (LibreLinkUp). Jeden účet sledujícího může zobrazovat i více sledovaných osob najednou.',
    providerHintDexcom: 'Zadejte přihlašovací údaje hlavního účtu Dexcom (účtu z hlavní aplikace pro senzor – přihlášení přes účet Dexcom Follow není podporováno). Aby se data odesílala na server, musíte mít v mobilní aplikaci Dexcom zapnutou funkci Share a pozvaného alespoň jednoho sledujícího. Pokud si aplikaci nastavujete pro sebe a nikdo vás nesleduje, jednoduše v aplikaci Dexcom pozvěte do Follow svůj jiný e-mail.',
    lblDexcomUsername: 'Uživatelské jméno, e-mail nebo telefon',
    regionDexcomOus: 'Mimo USA (Evropa a ostatní)',
    regionDexcomUs: 'USA',
    dexcomDisclaimerOne: 'Dexcom Share poskytuje data s 5minutovým intervalem a bez informací o stáří či sériovém čísle senzoru.',
    dexcomDisclaimerPrediction: 'Prediktivní alarmy a křivka předpovědi pracují u Dexcomu s menší přesností než u 1minutového FreeStyle Libre.',
    trendArrowDexcomOnlyNote: 'U účtů Dexcom se vždy používá nativní 7stupňová škála šipek (včetně ⇈ a ⇊).',
    trendArrowMixedNote: 'U účtů LibreLinkUp platí zvolený režim; účty Dexcom vždy používají nativní 7stupňové šipky (včetně ⇈ a ⇊).',
    helpTrendDexcomTitle: 'Trendové šipky Dexcom',
    helpTrendDexcomLead: 'Nativní šipky Dexcom (7 stupňů)',
    helpTrendDexcomBody: 'Dexcom Share dodává vlastní oficiální 7stupňové hodnocení trendu přímo ze senzoru (včetně dvojitých šipek ⇈ a ⇊). Toto nastavení proto nelze u účtů Dexcom přepnout.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Žádná data z Dexcom Share',
    shareHelpTitle: 'Proč nejsou k dispozici data z Dexcom Share?',
    shareHelpBody: '1. V mobilní aplikaci Dexcom ověřte, že je zapnutá funkce Share.\n2. Ujistěte se, že máte pozvaného a aktivního alespoň jednoho sledujícího v aplikaci Dexcom Follow.\n3. Zkontrolujte připojení telefonu k internetu a zda senzor právě neměří první zahřívací úsek.',
    shareHelpCloseBtn: 'Zavřít',
    addAccountModalTitle: 'Přidat další účet',
    wizDiscoveredProfilesFmt: (n) => `Nalezeno sledovaných osob: ${n}`,
    disclaimerSharedAlarmsMulti: 'Aktuálně se prahy alarmů a cílové rozmezí nastavují společně pro všechny sledované osoby. Pokud vám to nevyhovuje a uvítali byste individuální nastavení pro každého zvlášť, dejte nám prosím vědět.',
    disclaimerProviderOnlyLlu: 'Výchozí hodnoty cílového rozmezí i prahů alarmů byly automaticky převzaty z vašeho účtu LibreLinkUp (z hlavní aplikace FreeStyle LibreLink) – můžete si je zde libovolně upravit. Automatické převzetí funguje pouze u účtů LibreLinkUp, u propojení přes Dexcom se tyto hodnoty nepřenášejí.',
    disclaimerProviderOnlyDexcom: 'Propojení přes Dexcom nepřenáší cílové rozmezí ani prahy alarmů z hlavní aplikace – nastavte si je zde prosím podle svých potřeb. (Automatické převzetí těchto hodnot funguje pouze u účtů LibreLinkUp.)',
    disclaimerProviderMixed: 'Výchozí hodnoty byly převzaty z připojeného účtu LibreLinkUp (u účtů Dexcom se cílové rozmezí ani prahy alarmů nepřenášejí) a platí společně pro všechny sledované osoby – můžete si je zde libovolně upravit.',
    settingsSharedThresholdsNote: 'Prahy alarmů a cílové rozmezí jsou v této verzi společné pro všechny sledované osoby.',
    connected: 'Připojeno',
    disconnected: 'Nepřipojeno',
    email: 'E-mail LibreLinkUp',
    password: 'Heslo',
    region: 'Region',
    regionAuto: 'Automaticky (doporučeno)',
    secWidgetProps: 'Vlastnosti widgetu',
    widgetSize: 'Velikost widgetu',
    sizeStandard: 'Standardní',
    sizeCompact: 'Kompaktní',
    borderWidthLabel: 'Okraje widgetu',
    borderThin: 'Úzké',
    borderStandard: 'Standardní',
    placement: 'Zobrazení widgetu',
    placeBoth: 'Na liště + ikona u hodin',
    placeLeft: 'Pouze na liště',
    placeTray: 'Pouze ikona u hodin',
    monitorTargetLabel: 'Obrazovka',
    monitorDisplayFmt: (n) => `Obrazovka ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Obrazovka ${n} (odpojeno)`,
    monitorModelWithNumberFmt: (model, n) => `Obrazovka ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (odpojeno)`,
    monitorInternalDefaultName: 'Displej notebooku',
    taskbarAlignmentLabel: 'Zarovnání widgetu na liště',
    alignLeft: 'Vlevo',
    alignRight: 'Vpravo',
    leftOffsetPx: 'Odsazení zleva (px)',
    rightOffsetPx: 'Odsazení zprava (px)',
    showUnitLabel: (u) => `Zobrazovat jednotku (${u})`,
    showDeltaLabel: 'Zobrazovat deltu (změnu glykémie)',
    showAgeLabel: (s) => `Zobrazovat stáří hodnoty (${s})`,
    ageFormatLabel: 'Formát stáří hodnoty',
    ageMin: (s) => `Po minutách (${s})`,
    ageSec: (s) => `Po vteřinách (${s})`,
    enableStaleGrayout: 'Zešednout text při staré hodnotě',
    staleMinutesLabel: 'Zešednutí starých dat po (min)',
    secTargetsChart: 'Cílové rozmezí, graf a průběh glykémie',
    units: 'Jednotky',
    pollInterval: 'Interval obnovy (min)',
    targetFrom: (u) => `Cíl od (${u})`,
    targetTo: (u) => `Cíl do (${u})`,
    chartLength: 'Délka grafu (1–24 h)',
    secAlarms: 'Alarmy',
    secPredictiveAlarms: 'Prediktivní alarmy',
    alarmLowLabel: (u) => `Alarm nízké (${u})`,
    alarmHighLabel: (u) => `Alarm vysoké (${u})`,
    snoozeMinutesLabel: 'Odložení (min)',
    blinkOnAlarmLabel: 'Používat alarmy',
    radAlarmModeBlink: 'Blikat při překročení prahu alarmu',
    radAlarmModeSolid: 'Rozsvítit widget při překročení prahu alarmu',
    predictiveAlarmsLabel: 'Používat prediktivní alarmy',
    predictiveThresholdSourceLabel: 'Spouštět prediktivní alarm podle',
    predSourceAlarms: 'Prahů alarmů',
    predSourceTarget: 'Cílového rozmezí',
    predictiveLeadLabel: 'Upozornit s předstihem',
    predictiveLeadOptionFmt: (m) => `${m} min`,
    showOverFullscreenOnAlarmLabel: 'Zobrazit blikající widget s alarmem při spuštěné aplikaci přes celou obrazovku',
    showOverFullscreenOnAlarmSolidLabel: 'Zobrazit rozsvícený widget s alarmem při spuštěné aplikaci přes celou obrazovku',
    keepBorderOnTimedSnoozeLabel: 'Nechat widget orámovaný v případě časového odložení alarmu',
    secGeneral: 'Obecné, motiv a jazyk',
    languageLabel: 'Jazyk aplikace',
    themeLabel: 'Motiv aplikace',
    themeAuto: 'Automaticky (Windows)',
    themeDark: 'Tmavý',
    themeLight: 'Světlý',
    themeOled: 'OLED',
    fontSizeLabel: 'Velikost písma',
    fontSizeMinimalist: 'Minimalistická',
    fontSizeLarger: 'Větší',
    fontSizeLargest: 'Největší',
    lblSensorDuration: 'Životnost senzoru',
    sensorDuration15: '15 dní (Libre 2+, Libre 3+)',
    sensorDuration14: '14 dní (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 dní (Dexcom)',
    showNameInHeader: 'Zobrazovat jméno v horním panelu',
    startWithWindows: 'Spouštět automaticky po startu Windows 11',
    saveBtn: 'Uložit',
    savedBtnLabel: '✓ Uloženo',
    saveConnectBtn: 'Uložit a připojit',
    logoutBtn: 'Odhlásit se',
    clearDataBtn: 'Vymazat data aplikace',
    loggedOutNotice: 'Účet byl odhlášen.',
    exitBtn: 'Ukončit aplikaci',
    savedNotice: '✓ Nastavení uloženo',
    logoutConfirmTitle: 'Odhlásit se z účtu',
    logoutConfirmBody1: 'Opravdu se chcete odhlásit ze svého účtu LibreLinkUp?',
    logoutConfirmBody2: 'Uložené přihlašovací údaje budou odstraněny, ale vaše nastavení vzhledu a alarmů zůstane zachováno.',
    logoutConfirmYes: 'Odhlásit se',
    logoutConfirmCancel: 'Zrušit',
    clearDataConfirmTitle: 'Vymazat data aplikace',
    clearDataConfirmBody1: 'Opravdu chcete vymazat všechna uložená data aplikace LibreBar11?',
    clearDataConfirmBody2: 'Tato akce odstraní vaše přihlašovací údaje, nastavení, historii měření a zruší automatické spouštění s Windows. Samotný spustitelný soubor programu (LibreBar11.exe) se neodstraní automaticky – pokud už aplikaci nechcete používat, smažte jej ručně.',
    clearDataConfirmYes: 'Vymazat data a ukončit',
    clearDataOpenFolderBtn: 'Otevřít složku se souborem',
    clearDataConfirmCancel: 'Zrušit',
    clearDataOpenFolderSimHint: 'V reálné aplikaci pro Windows 11 zde Průzkumník otevře složku se souborem LibreBar11.exe.',
    aboutDesc: 'Aktuální hodnota glykémie ze senzorů Freestyle Libre, trendové šipky a chytrá upozornění přímo na hlavní liště Windows 11.',
    aboutLinksTitle: 'Odkazy a podpora dalšího vývoje',
    aboutLinksIntro: 'Aplikace je dostupná zdarma a její vývoj je otevřený na GitHubu. Pokud vám usnadňuje každodenní sledování glykémie a jste s ní spokojeni, můžete podpořit její další vývoj dobrovolným příspěvkem. Každá podpora potěší a pomůže aplikaci dál vylepšovat.',
    aboutLinksSupportNote1: 'Pro podporu můžete využít QR kód pro platbu v českých korunách (CZK) nebo IBAN pro SEPA platbu v eurech (EUR). Platby v dalších měnách, například v USD, zatím přímo nenabízím, zejména s ohledem na související poplatky a administrativu.',
    aboutLinksSupportNote2: 'Pokud byste mě chtěli podpořit jinak než finančně, napište mi na e-mail a zkusíme najít vhodný způsob.',
    aboutLinksThanks: 'Děkuji ♥',
    supportRevealBtn: 'Chci projekt podpořit',
    supportCzkBtn: 'Podpora v CZK',
    supportEurBtn: 'Podpora v EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Číslo účtu: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Revolut URL: ',
    supportCopyBtn: 'Kopírovat',
    supportCopied: '✓ Zkopírováno',
    supportEurNoQrNote: 'Z technických důvodů je možné využít QR platbu pouze v CZK. Pro podporu v EUR prosím použijte bankovní SEPA převod na uvedený IBAN.',
    supportRevolutPreferNote: 'Je-li to možné, budu rád za využití primárně QR kódu pro CZK, případně SEPA platby v EUR.',
    supportOperatorInfo: 'Provozovatel a příjemce dobrovolné podpory: Jiří Frydrych, IČO: 17622352, sídlo: Dolní 2301, 760 01 Zlín, Česká republika, fyzická osoba zapsaná v živnostenském rejstříku. Nejsem plátce DPH.',
    aboutContactTitle: 'Kontakt a zpětná vazba',
    aboutContactBody1Pre: 'Máte nápad, co by aplikaci ještě vylepšilo? Narazili jste na něco, co nefunguje podle očekávání, nebo vám naopak aplikace dělá radost? Napište mi na ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Každý podnět, návrh i milá zpráva mě potěší a pomůže mi aplikaci dál rozvíjet.',
    aboutContactBody2: 'Pokud narazíte na chybu, zkuste ji prosím co nejpodrobněji popsat, ideálně včetně toho, co jste právě dělali a co se stalo. Díky tomu budu mít větší šanci problém najít a opravit v některé z dalších verzí.',
    aboutContactBody3: 'Těším se na vaše zprávy!',
    aboutContactCopyBtn: 'Kopírovat e-mail',
    aboutContactMailBtn: 'Otevřít e-mailový klient',
    aboutWebBtn: 'GitHub projektu',
    aboutSupportBtn: 'Vydání a soubory (.exe)',
    aboutCommunityTitle: 'Komunita uživatelů LibreBar11',
    aboutCommunityBody: 'Připojte se k naší facebookové skupině, kde najdete aktuální informace o nových verzích aplikace, důležitá provozní oznámení a další novinky. Skupina slouží také ke sdílení zkušeností, vzájemné pomoci a radám při používání LibreBar11.',
    aboutCommunityBtn: 'Připojit se ke skupině na Facebooku',
    aboutHelpTitle: 'Nápověda a tipy',
    helpDeltaLead: 'Delta (změna glykémie): ',
    helpDeltaBody: 'Zobrazuje rozdíl aktuální hodnoty oproti předchozímu měření ze senzoru (např. +0,4 nebo −0,3 mmol/l). Pomůže rychle odhadnout, jak rychle hladina stoupá či klesá.',
    helpStaleLead: 'Zešednutí starých dat: ',
    helpStaleBody: 'Pokud ze senzoru delší dobu nepřijde nové měření (např. při ztrátě signálu telefonu), hodnota na liště i v přehledu zřetelně zešedne, abyste se nespolehli na zastaralý údaj. Výchozí limit je 10 min pro LibreLinkUp a 11 min pro Dexcom Share; kdykoliv jej lze upravit v Nastavení.',
    helpBetaLead: 'Testovací (beta) verze: ',
    helpBetaBody: 'Zaškrtnutím v sekci Obecné se zapojíte do testování chystaných funkcí před finálním vydáním. Beta verze mohou obsahovat nedodělané prvky nebo drobné chyby, vždy je ale i tato verze vyvíjena s cílem maximální možné funkčnosti. Předem děkuji za případné hlášení těchto nedostatků a zpětnou vazbu na GitHubu nebo e-mailem.',
    helpUpdatesLead: 'Kontrola aktualizací: ',
    helpUpdatesBody: 'Aplikace jednou denně ve 14:00 lokálního času ověří nová vydání na GitHubu. O nic se tak nemusíte starat a nová verze vám neunikne. Kdykoliv je ale možné ověřit aktualizaci ručně v záložce "O aplikaci".',
    helpFeaturesTitle: 'Chytré funkce LibreBar11',
    helpFeaturesBody: '• Stálý přehled přímo na hlavním panelu Windows 11 – aktuální glykémie, směr trendu i barevný stav máte neustále na očích bez nutnosti otevírat prohlížeč nebo telefon.\n• Predikce vývoje glykémie – výpočet budoucí křivky z aktuálního trendu a včasné upozornění ještě před překročením nastavené hranice.\n• Vizuální alarmy i přes celou obrazovku – možnost zobrazit blikající upozornění i při sledování videa nebo hraní her ve fullscreenu.\n• Chytré odložení alarmů – ztišení alarmu buď na zvolený počet minut, nebo automaticky až do návratu glykémie zpět mezi prahy.\n• Ochrana proti zastaralým datům – automatické zešednutí hodnoty při výpadku přenosu ze serveru, abyste se nikdy nespoléhali na starý údaj.\n• Maximální soukromí bez sledování – přihlašovací údaje jsou šifrovány přímo ve Windows a aplikace neodesílá žádnou analytiku ani telemetrii.',
    helpGeneralUpdatesTitle: 'Obecné, motiv a jazyk',
    helpGenAppearanceLead: 'Vzhled a motivy',
    helpGenThemeAutoDarkLight: 'Automaticky / Tmavý / Světlý: Volba Automaticky přepíná mezi světlým a tmavým vzhledem podle nastavení Windows (nikdy sama nezapíná OLED). Tmavý a Světlý nastaví zvolený vzhled napevno.',
    helpGenThemeOled: 'OLED: Ručně volitelné čistě černé pozadí (#000000) bez stínů a poloprůhledných ploch, s jemnějším kontrastem textů i tlumenějšími barvami stavů pro OLED displeje. Widget na hlavním panelu je v běžném stavu bez viditelné výplně a rámečku (kliknutí zůstává aktivní).',
    helpGenFontSize: 'Velikost písma: Upravuje velikost písma (Minimalistická, Větší, Největší) pouze uvnitř otevřeného okna aplikace. Widget na liště ani ikona u hodin se nemění.',
    helpGenSeasonal: 'Sezónní motivy aplikace: Během vybraných dní v roce přidává jemné sváteční detaily do grafu a bannerů (např. Vánoce nebo Silvestr). Widget na liště i ikona u hodin zůstávají beze změny.',
    helpGenAppLead: 'Jazyk, senzor a chování',
    helpGenLanguage: 'Jazyk aplikace: Vyberte jeden ze 7 jazyků (Čeština, Slovenština, Polština, Angličtina, Němčina, Španělština, Ukrajinština) nebo automatickou detekci podle jazyka systému Windows (s angličtinou jako zálohou).',
    helpGenSensorDuration: 'Životnost senzoru: Určuje délku životnosti senzoru (15 dní pro Libre 2+/3+, 14 dní pro Libre 2/3) pro přesný odpočet zbývající doby v patičce karty Data. Pro senzory Dexcom (10 dní) služba Dexcom Share údaje o stáří senzoru neposkytuje, proto se odpočet u těchto účtů nezobrazuje.',
    helpGenAutoStart: 'Spouštět automaticky po startu Windows 11: Automaticky spustí LibreBar11 po přihlášení do systému, abyste měli glykémii hned na očích.',
    helpGenCloseOnlyX: 'Zavírat hlavní okno pouze křížkem: Pokud je zapnuto, okno se nezavře samo při kliknutí mimo něj, ale zůstane otevřené, dokud nekliknete na ×. Otevřené okno s aplikací tak zůstane vždy viditelné na ploše, ale nikdy nepřekrývá běžící aplikace či okna.',
    helpGenOledShift: 'Ochrana OLED displeje (posun widgetu): Funguje nezávisle na zvoleném motivu. Každé 4 minuty nepatrně posune widget na hlavním panelu v mřížce 3×3 (-2 / 0 / +2 px), aby se snížilo riziko vypálení OLED obrazovky. Po vypnutí se vrátí do výchozí polohy.',
    helpGenUpdatesLead: 'Aktualizace a novinky',
    helpGenWhatsNew: 'Přehled novinek po aktualizaci: Po nainstalování nové verze zobrazí stručné shrnutí provedených změn přímo na kartě Data.',
    includeBetaUpdatesLabel: 'Zahrnout testovací (beta) verze při kontrole aktualizací',
    showWhatsNewLabel: 'Zobrazit přehled novinek po aktualizaci aplikace',
    closeWindowOnlyWithXLabel: 'Zavírat hlavní okno aplikace pouze křížkem',
    closeWindowOnlyWithXTip: 'Pokud je zapnuto, hlavní okno se při kliknutí mimo něj nezavře, ale zůstane na pozadí, dokud nekliknete na křížek.',
    enableSeasonalThemesLabel: 'Sezónní motivy aplikace',
    enableSeasonalThemesTip: 'Zobrazuje např. jemné sváteční dekorace v grafu a výstražných bannerech během vybraných dní v roce.',
    oledPixelShiftLabel: 'Ochrana OLED displeje (posun widgetu)',
    oledPixelShiftTip: 'Každé 4 minuty posune widgety společně až o 12 px vodorovně do volného místa a o 2–6 px svisle podle volného prostoru na každém monitoru (s rezervou 2 px od okraje lišty), aby se snížilo riziko vypálení OLED obrazovky. Funguje u všech motivů.',
    discardChangesBtn: 'Zahodit změny',
    exitConfirmTitle: 'Ukončit LibreBar11?',
    exitConfirmBody: 'Aplikace přestane zobrazovat glykémii na hlavní liště i v oznamovací oblasti. Opravdu ji chcete ukončit?',
    exitConfirmYes: 'Ukončit aplikaci',
    exitConfirmNo: 'Zůstat',
    wizTaskbarAlignNote: 'Tip k rozložení Windows 11: Při zarovnání vlevo se widget připne k levému okraji hlavního panelu (pro ponechání nativních Widgetů Windows zvyšte odsazení zleva, nebo je vypněte v Nastavení → Přizpůsobení → Hlavní panel → Widgety). Při zarovnání vpravo se widget dynamicky usadí těsně nalevo od oznamovací oblasti (šipky ^ se skrytými ikonami a hodin).',
    wizOpenTaskbarSettingsBtn: 'Otevřít nastavení hlavního panelu Windows',
    whatsNewBadge: (ver) => `Novinky ve verzi ${ver}`,
    whatsNewTitle: 'Přehled změn po aktualizaci',
    whatsNewVersionHeader: (ver) => `Verze ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Ukrajinština jako 7. jazyk aplikace: přibyla kompletní ukrajinská lokalizace (Українська) včetně ostré vlajky, automatické detekce podle jazyka Windows, správného skloňování a nápověd. V Průvodci ji najdete v sekci Další jazyky, v Nastavení přímo mezi ostatními jazyky.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Jemné sezónní motivy v hlavní obrazovce aplikace: během Vánoc (21. 12. – 30. 12.) přináší graf, přehled novinek i aktualizační panel nenápadné sněžení, jehličnaté dekorace a sváteční detaily ve výstražných bannerech; na Silvestra a Nový rok (31. 12. – 1. 1.) pak jemné stoupající bublinky, zlaté akcenty a číslo nového roku. Widget na hlavním panelu i ikona u hodin zůstávají beze změny.',
          'Výchozí zapnutí s možností kdykoliv vypnout: sezónní motivy jsou ve výchozím nastavení zapnuté a lze je kdykoliv vypnout v Nastavení (sekce Obecné, motiv a jazyk).',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Stabilnější widget na hlavním panelu bez problikávání: běžné přepínání mezi okny a aplikacemi již nevyvolává zbytečné přeskládávání widgetu, který zůstává spolehlivě viditelný nad panelem.',
          'Spolehlivější alarmy a jména při více účtech: odložení alarmu i předpovědi, zešednutí starých dat a výchozí zobrazení jména ve widgetu nyní správně fungují pro všechny připojené osoby současně.',
          'Srozumitelnější chyby, bezpečnější přihlašování a jednotná desetinná tečka: při nedostupnosti serveru se zobrazí čitelný kód chyby, během přihlašování nelze omylem přepnout službu ani spustit krok zpět, sjednoceno je minimum zešednutí pro Dexcom (11 min) a desetinná tečka se používá i v nápovědě k trendovým šipkám.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Ochrana účtu proti zablokování a překrývání dotazů: přihlašovací, ověřovací a obnovovací akce brání nechtěnému dvojkliku a opakovaným dotazům na pozadí; při chybě přihlášení, vyžadovaném ověření nebo dočasném uzamčení účtu aplikace počká na zásah uživatele a respektuje limity služeb LibreLinkUp (min. 1 min) a Dexcom Share (5 min + 15 s).',
          'Spolehlivější odložení modrého prediktivního varování: tlačítko Odložit v modrém banneru nyní správně utlumí prediktivní upozornění pro aktivní osobu na 30 minut.',
          'Jednotný formát čísel a výchozí doba zešednutí: změna hodnoty (delta) ve widgetu nyní používá desetinnou tečku napříč všemi jazyky a výchozí doba zešednutí dat je sjednocena na 10 minut (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Přesnější graf a predikce po aktualizaci: předpovědní čára nyní vždy plynule navazuje přímo na poslední skutečný bod grafu, hned po prvním stažení dat využívá i starší souvislé body z historie serveru a pokud chybí dostatek čerstvých dat, raději se vůbec nezobrazuje.',
          'Spolehlivé zobrazení jména ze serveru LibreLinkUp: jméno sledované osoby se nyní správně načte ze serveru a v záhlaví karty osoby v Nastavení i Průvodci vždy zůstává původní jméno ze serveru, i když používáte vlastní název pro widget a záhlaví okna.',
          'Plynulé psaní vlastního názvu osoby: při zadávání vlastního jména už pole neztrácí kurzor po prvním znaku a umožňuje přirozeně psát mezery mezi slovy.',
          'Čistší průběh aktualizace: během stahování a instalace nové verze se skryje nápověda o pozdější aktualizaci a nahradí ji ukazatel průběhu.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Přesnější chování formulářů a přihlášení: zástupný text v polích ihned mizí po kliknutí a v přihlašovacích formulářích lze potvrzovat klávesou Enter. Chybové hlášky při prázdném formuláři nově rozlišují LibreLinkUp a Dexcom Share a okamžitě zmizí po přepnutí služby.',
          'Přehlednější Průvodce pro více účtů i Dexcom: tlačítko + Přidat další účet je nyní pod blokem přihlášeného účtu, přidávaný účet se otevírá pod vodorovnou linkou bez smazání předchozího, v dalším kroku se zobrazí hodnoty všech účtů a vlastní jméno Dexcom účtu se uloží ihned. K intervalu obnovy přibyl jasný přehled pro LibreLinkUp (1 min) a Dexcom Share (5 min) a výchozí práh zešednutí byl nastaven na 10 min (LibreLinkUp) a 11 min (Dexcom Share).',
          'Přehlednější karta Data a graf: po odebrání ostatních účtů okamžitě zmizí štítek #2, přepínač 2–4 osob se skládá přehledněji, popisek Čas v rozmezí (12 h) zůstává na jednom řádku a budoucí popisky +30 m a +1 h na ose X jsou jemně zašedlé.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Stabilní šířka všech tlačítek při změně textu: tlačítka jako Zkontrolovat aktualizace, Kopírovat, Uložit, Přihlásit se nebo odložení alarmu si nyní drží pevnou šířku podle nejdelšího stavu v aktuálním jazyce, takže při kliknutí neposkakují ani se neořezávají.',
          'Rychlejší obnovení dat po startu a aktualizaci: aplikace bezpečně ukládá platnou relaci LibreLinkUp přes Windows DPAPI a při přechodném výpadku hned po spuštění provede rychlé opakování (po 5 a 10 s), místo aby čekala celý interval aktualizace.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Přesnější chování oken, widgetů a ikony u hodin: hlavní okno se na panelu vlevo vždy otevírá zcela vlevo, mezi widgety lze přepínat jediným kliknutím a widgety zůstávají stabilně viditelné nad lištou i po otevření nabídky Start nebo skrytých ikon. Při více účtech zobrazuje oznamovací oblast barevný kruh s prioritním řazením, víceřádkovým přehledem a rychlým přepínáním osob.',
          'Přehlednější správa účtů a sledovaných osob: osoby jsou seskupeny pod svým účtem s možností změny pořadí (▲/▼) a samostatnou volbou zobrazení jména ve widgetu u každé osoby. Všechna nastavení se nyní ukládají až tlačítkem Uložit a rozpracované údaje se přenesou do Průvodce.',
          'Přehlednější graf a konzervativnější predikce: čára grafu se při výpadku senzoru nad 20 minut přeruší, predikční křivka je klidnější a patička grafu sjednocuje formát Aktualizováno HH:mm | Stáří hodnoty: před X min.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Přehlednější svislá osa Y v grafu: mřížka se vrací k dobře čitelným sudým krokům po 2,0 mmol/l (40 mg/dl) místo nepraktického krokování po 1,5 mmol/l.',
          'Těsnější okraje bez pevného stropu: horní i dolní hranice plátna grafu se počítají přímo ze skutečných dat s malým odstupem a bez zbytečného prázdného prostoru; při skutečné hypoglykémii se dno ukotví na 2,0 mmol/l (40 mg/dl).',
          'Čistší okraje mřížky: popisky příliš blízko horního či dolního okraje se skryjí, aby nebyly oříznuté, a hranice plátna doplňují jemné vodorovné linky.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Plná podpora Dexcom (G6, G7, ONE+): v Průvodci i při přidávání účtu v Nastavení můžete nově připojit účet Dexcom přes rozhraní Dexcom Share (server Mimo USA nebo USA), s možností zadat vlastní název osoby.',
          'Přizpůsobení pro 5minutová data Dexcom: aplikace využívá adaptivní dotazování na nové měření, nativní 7stupňové šipky včetně ⇈ / ⇊, automaticky skrývá řádek stáří senzoru a hlídá minimální čas zešednutí 10 min.',
          'Nápověda při chybějících datech ze Share: pokud Dexcom Share dočasně neposkytuje žádné měření, patička grafu zobrazí jasné upozornění s tlačítkem ? a postupem nápravy.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Opětovné přihlášení bez restartu: po odhlášení se v Nastavení zobrazí přímý přihlašovací formulář i tlačítko pro ruční spuštění průvodce prvním spuštěním. Karta Data se po odhlášení čistě vyprázdní a widget zůstane neaktivní se dvěma pomlčkami (--); po přihlášení se vše ihned obnoví bez restartu aplikace.',
          'Bezpečné kopírování přihlašovacích údajů: pokud je kurzor v poli e-mail nebo heslo, hlavní okno se při přepnutí do správce hesel ani při Alt+Tab samo nezavře.',
          'Srozumitelnější texty a rozložení tlačítek u alarmů: popisky odložení alarmu přesněji popisují opětovné upozornění až po návratu mezi nastavené prahy a u banneru nízkého i vysokého alarmu jsou tlačítka odložení na samostatném řádku pod textem.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Plná podpora více sledovaných osob a více účtů: můžete připojit jeden účet LibreLinkUp s více navázanými osobami i více samostatných účtů vedle sebe. Každá sledovaná osoba má oddělená data, historii grafu, alarmy i vlastní samostatný widget na hlavním panelu s přehlednou 2px mezerou.',
          'Rychlé přepínání osob na kartě Data: při 2 a více osobách se stáří hodnoty přesouvá do spodní lišty a v horní kartě přibyl kompaktní přepínač osob s barevným stavovým bodem. Kliknutí na widget na liště otevře přímo kartu dané osoby.',
          'Správa účtů, vlastních jmen a příprava na Dexcom: v Nastavení i Průvodci můžete přidávat/odebírat účty, nastavit jméno ze serveru nebo vlastní přezdívku (např. Nikolka) a zvolit viditelnost na hlavním panelu. Formulář je připraven na budoucí podporu služby Dexcom.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Přirozenější 60minutová predikce glykémie: křivka předpovědi i prediktivní alarmy nyní vycházejí z váženého trendu za posledních cca 12–15 minut s plynulým útlumem rychlosti v čase, takže zachovávají včasnou reakci v prvních 15–20 minutách a na hodinovém horizontu realisticky zpomalují bez přehnaných výkyvů.',
          'Shoda předpovědi v grafu a banneru: upozornění na blížící se nízkou či vysokou glykémii vyhodnocuje přesně stejnou utlumenou křivku, jaká se vykresluje v grafu, a vysvětlivka v nápovědě k prediktivním alarmům byla upřesněna.',
          'Přesnější statistika času v rozmezí (TIR): výpočet je nyní vážený skutečným časem s lineárním odhadem přechodů přes hranice, nepočítá výpadky senzoru delší než 20 minut a při nedostatku dat zobrazuje neutrální „--“.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Přehlednější uspořádání Nastavení: Alarmy a Prediktivní alarmy mají nyní vlastní oddělené sekce s nápovědou, Průběh glykémie se sloučil do sekce Cílové rozmezí, graf a průběh glykémie a přibyla nápověda k připojení LibreLinkUp.',
          'Nový režim alarmu „Rozsvítit widget“ a živá ukázka v Průvodci: místo blikání může widget při alarmu trvale svítit barvou výstrahy a v Průvodci si oba režimy ihned vyzkoušíte živě na liště.',
          'Jednotné barevné zvýraznění alarmu a kompaktní banner: při překročení prahu alarmu zůstává v barvě alarmu i hodnota na kartě Data a tečka se šipkou ve widgetu (včetně stavu po odložení) a horní banner alarmu je nyní úspornější.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Čitelnější popisky času predikce v grafu: popisky v pravé budoucí zóně grafu (+30 m a +1 h) se nyní vzájemně nepřekrývají ani nepřibližují k dělicí čáře aktuálního času.',
          'Plynulejší průběh aktualizace bez čekání na 100 %: po stažení aktualizace se stav ihned přepne na „Připravuji spuštění nové verze“ bez zasekávání.',
          'Přehlednější správa účtu a smazání dat v Nastavení: sekce připojení nově nabízí samostatné potvrzovací dialogy pro odhlášení se zachováním nastavení vzhledu a alarmů i pro kompletní vymazání dat aplikace s přímým otevřením složky programu.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Lepší práce s upozorněním na aktualizaci: v banneru nad grafem nyní můžete aktualizaci ihned nainstalovat, odložit pro aktuální otevření tlačítkem Později nebo danou verzi natrvalo přeskočit s připomenutím instalace na kartě O aplikaci.',
          'Klidnější hlášky a čistší osa Y grafu: výpadek připojení zobrazuje klidnější text „Navazování připojení k serveru LibreLinkUp“, ze stavových zpráv zmizely trojtečky a graf drží přehledné měřítko od 3,0 mmol/l s těsným horním okrajem.',
          'Zpřehledněná nápověda, Průvodce a názvy displejů: karta O aplikaci nově shrnuje 6 klíčových chytrých funkcí, nápověda k beta verzím a aktualizacím je v Nastavení, interní obrazovka se hlásí jako Displej notebooku a Průvodce končí samostatnou závěrečnou stránkou.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Přesnější predikce bez planých poplachů: výpočet trendu nově vychází z vyhlazeného vývoje za posledních 15–20 minut (po vzoru xDripu), křivka predikce se kreslí stabilně na 60 minut dopředu do vyhrazené pravé zóny grafu („Teď“) a prediktivní alarmy lze v případě potřeby úplně vypnout včetně skrytí křivky.',
          'Flexibilnější předběžná upozornění: vyberte si, zda se mají prediktivní alarmy spouštět podle nastavených prahů alarmů, nebo podle cílového rozmezí, zvolte předstih 10–30 minut a kliknutím na modrý widget přejdete rovnou na graf; odložení upozornění na kartě Data jej skryje na 30 minut.',
          'Nový krok Průvodce prvním spuštěním: po nastavení standardních alarmů nově následuje samostatný krok věnovaný prediktivním alarmům.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Plynulé posouvání na touchpadu: procházení nastavení, nápovědy i záložky O aplikaci je nyní plynulé bez rychlého přeskakování na přesném touchpadu Windows.',
          'Sjednocené odložení „Odložit“ a přednost standardních alarmů: volba odložení byla zkrácena na „Odložit“ s jasnějším vysvětlením v nápovědě a standardní alarm má při překročení prahu vždy přednost před prediktivním upozorněním.',
          'Přehlednější první spuštění: před právním upozorněním s odpočtem se nejprve ukáže stručná informace, jak aplikace na hlavním panelu funguje a jak ji ovládat.',
          'Vylepšená predikce a přesnější delta: prediktivní banner zobrazuje směr (△ / ▽) úsporně na jednom řádku, přerušovaná křivka predikce má výraznější barvu bez koncové tečky a delta lépe odpovídá 5minutové změně.',
          'Spolehlivější průběh aktualizace: stahování nově ukazuje tenký indikátor průběhu i krok ověření bez zasekávání na 100 % před restartem.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Přesné čáry alarmů v grafu: horní oranžová a dolní červená přerušovaná čára v grafu na kartě Data nyní odpovídají skutečně nastaveným prahům alarmů místo hranic zeleného cílového rozmezí.',
          'Spolehlivé rozpoznávání konkrétních monitorů: výběr obrazovky nyní pozná připojené displeje podle modelu a hardwarové identity místo pořadového čísla, takže widget spolehlivě zůstane na vašem externím monitoru i v režimu Pouze druhá obrazovka a při jeho odpojení nepřeskočí na jiný připojený displej (například televizi).',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Plynulejší přechod po aktualizaci a indikace spouštění: po instalaci nové verze zůstává okno se zprávou „Spouštím aktualizovanou aplikaci.“ zobrazené až do otevření nové verze a při běžném spuštění se co nejdříve ukáže krátký štítek „Spouštím aplikaci“.',
          'Spolehlivé zavření okna novinek klikem mimo: okno s přehledem novinek (a obecně hlavní okno při vypnuté volbě zavírání pouze křížkem) se nyní vždy bezpečně zavře po kliknutí kamkoli mimo něj, i když se po spuštění otevřelo bez aktivního fokusu.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Jednotná ikona na hlavním panelu Windows 11: připnutá ikona aplikace zůstává společná i po aktualizacích a při dalším spuštění už běžící aplikace se místo duplicity otevře stávající okno.',
          'Rychlá aktualizace jedním kliknutím: v přehledu dostupné nové verze i na kartě O aplikaci přibylo tlačítko Stáhnout a nainstalovat, které novou verzi ověří, nahradí původní soubor a aplikaci automaticky znovu spustí.',
          'Automatické otevření po aktualizaci: po dokončení aktualizace se ihned otevře hlavní okno s přehledem novinek.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Rychlejší načtení dat po probuzení počítače: po návratu ze spánku nebo hibernace aplikace zkusí stáhnout čerstvou hodnotu až třikrát během prvních vteřin, aby nečekala na celý další interval.',
          'Odolnější komunikace s LibreLinkUp: při opakovaných výpadcích sítě nebo omezení požadavků ze serveru se interval dotazů postupně prodlužuje a dočasný výpadek připojení již neskrývá uložený účet ani tlačítko pro odhlášení.',
          'Ochrana odložených alarmů a potvrzených predikcí v Nastavení: úpravy prahů, predikce či doby zešednutí se do vyhodnocení alarmů promítnou až po kliknutí na Uložit, takže při zahození změn o aktivní odložení nepřijdete.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Spolehlivější nastavení a spouštění: ukládání konfigurace je nově chráněné proti poškození při výpadku a při přesunutí programu do jiné složky se automaticky aktualizuje cesta pro spouštění s Windows.',
          'Přesnější statistika a okamžité přepínání vzhledu: součet procent v pásmu vždy dává přesně 100 %, vzhled ikony i widgetu se ihned přizpůsobuje ještě před prvním měřením i při automatické změně motivu Windows a zavření okna přes Alt+F4 spolehlivě obnovuje sledování celoobrazovkového režimu.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Zobrazení delty na liště: v sekci Vlastnosti widgetu přibyla volba Zobrazovat deltu (změnu glykémie), která vedle hodnoty na hlavním panelu zobrazí číselnou změnu oproti předchozímu měření bez navýšení výšky widgetu.',
          'Kontextová nápověda (?): u nadpisu sekce Vlastnosti widgetu nyní najdete přehlednou nápovědu ke všem volbám zobrazení a rozvržení widgetu.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Prediktivní alarmy: aplikace nově sleduje aktuální sklon křivky a včas upozorní modrým podbarvením widgetu na liště i bannerem v hlavní kartě Data s tlačítkem Potvrdit, pokud glykémie směřuje k překročení nastaveného prahu nízké nebo vysoké glykémie během zvoleného predikčního horizontu (5–30 min).',
          'Přerušovaná predikční křivka v grafu: při čerstvých datech se za posledním bodem v grafu vykresluje modrá přerušovaná predikční linie s dutým koncovým kolečkem podle nastaveného horizontu.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Sjednocené zobrazení alarmů: widget i ikona u hodin vždy spolehlivě svítí barvou aktivního alarmu a při vypnutí blikání se kompletně skryje i alarmový banner v hlavním okně a zneaktivní další volby v sekci Alarmy.',
          'Ochrana probíhajícího odložení alarmu: úprava polí v Nastavení před uložením ani přepnutí jednotek už samy nezruší aktivní odložení, při uložení prahů zůstává zachováno pro stejný směr alarmu a při odložení či vypršení se widget ihned správně skryje i u celoobrazovkových aplikací.',
          'Spolehlivější provoz po probuzení počítače a při výpadcích: po probuzení ze spánku se ihned stáhnou čerstvá data a přepočítá poloha widgetu, ikona u hodin si uchovává hlášku chyby při výpadku sítě bez nutnosti nového přihlášení a Průvodce prvním spuštěním se nezruší při změně monitoru.',
          'Přesnější chování hodnot a nastavení: změna délky senzoru (14 nebo 15 dní) se ihned promítne do zbývající platnosti aktuálního senzoru, dvojité trendové šipky (↑↑ / ↓↓) zůstávají konzistentní i u starší hodnoty a při ruční úpravě spodního prahu se ihned srovná i navazující horní práh.',
          'Hladší vykreslování grafu glykémie: křivka na kartě Data se opět vykresluje jako plynulá vyhlazená čára bez zubatých lomů u minutových měření a bez přestřelování mimo skutečné hodnoty.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Sjednocená velikost písma vysvětlivek napříč celým Průvodcem prvním spuštěním pro lepší čitelnost.',
          'Přidán závěrečný informační tip na posledním kroku Průvodce s doporučením projít později podrobné volby a nápovědy v Nastavení.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Oprava logiky odložení alarmu: volba „Odložit do dalšího překročení prahu alarmu“ nyní zůstává spolehlivě odložená i při kolísání nebo opakování stejné hodnoty za prahem a znovu upozorní až po návratu do normálu a novém překročení prahu (při výpadku a zešednutí dat se odložení pro jistotu automaticky zruší).',
          'Přejmenování tlačítka a položek nabídky na „Odložit do dalšího překročení prahu alarmu“ se zalomením textu v banneru.',
          'Přehlednější sekce Alarmy v Nastavení (volba blikání nahoře, při jejím vypnutí se prahy zašedí) a nová kontextová nápověda (?) přímo u nadpisu Alarmy.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Přehled novinek po aktualizaci nyní zobrazuje výhradně změny z verzí novějších, než byla vaše předchozí nainstalovaná verze, přehledně rozdělené podle čísla verze od nejnovější.',
          'Seznam novinek zůstává viditelný, dokud jej nepotvrdíte tlačítkem přímo v panelu (zavření okna křížkem nebo kliknutím mimo něj jej neskryje natrvalo).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Nová volba v Nastavení „Zavírat hlavní okno aplikace pouze křížkem“, díky které okno při kliknutí mimo něj zůstane otevřené na pozadí a po případném přesunutí myší se při příštím otevření znovu ukotví nad lištu.',
          'Bezpečné automatické zavření otevřených oken při odpojení monitoru, změně rozlišení nebo uspání počítače.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Plynulejší otevírání hlavního okna i nabídky alarmu přímo nad hlavním panelem bez krátkého probliknutí v levém horním rohu obrazovky při kliknutí na widget, během aktivního alarmu nebo z kontextového menu ikony u hodin.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Oprava výpočtu rozšířených trendových šipek (↑↑ / ↓↓) podle metodiky xDrip+ a sjednocení jejich zobrazení mezi grafem, widgetem na liště a tooltipem ikony u hodin.',
          'Modré zvýraznění řádků ↑↑ / ↓↓ v tabulce nápovědy trendových šipek, přísné porovnávání verzí při kontrole aktualizací a vylepšení záložky O aplikaci se samostatným tlačítkem Stáhnout novou verzi a vymazáním výsledku při zavření okna.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Volba životnosti senzoru (15 dní pro Libre 2+/3+ nebo 14 dní pro Libre 2/3) v Nastavení i Průvodci, přesný odpočet posledního dne v hodinách a minutách a stav „Senzor: skončil“ se zešednutím a potlačením alarmů.',
          'Potlačení alarmů u zastaralých dat, zobrazení data u starší aktualizace, provázání minima zešednutí s intervalem obnovy, ochrana Průvodce před nechtěným zavřením, lokalizované síťové chyby LibreLinkUp a vylepšení tlačítka Uložit i tooltipu ikony u hodin (včetně ↑↑ / ↓↓).',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Zpřehledněný výsledek ruční kontroly aktualizací v záložce O aplikaci (s upozorněním na dostupnou testovací verzi pro uživatele stabilního kanálu) a přejmenování výchozího režimu trendových šipek na „Standardní“.',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Nová sekce Nastavení „Průběh glykémie“ s výběrem zobrazování trendových šipek (Standardní 5stupňové vs. Rozšířené 7stupňové se šipkami ↑↑ / ↓↓ při rychlé změně > 2,5 mmol/l za 15 min), zúžený interval obnovy dat na 1–5 minut a integrovaná kontextová nápověda (?) přímo uvnitř Nastavení.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Vymazání hlášky po ruční kontrole aktualizací v záložce O aplikaci při zavření, skrytí nebo minimalizaci okna.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Spolehlivá denní kontrola aktualizací ve 14:00 (i po probuzení ze spánku a s podporou beta verzí), tiché oznámení nové verze s přehledem změn přímo v kartě Data, okamžité vyhodnocení beta kanálu a přímé stažení nejnovější verze.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Výběr konkrétní obrazovky pro widget v Nastavení i Průvodci (Obrazovka 1, Obrazovka 2…) se zachováním volby odpojeného monitoru a plynulé přepínání mezi monitory i s různým měřítkem (DPI).',
          'Otevírání hlavního okna, grafu i novinek přímo nad aktivním widgetem, plynulý pohyb kurzoru myši bez zadrhávání a nezávislé skrývání při hrách a videích přes celou obrazovku.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Volba „Zarovnání widgetu na liště“ (Vlevo / Vpravo) se samostatným odsazením zleva i zprava (0–7680 px) a sjednocení pojmenování volby „Zobrazení widgetu“.',
        ],
      },
    ],
    whatsNewDismissBtn: 'Rozumím, zobrazit graf',
    err920: 'Služba LibreLinkUp vyžaduje novější verzi klienta (stav 920). Aktualizujte prosím LibreBar11 na nejnovější verzi.',
    errInvalidTimestamp: 'Čas měření ze serveru chybí nebo je nečitelný. Ponechávám poslední platnou hodnotu.',
    liveNoDataLabel: 'Zatím žádná data ze senzoru',
    checkUpdatesBtn: 'Zkontrolovat aktualizace',
    btnDownloadNewVersion: 'Stáhnout a nainstalovat',
    updateBtnInstall: 'Nainstalovat',
    updateBtnLater: 'Později',
    updateBtnSkipVersion: 'Přeskočit tuto verzi',
    updateSkippedLaterHint: 'Aktualizaci můžete spustit kdykoliv později na kartě O aplikaci.',
    updateStatusDownloading: (pct) => `Stahuji aktualizaci (${pct} %)`,
    updateStatusVerifying: 'Připravuji spuštění nové verze',
    updateStatusRestarting: 'Restartuji aplikaci',
    updateInstallError: 'Aktualizaci se nepodařilo dokončit. Novou verzi si prosím stáhněte a nainstalujte ručně ze stránky projektu na GitHubu.',
    updatePanelHeadline: (ver) => `Je dostupná aktualizace na verzi ${ver}.`,
    updatePanelChangesIntro: 'Tato verze obsahuje následující změny:',
    updatePanelFallbackNote: 'Obsahuje nová vylepšení, optimalizace a opravy chyb.',
    updateSimResultStable: '✓ Stabilní kanál · repozitář frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Beta kanál (vč. Pre-release) · repozitář frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Používáte nejnovější verzi (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Používáte nejnovější hlavní verzi (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ K dispozici je testovací verze ${betaVer}. Chcete-li ji vyzkoušet, zapněte v Nastavení zahrnutí testovacích (beta) verzí.`,
    updateAvailable: (ver) => `★ Nová verze ke stažení: ${ver}`,
    startupInfoTitle: 'Jak LibreBar11 funguje na hlavním panelu',
    startupInfoBody:
      'Po dokončení nastavení poběží LibreBar11 nenápadně přímo na hlavním panelu Windows 11 a v oznamovací oblasti u hodin.\n\n• Levým kliknutím na widget nebo ikonu u hodin otevřete přehled, graf i nastavení.\n• Pravým kliknutím na ikonu u hodin zobrazíte rychlou nabídku pro aktualizaci dat, nastavení nebo ukončení.\n• Při sledování videa nebo hraní přes celou obrazovku se widget automaticky skryje.',
    startupInfoContinueBtn: 'Pokračovat',
    disclaimerModalTitle: 'Důležité upozornění před prvním použitím',
    disclaimerModalBody: 'LibreBar11 není zdravotnický prostředek a zobrazené hodnoty mohou být zpožděné nebo nedostupné. Nikdy podle nich nedávkujte inzulín – před každým léčebným rozhodnutím vždy ověřte glykémii oficiální aplikací, čtečkou nebo glukometrem. Vaše přihlašovací údaje slouží pouze pro přímé spojení se službami LibreLinkUp a Dexcom Share a nikam se neodesílají.',
    disclaimerModalButton: 'Rozumím a souhlasím',
    disclaimerModalCountdownButton: (sec) => `Rozumím a souhlasím (${sec} s)`,
    legalTitle: 'Právní upozornění, ochrana soukromí a vyloučení odpovědnosti',
    legalMedicalLead: 'Zdravotní upozornění: ',
    legalMedicalBody: 'LibreBar11 je nezávislý informační nástroj určený výhradně pro přehledové zobrazení dat a není certifikovaným zdravotnickým prostředkem. Aplikace nenahrazuje oficiální aplikaci FreeStyle LibreLink či Dexcom, čtečku/přijímač ani odbornou lékařskou péči. Zobrazené hodnoty jsou přebírány ze služeb LibreLinkUp a Dexcom Share a mohou být zpožděné, neúplné nebo nedostupné z důvodu výpadku sítě či služeb třetích stran. Nikdy nepoužívejte údaje z této aplikace jako jediný podklad pro rozhodování o léčbě nebo dávkování inzulínu – před každým léčebným zásahem vždy ověřte hodnotu glykémie oficiální aplikací (FreeStyle LibreLink nebo Dexcom), čtečkou/přijímačem nebo měřením z krve. Autor aplikace nenese žádnou odpovědnost za případnou újmu na zdraví či jiné škody vzniklé v důsledku používání tohoto softwaru nebo spoléhání se na jím zobrazená data.',
    legalPrivacyLead: 'Ochrana soukromí a zabezpečení dat: ',
    legalPrivacyBody: 'Aplikace funguje čistě lokálně na vašem počítači. Vaše přihlašovací údaje k účtu LibreLinkUp ani zdravotní data nejsou odesílány na žádné servery autora ani třetích stran (kromě přímé autentizace a komunikace se službou LibreLinkUp).',
    legalTrademarksLead: 'Ochranné známky: ',
    legalTrademarksBody: 'LibreBar11 je nezávislý projekt a není nijak spojen, sponzorován, schválen ani podporován společnostmi Abbott Laboratories, Dexcom, Inc. nebo Microsoft Corporation. FreeStyle, Libre, LibreLink a LibreLinkUp jsou ochranné známky skupiny společností Abbott; Dexcom a Dexcom Share jsou ochranné známky společnosti Dexcom, Inc.; Windows je ochranná známka společnosti Microsoft Corporation. Uvedení těchto názvů slouží výhradně k označení technické kompatibility.',
    legalAiLead: 'Transparentnost využití umělé inteligence (AI Act): ',
    legalAiBody: 'V souladu s požadavky na transparentnost umělé inteligence uvádíme, že jazykové překlady mimo češtinu a vybrané části programového kódu této aplikace vznikly s využitím nástrojů generativní umělé inteligence. Výsledky byly autorem zkontrolovány a otestovány; za drobné jazykové odchylky se omlouváme.',
    wizTitle: 'Průvodce prvním spuštěním',
    wizStep1Title: 'Vítejte v LibreBar11',
    wizStep1Sub: 'Vyberte jazyk, motiv, jednotky a zda se má aplikace spouštět s Windows.',
    wizAiLangDisclaimer: 'Upozornění: Jazykové mutace mimo češtinu vznikly s pomocí umělé inteligence. Za případné drobné nepřesnosti se omlouváme.',
    wizContinueLogin: 'Pokračovat k přihlášení',
    wizStep2Title: 'Připojení účtu LibreLinkUp',
    wizStep2Sub: 'Zadejte přihlašovací údaje účtu sledujícího (Follower).',
    wizRegionNote: 'Server se vybere automaticky podle vašeho účtu. Volbu měňte pouze v případě, že víte, že je váš účet registrován v jiném regionu.',
    wizConnectBtn: 'Připojit a zobrazit hodnotu',
    wizBack: 'Zpět',
    wizStep3Title: 'Hotovo! Hodnota už svítí na liště',
    wizStep3Sub: 'Aplikace již běží na hlavní liště Windows 11. Chcete si nyní ve 4 krátkých krocích projít vlastnosti widgetu, alarmy, prediktivní alarmy a graf, nebo ji začít rovnou používat?',
    wizStartTourBtn: 'Projít nastavení (4 kroky)',
    wizFinishNowBtn: 'Dokončit rovnou',
    wizStep4Title: 'Krok 1/4 · Vlastnosti widgetu',
    wizStep4Sub: 'Změny se okamžitě projeví na liště – vyzkoušejte velikost Kompaktní vs. Standardní.',
    wizStaleGrayNote: 'Jak ideálně nastavit: pokud ze serveru delší dobu nepřijde nový údaj, widget zešedne a alarmy se pozastaví, abyste se nespoléhali na zastaralou hodnotu. Pro LibreLinkUp (data po 1 min) doporučujeme 10 min, pro Dexcom Share (data po 5 min) doporučujeme alespoň 11 min, aby krátké zpoždění nezpůsobilo zbytečné zešednutí. Minimum je vždy Interval obnovy + 1 min.',
    wizStep5Title: 'Krok 2/4 · Cílové rozmezí a alarmy',
    wizStep5Sub: 'Cílové rozmezí slouží pro výpočet TIR (% času v cílovém rozmezí) a vizuální odlišení v grafu; alarmy spouštějí blikání nebo rozsvícení widgetu na liště.',
    wizStep6Title: 'Krok 3/4 · Prediktivní alarmy',
    wizStep6Headline: 'Prediktivní alarmy',
    wizStep6Sub: 'LibreBar11 dokáže z aktuálního trendu odhadnout blížící se překročení hranice ještě předtím, než k němu dojde. Zvolte, zda chcete predikci v grafu a předběžná upozornění používat, a nastavte jejich předstih.',
    wizStep7Title: 'Krok 4/4 · Graf a obnovování',
    wizStep7Sub: 'Dolaďte délku grafu, interval obnovy a zobrazování jména v horním panelu.',
    wizPollIntervalNote: 'LibreLinkUp posílá data každou 1 minutu (doporučeno 1 min). Dexcom Share posílá data každých 5 minut (doporučeno 5 min — častější dotazování nové hodnoty nepřinese).',
    dataFooterFillCreds: 'Připojte účet v záložce Nastavení.',
    errMissingCredsLlu: 'Vyplňte e-mail a heslo k účtu LibreLinkUp.',
    errMissingCredsDexcom: 'Vyplňte uživatelské jméno a heslo k účtu Dexcom Share.',
    wizUpdateDetailsBtn: 'Aktualizovat údaje',
    wizStep8Title: 'Základní nastavení je hotové',
    wizStep8Sub: 'Aplikace LibreBar11 je připravena ke každodennímu používání.',
    wizStep8FinishBtn: 'Dokončit průvodce a zobrazit graf',
    wizFinalSettingsNote: 'Tímto máte základní nastavení hotové. Průvodce vám pomohl nastavit to nejdůležitější, ale aplikace toho nabízí mnohem více. Doporučuji proto později projít také jednotlivé položky v Nastavení, kde najdete další možnosti přizpůsobení včetně podrobnejšího vysvětlení jednotlivých možností.',
    wizNext: 'Další',
    wizFinishBtn: 'Dokončit průvodce',
    wizMoreLanguages: 'Další jazyky',
    langAutoFmt: (d) => `Automaticky (${d})`,
    trend1: 'Rychle klesá',
    trend2: 'Mírně klesá',
    trend3: 'Stabilní',
    trend4: 'Mírně stoupá',
    trend5: 'Rychle stoupá',
    secGlycemicCourse: 'Průběh glykémie',
    trendArrowModeLabel: 'Zobrazování trendových šipek',
    trendModeOfficial: 'Standardní',
    trendModeExtended: 'Rozšířené',
    trendExtUpFast: 'Rychle stoupá',
    trendExtUp: 'Stoupá',
    trendExtDown: 'Klesá',
    trendExtDownFast: 'Rychle klesá',
    helpTopicTooltip: 'Nápověda k nastavení',
    btnBackToSettings: '← Zpět do nastavení',
    helpTrendTitle: 'Zobrazování trendových šipek',
    helpTrendOfficialLead: 'Standardní (5stupňová škála FreeStyle Libre)',
    helpTrendOfficialBody: 'Zobrazuje přesně tu trendovou šipku a popis, které posílá senzor přes LibreLinkUp (↑, ↗, →, ↘, ↓). Jedna šipka ↑ nebo ↓ odpovídá změně větší než ±1,7 mmol/l za 15 minut.',
    helpTrendExtendedLead: 'Rozšířené (7stupňová škála se šipkami ↑↑ a ↓↓)',
    helpTrendExtendedBody: 'Při velmi rychlé změně glykémie (nad +2,5 mmol/l nebo pod −2,5 mmol/l za 15 minut) aplikace rozdělí nejrychlejší trend na běžné stoupání/klesání (↑ / ↓) a rychlou změnu (↑↑ / ↓↓). Šipky ↑↑ / ↓↓ se zobrazí jen při čerstvém měření a potvrzeném sklonu křivky za posledních 5–20 minut.',
    helpTrendTableTitle: 'Přehled 7stupňové škály v rozšířeném režimu:',
    helpTrendColArrow: 'Šipka',
    helpTrendColMeaning: 'Význam',
    helpTrendCol15Min: 'Změna za 15 min',
    helpTrendColPerMin: 'Rychlost / min',
    helpTrendRangeFmt: (from, to) => `${from} až ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Interval obnovy dat (1–5 min)',
    helpPollRecLead: 'Doporučený interval: 1 minuta',
    helpPollRecBody: 'Senzory FreeStyle Libre 2+ aktualizují naměřenou glykémii každou minutu (interval 1 min zajistí nejčerstvější data). Účty Dexcom Share se dotazují automaticky přibližně každých 5 minut podle času posledního měření.',
    helpPollWhenLead: 'Kdy zvolit 2–5 minut',
    helpPollWhenBody: 'Delší interval šetří přenos dat při připojení přes mobilní hotspot, omezuje síťové požadavky při použití více sledovacích aplikací současně nebo snižuje síťovou aktivitu při běhu na baterii.',
    helpPollMaxLead: 'Proč je maximum 5 minut',
    helpPollMaxBody: 'Delší prodleva než 5 minut by mohla výrazně zpozdit upozornění na rychlou změnu glykémie a zhoršit přesnost výpočtu rozšířených trendových šipek ↑↑ / ↓↓.',
    helpStaleTitle: 'Zešednutí starých dat po (min)',
    helpStaleRuleLead: 'Proč je minimum vždy o 1 minutu vyšší než interval obnovy',
    helpStaleRuleBody: 'Pokud je interval obnovy dat v sekci níže nastaven například na 5 minut, další příchozí hodnota je očekávána po 5 minutách. Kdyby zešednutí nastalo dříve, hodnota by zbytečně šedla ještě před další běžnou aktualizací hodnoty glykémie. Minimální doba zašednutí je proto vždy Interval obnovy + 1 minuta (např. při intervalu obnovy 1 min je minimum pro zašednutí 2 min, při 5min intervalu je minimum pro zašednutí 6 min atd.).',
    helpStaleEffectLead: 'Co se stane po překročení limitu',
    helpStaleEffectBody: 'Jakmile je poslední známé měření starší než nastavený limit, hodnota na liště, u hodin i v hlavním okně zešedne a případné vizuální alarmy i blikání se pozastaví až do příchodu čerstvého údaje ze senzoru.',
    helpAlarmsTitle: 'Alarmy a způsoby odložení',
    helpAlarmsTargetLead: 'Cílové rozmezí vs. prahy alarmů',
    helpAlarmsTargetB1: 'Cílové rozmezí určuje barevný pás v grafu, zelený stav hodnoty glykémie a statistiku TIR (čas v rozmezí), ale samo o sobě alarm nespouští.',
    helpAlarmsTargetB2: 'Prahy alarmů jsou zcela nezávislé — můžete si je nastavit těsně před hranice cílového rozmezí (např. jako včasné varování při poklesu/nárůstu) nebo naopak s rezervou mimo něj.',
    helpAlarmsSnoozeLead: 'Jak funguje odložení alarmu',
    helpAlarmsSnoozeB1: 'Časové odložení (např. 15 min): ztlumí alarm na nastavený počet minut. Po vypršení této doby se alarm znovu spustí, pokud je glykémie stále za nastaveným prahem alarmu.',
    helpAlarmsSnoozeB2Mmol: 'Odložit – ztiší aktuální alarm až do chvíle, kdy se glykémie vrátí zpět mezi prahy alarmů a následně znovu překročí práh alarmu.',
    helpAlarmsSnoozeB2Mgdl: 'Odložit – ztiší aktuální alarm až do chvíle, kdy se glykémie vrátí zpět mezi prahy alarmů a následně znovu překročí práh alarmu.',
    helpAlarmsSnoozeB3: 'Bezpečnostní reset po výpadku dat: pokud dojde ke ztrátě signálu a data zešednou (nebo skončí senzor), případné odložení alarmu se automaticky zruší, aby po obnovení spojení kritický stav znovu včas upozornil.',
    helpAlarmsChecksLead: 'Význam voleb alarmů',
    helpAlarmsChecksB1: 'Používat alarmy a režim zobrazení — hlavní volbou zapínáte nebo vypínáte standardní alarmy (při vypnutí se skryje i banner alarmu a zneaktivní volby v sekci Alarmy). Zvolit můžete buď režim Blikat při překročení prahu alarmu (widget přerušovaně bliká), nebo Rozsvítit widget při překročení prahu alarmu (widget trvale svítí barvou výstrahy bez blikání).',
    helpAlarmsChecksB2: 'Zobrazení při spuštěné aplikaci přes celou obrazovku — umožňuje dočasně zobrazit blikající nebo rozsvícený widget s alarmem i přes video nebo hru na celou obrazovku, pokud je alarm právě aktivní.',
    helpAlarmsChecksB3: 'Nechat widget orámovaný v případě časového odložení alarmu — ponechá kolem widgetu barevný alarmový rámeček během minutového odložení, abyste viděli, že je alarm pouze dočasně pozastaven.',
    helpAlarmsChecksB4: 'Používat prediktivní alarmy — sledují vážený trend glykémie za posledních cca 12–15 minut a v grafu vykreslují 60minutovou předpověď s postupným útlumem v čase do pravé zóny za čárou „Teď“. Pokud křivka míří k překročení zvolené hranice v nastaveném předstihu, widget zmodrá (kliknutím otevře rovnou graf) a na kartě Data se zobrazí upozornění s možností Odložit na 30 minut.',
    helpAlarmsChecksB5: 'Spouštět prediktivní alarm podle & předstih — zvolte, zda se predikce vyhodnocuje vůči vašim prahům alarmů nebo vůči cílovému rozmezí, a nastavte předstih upozornění (10, 15, 20 nebo 30 min).',
    helpPredictiveTitle: 'Prediktivní alarmy',
    helpPredictiveMainLead: 'Používat prediktivní alarmy',
    helpPredictiveMainBody: 'Vychází z váženého trendu posledních měření (cca 12–15 minut) a do pravé zóny za čárou „Teď“ vykresluje předpověď na 60 minut dopředu s postupným zpomalením (útlumem) v čase, aby v prvních minutách reagovala včas, ale na hodinovém horizontu nepromítala nereálné extrémy. Pokud tato křivka míří k překročení zvolené hranice v nastaveném předstihu, widget zmodrá (kliknutím otevřete rovnou graf) a na kartě Data se zobrazí upozornění s možností Odložit na 30 minut. Po vypnutí se skryje i křivka predikce v grafu a standardní alarm má vždy přednost.',
    helpPredictiveSourceLead: 'Spouštět prediktivní alarm podle',
    helpPredictiveLeadLead: 'Upozornit s předstihem (10–30 min)',
    helpPredictiveLeadBody: 'Určuje, kolik minut před předpokládaným překročením zvolené hranice se má zobrazit modré prediktivní upozornění.',
    helpPredictiveEnableTitle: 'Používat prediktivní alarmy',
    helpPredictiveEnableBody: 'Zapne prediktivní křivku v grafu a včasná upozornění na blížící se vysokou nebo nízkou glykémii vypočítanou z aktuálního trendu. Pokud volbu vypnete, křivka predikce se v grafu nezobrazí a aplikace vás upozorní až při skutečném překročení prahu alarmu.',
    helpPredictiveSourceTitle: 'Spouštět prediktivní alarm podle',
    helpPredictiveSourceBody: 'Určuje, vůči jakým hranicím se predikce vyhodnocuje. Obě možnosti přebírají hodnoty, které jste si sami nastavili v sekci Nastavení – buď vaše prahy vysokého a nízkého alarmu, nebo hranice vašeho cílového rozmezí.',
    helpWidgetTitle: 'Vlastnosti widgetu',
    helpWidgetDisplayLead: 'Umístění a vzhled na hlavním panelu',
    helpWidgetB1: 'Zobrazení widgetu a obrazovka – určuje, zda se glykémie zobrazuje na hlavním panelu, v oznamovací oblasti u hodin, nebo na obou místech současně, a na kterém monitoru.',
    helpWidgetB2: 'Zarovnání a odsazení – připne widget k levému okraji lišty nebo napravo, kdy je widget těsně nalevo od oznamovací oblasti s možností posunout si widget o několik pixelů dle vlastních preferencí.',
    helpWidgetB3: 'Velikost a okraje – volí standardní či kompaktní výšku widgetu na liště a tloušťku jeho ohraničení.',
    helpWidgetContentLead: 'Zobrazované údaje ve widgetu',
    helpWidgetB4: 'Zobrazovat jednotku – přidá vedle hodnoty glykémie štítek jednotky (mmol/l nebo mg/dl).',
    helpWidgetB5: 'Zobrazovat deltu (změnu glykémie) – zobrazí ve widgetu na hlavním panelu číselný rozdíl oproti předchozímu měření (např. +0,2 nebo −0,3).',
    helpWidgetB6: 'Zobrazovat stáří hodnoty a formát – ukáže za trendovou šipkou dobu od posledního měření po minutách nebo po vteřinách.',
    helpWidgetB7: 'Zešednout text při staré hodnotě – při výpadku nových měření po zvoleném limitu widget zašedne a případné vizuální alarmy i blikání se pozastaví až do příchodu čerstvého údaje ze senzoru.',
    errNetworkConnection: 'Navazování připojení k serveru LibreLinkUp',
    wizActiveTooltip: 'Pro používání aplikace dokončete průvodce prvním spuštěním',
  },
  sk: {
    tabData: 'Dáta',
    tabSettings: 'Nastavenia',
    tabAbout: 'O aplikácii',
    current: 'Aktuálna',
    change: 'Zmena',
    inRangeTitle: 'Rozmedzie',
    readingAge: 'Vek hodnoty',
    inTargetRange: 'V cieľovom rozmedzí',
    belowTargetRange: 'Pod cieľovým rozmedzím',
    aboveTargetRange: 'Nad cieľovým rozmedzím',
    olderThanMin: (m) => `Staršie ako ${m} min`,
    chartTrendTitle: (h, low, high, unit) => `${h}-hodinový trend · Cieľové rozmedzie ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Aktualizované ${time}`,
    dataFooterSensorDay: (day, total) => `Senzor: deň ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Senzor: deň ${day}/${total} · SN ${sn}` : `Senzor: deň ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Senzor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Senzor: ${rem} · SN ${sn}` : `Senzor: ${rem}`),
    dataFooterSensorExpired: 'Senzor: skončil',
    sensorRemHr1: (n) => `zostáva ${n} hodina`,
    sensorRemHr2_4: (n) => `zostávajú ${n} hodiny`,
    sensorRemHr5Plus: (n) => `zostáva ${n} hodín`,
    sensorRemMin1: (n) => `zostáva ${n} minúta`,
    sensorRemMin2_4: (n) => `zostávajú ${n} minúty`,
    sensorRemMin5Plus: (n) => `zostáva ${n} minút`,
    alarmLowTitle: 'Alarm nízkej glykémie',
    alarmHighTitle: 'Alarm vysokej glykémie',
    snoozeAlarm: 'Odložiť',
    snoozeUntilNormalSub: 'Alarm znova upozorní až po návrate medzi nastavené prahy alarmu a opätovnom prekročení prahu alarmu',
    snoozeForMin: (m) => `Odložiť alarm na ${m} min`,
    btnSnoozeMinutesShort: (m) => `Odložiť na ${m} min`,
    snoozeForMinSub: 'Znova upozorní, ak hodnota zostane za prahom alarmu',
    openApp: 'Otvoriť LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Alarm je odložený do ďalšieho prekročenia prahu alarmu.',
    alarmPersonLabel: (name) => `Osoba: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarm je odložený do ${u} (znova upozorní o cca ${r} min).`,
    alarmBlinkingBanner: 'Alarm je aktívny. Odložte ho na nastavený čas alebo do opätovného prekročenia prahu alarmu.',
    alarmBannerSolidSub: 'Alarm je aktívny (widget svieti). Odložte ho na nastavený čas alebo do opätovného prekročenia prahu alarmu.',
    btnSignIn: 'Prihlásiť sa',
    btnLaunchWizard: 'Spustiť sprievodcu prvým spustením',
    predictiveBannerLow: (val, unit, min) => `▽ Predikcia nízkej glykémie (cca ${val} ${unit} za ${min} min)`,
    predictiveBannerHigh: (val, unit, min) => `△ Predikcia vysokej glykémie (cca ${val} ${unit} za ${min} min)`,
    predictiveBannerSub: 'Odložením sa upozornenie skryje na 30 minút. Pri prekročení prahu alarmu sa zobrazí alarm ako obvykle.',
    chartNowLabel: 'Teraz',
    confirmBtn: 'Potvrdiť',
    secConnectionTitle: 'Pripojené účty a sledované osoby',
    helpConnectionTitle: 'Pripojené účty a sledované osoby',
    helpConnectionLead: 'Viac účtov, osôb a zabezpečenie hesla',
    helpConnectionBody:
      'FreeStyle Libre (LibreLinkUp): Zadajte prihlasovacie údaje účtu sledujúceho (LibreLinkUp). Jeden účet sledujúceho môže zobrazovať aj viac sledovaných osôb naraz.\n\nDexcom (G6, G7, ONE+): Zadajte údaje hlavného účtu Dexcom (používateľské meno, e-mail alebo telefón) so zapnutou funkciou Share a aspoň jedným pozvaným sledujúcim vo Follow.\n\nVšetky heslá sú bezpečne šifrované lokálne priamo vo Windows (DPAPI) a aplikácia ich odosiela iba priamo na oficiálne servery danej služby.',
    helpConnectionOptionsLead: 'Možnosti zobrazenia, poradia a správy účtu',
    helpConnectionB1: 'Zobrazovať widget na hlavnom paneli – zapína alebo vypína zobrazenie glykémie danej sledovanej osoby priamo na hlavnom paneli Windows (aspoň jedna osoba musí zostať zobrazená).',
    helpConnectionB2: 'Zobrazovať meno osoby vo widgete – zobrazí krátke meno či vlastnú prezývku priamo vedľa hodnoty glykémie na lište, čo uľahčuje orientáciu najmä pri viacerých pripojených osobách.',
    helpConnectionB3: 'Poradie osôb (▲ / ▼) – šípky (viditeľné pri viacerých sledovaných osobách) umožňujú meniť poradie osôb v zozname aj zľava doprava na hlavnom paneli.',
    helpConnectionB4: 'Zobrazovať meno v hornom paneli – pridá meno aktuálne zobrazenej osoby do hornej lišty otvoreného okna aplikácie.',
    helpConnectionB5: 'Odhlásiť sa – odstráni uložené prihlasovacie údaje z tohto počítača, ale zachová vaše nastavenie vzhľadu, widgetu a alarmov. Potom vás presmeruje späť na prihlásenie.',
    helpConnectionB6: 'Vymazať dáta aplikácie – kompletne zmaže uložené prihlasovacie údaje, všetky nastavenia aj históriu meraní a zruší automatické spúšťanie s Windows. Samotný súbor LibreBar11.exe zostane na disku (v dialógu môžete otvoriť jeho priečinok na ručné zmazanie).',
    helpConnectionB7: 'Spustiť sprievodcu prvým spustením – tlačidlo (viditeľné, ak nie je pripojený žiadny účet) znova spustí úvodného sprievodcu pre nastavenie jazyka, vzhľadu, pripojenia aj alarmov krok za krokom.',
    dataFooterUpdatedWithAge: (t, a) => `Aktualizované ${t} | Vek hodnoty: ${a}`,
    settingsAccountsTitle: 'Pripojené účty',
    settingsProfilesTitle: 'Sledované osoby',
    settingsAddAccountBtn: '+ Pridať ďalší účet',
    settingsAddAccountShortBtn: '+ Pridať účet',
    settingsRemoveAccountBtn: 'Odobrať účet',
    removeAccountConfirmTitle: 'Odobrať účet?',
    removeAccountConfirmBody: (email, n) => `Naozaj chcete odobrať účet ${email} a všetky naň naviazané sledované osoby (${n})?`,
    lblDisplayName: 'Zobrazované meno',
    nameModeFromServerFmt: (remote) => `Zo servera (${remote})`,
    nameModeCustom: 'Vlastné',
    lblCustomNameDexcom: 'Vlastné pomenovanie sledovanej osoby',
    nameCustomPlaceholder: 'Napr. Nikolka',
    chkShowOnTaskbar: 'Zobrazovať widget na hlavnom paneli',
    chkShowProfileNameInWidget: 'Zobrazovať meno osoby vo widgete',
    errLastVisibleProfile: 'Aspoň jedna sledovaná osoba musí zostať zobrazená na hlavnom paneli.',
    lblProvider: 'Služba',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'V príprave',
    providerHintLibreLinkUp: 'Zadajte prihlasovacie údaje účtu sledujúceho (LibreLinkUp). Jeden účet sledujúceho môže zobrazovať aj viac sledovaných osôb naraz.',
    providerHintDexcom: 'Zadajte prihlasovacie údaje hlavného účtu Dexcom (účtu z hlavnej aplikácie pre senzor – prihlásenie cez účet Dexcom Follow nie je podporované). Aby sa dáta odosielali na server, musíte mať v mobilnej aplikácii Dexcom zapnutú funkciu Share a pozvaného aspoň jedného sledujúceho. Ak si aplikáciu nastavujete pre seba a nikto vás nesleduje, jednoducho v aplikácii Dexcom pozvite do Follow svoj iný e-mail.',
    lblDexcomUsername: 'Používateľské meno, e-mail alebo telefón',
    regionDexcomOus: 'Mimo USA (Európa a ostatné)',
    regionDexcomUs: 'USA',
    dexcomDisclaimerOne: 'Dexcom Share poskytuje dáta v 5-minútovom intervale a bez informácií o veku či sériovom čísle senzora.',
    dexcomDisclaimerPrediction: 'Prediktívne alarmy a krivka predpovede pracujú pri Dexcome s menšou presnosťou ako pri 1-minútovom FreeStyle Libre.',
    trendArrowDexcomOnlyNote: 'Pri účtoch Dexcom sa vždy používa natívna 7-stupňová škála šípok (vrátane ⇈ a ⇊).',
    trendArrowMixedNote: 'Pri účtoch LibreLinkUp platí zvolený režim; účty Dexcom vždy používajú natívne 7-stupňové šípky (vrátane ⇈ a ⇊).',
    helpTrendDexcomTitle: 'Trendové šípky Dexcom',
    helpTrendDexcomLead: 'Natívne šípky Dexcom (7 stupňov)',
    helpTrendDexcomBody: 'Dexcom Share dodáva vlastné oficiálne 7-stupňové hodnotenie trendu priamo zo senzora (vrátane dvojitých šípok ⇈ a ⇊). Toto nastavenie preto nemožno pri účtoch Dexcom prepnúť.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Žiadne dáta z Dexcom Share',
    shareHelpTitle: 'Prečo nie sú k dispozícii dáta z Dexcom Share?',
    shareHelpBody: '1. V mobilnej aplikácii Dexcom overte, že je zapnutá funkcia Share.\n2. Uistite sa, že máte pozvaného a aktívneho aspoň jedného sledujúceho v aplikácii Dexcom Follow.\n3. Skontrolujte pripojenie telefónu na internet a či sa senzor práve nezahrieva.',
    shareHelpCloseBtn: 'Zavrieť',
    addAccountModalTitle: 'Pridať ďalší účet',
    wizDiscoveredProfilesFmt: (n) => `Nájdených sledovaných osôb: ${n}`,
    disclaimerSharedAlarmsMulti: 'Aktuálne sa prahy alarmov a cieľové rozmedzie nastavujú spoločne pre všetky sledované osoby. Ak vám to nevyhovuje a uvítali by ste individuálne nastavenie pre každého zvlášť, dajte nám prosím vedieť.',
    disclaimerProviderOnlyLlu: 'Predvolené hodnoty cieľového rozmedzia aj prahov alarmov boli automaticky prevzaté z vášho účtu LibreLinkUp (z hlavnej aplikácie FreeStyle LibreLink) – môžete si ich tu ľubovoľne upraviť. Automatické prevzatie funguje iba pri účtoch LibreLinkUp, pri prepojení cez Dexcom sa tieto hodnoty neprenášajú.',
    disclaimerProviderOnlyDexcom: 'Prepojenie cez Dexcom neprenáša cieľové rozmedzie ani prahy alarmov z hlavnej aplikácie – nastavte si ich tu prosím podľa svojich potrieb. (Automatické prevzatie týchto hodnôt funguje iba pri účtoch LibreLinkUp.)',
    disclaimerProviderMixed: 'Predvolené hodnoty boli prevzaté z pripojeného účtu LibreLinkUp (pri účtoch Dexcom sa cieľové rozmedzie ani prahy alarmov neprenášajú) a platia spoločne pre všetky sledované osoby – môžete si ich tu ľubovoľne upraviť.',
    settingsSharedThresholdsNote: 'Prahy alarmov a cieľové rozmedzie sú v tejto verzii spoločné pre všetky sledované osoby.',
    connected: 'Pripojené',
    disconnected: 'Nepripojené',
    email: 'E-mail LibreLinkUp',
    password: 'Heslo',
    region: 'Región',
    regionAuto: 'Automaticky (odporúčané)',
    secWidgetProps: 'Vlastnosti widgetu',
    widgetSize: 'Veľkosť widgetu',
    sizeStandard: 'Štandardná',
    sizeCompact: 'Kompaktná',
    borderWidthLabel: 'Okraje widgetu',
    borderThin: 'Úzke',
    borderStandard: 'Štandardné',
    placement: 'Zobrazenie widgetu',
    placeBoth: 'Na lište + ikona pri hodinách',
    placeLeft: 'Iba na lište',
    placeTray: 'Iba ikona pri hodinách',
    monitorTargetLabel: 'Obrazovka',
    monitorDisplayFmt: (n) => `Obrazovka ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Obrazovka ${n} (odpojená)`,
    monitorModelWithNumberFmt: (model, n) => `Obrazovka ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (odpojená)`,
    monitorInternalDefaultName: 'Displej notebooku',
    taskbarAlignmentLabel: 'Zarovnanie widgetu na lište',
    alignLeft: 'Vľavo',
    alignRight: 'Vpravo',
    leftOffsetPx: 'Odsadenie zľava (px)',
    rightOffsetPx: 'Odsadenie sprava (px)',
    showUnitLabel: (u) => `Zobrazovať jednotku (${u})`,
    showDeltaLabel: 'Zobrazovať deltu (zmenu glykémie)',
    showAgeLabel: (s) => `Zobrazovať vek hodnoty (${s})`,
    ageFormatLabel: 'Formát veku hodnoty',
    ageMin: (s) => `Po minútach (${s})`,
    ageSec: (s) => `Po sekundách (${s})`,
    enableStaleGrayout: 'Zošednúť text pri starej hodnote',
    staleMinutesLabel: 'Zošednutie starých dát po (min)',
    secTargetsChart: 'Cieľové rozmedzie, graf a priebeh glykémie',
    units: 'Jednotky',
    pollInterval: 'Interval obnovy (min)',
    targetFrom: (u) => `Cieľ od (${u})`,
    targetTo: (u) => `Cieľ do (${u})`,
    chartLength: 'Dĺžka grafu (1–24 h)',
    secAlarms: 'Alarmy',
    secPredictiveAlarms: 'Prediktívne alarmy',
    alarmLowLabel: (u) => `Alarm nízkej (${u})`,
    alarmHighLabel: (u) => `Alarm vysokej (${u})`,
    snoozeMinutesLabel: 'Odloženie (min)',
    blinkOnAlarmLabel: 'Používať alarmy',
    radAlarmModeBlink: 'Blikať pri prekročení prahu alarmu',
    radAlarmModeSolid: 'Rozsvietiť widget pri prekročení prahu alarmu',
    predictiveAlarmsLabel: 'Používať prediktívne alarmy',
    predictiveThresholdSourceLabel: 'Spúšťať prediktívny alarm podľa',
    predSourceAlarms: 'Prahov alarmov',
    predSourceTarget: 'Cieľového rozmedzia',
    predictiveLeadLabel: 'Upozorniť s predstihom',
    predictiveLeadOptionFmt: (m) => `${m} min`,
    showOverFullscreenOnAlarmLabel: 'Zobraziť blikajúci widget s alarmom pri spustenej aplikácii cez celú obrazovku',
    showOverFullscreenOnAlarmSolidLabel: 'Zobraziť rozsvietený widget s alarmom pri spustenej aplikácii cez celú obrazovku',
    keepBorderOnTimedSnoozeLabel: 'Nechať widget orámovaný v prípade časového odloženia alarmu',
    secGeneral: 'Všeobecné, motív a jazyk',
    languageLabel: 'Jazyk aplikácie',
    themeLabel: 'Motív aplikácie',
    themeAuto: 'Automaticky (Windows)',
    themeDark: 'Tmavý',
    themeLight: 'Svetlý',
    themeOled: 'OLED',
    fontSizeLabel: 'Veľkosť písma',
    fontSizeMinimalist: 'Minimalistická',
    fontSizeLarger: 'Väčšia',
    fontSizeLargest: 'Najväčšia',
    lblSensorDuration: 'Životnosť senzora',
    sensorDuration15: '15 dní (Libre 2+, Libre 3+)',
    sensorDuration14: '14 dní (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 dní (Dexcom)',
    showNameInHeader: 'Zobrazovať meno v hornom paneli',
    startWithWindows: 'Spúšťať automaticky po štarte Windows 11',
    saveBtn: 'Uložiť',
    savedBtnLabel: '✓ Uložené',
    saveConnectBtn: 'Uložiť a pripojiť',
    logoutBtn: 'Odhlásiť sa',
    clearDataBtn: 'Vymazať dáta aplikácie',
    loggedOutNotice: 'Účet bol odhlásený.',
    exitBtn: 'Ukončiť aplikáciu',
    savedNotice: '✓ Nastavenia uložené',
    logoutConfirmTitle: 'Odhlásiť sa z účtu',
    logoutConfirmBody1: 'Naozaj sa chcete odhlásiť zo svojho účtu LibreLinkUp?',
    logoutConfirmBody2: 'Uložené prihlasovacie údaje budú odstránené, ale vaše nastavenia vzhľadu a alarmov zostanú zachované.',
    logoutConfirmYes: 'Odhlásiť sa',
    logoutConfirmCancel: 'Zrušiť',
    clearDataConfirmTitle: 'Vymazať dáta aplikácie',
    clearDataConfirmBody1: 'Naozaj chcete vymazať všetky uložené dáta aplikácie LibreBar11?',
    clearDataConfirmBody2: 'Táto akcia odstráni vaše prihlasovacie údaje, nastavenia, históriu meraní a zruší automatické spúšťanie s Windows. Samotný spustiteľný súbor programu (LibreBar11.exe) sa neodstráni automaticky – ak už aplikáciu nechcete používať, vymažte ho ručne.',
    clearDataConfirmYes: 'Vymazať dáta a ukončiť',
    clearDataOpenFolderBtn: 'Otvoriť priečinok so súborom',
    clearDataConfirmCancel: 'Zrušiť',
    clearDataOpenFolderSimHint: 'V reálnej aplikácii pre Windows 11 tu Prieskumník otvorí priečinok so súborom LibreBar11.exe.',
    aboutDesc: 'Aktuálna hodnota glykémie zo senzorov Freestyle Libre, trendové šípky a inteligentné upozornenia priamo na hlavnej lište Windows 11.',
    aboutLinksTitle: 'Odkazy a podpora ďalšieho vývoja',
    aboutLinksIntro: 'Aplikácia je dostupná zadarmo a jej vývoj je otvorený na GitHube. Ak vám uľahčuje každodenné sledovanie glykémie a ste s ňou spokojní, môžete podporiť jej ďalší vývoj dobrovoľným príspevkom. Každá podpora poteší a pomôže aplikáciu ďalej vylepšovať.',
    aboutLinksSupportNote1: 'Na podporu môžete využiť QR kód na platbu v českých korunách (CZK) alebo IBAN na SEPA platbu v eurách (EUR). Platby v ďalších menách, napríklad v USD, zatiaľ priamo neponúkam, najmä s ohľadom na súvisiace poplatky a administratívu.',
    aboutLinksSupportNote2: 'Ak by ste ma chceli podporiť inak ako finančne, napíšte mi na e-mail a skúsime nájsť vhodný spôsob.',
    aboutLinksThanks: 'Ďakujem ♥',
    supportRevealBtn: 'Chcem projekt podporiť',
    supportCzkBtn: 'Podpora v CZK',
    supportEurBtn: 'Podpora v EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Číslo účtu: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Revolut URL: ',
    supportCopyBtn: 'Kopírovať',
    supportCopied: '✓ Skopírované',
    supportEurNoQrNote: 'Z technických dôvodov je možné využiť QR platbu iba v CZK. Pre podporu v EUR prosím použite bankový SEPA prevod na uvedený IBAN.',
    supportRevolutPreferNote: 'Ak je to možné, budem rád za využitie primárne QR kódu pre CZK, prípadne SEPA platby v EUR.',
    supportOperatorInfo: 'Prevádzkovateľ a príjemca dobrovoľnej podpory: Jiří Frydrych, IČO: 17622352, sídlo: Dolní 2301, 760 01 Zlín, Česká republika, fyzická osoba zapísaná v živnostenskom registri. Nie som platca DPH.',
    aboutContactTitle: 'Kontakt a spätná väzba',
    aboutContactBody1Pre: 'Máte nápad, čo by aplikáciu ešte vylepšilo? Narazili ste na niečo, čo nefunguje podľa očakávania, alebo vám naopak aplikácia robí radosť? Napíšte mi na ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Každý podnet, návrh aj milá správa ma poteší a pomôže mi aplikáciu ďalej rozvíjať.',
    aboutContactBody2: 'Ak narazíte na chybu, skúste ju prosím čo najpodrobnejšie opísať, ideálne vrátane toho, čo ste práve robili a čo sa stalo. Vďaka tomu budem mať väčšiu šancu problém nájsť a opraviť v niektorej z ďalších verzií.',
    aboutContactBody3: 'Teším sa na vaše správy!',
    aboutContactCopyBtn: 'Kopírovať e-mail',
    aboutContactMailBtn: 'Otvoriť e-mailového klienta',
    aboutWebBtn: 'GitHub projektu',
    aboutSupportBtn: 'Vydania a súbory (.exe)',
    aboutCommunityTitle: 'Komunita používateľov LibreBar11',
    aboutCommunityBody: 'Pripojte sa k našej facebookovej skupine, kde nájdete aktuálne informácie o nových verziách aplikácie, dôležité prevádzkové oznámenia a ďalšie novinky. Skupina slúži aj na zdieľanie skúseností, vzájomnú pomoc a rady pri používaní LibreBar11.',
    aboutCommunityBtn: 'Pripojiť sa ku skupine na Facebooku',
    aboutHelpTitle: 'Nápoveda a tipy',
    helpDeltaLead: 'Delta (zmena glykémie): ',
    helpDeltaBody: 'Zobrazuje rozdiel aktuálnej hodnoty oproti predchádzajúcemu meraniu zo senzora (napr. +0,4 alebo −0,3 mmol/l). Pomôže rýchlo odhadnúť, ako rýchlo hladina stúpa alebo klesá.',
    helpStaleLead: 'Zošednutie starých dát: ',
    helpStaleBody: 'Ak zo senzora dlhší čas nepríde nové meranie (napr. pri strate signálu telefónu), hodnota na lište aj v prehľade zreteľne zošedne, aby ste sa nespoliehali na zastaraný údaj. Predvolený limit je 10 min pre LibreLinkUp a 11 min pre Dexcom Share; kedykoľvek ho možno upraviť v Nastaveniach.',
    helpBetaLead: 'Testovacie (beta) verzie: ',
    helpBetaBody: 'Zaškrtnutím v sekcii Všeobecné sa zapojíte do testovania pripravovaných funkcií pred finálnym vydaním. Beta verzie môžu obsahovať nedokončené prvky alebo drobné chyby, vždy je však aj táto verzia vyvíjaná s cieľom maximálnej možnej funkčnosti. Vopred ďakujem za prípadné hlásenie týchto nedostatkov a spätnú väzbu na GitHube alebo e-mailom.',
    helpUpdatesLead: 'Kontrola aktualizácií: ',
    helpUpdatesBody: 'Aplikácia raz denne o 14:00 lokálneho času overí nové vydania na GitHube. O nič sa tak nemusíte starať a nová verzia vám neunikne. Kedykoľvek je však možné overiť aktualizáciu ručne v záložke "O aplikácii".',
    helpFeaturesTitle: 'Šikovné funkcie LibreBar11',
    helpFeaturesBody:
      '• Stály prehľad priamo na hlavnom paneli Windows 11 – aktuálnu glykémiu, smer trendu aj farebný stav máte neustále na očiach bez nutnosti otvárať prehliadač alebo telefón.\n• Predikcia vývoja glykémie – výpočet budúcej krivky z aktuálneho trendu a včasné upozornenie ešte pred prekročením nastavenej hranice.\n• Vizuálne alarmy aj cez celú obrazovku – možnosť zobraziť blikajúce upozornenie aj pri sledovaní videa alebo hraní her vo fullscreenu.\n• Šikovné odloženie alarmov – stíšenie alarmu buď na zvolený počet minút, alebo automaticky až do návratu glykémie späť medzi prahy.\n• Ochrana proti zastaraným dátam – automatické zošednutie hodnoty pri výpadku prenosu zo servera, aby ste sa nikdy nespoliehali na starý údaj.\n• Maximálne súkromie bez sledovania – prihlasovacie údaje sú šifrované priamo vo Windows a aplikácia neodosiela žiadnu analytiku ani telemetriu.',
    helpGeneralUpdatesTitle: 'Všeobecné, motív a jazyk',
    helpGenAppearanceLead: 'Vzhľad a motívy',
    helpGenThemeAutoDarkLight: 'Automaticky / Tmavý / Svetlý: Voľba Automaticky prepína medzi svetlým a tmavým vzhľadom podľa nastavení Windows (nikdy sama nezapína OLED). Tmavý a Svetlý nastavia zvolený vzhľad napevno.',
    helpGenThemeOled: 'OLED: Ručne voliteľné čisto čierne pozadie (#000000) bez tieňov a polopriehľadných plôch, s jemnejším kontrastom textov aj tlmenejšími farbami stavov pre OLED displeje. Widget na paneli úloh je v bežnom stave bez viditeľnej výplne a rámčeka (kliknutie zostáva aktívne).',
    helpGenFontSize: 'Veľkosť písma: Upravuje veľkosť písma (Minimalistická, Väčšia, Najväčšia) iba vnútri otvoreného okna aplikácie. Widget na lište ani ikona pri hodinách sa nemenia.',
    helpGenSeasonal: 'Sezónne motívy aplikácie: Počas vybraných dní v roku pridáva jemné sviatočné detaily do grafu a bannerov (napr. Vianoce alebo Silvester). Widget na lište ani ikona pri hodinách sa nemenia.',
    helpGenAppLead: 'Jazyk, senzor a správanie',
    helpGenLanguage: 'Jazyk aplikácie: Vyberte jeden zo 7 jazykov (Čeština, Slovenčina, Poľština, Angličtina, Nemčina, Španielčina, Ukrajinčina) alebo automatickú detekciu podľa jazyka systému Windows (s angličtinou ako zálohou).',
    helpGenSensorDuration: 'Životnosť senzora: Určuje dĺžku životnosti senzora (15 dní pre Libre 2+/3+, 14 dní pre Libre 2/3) pre presný odpočet zostávajúceho času v pätičke karty Dáta. Pre senzory Dexcom (10 dní) služba Dexcom Share údaje o veku senzora neposkytuje, preto sa odpočet pri týchto účtoch nezobrazuje.',
    helpGenAutoStart: 'Spúšťať automaticky po štarte Windows 11: Automaticky spustí LibreBar11 po prihlásení do systému, aby ste mali glykémiu hneď na očiach.',
    helpGenCloseOnlyX: 'Zatvárať hlavné okno iba krížikom: Ak je zapnuté, okno sa nezatvorí samo pri kliknutí mimo neho, ale zostane otvorené, kým nekliknete na ×. Otvorené okno s aplikáciou tak zostane vždy viditeľné na ploche, ale nikdy neprekrýva bežiace aplikácie ani okná.',
    helpGenOledShift: 'Ochrana OLED displeja (posun widgetu): Funguje nezávisle od zvoleného motívu. Každé 4 minúty nepatrne posunie widget na paneli úloh v mriežke 3×3 (-2 / 0 / +2 px), aby sa znížilo riziko vypálenia OLED obrazovky. Po vypnutí sa vráti do predvolenej polohy.',
    helpGenUpdatesLead: 'Aktualizácie a novinky',
    helpGenWhatsNew: 'Prehľad noviniek po aktualizácii: Po nainštalovaní novej verzie zobrazí stručné zhrnutie vykonaných zmien priamo na karte Dáta.',
    includeBetaUpdatesLabel: 'Zahrnúť testovacie (beta) verzie pri kontrole aktualizácií',
    showWhatsNewLabel: 'Zobraziť prehľad noviniek po aktualizácii aplikácie',
    closeWindowOnlyWithXLabel: 'Zatvárať hlavné okno aplikácie iba krížikom',
    closeWindowOnlyWithXTip: 'Ak je zapnuté, hlavné okno sa pri kliknutí mimo neho nezatvorí, ale zostane na pozadí, kým nekliknete na krížik.',
    enableSeasonalThemesLabel: 'Sezónne motívy aplikácie',
    enableSeasonalThemesTip: 'Zobrazuje napr. jemné sviatočné dekorácie v grafe a výstražných banneroch počas vybraných dní v roku.',
    oledPixelShiftLabel: 'Ochrana OLED displeja (posun widgetu)',
    oledPixelShiftTip: 'Každé 4 minúty posunie widgety spoločne až o 12 px vodorovne do voľného miesta a o 2–6 px zvisle podľa voľného priestoru na každom monitore (s rezervou 2 px od okraja panela), aby sa znížilo riziko vypálenia OLED obrazovky. Funguje pri všetkých motívoch.',
    discardChangesBtn: 'Zahodiť zmeny',
    exitConfirmTitle: 'Ukončiť LibreBar11?',
    exitConfirmBody: 'Aplikácia prestane zobrazovať glykémiu na hlavnom paneli aj v oznamovacej oblasti. Naozaj ju chcete ukončiť?',
    exitConfirmYes: 'Ukončiť aplikáciu',
    exitConfirmNo: 'Zostať',
    wizTaskbarAlignNote: 'Tip k rozloženiu Windows 11: Pri zarovnaní Vľavo (predvolené) sa widget pripne vľavo od vycentrovaných ikon a jeho polohu upravíte cez Odsadenie zľava (px) — napr. vedľa natívnych Widgetov Windows. Pri zarovnaní Vpravo sa widget dynamicky ukotví tesne naľavo od oznamovacej oblasti (šírka podľa aktuálnych ikon) s odstupom cez Odsadenie sprava (px). Widgety Windows môžete prípadne vypnúť v Nastavenie → Prispôsobenie → Panel úloh → Položky panela úloh → Widgety.',
    wizOpenTaskbarSettingsBtn: 'Otvoriť nastavenie panela úloh Windows',
    whatsNewBadge: (ver) => `Novinky vo verzii ${ver}`,
    whatsNewTitle: 'Prehľad zmien po aktualizácii',
    whatsNewVersionHeader: (ver) => `Verzia ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Ukrajinčina ako 7. jazyk aplikácie: pribudla kompletná ukrajinská lokalizácia (Українська) vrátane ostrej vlajky, automatickej detekcie podľa jazyka Windows, správneho skloňovania a nápovedí. V Sprievodcovi ju nájdete v sekcii Ďalšie jazyky, v Nastaveniach priamo medzi ostatnými jazykmi.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Jemné sezónne motívy v hlavnej obrazovke aplikácie: počas Vianoc (21. 12. – 30. 12.) prináša graf, prehľad noviniek aj aktualizačný panel nenápadné sneženie, ihličnaté dekorácie a sviatočné detaily vo výstražných banneroch; na Silvestra a Nový rok (31. 12. – 1. 1.) potom jemné stúpajúce bublinky, zlaté akcenty a číslo nového roka. Widget na paneli úloh ani ikona pri hodinách sa nemenia.',
          'Predvolene zapnuté s možnosťou kedykoľvek vypnúť: sezónne motívy sú predvolene zapnuté a možno ich kedykoľvek vypnúť v Nastaveniach (sekcia Všeobecné, motív a jazyk).',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Stabilnejší widget na paneli úloh bez preblikávania: bežné prepínanie medzi oknami a aplikáciami už nevyvoláva zbytočné preskupovanie widgetu, ktorý zostáva spoľahlivo viditeľný nad panelom.',
          'Spoľahlivejšie alarmy a mená pri viacerých účtoch: odloženie alarmu aj predpovede, zošednutie starých dát a predvolené zobrazenie mena vo widgete teraz správne fungujú pre všetky pripojené osoby súčasne.',
          'Zrozumiteľnejšie chyby, bezpečnejšie prihlasovanie a jednotná desatinná bodka: pri nedostupnosti servera sa zobrazí čitateľný kód chyby, počas prihlasovania nemožno omylom prepnúť službu ani sa vrátiť späť, zjednotené je minimum zošednutia pre Dexcom (11 min) a desatinná bodka sa používa aj v pomocníkovi trendových šípok.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Ochrana účtu pred zablokovaním a prekrývaním dopytov: prihlasovacie, overovacie a obnovovacie akcie bránia nechcenému dvojkliku a opakovaným dopytom na pozadí; pri chybe prihlásenia, vyžadovanom overení alebo dočasnom uzamknutí účtu aplikácia počká na zásah používateľa a rešpektuje limity služieb LibreLinkUp (min. 1 min) a Dexcom Share (5 min + 15 s).',
          'Spoľahlivejšie odloženie modrého prediktívneho varovania: tlačidlo Odložiť v modrom banneri teraz správne stlmí prediktívne upozornenie pre aktívnu osobu na 30 minút.',
          'Jednotný formát čísel a predvolený čas zošednutia: zmena hodnoty (delta) vo widgete teraz používa desatinnú bodku naprieč všetkými jazykmi a predvolený čas zošednutia dát je zjednotený na 10 minút (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Presnejší graf a predikcia po aktualizácii: krivka predpovede teraz vždy plynule nadväzuje priamo na posledný skutočný bod grafu, hneď po prvom stiahnutí dát využíva aj staršie súvislé body z histórie servera a ak chýba dostatok čerstvých dát, vôbec sa nezobrazuje.',
          'Spoľahlivé zobrazenie mena zo servera LibreLinkUp: meno sledovanej osoby sa teraz správne načíta zo servera a v hlavičke karty osoby v Nastaveniach aj Sprievodcovi vždy zostáva pôvodné meno zo servera, aj keď používate vlastný názov pre widget a hlavičku okna.',
          'Plynulé písanie vlastného názvu osoby: pri zadávaní vlastného mena už pole nestráca kurzor po prvom znaku a umožňuje prirodzene písať medzery medzi slovami.',
          'Čistejší priebeh aktualizácie: počas sťahovania a inštalácie novej verzie sa skryje tip o neskoršej aktualizácii a nahradí ho ukazovateľ priebehu.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Presnejšie správanie formulárov a prihlásenia: zástupný text v poliach ihneď mizne po kliknutí a v prihlasovacích formulároch je možné potvrdzovať klávesom Enter. Chybové hlášky pri prázdnom formulári po novom rozlišujú LibreLinkUp a Dexcom Share a okamžite zmiznú po prepnutí služby.',
          'Prehľadnejší Sprievodca pre viac účtov aj Dexcom: tlačidlo + Pridať ďalší účet je teraz pod blokom prihláseného účtu, pridávaný účet sa otvára pod vodorovnou čiarou bez zmazania predchádzajúceho, v ďalšom kroku sa zobrazia hodnoty všetkých účtov a vlastné meno Dexcom účtu sa uloží ihneď. K intervalu obnovy pribudol jasný prehľad pre LibreLinkUp (1 min) a Dexcom Share (5 min) a predvolený prah zošednutia bol nastavený na 10 min (LibreLinkUp) a 11 min (Dexcom Share).',
          'Prehľadnejšia karta Dáta a graf: po odobratí ostatných účtov okamžite zmizne štítok #2, prepínač 2–4 osôb sa ukladá prehľadnejšie, popis Čas v rozmedzí (12 h) zostáva na jednom riadku a budúce popisy +30 m a +1 h na osi X sú jemne zašednuté.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Stabilná šírka všetkých tlačidiel pri zmene textu: tlačidlá ako Skontrolovať aktualizácie, Kopírovať, Uložiť, Prihlásiť sa alebo odloženie alarmu si teraz držia pevnú šírku podľa najdlhšieho stavu v aktuálnom jazyku, takže pri kliknutí neposkakujú ani sa neorezávajú.',
          'Rýchlejšie obnovenie dát po štarte a aktualizácii: aplikácia bezpečne ukladá platnú reláciu LibreLinkUp cez Windows DPAPI a pri prechodnom výpadku hneď po spustení vykoná rýchle opakovanie (po 5 a 10 s), namiesto čakania na celý interval aktualizácie.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Presnejšie správanie okien, widgetov a ikony pri hodinách: hlavné okno sa na paneli vľavo vždy otvára celkom vľavo, medzi widgetmi možno prepínať jediným kliknutím a widgety zostávajú stabilne nad lištou aj po otvorení ponuky Štart alebo skrytých ikon. Pri viacerých účtoch zobrazuje oznamovacia oblasť farebný kruh s prioritným radením, viacriadkovým prehľadom a rýchlym prepínaním osôb.',
          'Prehľadnejšia správa účtov a sledovaných osôb: osoby sú zoskupené pod svojím účtom s možnosťou zmeny poradia (▲/▼) a samostatnou voľbou zobrazenia mena vo widgete pre každú osobu. Všetky nastavenia sa teraz ukladajú až tlačidlom Uložiť a rozpracované údaje sa prenesú do Sprievodcu.',
          'Prehľadnejší graf a konzervatívnejšia predikcia: čiara grafu sa pri výpadku senzora nad 20 minút preruší, predikčná krivka je pokojnejšia a pätička grafu zjednocuje formát Aktualizované HH:mm | Vek hodnoty: pred X min.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Prehľadnejšia zvislá os Y v grafe: mriežka sa vracia k dobre čitateľným párnym krokom po 2,0 mmol/l (40 mg/dl) namiesto nepraktického krokovania po 1,5 mmol/l.',
          'Tesnejšie okraje bez pevného stropu: horná aj dolná hranica plátna grafu sa počítajú priamo zo skutočných dát s malým odstupom a bez zbytočného prázdneho priestoru; pri skutočnej hypoglykémii sa spodok ukotví na 2,0 mmol/l (40 mg/dl).',
          'Čistejšie okraje mriežky: popisky príliš blízko horného či dolného okraja sa skryjú, aby neboli orezané, a hranice plátna dopĺňajú jemné vodorovné linky.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Plná podpora Dexcom (G6, G7, ONE+): v Sprievodcovi aj pri pridávaní účtu v Nastaveniach môžete novo pripojiť účet Dexcom cez rozhranie Dexcom Share (server Mimo USA alebo USA), s možnosťou zadať vlastný názov osoby.',
          'Prispôsobenie pre 5-minútové dáta Dexcom: aplikácia využíva adaptívne dopytovanie na nové meranie, natívne 7-stupňové šípky vrátane ⇈ / ⇊, automaticky skrýva riadok veku senzora a stráži minimálny čas zošednutia 10 min.',
          'Pomocník pri chýbajúcich dátach zo Share: ak Dexcom Share dočasne neposkytuje žiadne meranie, pätička grafu zobrazí jasné upozornenie s tlačidlom ? a postupom nápravy.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Opätovné prihlásenie bez reštartu: po odhlásení sa v Nastaveniach zobrazí priamy prihlasovací formulár aj tlačidlo na ručné spustenie sprievodcu prvým spustením. Karta Dáta sa po odhlásení čisto vyprázdni a widget zostane neaktívny s dvoma pomlčkami (--); po prihlásení sa všetko hneď obnoví bez reštartu aplikácie.',
          'Bezpečné kopírovanie prihlasovacích údajov: ak je kurzor v poli e-mail alebo heslo, hlavné okno sa pri prepnutí do správcu hesiel ani pri Alt+Tab samo nezavrie.',
          'Zrozumiteľnejšie texty a rozloženie tlačidiel pri alarmoch: popisky odloženia alarmu presnejšie popisujú opätovné upozornenie až po návrate medzi nastavené prahy a pri banneri nízkeho aj vysokého alarmu sú tlačidlá odloženia na samostatnom riadku pod textom.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Plná podpora viacerých sledovaných osôb a účtov: môžete pripojiť jeden účet LibreLinkUp s viacerými naviazanými osobami aj viac samostatných účtov vedľa seba. Každá sledovaná osoba má oddelené dáta, históriu grafu, alarmy aj vlastný samostatný widget na hlavnom paneli s 2px medzerou.',
          'Rýchle prepínanie osôb na karte Dáta: pri 2 a viacerých osobách sa vek hodnoty presúva do spodnej lišty a v hornej karte pribudol kompaktný prepínač osôb s farebným stavovým bodom. Kliknutie na widget otvorí priamo kartu danej osoby.',
          'Správa účtov, vlastných mien a príprava na Dexcom: v Nastaveniach aj Sprievodcovi môžete pridávať či odoberať účty, nastaviť meno zo servera alebo vlastnú prezývku (napr. Nikolka) a zvoliť viditeľnosť na paneli. Formulár je pripravený na budúcu podporu Dexcomu.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Prirodzenejšia 60-minútová predikcia glykémie: krivka predpovede aj prediktívne alarmy teraz vychádzajú z váženého trendu za posledných cca 12–15 minút s plynulým útlmom rýchlosti v čase, takže zachovávajú včasnú reakciu v prvých 15–20 minútach a na hodinovom horizonte realisticky spomaľujú bez prehnaných výkyvov.',
          'Zhoda predpovede v grafe a banneri: upozornenie na blížiacu sa nízku alebo vysokú glykémiu vyhodnocuje presne tú istú utlmenú krivku, aká sa vykresľuje v grafe, a vysvetlivka v pomocníkovi k prediktívnym alarmom bola spresnená.',
          'Presnejšia štatistika času v rozmedzí (TIR): výpočet je teraz vážený skutočným časom s lineárnym odhadom prechodov cez hranice, nezapočítava výpadky senzora dlhšie ako 20 minút a pri nedostatku dát zobrazuje neutrálne „--“.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Prehľadnejšie usporiadanie Nastavení: Alarmy a Prediktívne alarmy majú teraz vlastné oddelené sekcie s pomocníkom, Priebeh glykémie sa zlúčil do sekcie Cieľové rozmedzie, graf a priebeh glykémie a pribudol pomocník k pripojeniu LibreLinkUp.',
          'Nový režim alarmu „Rozsvietiť widget“ a živá ukážka v Sprievodcovi: namiesto blikania môže widget pri alarme trvalo svietiť farbou výstrahy a v Sprievodcovi si oba režimy hneď vyskúšate naživo na lište.',
          'Jednotné farebné zvýraznenie alarmu a kompaktný banner: pri prekročení prahu alarmu zostáva vo farbe alarmu aj hodnota na karte Dáta a bodka so šípkou vo widgete (vrátane stavu po odložení) a horný banner alarmu je teraz úspornejší.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Čitateľnejšie popisky času predikcie v grafe: popisky v pravej budúcej zóne grafu (+30 m a +1 h) sa teraz navzájom neprekrývajú ani nepribližujú k deliacej čiare aktuálneho času.',
          'Plynulejší priebeh aktualizácie bez čakania na 100 %: po stiahnutí aktualizácie sa stav ihneď prepne na „Pripravujem spustenie novej verzie“ bez zasekávania.',
          'Prehľadnejšia správa účtu a vymazanie dát v Nastaveniach: sekcia pripojenia po novom ponúka samostatné potvrdzovacie dialógy na odhlásenie so zachovaním nastavení vzhľadu a alarmov aj na kompletné vymazanie dát aplikácie s priamym otvorením priečinka programu.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Lepšia práca s upozornením na aktualizáciu: v banneri nad grafom teraz môžete aktualizáciu ihneď nainštalovať, odložiť pre aktuálne otvorenie tlačidlom Neskôr alebo danú verziu natrvalo preskočiť s pripomenutím inštalácie na karte O aplikácii.',
          'Pokojnejšie hlášky a čistejšia os Y grafu: výpadok pripojenia zobrazuje pokojnejší text „Nadväzovanie pripojenia k serveru LibreLinkUp“, zo stavových správ zmizli tri bodky a graf drží prehľadnú mierku od 3,0 mmol/l s tesným horným okrajom.',
          'Sprehľadnená nápoveda, Sprievodca a názvy displejov: karta O aplikácii po novom zhŕňa 6 kľúčových šikovných funkcií, nápoveda k beta verziám a aktualizáciám je v Nastaveniach, interná obrazovka sa hlási ako Displej notebooku a Sprievodca končí samostatnou záverečnou stránkou.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Presnejšia predikcia bez planých poplachov: výpočet trendu po novom vychádza z vyhladeného vývoja za posledných 15–20 minút (podľa vzoru xDripu), krivka predikcie sa kreslí stabilne na 60 minút dopredu do vyhradenej pravej zóny grafu („Teraz“) a prediktívne alarmy je možné v prípade potreby úplne vypnúť vrátane skrytia krivky.',
          'Flexibilnejšie predbežné upozornenia: vyberte si, či sa majú prediktívne alarmy spúšťať podľa nastavených prahov alarmov, alebo podľa cieľového rozmedzia, zvoľte predstih 10–30 minút a kliknutím na modrý widget prejdete rovno na graf; odloženie upozornenia na karte Dáta ho skryje na 30 minút.',
          'Nový krok Sprievodcu prvým spustením: po nastavení štandardných alarmov po novom nasleduje samostatný krok venovaný prediktívnym alarmom.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Plynulé posúvanie na touchpade: prechádzanie nastavení, pomocníka aj karty O aplikácii je teraz plynulé bez rýchleho preskakovania na presnom touchpade Windows.',
          'Zjednotené odloženie „Odložiť“ a prednosť štandardných alarmov: voľba odloženia bola skrátená na „Odložiť“ s jasnejším vysvetlením v pomocníkovi a štandardný alarm má pri prekročení prahu vždy prednosť pred prediktívnym upozornením.',
          'Prehľadnejšie prvé spustenie: pred právnym upozornením s odpočtom sa najprv ukáže stručná informácia, ako aplikácia na hlavnom paneli funguje a ako ju ovládať.',
          'Vylepšená predikcia a presnejšia delta: prediktívny banner zobrazuje smer (△ / ▽) úsporne na jednom riadku, prerušovaná krivka predikcie má výraznejšiu farbu bez koncovej bodky a delta lepšie zodpovedá 5-minútovej zmene.',
          'Spoľahlivejší priebeh aktualizácie: sťahovanie po novom ukazuje tenký indikátor priebehu aj krok overenia bez zasekávania na 100 % pred reštartom.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Presné čiary alarmov v grafe: horná oranžová a dolná červená prerušovaná čiara v grafe na karte Dáta teraz zodpovedajú skutočne nastaveným prahom alarmov namiesto hraníc zeleného cieľového rozmedzia.',
          'Spoľahlivé rozpoznávanie konkrétnych monitorov: výber obrazovky teraz rozozná pripojené displeje podľa modelu a hardvérovej identity namiesto poradového čísla, takže widget spoľahlivo zostane na vašom externom monitore aj v režime Iba druhá obrazovka a pri jeho odpojení nepreskočí na iný pripojený displej (napríklad televízor).',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Plynulejší prechod po aktualizácii a indikácia spúšťania: po inštalácii novej verzie zostáva okno so správou „Spúšťam aktualizovanú aplikáciu.“ zobrazené až do otvorenia novej verzie a pri bežnom spustení sa čo najskôr zobrazí krátky štítok „Spúšťam aplikáciu“.',
          'Spoľahlivé zatvorenie okna noviniek kliknutím mimo: okno s prehľadom noviniek (a všeobecne hlavné okno pri vypnutej voľbe zatvárania iba krížikom) sa teraz vždy bezpečne zavrie po kliknutí kamkoľvek mimo neho, aj keď sa po spustení otvorilo bez aktívneho fokusu.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Jednotná ikona na paneli úloh Windows 11: pripnutá ikona aplikácie zostáva spoločná aj po aktualizáciách a pri ďalšom spustení už bežiacej aplikácie sa namiesto duplicity otvorí existujúce okno.',
          'Rýchla aktualizácia jedným kliknutím: v prehľade dostupnej novej verzie aj na karte O aplikácii pribudlo tlačidlo Stiahnuť a nainštalovať, ktoré novú verziu overí, nahradí pôvodný súbor a aplikáciu automaticky znova spustí.',
          'Automatické otvorenie po aktualizácii: po dokončení aktualizácie sa ihneď otvorí hlavné okno s prehľadom noviniek.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Rýchlejšie načítanie dát po prebudení počítača: po návrate zo spánku alebo hibernácie sa aplikácia pokúsi stiahnuť čerstvú hodnotu až trikrát počas prvých sekúnd, aby nečakala na celý ďalší interval.',
          'Odolnejšia komunikácia s LibreLinkUp: pri opakovaných výpadkoch siete alebo obmedzení požiadaviek zo servera sa interval dopytov postupne predlžuje a dočasný výpadok pripojenia už neskrýva uložený účet ani tlačidlo pre odhlásenie.',
          'Ochrana odložených alarmov a potvrdených predikcií v Nastaveniach: úpravy prahov, predikcie či doby zošednutia sa do vyhodnotenia alarmov premietnu až po kliknutí na Uložiť, takže pri zahodení zmien o aktívne odloženie neprídete.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Spoľahlivejšie nastavenia a spúšťanie: ukladanie konfigurácie je teraz chránené proti poškodeniu pri výpadku a pri presunutí programu do iného priečinka sa automaticky aktualizuje cesta pre spúšťanie s Windows.',
          'Presnejšia štatistika a okamžité prepínanie vzhľadu: súčet percent v pásme vždy dáva presne 100 %, vzhľad ikony aj widgetu sa ihneď prispôsobuje ešte pred prvým meraním aj pri automatickej zmene motívu Windows a zatvorenie okna cez Alt+F4 spoľahlivo obnovuje sledovanie celoobrazovkového režimu.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Zobrazenie delty na lište: v sekcii Vlastnosti widgetu pribudla voľba Zobrazovať deltu (zmenu glykémie), ktorá vedľa hodnoty na hlavnom paneli zobrazí číselnú zmenu oproti predchádzajúcemu meraniu bez zvýšenia výšky widgetu.',
          'Kontextová pomoc (?): pri nadpise sekcie Vlastnosti widgetu teraz nájdete prehľadnú nápovedu ku všetkým voľbám zobrazenia a rozloženia widgetu.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Prediktívne alarmy: aplikácia po novom sleduje aktuálny sklon krivky a včas upozorní modrým podfarbením widgetu na lište aj bannerom v hlavnej karte Dáta s tlačidlom Potvrdiť, ak glykémia smeruje k prekročeniu nastaveného prahu nízkej alebo vysokej glykémie počas zvoleného predikčného horizontu (5–30 min).',
          'Prerušovaná predikčná krivka v grafe: pri čerstvých dátach sa za posledným bodom v grafe vykresľuje modrá prerušovaná predikčná línia s dutým koncovým kolieskom podľa nastaveného horizontu.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Zjednotené zobrazenie alarmov: widget aj ikona pri hodinách vždy spoľahlivo svietia farbou aktívneho alarmu a pri vypnutí blikania sa úplne skryje aj alarmový banner v hlavnom okne a zneaktívnia sa ďalšie voľby v sekcii Alarmy.',
          'Ochrana prebiehajúceho odloženia alarmu: úprava polí v Nastaveniach pred uložením ani prepnutie jednotiek už samy nezrušia aktívne odloženie, po uložení prahov zostáva zachované pre rovnaký smer alarmu a pri odložení či vypršaní sa widget ihneď správne skryje aj pri celoobrazovkových aplikáciách.',
          'Spoľahlivejšia prevádzka po prebudení počítača a pri výpadkoch: po prebudení zo spánku sa ihneď stiahnu čerstvé dáta a prepočíta poloha widgetu, ikona pri hodinách si uchováva hlášku chyby pri výpadku siete bez nutnosti nového prihlásenia a Sprievodca prvým spustením sa nezruší pri zmene monitora.',
          'Presnejšie správanie hodnôt a nastavení: zmena dĺžky senzora (14 alebo 15 dní) sa ihneď premietne do zostávajúcej platnosti aktuálneho senzora, dvojité trendové šípky (↑↑ / ↓↓) zostávajú konzistentné aj pri staršej hodnote a pri ručnej úprave spodného prahu sa ihneď zrovná aj nadväzujúci horný prah.',
          'Hladšie vykresľovanie grafu glykémie: krivka na karte Dáta sa opäť vykresľuje ako plynulá vyhladená čiara bez zubatých lomov pri minútových meraniach a bez prestreľovania mimo skutočné hodnoty.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Zjednotená veľkosť písma vysvetliviek naprieč celým Sprievodcom prvým spustením pre lepšiu čitateľnosť.',
          'Pridaný záverečný informačný tip na poslednom kroku Sprievodcu s odporúčaním prejsť si neskôr podrobné voľby a nápovedy v Nastaveniach.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Oprava logiky odloženia alarmu: voľba „Odložiť do ďalšieho prekročenia prahu alarmu“ teraz zostáva spoľahlivo odložená aj pri kolísaní alebo opakovaní rovnakej hodnoty za prahom a znova upozorní až po návrate do normálu a novom prekročení prahu (pri výpadku a zošednutí dát sa odloženie pre istotu automaticky zruší).',
          'Premenovanie tlačidla a položiek ponuky na „Odložiť do ďalšieho prekročenia prahu alarmu“ so zalomením textu v banneri.',
          'Prehľadnejšia sekcia Alarmy v Nastaveniach (voľba blikania hore, pri jej vypnutí sa prahy zošedia) a nová kontextová nápoveda (?) priamo pri nadpise Alarmy.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Prehľad noviniek po aktualizácii teraz zobrazuje výhradne zmeny z verzií novších, než bola vaša predchádzajúca nainštalovaná verzia, prehľadne rozdelené podľa čísla verzie od najnovšej.',
          'Zoznam noviniek zostáva viditeľný, kým ho nepotvrdíte tlačidlom priamo v paneli (zatvorenie okna krížikom alebo kliknutím mimo neho ho natrvalo neskryje).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Nová voľba v Nastaveniach „Zatvárať hlavné okno aplikácie iba krížikom“, vďaka ktorej okno pri kliknutí mimo neho zostane otvorené na pozadí a po prípadnom presunutí myšou sa pri ďalšom otvorení opäť ukotví nad lištu.',
          'Bezpečné automatické zatvorenie otvorených okien pri odpojení monitora, zmene rozlíšenia alebo uspaní počítača.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Plynulejšie otváranie hlavného okna aj ponuky alarmu priamo nad panelom úloh bez krátkeho prebliknutia v ľavom hornom rohu obrazovky pri kliknutí na widget, počas aktívneho alarmu alebo z kontextového menu ikony pri hodinách.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Oprava výpočtu rozšírených trendových šípok (↑↑ / ↓↓) podľa metodiky xDrip+ a zjednotenie ich zobrazenia medzi grafom, widgetom na lište a tooltipom ikony pri hodinách.',
          'Modré zvýraznenie riadkov ↑↑ / ↓↓ v tabuľke nápovedy trendových šípok, prísne porovnávanie verzií pri kontrole aktualizácií a vylepšenie záložky O aplikácii so samostatným tlačidlom Stiahnuť novú verziu a vymazaním výsledku po zatvorení okna.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Voľba životnosti senzora (15 dní pre Libre 2+/3+ alebo 14 dní pre Libre 2/3) v Nastaveniach aj Sprievodcovi, presný odpočet posledného dňa v hodinách a minútach a stav „Senzor: skončil“ so zošednutím a potlačením alarmov.',
          'Potlačenie alarmov pri zastaraných dátach, zobrazenie dátumu pri staršej aktualizácii, previazanie minima zošednutia s intervalom obnovy, ochrana Sprievodcu pred nechceným zatvorením, lokalizované sieťové chyby LibreLinkUp a vylepšenie tlačidla Uložiť aj tooltipu ikony pri hodinách (vrátane ↑↑ / ↓↓).',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Sprehľadnený výsledok ručnej kontroly aktualizácií v záložke O aplikácii (s upozornením na dostupnú testovaciu verziu pre používateľov stabilného kanála) a premenovanie predvoleného režimu trendových šípok na „Štandardné“.',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Nová sekcia Nastavení „Priebeh glykémie“ s voľbou zobrazovania trendových šípok (Štandardné 5-stupňové vs. Rozšírené 7-stupňové so šípkami ↑↑ / ↓↓ pri rýchlej zmene > 2,5 mmol/l za 15 min), zúžený interval obnovy dát na 1–5 minút a integrovaný panel kontextovej nápovedy (?) priamo v Nastaveniach.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Vymazanie hlášky po ručnej kontrole aktualizácií v záložke O aplikácii pri zatvorení, skrytí alebo minimalizácii okna.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Spoľahlivá denná kontrola aktualizácií o 14:00 (aj po prebudení zo spánku a s podporou beta verzií), tiché oznámenie novej verzie s prehľadom zmien priamo v karte Dáta, okamžité vyhodnotenie beta kanála a priame stiahnutie najnovšej verzie.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Výber konkrétnej obrazovky pre widget v Nastaveniach aj Sprievodcovi (Obrazovka 1, Obrazovka 2…) so zachovaním voľby odpojeného monitora a plynulé prepínanie medzi monitormi aj s rôznym DPI.',
          'Otváranie hlavného okna, grafu aj noviniek priamo nad aktívnym widgetom, plynulý pohyb kurzora myši bez zasekávania a nezávislé skrývanie pri hrách a videách na celú obrazovku.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Voľba „Zarovnanie widgetu na lište“ (Vľavo / Vpravo) so samostatným odsadením zľava aj sprava (0–7680 px) a zjednotenie pomenovania voľby „Zobrazenie widgetu“.',
        ],
      },
    ],
    whatsNewDismissBtn: 'Rozumiem, zobraziť graf',
    err920: 'Služba LibreLinkUp vyžaduje novšiu verziu klienta (stav 920). Aktualizujte prosím LibreBar11 na najnovšiu verziu.',
    errInvalidTimestamp: 'Čas merania zo servera chýba alebo je nečitateľný. Ponechávam poslednú platnú hodnotu.',
    liveNoDataLabel: 'Zatiaľ žiadne dáta zo senzora',
    checkUpdatesBtn: 'Skontrolovať aktualizácie',
    btnDownloadNewVersion: 'Stiahnuť a nainštalovať',
    updateBtnInstall: 'Nainštalovať',
    updateBtnLater: 'Neskôr',
    updateBtnSkipVersion: 'Preskočiť túto verziu',
    updateSkippedLaterHint: 'Aktualizáciu môžete kedykoľvek spustiť neskôr na karte O aplikácii.',
    updateStatusDownloading: (pct) => `Sťahujem aktualizáciu (${pct} %)`,
    updateStatusVerifying: 'Pripravujem spustenie novej verzie',
    updateStatusRestarting: 'Reštartujem aplikáciu',
    updateInstallError: 'Aktualizáciu sa nepodarilo dokončiť. Novú verziu si prosím stiahnite a nainštalujte ručne zo stránky projektu na GitHube.',
    updatePanelHeadline: (ver) => `Je dostupná aktualizácia na verziu ${ver}.`,
    updatePanelChangesIntro: 'Táto verzia obsahuje nasledujúce zmeny:',
    updatePanelFallbackNote: 'Obsahuje nové vylepšenia, optimalizácie a opravy chýb.',
    updateSimResultStable: '✓ Stabilný kanál · repozitár frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Beta kanál (vr. Pre-release) · repozitár frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Používate najnovšiu verziu (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Používate najnovšiu hlavnú verziu (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ K dispozícii je testovacia verzia ${betaVer}. Ak ju chcete vyskúšať, zapnite v Nastaveniach zahrnutie testovacích (beta) verzií.`,
    updateAvailable: (ver) => `★ Nová verzia na stiahnutie: ${ver}`,
    startupInfoTitle: 'Ako LibreBar11 funguje na hlavnom paneli',
    startupInfoBody:
      'Po dokončení nastavenia bude LibreBar11 bežať nenápadne priamo na hlavnom paneli Windows 11 a v oznamovacej oblasti pri hodinách.\n\n• Ľavým kliknutím na widget alebo ikonu pri hodinách otvoríte prehľad, graf aj nastavenia.\n• Pravým kliknutím na ikonu pri hodinách zobrazíte rýchlu ponuku na obnovenie dát, nastavenia alebo ukončenie.\n• Pri sledovaní videa alebo hraní cez celú obrazovku sa widget automaticky skryje.',
    startupInfoContinueBtn: 'Pokračovať',
    disclaimerModalTitle: 'Dôležité upozornenie pred prvým použitím',
    disclaimerModalBody: 'LibreBar11 nie je zdravotnícka pomôcka a zobrazené hodnoty môžu byť oneskorené alebo nedostupné. Nikdy podľa nich nedávkujte inzulín – pred každým liečebným rozhodnutím vždy overte glykémiu oficiálnou aplikáciou, čítačkou alebo glukomerom. Vaše prihlasovacie údaje slúžia len na priame spojenie so službami LibreLinkUp a Dexcom Share a nikam sa neodosielajú.',
    disclaimerModalButton: 'Rozumiem a súhlasím',
    disclaimerModalCountdownButton: (sec) => `Rozumiem a súhlasím (${sec} s)`,
    legalTitle: 'Právne upozornenie, ochrana súkromia a vylúčenie zodpovednosti',
    legalMedicalLead: 'Zdravotné upozornenie: ',
    legalMedicalBody: 'LibreBar11 je nezávislý informačný nástroj určený výhradne na prehľadové zobrazenie údajov a nie je certifikovanou zdravotníckou pomôckou. Aplikácia nenahrádza oficiálnu aplikáciu FreeStyle LibreLink či Dexcom, čítačku/prijímač ani odbornú lekársku starostlivosť. Zobrazené hodnoty sú preberané zo služieb LibreLinkUp a Dexcom Share a môžu byť oneskorené, neúplné alebo nedostupné z dôvodu výpadku siete či služieb tretích strán. Nikdy nepoužívajte údaje z tejto aplikácie ako jediný podklad na rozhodovanie o liečbe alebo dávkovaní inzulínu – pred každým liečebným zásahom vždy overte hodnotu glykémie oficiálnou aplikáciou (FreeStyle LibreLink alebo Dexcom), čítačkou/prijímačom alebo meraním z krvi. Autor aplikácie nenesie žiadnu zodpovednosť za prípadnú ujmu na zdraví či iné škody vzniklé v dôsledku používania tohto softvéru alebo spoliehania sa na ním zobrazené údaje.',
    legalPrivacyLead: 'Ochrana súkromia a zabezpečenie údajov: ',
    legalPrivacyBody: 'Aplikácia funguje čisto lokálne vo vašom počítači. Vaše prihlasovacie údaje k účtu LibreLinkUp ani zdravotné údaje nie sú odosielané na žiadne servery autora ani tretích strán (okrem priamej autentifikácie a komunikácie so službou LibreLinkUp).',
    legalTrademarksLead: 'Ochranné známky: ',
    legalTrademarksBody: 'LibreBar11 je nezávislý projekt a nie je nijako spojený, sponzorovaný, schválený ani podporovaný spoločnosťami Abbott Laboratories, Dexcom, Inc. alebo Microsoft Corporation. FreeStyle, Libre, LibreLink a LibreLinkUp sú ochranné známky skupiny spoločností Abbott; Dexcom a Dexcom Share sú ochranné známky spoločnosti Dexcom, Inc.; Windows je ochranná známka spoločnosti Microsoft Corporation. Uvedenie týchto názvov slúži výhradne na označenie technickej kompatibility.',
    legalAiLead: 'Transparentnosť využitia umelej inteligencie (AI Act): ',
    legalAiBody: 'V súlade s požiadavkami na transparentnosť umelej inteligencie uvádzame, že jazykové preklady mimo češtiny a vybrané časti programového kódu tejto aplikácie vznikli s využitím nástrojov generatívnej umelej inteligencie. Výsledky autor skontroloval a otestoval; za prípadné drobné jazykové odchýlky sa ospravedlňujeme.',
    wizTitle: 'Sprievodca prvým spustením',
    wizStep1Title: 'Vitajte v LibreBar11',
    wizStep1Sub: 'Vyberte si jazyk, motív, jednotky a spustenie so systémom Windows.',
    wizAiLangDisclaimer: 'Upozornenie: Jazykové mutácie mimo češtiny vznikli s pomocou umelej inteligencie. Za prípadné drobné nepresnosti sa ospravedlňujeme.',
    wizContinueLogin: 'Pokračovať na prihlásenie',
    wizStep2Title: 'Pripojenie účtu LibreLinkUp',
    wizStep2Sub: 'Zadajte prihlasovacie údaje účtu sledujúceho (Follower).',
    wizRegionNote: 'Server sa vyberie automaticky podľa vášho účtu. Voľbu meňte iba v prípade, že viete, že je váš účet registrovaný v inom regióne.',
    wizConnectBtn: 'Pripojiť a zobraziť hodnotu',
    wizBack: 'Späť',
    wizStep3Title: 'Hotovo! Hodnota už svieti na lište',
    wizStep3Sub: 'Aplikácia už beží na hlavnej lište Windows 11. Chcete si prejsť 4 krátke kroky doladenia vrátane prediktívnych alarmov, alebo ju začať hneď používať?',
    wizStartTourBtn: 'Prejsť nastavenia (4 kroky)',
    wizFinishNowBtn: 'Dokončiť hneď',
    wizStep4Title: 'Krok 1/4 · Vlastnosti widgetu',
    wizStep4Sub: 'Zmeny sa okamžite prejavia na lište – vyskúšajte veľkosť Kompaktná vs. Štandardná.',
    wizStaleGrayNote: 'Ako ideálne nastaviť: ak zo servera dlhší čas nepríde nový údaj, widget zošedne a alarmy sa pozastavia, aby ste sa nespoliehali na zastaranú hodnotu. Pre LibreLinkUp (dáta po 1 min) odporúčame 10 min, pre Dexcom Share (dáta po 5 min) odporúčame aspoň 11 min, aby krátke oneskorenie nespôsobilo zbytočné zošednutie. Minimum je vždy Interval obnovy + 1 min.',
    wizStep5Title: 'Krok 2/4 · Cieľové rozmedzie a alarmy',
    wizStep5Sub: 'Cieľové rozmedzie slúži na výpočet TIR (% času v cieľovom rozmedzí) a vizuálne odlíšenie v grafe; alarmy spúšťajú blikanie alebo rozsvietenie widgetu na lište.',
    wizStep6Title: 'Krok 3/4 · Prediktívne alarmy',
    wizStep6Headline: 'Prediktívne alarmy',
    wizStep6Sub: 'LibreBar11 dokáže z aktuálneho trendu odhadnúť blížiace sa prekročenie hranice ešte predtým, než k nemu dôjde. Zvoľte, či chcete predikciu v grafe a predbežné upozornenia používať, a nastavte ich predstih.',
    wizStep7Title: 'Krok 4/4 · Graf a obnovovanie',
    wizStep7Sub: 'Dolaďte dĺžku grafu, interval obnovy a zobrazovanie mena v hornom paneli.',
    wizPollIntervalNote: 'LibreLinkUp posiela dáta každú 1 minútu (odporúčané 1 min). Dexcom Share posiela dáta každých 5 minút (odporúčané 5 min — častejšie dopytovanie nové hodnoty neprinesie).',
    dataFooterFillCreds: 'Pripojte účet v záložke Nastavenia.',
    errMissingCredsLlu: 'Vyplňte e-mail a heslo k účtu LibreLinkUp.',
    errMissingCredsDexcom: 'Vyplňte používateľské meno a heslo k účtu Dexcom Share.',
    wizUpdateDetailsBtn: 'Aktualizovať údaje',
    wizStep8Title: 'Základné nastavenie je hotové',
    wizStep8Sub: 'Aplikácia LibreBar11 je pripravená na každodenné používanie.',
    wizStep8FinishBtn: 'Dokončiť sprievodcu a zobraziť graf',
    wizFinalSettingsNote: 'Týmto máte základné nastavenie hotové. Sprievodca vám pomohol nastaviť to najdôležitejšie, ale aplikácia toho ponúka oveľa viac. Odporúčam preto neskôr prejsť aj jednotlivé položky v Nastaveniach, kde nájdete ďalšie možnosti prispôsobenia vrátane podrobnejšieho vysvetlenia jednotlivých možností.',
    wizNext: 'Ďalej',
    wizFinishBtn: 'Dokončiť sprievodcu',
    wizMoreLanguages: 'Ďalšie jazyky',
    langAutoFmt: (d) => `Automaticky (${d})`,
    trend1: 'Rýchlo klesá',
    trend2: 'Mierne klesá',
    trend3: 'Stabilný',
    trend4: 'Mierne stúpa',
    trend5: 'Rýchlo stúpa',
    secGlycemicCourse: 'Priebeh glykémie',
    trendArrowModeLabel: 'Zobrazovanie trendových šípok',
    trendModeOfficial: 'Štandardné',
    trendModeExtended: 'Rozšírené',
    trendExtUpFast: 'Rýchlo stúpa',
    trendExtUp: 'Stúpa',
    trendExtDown: 'Klesá',
    trendExtDownFast: 'Rýchlo klesá',
    helpTopicTooltip: 'Pomocník k nastaveniu',
    btnBackToSettings: '← Späť do nastavení',
    helpTrendTitle: 'Zobrazovanie trendových šípok',
    helpTrendOfficialLead: 'Štandardné (5-stupňová škála FreeStyle Libre)',
    helpTrendOfficialBody: 'Zobrazuje presne tú trendovú šípku a popis, ktoré posiela senzor cez LibreLinkUp (↑, ↗, →, ↘, ↓). Jedna šípka ↑ alebo ↓ zodpovedá zmene väčšej ako ±1,7 mmol/l za 15 minút.',
    helpTrendExtendedLead: 'Rozšírené (7-stupňová škála so šípkami ↑↑ a ↓↓)',
    helpTrendExtendedBody: 'Pri veľmi rýchlej zmene glykémie (nad +2,5 mmol/l alebo pod −2,5 mmol/l za 15 minút) aplikácia rozdelí najrýchlejší trend na bežné stúpanie/klesanie (↑ / ↓) a rýchlu zmenu (↑↑ / ↓↓). Šípky ↑↑ / ↓↓ sa zobrazia len pri čerstvom meraní a potvrdenom sklone krivky za posledných 5–20 minút.',
    helpTrendTableTitle: 'Prehľad 7-stupňovej škály v rozšírenom režime:',
    helpTrendColArrow: 'Šípka',
    helpTrendColMeaning: 'Význam',
    helpTrendCol15Min: 'Zmena za 15 min',
    helpTrendColPerMin: 'Rýchlosť / min',
    helpTrendRangeFmt: (from, to) => `${from} až ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Interval obnovy dát (1–5 min)',
    helpPollRecLead: 'Odporúčaný interval: 1 minúta',
    helpPollRecBody: 'Senzory FreeStyle Libre 2+ aktualizujú nameranú glykémiu každú minútu (interval 1 min zaručuje najčerstvejšie dáta). Účty Dexcom Share sa dopytujú automaticky približne každých 5 minút podľa času posledného merania.',
    helpPollWhenLead: 'Kedy zvoliť 2–5 minút',
    helpPollWhenBody: 'Dlhší interval šetrí dáta pri pripojení cez mobilný hotspot, obmedzuje sieťové požiadavky pri používaní viacerých sledovacích aplikácií naraz alebo znižuje sieťovú aktivitu na batérii.',
    helpPollMaxLead: 'Prečo je maximum 5 minút',
    helpPollMaxBody: 'Dlhšie oneskorenie ako 5 minút by mohlo výrazne oddialiť upozornenie na rýchlu zmenu glykémie a zhoršiť presnosť výpočtu rozšírených trendových šípok ↑↑ / ↓↓.',
    helpStaleTitle: 'Zošednutie starých dát po (min)',
    helpStaleRuleLead: 'Prečo je minimum vždy o 1 minútu vyššie ako interval obnovy',
    helpStaleRuleBody: 'Ak je interval obnovy dát v sekcii nižšie nastavený napríklad na 5 minút, ďalšia prichádzajúca hodnota sa očakáva po 5 minútach. Keby zošednutie nastalo skôr, hodnota by zbytočne šedla ešte pred ďalšou bežnou aktualizáciou hodnoty glykémie. Minimálna doba zošednutia je preto vždy Interval obnovy + 1 minúta (napr. pri intervale obnovy 1 min je minimum pre zošednutie 2 min, pri 5-minútovom intervale je minimum pre zošednutie 6 min atď.).',
    helpStaleEffectLead: 'Čo sa stane po prekročení limitu',
    helpStaleEffectBody: 'Len čo je posledné známe meranie staršie ako nastavený limit, hodnota na lište, pri hodinách aj v hlavnom okne zošedne a prípadné vizuálne alarmy aj blikanie sa pozastavia až do príchodu čerstvého údaja zo senzora.',
    helpAlarmsTitle: 'Alarmy a spôsoby odloženia',
    helpAlarmsTargetLead: 'Cieľové rozmedzie vs. prahy alarmov',
    helpAlarmsTargetB1: 'Cieľové rozmedzie určuje farebný pás v grafe, zelený stav hodnoty glykémie a štatistiku TIR (čas v rozmedzí), ale samo o sebe alarm nespúšťa.',
    helpAlarmsTargetB2: 'Prahy alarmov sú úplne nezávislé — môžete si ich nastaviť tesne pred hranice cieľového rozmezia (napr. ako včasné varovanie pri poklese/náraste) alebo naopak s rezervou mimo neho.',
    helpAlarmsSnoozeLead: 'Ako funguje odloženie alarmu',
    helpAlarmsSnoozeB1: 'Časové odloženie (napr. 15 min): stlmí alarm na nastavený počet minút. Po vypršaní tohto času sa alarm znova spustí, ak je glykémia stále za nastaveným prahom alarmu.',
    helpAlarmsSnoozeB2Mmol: 'Odložiť – stíši aktuálny alarm až do chvíle, keď sa glykémia vráti späť medzi prahy alarmov a následne znova prekročí prah alarmu.',
    helpAlarmsSnoozeB2Mgdl: 'Odložiť – stíši aktuálny alarm až do chvíle, keď sa glykémia vráti späť medzi prahy alarmov a následne znova prekročí prah alarmu.',
    helpAlarmsSnoozeB3: 'Bezpečnostný reset po výpadku dát: ak dôjde k strate signálu a dáta zošednú (alebo skončí senzor), prípadné odloženie alarmu sa automaticky zruší, aby po obnovení spojenia kritický stav znova včas upozornil.',
    helpAlarmsChecksLead: 'Význam volieb alarmov',
    helpAlarmsChecksB1: 'Používať alarmy a režim zobrazenia — hlavnou voľbou zapínate alebo vypínate štandardné alarmy (pri vypnutí sa skryje aj banner alarmu a zneaktívnia sa voľby v sekcii Alarmy). Zvoliť môžete buď režim Blikať pri prekročení prahu alarmu (widget prerušovane bliká), alebo Rozsvietiť widget pri prekročení prahu alarmu (widget trvalo svieti farbou výstrahy bez blikania).',
    helpAlarmsChecksB2: 'Zobrazenie pri spustenej aplikácii cez celú obrazovku — umožňuje dočasne zobraziť blikajúci alebo rozsvietený widget s alarmom aj cez video alebo hru na celú obrazovku, ak je alarm práve aktívny.',
    helpAlarmsChecksB3: 'Nechať widget orámovaný v prípade časového odloženia alarmu — ponechá okolo widgetu farebný alarmový rámček počas minútového odloženia, aby ste videli, že je alarm iba dočasne pozastavený.',
    helpAlarmsChecksB4: 'Používať prediktívne alarmy — sledujú vážený trend glykémie za posledných cca 12–15 minút a v grafe vykresľujú 60-minútovú predpoveď s postupným útlmom v čase do pravej zóny za čiarou „Teraz“. Ak krivka smeruje k prekročeniu zvolenej hranice v nastavenom predstihu, widget zmodrie (kliknutím otvorí rovno graf) a na karte Dáta sa zobrazí upozornenie s možnosťou Odložiť na 30 minút.',
    helpAlarmsChecksB5: 'Spúšťať prediktívny alarm podľa & predstih — zvoľte, či sa predikcia vyhodnocuje voči vašim prahom alarmov alebo voči cieľovému rozmedziu, a nastavte predstih upozornenia (10, 15, 20 alebo 30 min).',
    helpPredictiveTitle: 'Prediktívne alarmy',
    helpPredictiveMainLead: 'Používať prediktívne alarmy',
    helpPredictiveMainBody: 'Vychádza z váženého trendu posledných meraní (cca 12–15 minút) a do pravej zóny za čiarou „Teraz“ vykresľuje predpoveď na 60 minút dopredu s postupným spomalením (útlmom) v čase, aby v prvých minútach reagovala včas, no na hodinovom horizonte nepremietala nereálne extrémy. Ak táto krivka smeruje k prekročeniu zvolenej hranice v nastavenom predstihu, widget zmodrie (kliknutím otvoríte rovno graf) a na karte Dáta sa zobrazí upozornenie s možnosťou Odložiť na 30 minút. Po vypnutí sa skryje aj krivka predikcie v grafe a štandardný alarm má vždy prednosť.',
    helpPredictiveSourceLead: 'Spúšťať prediktívny alarm podľa',
    helpPredictiveLeadLead: 'Upozorniť s predstihom (10–30 min)',
    helpPredictiveLeadBody: 'Určuje, koľko minút pred predpokladaným prekročením zvolenej hranice sa má zobraziť modré prediktívne upozornenie.',
    helpPredictiveEnableTitle: 'Používať prediktívne alarmy',
    helpPredictiveEnableBody: 'Zapne prediktívnu krivku v grafe a včasné upozornenia na blížiacu sa vysokú alebo nízku glykémiu vypočítanú z aktuálneho trendu. Ak voľbu vypnete, krivka predikcie sa v grafe nezobrazí a aplikácia vás upozorní až pri skutočnom prekročení prahu alarmu.',
    helpPredictiveSourceTitle: 'Spúšťať prediktívny alarm podľa',
    helpPredictiveSourceBody: 'Určuje, voči akým hraniciam sa predikcia vyhodnocuje. Obe možnosti preberajú hodnoty, ktoré ste si sami nastavili v sekcii Nastavenia – buď vaše prahy vysokého a nízkeho alarmu, alebo hranice vášho cieľového rozmedzia.',
    helpWidgetTitle: 'Vlastnosti widgetu',
    helpWidgetDisplayLead: 'Umiestnenie a vzhľad na hlavnom paneli',
    helpWidgetB1: 'Zobrazenie widgetu a obrazovka – určuje, či sa glykémia zobrazuje na hlavnom paneli, v oznamovacej oblasti pri hodinách alebo na oboch miestach súčasne, a na ktorom monitore.',
    helpWidgetB2: 'Zarovnanie a odsadenie – pripne widget k ľavému okraju lišty alebo napravo, kde je widget tesne naľavo od oznamovacej oblasti s možnosťou posunúť si widget o niekoľko pixelov podľa vlastných preferencií.',
    helpWidgetB3: 'Veľkosť a okraje – volí štandardnú či kompaktnú výšku widgetu na lište a hrúbku jeho orámovania.',
    helpWidgetContentLead: 'Zobrazované údaje vo widgete',
    helpWidgetB4: 'Zobrazovať jednotku – pridá vedľa hodnoty glykémie štítok jednotky (mmol/l alebo mg/dl).',
    helpWidgetB5: 'Zobrazovať deltu (zmenu glykémie) – zobrazí vo widgete na hlavnom paneli číselný rozdiel oproti predchádzajúcemu meraniu (napr. +0,2 alebo −0,3).',
    helpWidgetB6: 'Zobrazovať vek hodnoty a formát – ukáže za trendovou šípkou čas od posledného merania po minútach alebo po sekundách.',
    helpWidgetB7: 'Zošednúť text pri starej hodnote – pri výpadku nových meraní po zvolenom limite widget zošedne a prípadné vizuálne alarmy aj blikanie sa pozastavia až do príchodu čerstvého údaja zo senzora.',
    errNetworkConnection: 'Nadväzovanie pripojenia k serveru LibreLinkUp',
    wizActiveTooltip: 'Pre používanie aplikácie dokončite sprievodcu prvým spustením',
  },
  pl: {
    tabData: 'Dane',
    tabSettings: 'Ustawienia',
    tabAbout: 'O aplikacji',
    current: 'Aktualna',
    change: 'Zmiana',
    inRangeTitle: 'Zakres',
    readingAge: 'Wiek odczytu',
    inTargetRange: 'W zakresie docelowym',
    belowTargetRange: 'Poniżej zakresu',
    aboveTargetRange: 'Powyżej zakresu',
    olderThanMin: (m) => `Starsze niż ${m} min`,
    chartTrendTitle: (h, low, high, unit) => `Trend ${h}-godzinny · Zakres ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Zaktualizowano ${time}`,
    dataFooterSensorDay: (day, total) => `Sensor: dzień ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Sensor: dzień ${day}/${total} · SN ${sn}` : `Sensor: dzień ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Sensor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Sensor: ${rem} · SN ${sn}` : `Sensor: ${rem}`),
    dataFooterSensorExpired: 'Sensor: zakończył się',
    sensorRemHr1: (n) => `pozostała ${n} godzina`,
    sensorRemHr2_4: (n) => `pozostały ${n} godziny`,
    sensorRemHr5Plus: (n) => `pozostało ${n} godzin`,
    sensorRemMin1: (n) => `pozostała ${n} minuta`,
    sensorRemMin2_4: (n) => `pozostały ${n} minuty`,
    sensorRemMin5Plus: (n) => `pozostało ${n} minut`,
    alarmLowTitle: 'Alarm niskiej glikemii',
    alarmHighTitle: 'Alarm wysokiej glikemii',
    snoozeAlarm: 'Odłóż',
    snoozeUntilNormalSub: 'Alarm ponownie ostrzeże dopiero po powrocie między ustawione progi alarmu i ponownym przekroczeniu progu alarmu',
    snoozeForMin: (m) => `Wycisz alarm na ${m} min`,
    btnSnoozeMinutesShort: (m) => `Wycisz na ${m} min`,
    snoozeForMinSub: 'Ponowi alert, jeśli wartość pozostanie poza progiem alarmu',
    openApp: 'Otwórz LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Alarm jest odłożony do kolejnego przekroczenia progu alarmu.',
    alarmPersonLabel: (name) => `Osoba: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarm wyciszony do ${u} (przypomnienie za ok. ${r} min).`,
    alarmBlinkingBanner: 'Alarm jest aktywny. Wycisz go na ustawiony czas lub do ponownego przekroczenia progu alarmu.',
    alarmBannerSolidSub: 'Alarm jest aktywny (widżet świeci). Wycisz go na ustawiony czas lub do ponownego przekroczenia progu alarmu.',
    btnSignIn: 'Zaloguj się',
    btnLaunchWizard: 'Uruchom kreator pierwszego uruchomienia',
    predictiveBannerLow: (val, unit, min) => `▽ Prognoza niskiej glikemii (ok. ${val} ${unit} za ${min} min)`,
    predictiveBannerHigh: (val, unit, min) => `△ Prognoza wysokiej glikemii (ok. ${val} ${unit} za ${min} min)`,
    predictiveBannerSub: 'Odłożenie ukryje ostrzeżenie na 30 minut. Po przekroczeniu progu alarmu pojawi się alarm jak zwykle.',
    chartNowLabel: 'Teraz',
    confirmBtn: 'Potwierdź',
    secConnectionTitle: 'Połączone konta i obserwowane osoby',
    helpConnectionTitle: 'Połączone konta i obserwowane osoby',
    helpConnectionLead: 'Wiele kont, osób i bezpieczeństwo hasła',
    helpConnectionBody:
      'FreeStyle Libre (LibreLinkUp): Wpisz dane logowania konta obserwującego (LibreLinkUp). Jedno konto może wyświetlać wiele obserwowanych osób jednocześnie.\n\nDexcom (G6, G7, ONE+): Wpisz dane głównego konta Dexcom (nazwa użytkownika, e-mail lub telefon) z włączoną funkcją Share i co najmniej jednym zaproszonym obserwującym w Follow.\n\nWszystkie hasła są bezpiecznie szyfrowane lokalnie w systemie Windows (DPAPI) i wysyłane wyłącznie na oficjalne serwery danej usługi.',
    helpConnectionOptionsLead: 'Opcje wyświetlania, kolejności i zarządzania kontem',
    helpConnectionB1: 'Wyświetlaj widżet na pasku zadań – włącza lub wyłącza pokazywanie glikemii danej obserwowanej osoby bezpośrednio na pasku zadań Windows (co najmniej jedna osoba musi pozostać widoczna).',
    helpConnectionB2: 'Wyświetlaj imię osoby w widżecie – pokazuje krótkie imię lub własny opis tuż obok wartości glikemii na pasku, co ułatwia orientację przy kilku podłączonych osobach.',
    helpConnectionB3: 'Kolejność osób (▲ / ▼) – strzałki (widoczne przy większej liczbie obserwowanych osób) pozwalają zmieniać kolejność osób na liście oraz od lewej do prawej na pasku zadań.',
    helpConnectionB4: 'Wyświetlaj imię w górnym panelu – dodaje imię aktualnie wybranej osoby w górnym pasku otwartego okna aplikacji.',
    helpConnectionB5: 'Wyloguj się – usuwa zapisane dane logowania z tego komputera, zachowując ustawienia wyglądu, widżetu i alarmów, a następnie przekierowuje do ekranu logowania.',
    helpConnectionB6: 'Wyczyść dane aplikacji – całkowicie usuwa zapisane dane logowania, wszystkie ustawienia oraz historię pomiarów i wyłącza autostart z systemem Windows. Sam plik LibreBar11.exe pozostaje na dysku (w oknie dialogowym można otworzyć jego folder, aby usunąć go ręcznie).',
    helpConnectionB7: 'Uruchom kreator pierwszego uruchomienia – przycisk (widoczny, gdy nie ma podłączonego konta) ponownie otwiera kreatora konfiguracji języka, wyglądu, połączenia i alarmów krok po kroku.',
    dataFooterUpdatedWithAge: (t, a) => `Zaktualizowano ${t} | Wiek odczytu: ${a}`,
    settingsAccountsTitle: 'Połączone konta',
    settingsProfilesTitle: 'Obserwowane osoby',
    settingsAddAccountBtn: '+ Dodaj kolejne konto',
    settingsAddAccountShortBtn: '+ Dodaj konto',
    settingsRemoveAccountBtn: 'Usuń konto',
    removeAccountConfirmTitle: 'Usunąć konto?',
    removeAccountConfirmBody: (email, n) => `Czy na pewno chcesz usunąć konto ${email} oraz wszystkie powiązane z nim obserwowane osoby (${n})?`,
    lblDisplayName: 'Wyświetlana nazwa',
    nameModeFromServerFmt: (remote) => `Z serwera (${remote})`,
    nameModeCustom: 'Własna',
    lblCustomNameDexcom: 'Własna nazwa obserwowanej osoby',
    nameCustomPlaceholder: 'Np. Nikola',
    chkShowOnTaskbar: 'Pokaż widżet na pasku zadań',
    chkShowProfileNameInWidget: 'Pokaż imię osoby na widżecie',
    errLastVisibleProfile: 'Co najmniej jedna obserwowana osoba musi pozostać widoczna na pasku zadań.',
    lblProvider: 'Usługa',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'W przygotowaniu',
    providerHintLibreLinkUp: 'Wpisz dane logowania konta obserwującego (LibreLinkUp). Jedno konto może wyświetlać wiele obserwowanych osób jednocześnie.',
    providerHintDexcom: 'Wpisz dane logowania głównego konta Dexcom (z głównej aplikacji sensora – logowanie przez Dexcom Follow nie jest obsługiwane). Aby dane trafiały na serwer, musisz mieć włączoną funkcję Share i zaprosić co najmniej jedną osobę do Follow (może to być Twój drugi e-mail).',
    lblDexcomUsername: 'Nazwa użytkownika, e-mail lub telefon',
    regionDexcomOus: 'Poza USA (Europa i inne)',
    regionDexcomUs: 'USA',
    dexcomDisclaimerOne: 'Dexcom Share dostarcza dane co 5 minut bez informacji o wieku i numerze seryjnym sensora.',
    dexcomDisclaimerPrediction: 'Alarmy predykcyjne i krzywa prognozy dla Dexcom mają mniejszą dokładność niż dla 1-minutowego FreeStyle Libre.',
    trendArrowDexcomOnlyNote: 'Dla kont Dexcom zawsze używana jest natywna 7-stopniowa skala strzałek (w tym ⇈ i ⇊).',
    trendArrowMixedNote: 'Dla kont LibreLinkUp obowiązuje wybrany tryb; konta Dexcom zawsze używają natywnych 7-stopniowych strzałek (w tym ⇈ i ⇊).',
    helpTrendDexcomTitle: 'Strzałki trendu Dexcom',
    helpTrendDexcomLead: 'Natywne strzałki Dexcom (7 stopni)',
    helpTrendDexcomBody: 'Dexcom Share dostarcza własną oficjalną 7-stopniową ocenę trendu bezpośrednio z sensora (w tym podwójne strzałki ⇈ i ⇊). Dlatego dla kont Dexcom tego trybu nie można przełączyć.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Brak danych z Dexcom Share',
    shareHelpTitle: 'Dlaczego brak danych z Dexcom Share?',
    shareHelpBody: '1. W aplikacji mobilnej Dexcom sprawdź, czy funkcja Share jest włączona.\n2. Upewnij się, że zaproszono i aktywowano co najmniej jednego obserwującego w Dexcom Follow.\n3. Sprawdź połączenie telefonu z internetem i czy sensor nie jest w trakcie rozgrzewania.',
    shareHelpCloseBtn: 'Zamknij',
    addAccountModalTitle: 'Dodaj kolejne konto',
    wizDiscoveredProfilesFmt: (n) => `Znaleziono obserwowanych osób: ${n}`,
    disclaimerSharedAlarmsMulti: 'Obecnie progi alarmów i zakres docelowy są ustawiane wspólnie dla wszystkich obserwowanych osób. Jeśli wolisz indywidualne ustawienia dla każdej osoby, daj nam znać.',
    disclaimerProviderOnlyLlu: 'Domyślne wartości zakresu docelowego i progów alarmów zostały automatycznie pobrane z Twojego konta LibreLinkUp (z aplikacji FreeStyle LibreLink) – możesz je tu dowolnie zmienić. Automatyczne pobieranie działa tylko dla kont LibreLinkUp; w Dexcom te wartości nie są przenoszone.',
    disclaimerProviderOnlyDexcom: 'Połączenie przez Dexcom nie przenosi zakresu docelowego ani progów alarmów z głównej aplikacji – ustaw je tutaj według własnych potrzeb. (Automatyczne pobieranie działa tylko dla kont LibreLinkUp.)',
    disclaimerProviderMixed: 'Domyślne wartości zostały pobrane z połączonego konta LibreLinkUp (konta Dexcom nie przenoszą zakresu ani progów alarmów) i dotyczą wspólnie wszystkich obserwowanych osób – możesz je tu dowolnie zmienić.',
    settingsSharedThresholdsNote: 'Progi alarmów i zakres docelowy są w tej wersji wspólne dla wszystkich obserwowanych osób.',
    connected: 'Połączono',
    disconnected: 'Rozłączono',
    email: 'E-mail LibreLinkUp',
    password: 'Hasło',
    region: 'Region',
    regionAuto: 'Automatycznie (zalecane)',
    secWidgetProps: 'Właściwości widżetu',
    widgetSize: 'Rozmiar widżetu',
    sizeStandard: 'Standardowy',
    sizeCompact: 'Kompaktowy',
    borderWidthLabel: 'Obramowanie widżetu',
    borderThin: 'Wąskie',
    borderStandard: 'Standardowe',
    placement: 'Wyświetlanie widżetu',
    placeBoth: 'Na pasku + zasobnik',
    placeLeft: 'Tylko na pasku',
    placeTray: 'Tylko ikona w zasobniku',
    monitorTargetLabel: 'Ekran',
    monitorDisplayFmt: (n) => `Ekran ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Ekran ${n} (odłączony)`,
    monitorModelWithNumberFmt: (model, n) => `Ekran ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (odłączony)`,
    monitorInternalDefaultName: 'Ekran laptopa',
    taskbarAlignmentLabel: 'Wyrównanie widżetu na pasku',
    alignLeft: 'Po lewej',
    alignRight: 'Po prawej',
    leftOffsetPx: 'Przesunięcie z lewej (px)',
    rightOffsetPx: 'Przesunięcie z prawej (px)',
    showUnitLabel: (u) => `Pokaż jednostkę (${u})`,
    showDeltaLabel: 'Pokazuj deltę (zmianę glikemii)',
    showAgeLabel: (s) => `Pokaż wiek odczytu (${s})`,
    ageFormatLabel: 'Format wieku odczytu',
    ageMin: (s) => `Co minutę (${s})`,
    ageSec: (s) => `Co sekundę (${s})`,
    enableStaleGrayout: 'Wyszarz tekst dla nieaktualnych danych',
    staleMinutesLabel: 'Wyszarz stare dane po (min)',
    secTargetsChart: 'Zakres docelowy, wykres i przebieg glikemii',
    units: 'Jednostki',
    pollInterval: 'Interwał odświeżania (min)',
    targetFrom: (u) => `Cel od (${u})`,
    targetTo: (u) => `Cel do (${u})`,
    chartLength: 'Długość wykresu (1–24 h)',
    secAlarms: 'Alarmy',
    secPredictiveAlarms: 'Alarmy predykcyjne',
    alarmLowLabel: (u) => `Alarm niski (${u})`,
    alarmHighLabel: (u) => `Alarm wysoki (${u})`,
    snoozeMinutesLabel: 'Drzemka (min)',
    blinkOnAlarmLabel: 'Używaj alarmów',
    radAlarmModeBlink: 'Migaj po przekroczeniu progu alarmu',
    radAlarmModeSolid: 'Podświetl widżet po przekroczeniu progu alarmu',
    predictiveAlarmsLabel: 'Używaj alarmów predykcyjnych',
    predictiveThresholdSourceLabel: 'Uruchamiaj alarm predykcyjny według',
    predSourceAlarms: 'Progów alarmów',
    predSourceTarget: 'Zakresu docelowego',
    predictiveLeadLabel: 'Ostrzegaj z wyprzedzeniem',
    predictiveLeadOptionFmt: (m) => `${m} min`,
    showOverFullscreenOnAlarmLabel: 'Pokaż migający widżet z alarmem przy uruchomionej aplikacji na pełnym ekranie',
    showOverFullscreenOnAlarmSolidLabel: 'Pokaż podświetlony widżet z alarmem przy uruchomionej aplikacji na pełnym ekranie',
    keepBorderOnTimedSnoozeLabel: 'Pozostaw obramowanie widżetu przy czasowym odroczeniu alarmu',
    secGeneral: 'Ogólne, motyw i język',
    languageLabel: 'Język aplikacji',
    themeLabel: 'Motyw aplikacji',
    themeAuto: 'Automatyczny (Windows)',
    themeDark: 'Ciemny',
    themeLight: 'Jasny',
    themeOled: 'OLED',
    fontSizeLabel: 'Rozmiar czcionki',
    fontSizeMinimalist: 'Minimalistyczny',
    fontSizeLarger: 'Większy',
    fontSizeLargest: 'Największy',
    lblSensorDuration: 'Żywotność sensora',
    sensorDuration15: '15 dni (Libre 2+, Libre 3+)',
    sensorDuration14: '14 dni (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 dni (Dexcom)',
    showNameInHeader: 'Pokaż imię w górnym pasku',
    startWithWindows: 'Uruchamiaj automatycznie ze startem Windows 11',
    saveBtn: 'Zapisz',
    savedBtnLabel: '✓ Zapisano',
    saveConnectBtn: 'Zapisz i połącz',
    logoutBtn: 'Wyloguj się',
    clearDataBtn: 'Wyczyść dane aplikacji',
    loggedOutNotice: 'Konto zostało wylogowane.',
    exitBtn: 'Zamknij aplikację',
    savedNotice: '✓ Zapisano ustawienia',
    logoutConfirmTitle: 'Wylogować się z konta',
    logoutConfirmBody1: 'Czy na pewno chcesz wylogować się ze swojego konta LibreLinkUp?',
    logoutConfirmBody2: 'Zapisane dane logowania zostaną usunięte, ale ustawienia wyglądu i alarmów pozostaną zachowane.',
    logoutConfirmYes: 'Wyloguj się',
    logoutConfirmCancel: 'Anuluj',
    clearDataConfirmTitle: 'Wyczyść dane aplikacji',
    clearDataConfirmBody1: 'Czy na pewno chcesz usunąć wszystkie zapisane dane aplikacji LibreBar11?',
    clearDataConfirmBody2: 'Ta operacja usunie Twoje dane logowania, ustawienia, historię pomiarów oraz wyłączy automatyczne uruchamianie z systemem Windows. Sam plik wykonywalny programu (LibreBar11.exe) nie zostanie usunięty automatycznie – jeśli nie chcesz już korzystać z aplikacji, usuń go ręcznie.',
    clearDataConfirmYes: 'Wyczyść dane i zamknij',
    clearDataOpenFolderBtn: 'Otwórz folder z plikiem',
    clearDataConfirmCancel: 'Anuluj',
    clearDataOpenFolderSimHint: 'W rzeczywistej aplikacji dla Windows 11 Eksplorator otworzy tutaj folder z plikiem LibreBar11.exe.',
    aboutDesc: 'Aktualna wartość glikemii z sensorów Freestyle Libre, strzałki trendu i inteligentne powiadomienia bezpośrednio na pasku zadań Windows 11.',
    aboutLinksTitle: 'Linki i wsparcie rozwoju',
    aboutLinksIntro: 'Aplikacja jest dostępna za darmo, a jej rozwój jest otwarty na GitHubie. Jeśli ułatwia Ci codzienne monitorowanie glikemii i jesteś z niej zadowolony, możesz wesprzeć jej dalszy rozwój dobrowolną wpłatą. Każde wsparcie cieszy i pomaga dalej ulepszać aplikację.',
    aboutLinksSupportNote1: 'Aby wesprzeć projekt, możesz skorzystać z kodu QR do płatności w koronach czeskich (CZK) lub z numeru IBAN do przelewu SEPA w euro (EUR). Płatności w innych walutach, takich jak USD, nie są na razie bezpośrednio oferowane, głównie ze względu na powiązane opłaty i formalności.',
    aboutLinksSupportNote2: 'Jeśli chcesz wesprzeć mnie w inny sposób niż finansowo, napisz do mnie e-mail, a spróbujemy znaleźć odpowiednią formę.',
    aboutLinksThanks: 'Dziękuję ♥',
    supportRevealBtn: 'Chcę wesprzeć projekt',
    supportCzkBtn: 'Wsparcie w CZK',
    supportEurBtn: 'Wsparcie w EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Numer konta: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Adres Revolut: ',
    supportCopyBtn: 'Kopiuj',
    supportCopied: '✓ Skopiowano',
    supportEurNoQrNote: 'Ze względów technicznych płatność QR jest możliwa wyłącznie w CZK. Aby wesprzeć projekt w EUR, użyj przelewu bankowego SEPA na podany numer IBAN.',
    supportRevolutPreferNote: 'Jeśli to możliwe, będę wdzięczny za korzystanie przede wszystkim z kodu QR dla CZK lub przelewu SEPA w EUR.',
    supportOperatorInfo: 'Operator i odbiorca dobrowolnego wsparcia: Jiří Frydrych, IČO (ID firmy): 17622352, siedziba: Dolní 2301, 760 01 Zlín, Republika Czeska, osoba fizyczna wpisana do czeskiego rejestru działalności gospodarczej. Nie jestem płatnikiem VAT.',
    aboutContactTitle: 'Kontakt i opinie',
    aboutContactBody1Pre: 'Masz pomysł, co mogłoby jeszcze ulepszyć aplikację? Natrafiłeś na coś, co nie działa zgodnie z oczekiwaniami, albo wręcz przeciwnie — aplikacja sprawia Ci radość? Napisz do mnie na ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Każda uwaga, propozycja i miła wiadomość ucieszy mnie i pomoże dalej rozwijać aplikację.',
    aboutContactBody2: 'Jeśli napotkasz błąd, spróbuj opisać go możliwie dokładnie, najlepiej łącznie z tym, co akurat robiłeś i co się stało. Dzięki temu będę mieć większą szansę znaleźć i naprawić problem w jednej z kolejnych wersji.',
    aboutContactBody3: 'Czekam na Twoje wiadomości!',
    aboutContactCopyBtn: 'Kopiuj e-mail',
    aboutContactMailBtn: 'Otwórz klienta poczty',
    aboutWebBtn: 'GitHub projektu',
    aboutSupportBtn: 'Wydania i pliki (.exe)',
    aboutCommunityTitle: 'Społeczność użytkowników LibreBar11',
    aboutCommunityBody: 'Dołącz do naszej grupy na Facebooku, gdzie znajdziesz aktualne informacje o nowych wersjach aplikacji, ważne komunikaty i kolejne nowości. Grupa służy również do dzielenia się doświadczeniami, wzajemnej pomocy oraz porad dotyczących korzystania z LibreBar11.',
    aboutCommunityBtn: 'Dołącz do grupy na Facebooku',
    aboutHelpTitle: 'Pomoc i wskazówki',
    helpDeltaLead: 'Delta (zmiana glikemii): ',
    helpDeltaBody: 'Pokazuje różnicę między aktualnym a poprzednim odczytem z sensora (np. +0,4 lub −0,3 mmol/l). Pomaga szybko ocenić tempo wzrostu lub spadku.',
    helpStaleLead: 'Wyszarzenie starych danych: ',
    helpStaleBody: 'Jeśli z sensora przez dłuższy czas nie napływają nowe dane (np. po utracie łączności), wartość na pasku i w panelu staje się szara, aby nie polegać na nieaktualnym odczycie. Domyślny limit to 10 min dla LibreLinkUp i 11 min dla Dexcom Share; można go zmienić w Ustawieniach.',
    helpBetaLead: 'Wersje testowe (beta): ',
    helpBetaBody: 'Zaznaczenie opcji w sekcji Ogólne pozwala testować nadchodzące funkcje przed oficjalnym wydaniem. Wersje beta mogą zawierać niedokończone elementy lub drobne błędy, ale zawsze rozwijane są z myślą o maksymalnej możliwej funkcjonalności. Z góry dziękuję za zgłaszanie takich uwag i opinie na GitHubie lub e-mailem.',
    helpUpdatesLead: 'Sprawdzanie aktualizacji: ',
    helpUpdatesBody: 'Aplikacja raz dziennie o 14:00 czasu lokalnego sprawdza nowe wydania na GitHubie. Nie musisz się więc o nic martwić i nie przegapisz nowej wersji. W każdej chwili możesz jednak ręcznie sprawdzić aktualizacje w zakładce "O aplikacji".',
    helpFeaturesTitle: 'Inteligentne funkcje LibreBar11',
    helpFeaturesBody:
      '• Stały podgląd bezpośrednio na pasku zadań Windows 11 – aktualną glikemię, kierunek trendu i kolorowy stan masz stale pod ręką bez otwierania przeglądarki lub telefonu.\n• Prognozowanie zmian glikemii – wyliczanie przyszłej krzywej z bieżącego trendu i wczesne ostrzeżenie jeszcze przed przekroczeniem ustawionej granicy.\n• Alarmy wizualne także na pełnym ekranie – możliwość pokazania migającego ostrzeżenia podczas oglądania wideo lub grania w trybie pełnoekranowym.\n• Inteligentne odkładanie alarmów – wyciszenie alarmu na wybraną liczbę minut albo automatycznie aż do powrotu glikemii między progi.\n• Ochrona przed nieaktualnymi danymi – automatyczne wyszarzenie wartości przy przerwie w transmisji z serwera, aby nigdy nie polegać na starym odczycie.\n• Pełna prywatność bez śledzenia – dane logowania są szyfrowane lokalnie w Windows, a aplikacja nie wysyła żadnej analityki ani telemetrii.',
    helpGeneralUpdatesTitle: 'Ogólne, motyw i język',
    helpGenAppearanceLead: 'Wygląd i motywy',
    helpGenThemeAutoDarkLight: 'Automatycznie / Ciemny / Jasny: Opcja Automatycznie przełącza między jasnym i ciemnym motywem zgodnie z systemem Windows (nigdy sama nie włącza OLED). Ciemny i Jasny ustawiają wybrany wygląd na stałe.',
    helpGenThemeOled: 'OLED: Ręcznie wybierane, czysto czarne tło (#000000) bez cieni i półprzezroczystych warstw, z łagodniejszym kontrastem tekstu i stonowanymi kolorami stanów dla ekranów OLED. Widżet na pasku zadań w zwykłym stanie nie ma widocznego tła ani ramki (kliknięcia działają normalnie).',
    helpGenFontSize: 'Rozmiar czcionki: Zmienia rozmiar tekstu (Minimalistyczny, Większy, Największy) wyłącznie wewnątrz otwartego okna aplikacji. Widżet na pasku zadań i ikona obok zegara pozostają bez zmian.',
    helpGenSeasonal: 'Motywy sezonowe: W wybrane dni roku dodaje subtelne świąteczne akcenty do wykresu i banerów (np. Boże Narodzenie lub Sylwester). Widżet na pasku zadań i ikona obok zegara nie zmieniają się.',
    helpGenAppLead: 'Język, sensor i zachowanie',
    helpGenLanguage: 'Język aplikacji: Pozwala wybrać jeden z 7 języków (Czeski, Słowacki, Polski, Angielski, Niemiecki, Hiszpański, Ukraiński) lub automatyczne wykrywanie na podstawie języka Windows (z angielskim jako zapasowym).',
    helpGenSensorDuration: 'Czas działania sensora: Określa długość pracy sensora (15 dni dla Libre 2+/3+, 14 dni dla Libre 2/3), aby dokładnie odliczać pozostały czas w stopce karty Dane. Dla sensorów Dexcom (10 dni) usługa Dexcom Share nie udostępnia danych o wieku sensora, więc odliczanie nie jest wyświetlane.',
    helpGenAutoStart: 'Uruchamiaj ze startem Windows 11: Automatycznie uruchamia LibreBar11 po zalogowaniu do systemu, aby glikemia była od razu widoczna.',
    helpGenCloseOnlyX: 'Zamykaj okno główne tylko krzyżykiem: Gdy jest włączone, okno nie zamyka się po kliknięciu poza nim, lecz pozostaje otwarte do kliknięcia ×. Otwarte okno aplikacji pozostaje wtedy zawsze widoczne na pulpicie, ale nigdy nie zasłania uruchomionych aplikacji ani okien.',
    helpGenOledShift: 'Ochrona ekranu OLED (przesunięcie widżetu): Działa niezależnie od wybranego motywu. Co 4 minuty nieznacznie przesuwa widżet na pasku zadań w siatce 3×3 (-2 / 0 / +2 px), aby zmniejszyć ryzyko wypalenia ekranu OLED. Po wyłączeniu wraca na domyślne miejsce.',
    helpGenUpdatesLead: 'Aktualizacje i nowości',
    helpGenWhatsNew: 'Podsumowanie nowości po aktualizacji: Po zainstalowaniu nowej wersji wyświetla krótką listę zmian bezpośrednio na karcie Dane.',
    includeBetaUpdatesLabel: 'Uwzględniaj wersje testowe (beta) przy sprawdzaniu aktualizacji',
    showWhatsNewLabel: 'Pokaż podsumowanie nowości po aktualizacji aplikacji',
    closeWindowOnlyWithXLabel: 'Zamykaj główne okno aplikacji tylko krzyżykiem',
    closeWindowOnlyWithXTip: 'Po włączeniu główne okno nie zamknie się po kliknięciu poza nim, lecz pozostanie w tle, dopóki nie klikniesz krzyżyka.',
    enableSeasonalThemesLabel: 'Motywy sezonowe aplikacji',
    enableSeasonalThemesTip: 'Wyświetla np. subtelne świąteczne dekoracje na wykresie i w banerach ostrzegawczych w wybrane dni roku.',
    oledPixelShiftLabel: 'Ochrona ekranu OLED (przesunięcie widżetu)',
    oledPixelShiftTip: 'Co 4 minuty przesuwa widżety razem o maksymalnie 12 px w poziomie w wolną przestrzeń i o 2–6 px w pionie zależnie od wolnego miejsca na każdym monitorze (z zapasem 2 px od krawędzi paska), aby zmniejszyć ryzyko wypalenia ekranu OLED. Działa ze wszystkimi motywami.',
    discardChangesBtn: 'Odrzuć zmiany',
    exitConfirmTitle: 'Zamknąć LibreBar11?',
    exitConfirmBody: 'Aplikacja przestanie wyświetlać glikemię na pasku zadań i w zasobniku systemowym. Czy na pewno chcesz ją zamknąć?',
    exitConfirmYes: 'Zamknij aplikację',
    exitConfirmNo: 'Zostań',
    wizTaskbarAlignNote: 'Wskazówka dot. Windows 11: Przy wyrównaniu Po lewej (domyślnym) widżet przypina się po lewej stronie wyśrodkowanych ikon, a jego pozycję ustawisz przez Przesunięcie z lewej (px) — np. obok Widżetów Windows. Przy wyrównaniu Po prawej widżet dynamicznie kotwiczy się tuż na lewo od zasobnika systemowego (dopasowując się do jego szerokości) z odstępem przez Przesunięcie z prawej (px). Widżety Windows możesz wyłączyć w Ustawienia → Personalizacja → Pasek zadań → Elementy paska zadań → Widżety.',
    wizOpenTaskbarSettingsBtn: 'Otwórz ustawienia paska zadań Windows',
    whatsNewBadge: (ver) => `Nowości w wersji ${ver}`,
    whatsNewTitle: 'Podsumowanie zmian po aktualizacji',
    whatsNewVersionHeader: (ver) => `Wersja ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Język ukraiński jako 7. język aplikacji: dodano pełną lokalizację ukraińską (Українська) wraz z ostrą flagą, automatycznym wykrywaniem języka Windows, poprawną odmianą liczebników i podpowiedziami. W kreatorze znajduje się w sekcji Więcej języków, a w Ustawieniach bezpośrednio wśród pozostałych języków.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Subtelne motywy sezonowe w głównym oknie aplikacji: w okresie świątecznym (21.12 – 30.12) na wykresie, w przeglądzie nowości i panelu aktualizacji pojawia się delikatny śnieg, gałązki świerkowe oraz świąteczne detale w banerach ostrzegawczych; w Sylwestra i Nowy Rok (31.12 – 1.01) unoszące się złote bąbelki, cienkie złote akcenty i rok nowego roku. Widżet na pasku zadań oraz ikona obok zegara pozostają bez zmian.',
          'Włączone domyślnie z możliwością wyłączenia: motywy sezonowe są domyślnie włączone i można je w dowolnym momencie wyłączyć w Ustawieniach (sekcja Ogólne, motyw i język).',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Stabilniejszy widżet na pasku zadań bez migotania: zwykłe przełączanie między oknami i aplikacjami nie wywołuje już zbędnego przestawiania widżetu, który pozostaje pewnie widoczny nad paskiem.',
          'Niezawodne alarmy i nazwy przy wielu kontach: odkładanie alarmów i predykcji, wyszarzanie starych danych oraz domyślne wyświetlanie nazwy na widżecie działają teraz prawidłowo dla wszystkich podłączonych osób naraz.',
          'Czytelniejsze błędy, bezpieczniejsze logowanie i jednolita kropka dziesiętna: przy niedostępności serwera wyświetlany jest czytelny kod błędu, podczas logowania nie można przypadkowo przełączyć usługi ani cofnąć kroku, ujednolicono minimum wyszarzenia dla Dexcom (11 min) oraz kropkę dziesiętną w opisie strzałek trendu.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Ochrona konta przed blokadą i nakładaniem się zapytań: przyciski logowania, weryfikacji i ręcznego odświeżania chronią przed przypadkowym podwójnym kliknięciem i równoległymi zapytaniami w tle; przy błędzie logowania, wymaganym potwierdzeniu lub tymczasowej blokadzie konta aplikacja czeka na działanie użytkownika i przestrzega limitów LibreLinkUp (min. 1 min) oraz Dexcom Share (5 min + 15 s).',
          'Niezawodne odkładanie niebieskiego alertu predykcyjnego: przycisk Odłóż w niebieskim banerze prawidłowo wycisza alert predykcyjny aktywnej osoby na 30 minut.',
          'Jednolity format liczb i domyślny czas wyszarzenia: zmiana wartości (delta) na widgecie używa teraz kropki dziesiętnej we wszystkich językach, a domyślny czas wyszarzenia danych ujednolicono do 10 minut (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Dokładniejszy wykres i prognoza po aktualizacji: linia prognozy zawsze płynnie łączy się z ostatnim rzeczywistym punktem wykresu, od razu po pierwszym pobraniu danych korzysta również z wcześniejszych ciągłych punktów z historii serwera, a przy braku wystarczającej ilości świeżych danych nie jest wyświetlana.',
          'Poprawne wyświetlanie imienia z serwera LibreLinkUp: imię obserwowanej osoby jest teraz prawidłowo pobierane z serwera i w nagłówku karty osoby w Ustawieniach i Kreatorze zawsze pozostaje oryginalną nazwą z serwera, nawet gdy używasz własnej nazwy w widgecie i nagłówku okna.',
          'Płynne wpisywanie własnej nazwy osoby: pole edycji nie traci już fokusu po pierwszym znaku i pozwala naturalnie wpisywać spacje między słowami.',
          'Czytelniejszy postęp aktualizacji: podczas pobierania i instalacji nowej wersji wskazówka o późniejszej aktualizacji jest ukrywana i zastępowana paskiem postępu.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Wygodniejsze formularze i logowanie: tekst zastępczy w polach znika natychmiast po kliknięciu, a w formularzach logowania można zatwierdzać klawiszem Enter. Komunikaty błędu przy pustym formularzu rozróżniają teraz LibreLinkUp i Dexcom Share oraz znikają od razu po przełączeniu usługi.',
          'Przejrzystszy Kreator dla wielu kont i Dexcom: przycisk + Dodaj kolejne konto jest teraz pod blokiem zalogowanego konta, nowe konto otwiera się pod poziomą linią bez usuwania poprzedniego, kolejny krok pokazuje wartości wszystkich kont, a własna nazwa konta Dexcom zapisuje się od razu. Do interwału odświeżania dodano wskazówki dla LibreLinkUp (1 min) i Dexcom Share (5 min), a domyślny próg wyszarzenia ustawiono na 10 min (LibreLinkUp) i 11 min (Dexcom Share).',
          'Czytelniejsza karta Dane i wykres: po usunięciu pozostałych kont etykieta #2 znika natychmiast, przełącznik 2–4 osób układa się czytelniej, podpis Czas w zakresie (12 h) mieści się w jednym wierszu, a przyszłe etykiety +30 m i +1 h na osi X są lekko wyszarzone.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Stała szerokość wszystkich przycisków przy zmianie tekstu: przyciski takie jak Sprawdź aktualizacje, Kopiuj, Zapisz, Zaloguj się czy wyciszenie alarmu utrzymują teraz szerokość dopasowaną do najdłuższego stanu w bieżącym języku, dzięki czemu nie przeskakują i nie przycinają tekstu.',
          'Szybsze odświeżanie danych po starcie i aktualizacji: aplikacja bezpiecznie zapisuje ważną sesję LibreLinkUp przez Windows DPAPI i przy chwilowym błędzie zaraz po uruchomieniu szybko ponawia próbę (po 5 i 10 s), zamiast czekać cały interwał.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Ulepszone działanie okien, widżetów i ikony w zasobniku: główne okno zawsze otwiera się skrajnie po lewej na lewym pasku, między widżetami można przełączać się jednym kliknięciem, a widżety pozostają stabilnie nad paskiem także po otwarciu menu Start lub ukrytych ikon. Przy wielu kontach zasobnik pokazuje kolorowe kółko z priorytetem, wielowierszowym opisem i listą osób.',
          'Wygodniejsze zarządzanie kontami i osobami: osoby są zgrupowane pod swoim kontem z możliwością zmiany kolejności (▲/▼) i osobną opcją nazwy na widżecie dla każdej osoby. Wszystkie zmiany ustawień zapisują się dopiero przyciskiem Zapisz, a wpisane dane przenoszą się do Kreatora.',
          'Czytelniejszy wykres i spokojniejsza predykcja: linia wykresu przerywa się przy przerwie dłuższej niż 20 min, krzywa predykcji jest bardziej konserwatywna, a stopka ma jednolity format Zaktualizowano HH:mm | Wiek odczytu: X min temu.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Czytelniejsza oś Y wykresu: siatka wraca do przejrzystych parzystych kroków co 2,0 mmol/l (40 mg/dl) zamiast niepraktycznego kroku 1,5 mmol/l.',
          'Ciaśniejsze marginesy bez sztywnego limitu: górna i dolna granica wykresu są wyliczane z rzeczywistych danych z niewielkim zapasem i bez zbędnej pustej przestrzeni; przy rzeczywistej hipoglikemii dół kotwiczy się na 2,0 mmol/l (40 mg/dl).',
          'Czystsze krawędzie siatki: etykiety położone zbyt blisko górnej lub dolnej krawędzi są ukrywane, aby uniknąć przycięcia, a granice płótna podkreślają delikatne poziome linie.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Pełna obsługa Dexcom (G6, G7, ONE+): w Kreatorze i przy dodawaniu konta w Ustawieniach możesz teraz połączyć konto Dexcom przez Dexcom Share (serwer Poza USA lub USA) z własną nazwą osoby.',
          'Dostosowanie do danych 5-minutowych Dexcom: adaptacyjne odpytywanie o nowy pomiar, natywne 7-stopniowe strzałki z ⇈ / ⇊, automatyczne ukrywanie wiersza wieku sensora oraz minimum wyszarzenia 10 min.',
          'Pomoc przy braku danych z Share: gdy Dexcom Share chwilowo nie udostępnia pomiarów, stopka wykresu wyświetla ostrzeżenie z przyciskiem ? i wskazówkami.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Ponowne logowanie bez restartu: po wylogowaniu w Ustawieniach pojawia się formularz logowania oraz przycisk uruchamiający kreator pierwszego uruchomienia. Karta Dane zostaje wyczyszczona, a widżet pokazuje dwie kreski (--); po zalogowaniu wszystko od razu wraca bez restartu aplikacji.',
          'Wygodne kopiowanie danych logowania: gdy kursor znajduje się w polu e-mail lub hasło, główne okno nie zamyka się przy przełączeniu do menedżera haseł ani przy Alt+Tab.',
          'Czytelniejsze opisy i układ przycisków alarmów: komunikaty wyciszenia precyzyjnie wyjaśniają ponowne ostrzeżenie po powrocie między progi, a w banerze niskiego i wysokiego alarmu przyciski są teraz w osobnym wierszu pod opisem.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Pełna obsługa wielu obserwowanych osób i wielu kont: możesz podłączyć jedno konto LibreLinkUp z wieloma osobami oraz kilka osobnych kont jednocześnie. Każda osoba ma odseparowane dane, historię wykresu, alarmy i własny widżet na pasku zadań z odstępem 2 px.',
          'Szybkie przełączanie osób w karcie Dane: przy 2 lub więcej osobach wiek odczytu przenosi się do stopki, a w czwartej karcie pojawia się kompaktowy przełącznik z kolorową kropką statusu. Kliknięcie widżetu otwiera bezpośrednio wybraną osobę.',
          'Zarządzanie kontami, własnymi nazwami i gotowość na Dexcom: w Ustawieniach i Kreatorze możesz dodawać/usuwać konta, ustawić nazwę z serwera lub własną oraz kontrolować widoczność na pasku zadań. Formularz jest przygotowany na przyszłą obsługę Dexcom.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Naturalniejsza 60-minutowa prognoza glikemii: krzywa prognozy i alarmy predykcyjne opierają się teraz na ważonym trendzie z ostatnich ok. 12–15 minut z płynnym tłumieniem tempa w czasie, zachowując szybką reakcję w pierwszych 15–20 minutach bez nierealistycznych skoków na horyzoncie godziny.',
          'Pełna spójność wykresu i banera: ostrzeżenie o zbliżającej się niskiej lub wysokiej glikemii wylicza czas przekroczenia dokładnie na podstawie tej samej tłumionej krzywej co wykres, a opis w pomocy alarmów predykcyjnych został doprecyzowany.',
          'Dokładniejsze obliczenia czasu w zakresie (TIR): statystyka jest teraz ważona rzeczywistym czasem z liniową interpolacją przejść przez granice, pomija luki sensora dłuższe niż 20 minut i przy braku danych wyświetla neutralne „--”.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Przejrzysty układ Ustawień: Alarmy i Alarmy predykcyjne mają teraz osobne sekcje z pomocą, Przebieg glikemii został połączony z sekcją Zakres docelowy, wykres i przebieg glikemii, a połączenie LibreLinkUp zyskało własną pomoc.',
          'Nowy tryb alarmu „Podświetl widżet” i podgląd na żywo w Kreatorze: zamiast migania widżet może podczas alarmu świecić światłem ciągłym w kolorze alertu, a oba tryby można od razu przetestować w Kreatorze.',
          'Spójne podświetlenie alarmu i kompaktowy baner: po przekroczeniu progu alarmu w kolorze alarmu pozostaje także wartość na karcie Dane oraz kropka ze strzałką w widżecie (również po odłożeniu), a górny baner alarmu zajmuje mniej miejsca.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Czytelniejsze etykiety czasu predykcji na wykresie: etykiety w prawej strefie prognozy (+30 m i +1 h) nie nachodzą już na siebie ani na linię podziału bieżącego czasu.',
          'Płynniejszy przebieg aktualizacji bez postoju na 100 %: po pobraniu nowej wersji stan od razu przełącza się na „Przygotowuję uruchomienie nowej wersji” bez zawieszania.',
          'Przejrzystsze zarządzanie kontem i usuwanie danych w Ustawieniach: sekcja połączenia oferuje teraz osobne okna potwierdzenia dla wylogowania z zachowaniem ustawień wyglądu i alarmów oraz dla pełnego usunięcia danych aplikacji z szybkim otwarciem folderu programu.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Wygodniejsza obsługa powiadomień o aktualizacji: w banerze nad wykresem możesz od razu zainstalować aktualizację, ukryć ją na bieżące otwarcie przyciskiem Później lub na stałe pominąć daną wersję z przypomnieniem o instalacji na karcie O aplikacji.',
          'Spokojniejsze komunikaty i czytelniejsza oś Y wykresu: brak połączenia pokazuje spokojny komunikat „Nawiązywanie połączenia z serwerem LibreLinkUp”, z komunikatów stanu zniknęły wielokropki, a wykres utrzymuje przejrzystą skalę od 3,0 mmol/l z ciasnym górnym marginesem.',
          'Uporządkowana pomoc, Kreator i nazwy ekranów: karta O aplikacji podsumowuje 6 kluczowych funkcji, pomoc dotycząca wersji beta i aktualizacji trafiła do Ustawień, wbudowany panel zgłasza się jako Ekran laptopa, a Kreator kończy się osobną stroną podsumowania.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Dokładniejsze prognozy bez fałszywych alarmów: obliczanie trendu opiera się teraz na wygładzonym przebiegu z ostatnich 15–20 minut (na wzór xDrip), krzywa predykcji rysuje się stabilnie na 60 minut naprzód w wydzielonej prawej strefie wykresu („Teraz”), a alarmy predykcyjne można w razie potrzeby całkowicie wyłączyć wraz z ukryciem krzywej.',
          'Bardziej elastyczne wczesne ostrzeżenia: wybierz, czy alarmy predykcyjne mają reagować na ustawione progi alarmów, czy na zakres docelowy, ustaw wyprzedzenie 10–30 minut i kliknij niebieski widżet, aby przejść bezpośrednio do wykresu; odłożenie ostrzeżenia na karcie Dane ukrywa je na 30 minut.',
          'Nowy krok Kreatora pierwszego uruchomienia: po konfiguracji standardowych alarmów pojawia się teraz osobny krok poświęcony alarmom predykcyjnym.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Płynne przewijanie na touchpadzie: przeglądanie Ustawień, pomocy i karty O aplikacji jest teraz płynne bez gwałtownego przeskakiwania na precyzyjnym touchpadzie Windows.',
          'Ujednolicone odłożenie „Odłóż” i pierwszeństwo alarmów standardowych: etykieta opcji została skrócona do „Odłóż” z jaśniejszym opisem w pomocy, a standardowy alarm ma po przekroczeniu progu zawsze pierwszeństwo przed alertem predykcyjnym.',
          'Czytelniejsze pierwsze uruchomienie: przed informacją prawną z odliczaniem najpierw pojawia się zwięzłe wyjaśnienie, jak aplikacja działa na pasku zadań i jak ją obsługiwać.',
          'Ulepszona predykcja i dokładniejsza delta: baner predykcyjny pokazuje kierunek (△ / ▽) kompaktowo w jednym wierszu, przerywana linia predykcji ma wyraźniejszy kolor bez kropki na końcu, a delta dokładniej odpowiada zmianie z 5 minut.',
          'Pewniejszy przebieg aktualizacji: pobieranie pokazuje cienki pasek postępu oraz etap weryfikacji bez zacinania się na 100 % przed restartem.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Dokładne linie alarmów na wykresie: górna pomarańczowa i dolna czerwona linia przerywana na karcie Dane odpowiadają teraz rzeczywistym progom alarmów zamiast granic zielonego zakresu docelowego.',
          'Niezawodne rozpoznawanie monitorów: wybór ekranu identyfikuje podłączone wyświetlacze po modelu i danych sprzętowych zamiast po numerze porządkowym, dzięki czemu widżet zostaje na preferowanym monitorze zewnętrznym także w trybie Tylko drugi ekran i po jego odłączeniu nie przeskakuje na inny podłączony ekran (np. telewizor).',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Płynniejsze przejście po aktualizacji i wskaźnik uruchamiania: po instalacji nowej wersji okno z komunikatem „Uruchamiam zaktualizowaną aplikację.” pozostaje widoczne aż do otwarcia nowej wersji, a przy zwykłym starcie jak najszybciej pojawia się krótka etykieta „Uruchamiam aplikację”.',
          'Niezawodne zamykanie okna nowości kliknięciem poza nim: okno z podsumowaniem nowości (oraz okno główne przy wyłączonej opcji zamykania tylko krzyżykiem) zawsze bezpiecznie się zamyka po kliknięciu poza nim, nawet jeśli otworzyło się po starcie bez aktywnego fokusu.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Jednolita ikona na pasku zadań Windows 11: przypięta ikona aplikacji pozostaje wspólna także po aktualizacjach, a przy ponownym uruchomieniu działającej już aplikacji zamiast duplikatu otwiera się istniejące okno.',
          'Szybka aktualizacja jednym kliknięciem: w panelu nowej wersji oraz w zakładce O aplikacji dodano przycisk Pobierz i zainstaluj, który weryfikuje nową wersję, zastępuje poprzedni plik i automatycznie uruchamia aplikację ponownie.',
          'Automatyczne otwarcie po aktualizacji: po zakończeniu aktualizacji od razu otwiera się główne okno z podsumowaniem nowości.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Szybsze pobieranie danych po wybudzeniu komputera: po powrocie ze snu lub hibernacji aplikacja próbuje pobrać świeży odczyt do trzech razy w pierwszych sekundach, aby nie czekać do kolejnego cyklu.',
          'Bardziej odporna komunikacja z LibreLinkUp: przy powtarzających się błędach sieci lub ograniczeniu zapytań przez serwer odstęp między próbami stopniowo się wydłuża, a chwilowa awaria połączenia nie ukrywa już zapisanego konta ani przycisku wylogowania.',
          'Ochrona odłożonych alarmów i potwierdzonych predykcji w Ustawieniach: zmiany progów, predykcji lub czasu wyszarzenia wpływają na ocenę alarmów dopiero po kliknięciu Zapisz, więc odrzucenie zmian nie kasuje aktywnego odłożenia.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Bardziej niezawodne ustawienia i uruchamianie: zapis konfiguracji jest teraz chroniony przed uszkodzeniem przy awarii, a po przeniesieniu programu do innego folderu ścieżka autostartu z systemem Windows aktualizuje się automatycznie.',
          'Dokładniejsze statystyki i natychmiastowa zmiana wyglądu: suma procentów w zakresie zawsze wynosi dokładnie 100 %, wygląd ikony i widżetu aktualizuje się od razu jeszcze przed pierwszym pomiarem oraz przy automatycznej zmianie motywu Windows, a zamknięcie okna przez Alt+F4 niezawodnie przywraca wykrywanie pełnego ekranu.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Wyświetlanie delty na pasku: w sekcji Właściwości widżetu dodano opcję Pokazuj deltę (zmianę glikemii), która obok wartości na pasku zadań pokazuje liczbową różnicę względem poprzedniego pomiaru bez zwiększania wysokości widżetu.',
          'Pomoc kontekstowa (?): przy nagłówku sekcji Właściwości widżetu znajdziesz teraz przejrzystą pomoc dla wszystkich opcji wyglądu i rozmieszczenia widżetu.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Alarmy predykcyjne: aplikacja analizuje bieżące nachylenie krzywej i z wyprzedzeniem ostrzega niebieskim tłem widżetu na pasku oraz banerem na karcie Dane z przyciskiem Potwierdź, jeśli glikemia zmierza do przekroczenia progu niskiego lub wysokiego w wybranym horyzoncie predykcji (5–30 min).',
          'Przerywana linia predykcji na wykresie: przy świeżych danych za ostatnim punktem na wykresie rysuje się niebieska przerywana linia prognozy z pustym kółkiem na końcu zgodnie z ustawionym horyzontem.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Ujednolicone wyświetlanie alarmów: widżet oraz ikona przy zegarze zawsze świecą kolorem aktywnego alarmu, a po wyłączeniu migania znika także baner alarmu w oknie głównym oraz dezaktywowane są pozostałe opcje w sekcji Alarmy.',
          'Ochrona aktywnego odłożenia alarmu: edycja pól w Ustawieniach przed zapisaniem ani zmiana jednostek nie anulują już trwającego odłożenia, po zapisaniu progów zostaje ono zachowane dla tego samego kierunku alarmu, a po odłożeniu lub wygaśnięciu widżet natychmiast poprawnie chowa się także przy aplikacjach pełnoekranowych.',
          'Stabilniejsze działanie po wybudzeniu komputera i przy utracie połączenia: po wybudzeniu z uśpienia od razu pobierane są świeże dane i przeliczana jest pozycja widżetu, ikona przy zegarze zachowuje komunikat błędu sieci bez konieczności ponownego logowania, a Kreator pierwszego uruchomienia nie zamyka się przy zmianie monitora.',
          'Dokładniejsze obliczenia i obsługa progów: zmiana czasu działania sensora (14 lub 15 dni) od razu aktualizuje pozostały czas bieżącego sensora, podwójne strzałki trendu (↑↑ / ↓↓) pozostają spójne również przy starszym odczycie, a ręczna zmiana dolnego progu od razu koryguje powiązany próg górny.',
          'Płynniejsze rysowanie wykresu glikemii: krzywa na karcie Dane znów rysuje się jako gładka linia bez poszarpanych załamań przy odczytach minutowych i bez wykraczania poza rzeczywiste wartości.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Ujednolicony rozmiar czcionki opisów wyjaśniających w całym Kreatorze pierwszego uruchomienia dla lepszej czytelności.',
          'Dodano końcową wskazówkę na ostatnim kroku Kreatora z zaleceniem późniejszego przejrzenia szczegółowych opcji i opisów w Ustawieniach.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Poprawka logiki odłożenia alarmu: opcja „Odłóż do kolejnego przekroczenia progu alarmu” pozostaje teraz niezawodnie odłożona nawet przy wahaniach lub powtórzeniu tej samej wartości za progiem i ostrzeże ponownie dopiero po powrocie do normy i kolejnym przekroczeniu progu (po utracie i wyszarzeniu danych odłożenie zostaje bezpiecznie wyczyszczone).',
          'Zmiana nazwy przycisku i opcji menu na „Odłóż do kolejnego przekroczenia progu alarmu” z zawijaniem tekstu w banerze.',
          'Przejrzystsza sekcja Alarmy w Ustawieniach (opcja migania na górze, przy jej wyłączeniu progi zostają wyszarzone) oraz nowa pomoc kontekstowa (?) bezpośrednio przy nagłówku Alarmy.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Podsumowanie nowości po aktualizacji wyświetla teraz wyłącznie zmiany z wersji nowszych niż poprzednio zainstalowana wersja, przejrzyście pogrupowane według numeru wersji od najnowszej.',
          'Lista nowości pozostaje widoczna, dopóki nie potwierdzisz jej przyciskiem bezpośrednio w panelu (zamknięcie okna krzyżykiem lub kliknięciem poza nim nie ukryje jej na stałe).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Nowa opcja w Ustawieniach „Zamykaj główne okno aplikacji tylko krzyżykiem”, dzięki której okno po kliknięciu poza nim pozostaje otwarte w tle, a po ewentualnym przesunięciu myszą ponownie kotwiczy się nad paskiem przy kolejnym otwarciu.',
          'Bezpieczne automatyczne zamykanie otwartych okien przy odłączeniu monitora, zmianie rozdzielczości lub uśpieniu komputera.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Płynniejsze otwieranie głównego okna oraz menu alarmu bezpośrednio nad paskiem zadań bez krótkiego mignięcia w lewym górnym rogu ekranu po kliknięciu widżetu, podczas aktywnego alarmu lub z menu kontekstowego ikony w zasobniku.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Poprawione obliczanie rozszerzonych strzałek trendu (↑↑ / ↓↓) zgodnie z metodologią xDrip+ oraz ujednolicenie ich wyświetlania na wykresie, widżecie na pasku zadań i w podpowiedzi ikony w zasobniku.',
          'Niebieskie wyróżnienie wierszy ↑↑ / ↓↓ w tabeli pomocy strzałek trendu, ścisłe porównywanie wersji podczas sprawdzania aktualizacji oraz ulepszona zakładka O aplikacji z osobnym przyciskiem Pobierz nową wersję i czyszczeniem wyniku po zamknięciu okna.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Wybór żywotności sensora (15 dni dla Libre 2+/3+ lub 14 dni dla Libre 2/3) w Ustawieniach i Kreatorze, dokładne odliczanie ostatniego dnia w godzinach i minutach oraz stan „Sensor: zakończył się” z wyszarzeniem i wyciszeniem alarmów.',
          'Wyciszenie alarmów dla starych danych, data przy starszej aktualizacji, powiązanie minimum wyszarzenia z interwałem odświeżania, ochrona Kreatora przed zamknięciem, polskie komunikaty błędów sieciowych LibreLinkUp oraz ulepszenia przycisku Zapisz i podpowiedzi ikony w zasobniku (w tym ↑↑ / ↓↓).',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Przejrzystszy wynik ręcznego sprawdzania aktualizacji w zakładce O aplikacji (z informacją o dostępnej wersji testowej dla użytkowników kanału stabilnego) oraz zmiana nazwy domyślnego trybu strzałek trendu na „Standardowy”.',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Nowa sekcja Ustawień „Przebieg glikemii” z wyborem sposobu wyświetlania strzałek trendu (Standardowy 5-stopniowy vs. Rozszerzony 7-stopniowy ze strzałkami ↑↑ / ↓↓ przy szybkiej zmianie > 2,5 mmol/l w 15 min), zawężony interwał odświeżania danych do 1–5 minut oraz zintegrowany panel pomocy kontekstowej (?) bezpośrednio w Ustawieniach.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Czyszczenie komunikatu po ręcznym sprawdzaniu aktualizacji w zakładce O aplikacji przy zamknięciu, ukryciu lub zminimalizowaniu okna.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Niezawodne codzienne sprawdzanie aktualizacji o 14:00 (również po wybudzeniu ze snu i z obsługą wersji beta), ciche powiadomienie z listą zmian bezpośrednio w zakładce Dane, natychmiastowa weryfikacja zmiany kanału beta oraz bezpośrednie pobieranie najnowszej wersji.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Wybór konkretnego ekranu dla widżetu w Ustawieniach i Kreatorze (Ekran 1, Ekran 2…) z zachowaniem wyboru odłączonego monitora oraz płynne przełączanie między monitorami o różnym skalowaniu DPI.',
          'Otwieranie głównego okna, wykresu i nowości bezpośrednio nad aktywnym widżetem, płynny ruch kursora myszy bez przycięć oraz niezależne ukrywanie przy grach i wideo na pełnym ekranie.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Opcja „Wyrównanie widżetu na pasku” (Po lewej / Po prawej) z oddzielnym odstępem z lewej i z prawej strony (0–7680 px) oraz ujednolicenie nazwy opcji „Wyświetlanie widżetu”.',
        ],
      },
    ],
    whatsNewDismissBtn: 'Rozumiem, pokaż wykres',
    err920: 'Usługa LibreLinkUp wymaga nowszej wersji klienta (status 920). Zaktualizuj LibreBar11 do najnowszej wersji.',
    errInvalidTimestamp: 'Czas pomiaru z serwera jest nieprawidłowy lub go brakuje. Zachowano ostatni poprawny odczyt.',
    liveNoDataLabel: 'Brak danych z sensora',
    checkUpdatesBtn: 'Sprawdź aktualizacje',
    btnDownloadNewVersion: 'Pobierz i zainstaluj',
    updateBtnInstall: 'Zainstaluj',
    updateBtnLater: 'Później',
    updateBtnSkipVersion: 'Pomiń tę wersję',
    updateSkippedLaterHint: 'Aktualizację możesz uruchomić później w dowolnym momencie na karcie O aplikacji.',
    updateStatusDownloading: (pct) => `Pobieranie aktualizacji (${pct} %)`,
    updateStatusVerifying: 'Przygotowuję uruchomienie nowej wersji',
    updateStatusRestarting: 'Uruchamiam aplikację ponownie',
    updateInstallError: 'Nie udało się ukończyć aktualizacji. Pobierz i zainstaluj nową wersję ręcznie ze strony projektu na GitHubie.',
    updatePanelHeadline: (ver) => `Dostępna jest aktualizacja do wersji ${ver}.`,
    updatePanelChangesIntro: 'Ta wersja zawiera następujące zmiany:',
    updatePanelFallbackNote: 'Zawiera nowe ulepszenia, optymalizacje i poprawki błędów.',
    updateSimResultStable: '✓ Kanał stabilny · repozytorium frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Kanał beta (z Pre-release) · repozytorium frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Używasz najnowszej wersji (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Używasz najnowszej wersji głównej (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ Dostępna jest wersja testowa ${betaVer}. Aby ją wypróbować, włącz w Ustawieniach uwzględnianie wersji testowych (beta).`,
    updateAvailable: (ver) => `★ Nowa wersja do pobrania: ${ver}`,
    startupInfoTitle: 'Jak LibreBar11 działa na pasku zadań',
    startupInfoBody:
      'Po zakończeniu konfiguracji LibreBar11 będzie działać dyskretnie bezpośrednio na pasku zadań Windows 11 i w zasobniku obok zegara.\n\n• Kliknij widżet lub ikonę przy zegarze lewym przyciskiem myszy, aby otworzyć podgląd, wykres i ustawienia.\n• Kliknij prawym przyciskiem myszy ikonę przy zegarze, aby otworzyć szybkie menu odświeżania danych, ustawień lub zamknięcia.\n• Podczas oglądania wideo lub grania na pełnym ekranie widżet ukrywa się automatycznie.',
    startupInfoContinueBtn: 'Dalej',
    disclaimerModalTitle: 'Ważna informacja przed pierwszym użyciem',
    disclaimerModalBody: 'LibreBar11 nie jest wyrobem medycznym, a wyświetlane wartości mogą być opóźnione lub niedostępne. Nigdy nie dawkuj insuliny na ich podstawie – przed każdą decyzją terapeutyczną zawsze sprawdź wynik w oficjalnej aplikacji, czytniku lub glukometrze. Twoje dane logowania służą wyłącznie do bezpośredniego połączenia z usługami LibreLinkUp i Dexcom Share i nie są nigdzie wysyłane.',
    disclaimerModalButton: 'Rozumiem i akceptuję',
    disclaimerModalCountdownButton: (sec) => `Rozumiem i akceptuję (${sec} s)`,
    legalTitle: 'Nota prawna, prywatność i wyłączenie odpowiedzialności',
    legalMedicalLead: 'Ostrzeżenie medyczne: ',
    legalMedicalBody: 'LibreBar11 to niezależne narzędzie informacyjne przeznaczone wyłącznie do poglądowego wyświetlania danych i nie jest certyfikowanym wyrobem medycznym. Aplikacja nie zastępuje oficjalnej aplikacji FreeStyle LibreLink ani Dexcom, czytnika/odbiornika ani profesjonalnej porady lekarskiej. Wyświetlane wartości są pobierane z usług LibreLinkUp oraz Dexcom Share i mogą być opóźnione, niekompletne lub niedostępne z powodu awarii sieci lub usług podmiotów trzecich. Nigdy nie używaj danych z tej aplikacji jako jedynej podstawy do podejmowania decyzji terapeutycznych lub dawkowania insuliny – przed każdą decyzją medyczną zawsze zweryfikuj poziom glukozy za pomocą oficjalnej aplikacji (FreeStyle LibreLink lub Dexcom), czytnika/odbiornika lub glukometru. Autor aplikacji nie ponosi żadnej odpowiedzialności za ewentualny uszczerbek na zdrowiu ani inne szkody wynikające z korzystania z tego oprogramowania lub polegania na wyświetlanych przez nie danych.',
    legalPrivacyLead: 'Prywatność i bezpieczeństwo danych: ',
    legalPrivacyBody: 'Aplikacja działa wyłącznie lokalnie na Twoim komputerze. Twoje dane logowania do konta LibreLinkUp ani dane zdrowotne nie są wysyłane ani przechowywane na żadnych serwerach autora ani podmiotów trzecich (poza bezpośrednim uwierzytelnianiem i komunikacją z oficjalną usługą LibreLinkUp).',
    legalTrademarksLead: 'Znaki towarowe: ',
    legalTrademarksBody: 'LibreBar11 jest projektem niezależnym i nie jest w żaden sposób powiązany, sponsorowany, zatwierdzony ani wspierany przez firmy Abbott Laboratories, Dexcom, Inc. lub Microsoft Corporation. FreeStyle, Libre, LibreLink oraz LibreLinkUp są znakami towarowymi grupy spółek Abbott; Dexcom oraz Dexcom Share są znakami towarowymi firmy Dexcom, Inc.; Windows jest znakiem towarowym firmy Microsoft Corporation. Użycie tych nazw służy wyłącznie do określenia kompatybilności technicznej.',
    legalAiLead: 'Przejrzystość wykorzystania AI (AI Act): ',
    legalAiBody: 'Zgodnie z wymogami przejrzystości dotyczącymi sztucznej inteligencji informujemy, że tłumaczenia na języki inne niż czeski oraz wybrane fragmenty kodu aplikacji powstały przy wsparciu generatywnej AI. Wszystkie treści zostały sprawdzone i przetestowane przez autora; przepraszamy za ewentualne drobne niedokładności językowe.',
    wizTitle: 'Kreator pierwszego uruchomienia',
    wizStep1Title: 'Witamy w LibreBar11',
    wizStep1Sub: 'Wybierz język, motyw, jednostki oraz uruchamianie z systemem Windows.',
    wizAiLangDisclaimer: 'Uwaga: Wersje językowe poza czeską powstały z pomocą sztucznej inteligencji. Przepraszamy za ewentualne drobne niedokładności.',
    wizContinueLogin: 'Przejdź do logowania',
    wizStep2Title: 'Połączenie z kontem LibreLinkUp',
    wizStep2Sub: 'Podaj dane logowania konta obserwującego (Follower).',
    wizRegionNote: 'Serwer jest wybierany automatycznie na podstawie Twojego konta. Zmieniaj tę opcję tylko wtedy, gdy wiesz, że Twoje konto jest zarejestrowane w innym regionie.',
    wizConnectBtn: 'Połącz i pokaż wynik',
    wizBack: 'Wstecz',
    wizStep3Title: 'Gotowe! Wynik jest już na pasku',
    wizStep3Sub: 'Aplikacja działa już na pasku Windows 11. Możesz przejść przez 4 krótkie kroki konfiguracji (w tym alarmy predykcyjne) lub zacząć korzystać od razu.',
    wizStartTourBtn: 'Dostosuj ustawienia (4 kroki)',
    wizFinishNowBtn: 'Zakończ teraz',
    wizStep4Title: 'Krok 1/4 · Właściwości widżetu',
    wizStep4Sub: 'Zmiany widać od razu na pasku – porównaj rozmiar Kompaktowy i Standardowy.',
    wizStaleGrayNote: 'Jak najlepiej ustawić: jeśli z serwera dłużej nie napłynie nowy odczyt, widżet stanie się szary, a alarmy zostaną wstrzymane, aby nie polegać na nieaktualnej wartości. Dla LibreLinkUp (dane co 1 min) zalecamy 10 min, a dla Dexcom Share (dane co 5 min) co najmniej 11 min, aby krótkie opóźnienie nie powodowało niepotrzebnego wyszarzenia. Minimum to zawsze Interwał odświeżania + 1 min.',
    wizStep5Title: 'Krok 2/4 · Zakres docelowy i alarmy',
    wizStep5Sub: 'Zakres docelowy służy do obliczania TIR (% czasu w zakresie docelowym) i wizualnego wyróżnienia na wykresie; alarmy uruchamiają miganie lub podświetlenie widżetu na pasku.',
    wizStep6Title: 'Krok 3/4 · Alarmy predykcyjne',
    wizStep6Headline: 'Alarmy predykcyjne',
    wizStep6Sub: 'LibreBar11 potrafi na podstawie aktualnego trendu przewidzieć zbliżające się przekroczenie granicy, zanim do niego dojdzie. Wybierz, czy chcesz korzystać z krzywej predykcji na wykresie i wczesnych ostrzeżeń, oraz ustaw wyprzedzenie.',
    wizStep7Title: 'Krok 4/4 · Wykres i odświeżanie',
    wizStep7Sub: 'Dopasuj długość wykresu, interwał odświeżania oraz pokazywanie imienia w nagłówku.',
    wizPollIntervalNote: 'LibreLinkUp wysyła dane co 1 minutę (zalecane 1 min). Dexcom Share wysyła dane co 5 minut (zalecane 5 min — częstsze odpytywanie nie dostarczy nowych odczytów).',
    dataFooterFillCreds: 'Połącz konto w zakładce Ustawienia.',
    errMissingCredsLlu: 'Wpisz e-mail i hasło do konta LibreLinkUp.',
    errMissingCredsDexcom: 'Wpisz nazwę użytkownika i hasło do konta Dexcom Share.',
    wizUpdateDetailsBtn: 'Zaktualizuj dane',
    wizStep8Title: 'Podstawowa konfiguracja gotowa',
    wizStep8Sub: 'Aplikacja LibreBar11 jest gotowa do codziennego używania.',
    wizStep8FinishBtn: 'Zakończ kreatora i pokaż wykres',
    wizFinalSettingsNote: 'Podstawowa konfiguracja jest już gotowa. Kreator pomógł ustawić najważniejsze elementy, ale aplikacja oferuje znacznie więcej. Zalecam więc późniejsze przejrzenie poszczególnych pozycji w Ustawieniach, gdzie znajdziesz dodatkowe opcje personalizacji wraz z ich dokładniejszym opisem.',
    wizNext: 'Dalej',
    wizFinishBtn: 'Zakończ kreator',
    wizMoreLanguages: 'Więcej języków',
    langAutoFmt: (d) => `Automatycznie (${d})`,
    trend1: 'Szybko spada',
    trend2: 'Lekko spada',
    trend3: 'Stabilny',
    trend4: 'Lekko rośnie',
    trend5: 'Szybko rośnie',
    secGlycemicCourse: 'Przebieg glikemii',
    trendArrowModeLabel: 'Wyświetlanie strzałek trendu',
    trendModeOfficial: 'Standardowy',
    trendModeExtended: 'Rozszerzone',
    trendExtUpFast: 'Szybko rośnie',
    trendExtUp: 'Rośnie',
    trendExtDown: 'Spada',
    trendExtDownFast: 'Szybko spada',
    helpTopicTooltip: 'Pomoc dotycząca ustawienia',
    btnBackToSettings: '← Powrót do ustawień',
    helpTrendTitle: 'Wyświetlanie strzałek trendu',
    helpTrendOfficialLead: 'Standardowy (5-stopniowa skala FreeStyle Libre)',
    helpTrendOfficialBody: 'Wyświetla dokładnie taką strzałkę trendu i opis, jakie wysyła sensor przez LibreLinkUp (↑, ↗, →, ↘, ↓). Pojedyncza strzałka ↑ lub ↓ oznacza zmianę powyżej ±1,7 mmol/l w ciągu 15 minut.',
    helpTrendExtendedLead: 'Rozszerzone (7-stopniowa skala ze strzałkami ↑↑ i ↓↓)',
    helpTrendExtendedBody: 'Przy bardzo szybkiej zmianie glikemii (powyżej +2,5 mmol/l lub poniżej −2,5 mmol/l w 15 minut) aplikacja dzieli najszybszy trend na zwykły wzrost/spadek (↑ / ↓) oraz szybką zmianę (↑↑ / ↓↓). Strzałki ↑↑ / ↓↓ pojawiają się tylko przy świeżym odczycie i potwierdzonym tempie z ostatnich 5–20 minut.',
    helpTrendTableTitle: 'Przegląd 7-stopniowej skali w trybie rozszerzonym:',
    helpTrendColArrow: 'Strzałka',
    helpTrendColMeaning: 'Znaczenie',
    helpTrendCol15Min: 'Zmiana w 15 min',
    helpTrendColPerMin: 'Tempo / min',
    helpTrendRangeFmt: (from, to) => `${from} do ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Interwał odświeżania danych (1–5 min)',
    helpPollRecLead: 'Zalecany interwał: 1 minuta',
    helpPollRecBody: 'Sensory FreeStyle Libre 2+ aktualizują pomiar glikemii co minutę (interwał 1 min zapewnia najświeższe dane). Konta Dexcom Share są odpytywane automatycznie mniej więcej co 5 minut zgodnie z czasem ostatniego pomiaru.',
    helpPollWhenLead: 'Kiedy wybrać 2–5 minut',
    helpPollWhenBody: 'Dłuższy interwał oszczędza transfer danych przy połączeniu przez hotspot mobilny, ogranicza liczbę zapytań przy używaniu kilku aplikacji monitorujących naraz lub zmniejsza aktywność sieciową na baterii.',
    helpPollMaxLead: 'Dlaczego maksimum to 5 minut',
    helpPollMaxBody: 'Przerwa dłuższa niż 5 minut mogłaby znacząco opóźnić powiadomienie o szybkiej zmianie glikemii i pogorszyć dokładność wyznaczania rozszerzonych strzałek ↑↑ / ↓↓.',
    helpStaleTitle: 'Wyszarz stare dane po (min)',
    helpStaleRuleLead: 'Dlaczego minimum jest zawsze o 1 minutę wyższe niż interwał odświeżania',
    helpStaleRuleBody: 'Jeśli interwał odświeżania danych w sekcji poniżej wynosi na przykład 5 minut, kolejna wartość jest oczekiwana po 5 minutach. Gdyby wyszarzenie następowało wcześniej, odczyt niepotrzebnie szarzałby jeszcze przed kolejną zwykłą aktualizacją glikemii. Minimalny czas wyszarzenia to dlatego zawsze Interwał odświeżania + 1 minuta (np. dla interwału 1 min minimum to 2 min, dla 5 min minimum to 6 min itd.).',
    helpStaleEffectLead: 'Co dzieje się po przekroczeniu limitu',
    helpStaleEffectBody: 'Gdy tylko ostatni znany odczyt jest starszy niż ustawiony limit, wartość na pasku, w zasobniku i w głównym oknie staje się szara, a wizualne alarmy i miganie zostają wstrzymane do nadejścia świeżego pomiaru z sensora.',
    helpAlarmsTitle: 'Alarmy i tryby odłożenia',
    helpAlarmsTargetLead: 'Zakres docelowy vs. progi alarmów',
    helpAlarmsTargetB1: 'Zakres docelowy określa kolorowy pas na wykresie, zielony stan wartości glikemii i statystykę TIR (czas w zakresie), ale sam w sobie nie uruchamia alarmu.',
    helpAlarmsTargetB2: 'Progi alarmów są całkowicie niezależne — możesz ustawić je tuż przed granicami zakresu docelowego (np. jako wczesne ostrzeżenie przed spadkiem/wzrostem) lub z zapasem poza nim.',
    helpAlarmsSnoozeLead: 'Jak działa odłożenie alarmu',
    helpAlarmsSnoozeB1: 'Czasowe odłożenie (np. 15 min): wycisza alarm na ustawioną liczbę minut. Po upływie tego czasu alarm uruchomi się ponownie, jeśli glikemia nadal jest poza ustawionym progiem alarmu.',
    helpAlarmsSnoozeB2Mmol: 'Odłóż – wycisza bieżący alarm do chwili, gdy glikemia wróci z powrotem pomiędzy progi alarmów, a następnie ponownie przekroczy próg alarmu.',
    helpAlarmsSnoozeB2Mgdl: 'Odłóż – wycisza bieżący alarm do chwili, gdy glikemia wróci z powrotem pomiędzy progi alarmów, a następnie ponownie przekroczy próg alarmu.',
    helpAlarmsSnoozeB3: 'Bezpieczny reset po utracie danych: jeśli nastąpi utrata sygnału i dane zostaną wyszarzone (lub skończy się sensor), odłożenie alarmu wyczyści się automatycznie, aby po odzyskaniu łączności stan krytyczny znów ostrzegł na czas.',
    helpAlarmsChecksLead: 'Znaczenie opcji alarmów',
    helpAlarmsChecksB1: 'Używaj alarmów i tryb wyświetlania — głównym polem włączasz lub wyłączasz standardowe alarmy (po wyłączeniu znika również baner alarmu i wyłączają się opcje w sekcji Alarmy). Możesz wybrać tryb Migaj po przekroczeniu progu alarmu (widżet miga przerywanie) lub Podświetl widżet po przekroczeniu progu alarmu (widżet świeci ciągle w kolorze alertu bez migania).',
    helpAlarmsChecksB2: 'Wyświetlanie przy aplikacji na pełnym ekranie — pozwala tymczasowo pokazać migający lub podświetlony widżet z alarmem także nad wideo lub grą pełnoekranową, gdy alarm jest aktywny.',
    helpAlarmsChecksB3: 'Pozostaw obramowanie widżetu przy czasowym odroczeniu alarmu — pozostawia kolorową ramkę wokół widżetu podczas minutowego odłożenia, aby było widać, że alarm jest jedynie tymczasowo wstrzymany.',
    helpAlarmsChecksB4: 'Używaj alarmów predykcyjnych — analizują ważony trend glikemii z ostatnich ok. 12–15 minut i rysują na wykresie 60-minutową prognozę ze stopniowym tłumieniem w czasie w prawej strefie za linią „Teraz”. Jeśli krzywa zmierza do przekroczenia wybranej granicy w ustawionym czasie wyprzedzenia, widżet podświetli się na niebiesko (kliknięcie otwiera od razu wykres), a na karcie Dane pojawi się alert z możliwością Odłożenia na 30 minut.',
    helpAlarmsChecksB5: 'Uruchamiaj alarm predykcyjny według & wyprzedzenie — wybierz, czy prognoza odnosi się do progów alarmów, czy zakresu docelowego, oraz ustaw wyprzedzenie ostrzeżenia (10, 15, 20 lub 30 min).',
    helpPredictiveTitle: 'Alarmy predykcyjne',
    helpPredictiveMainLead: 'Używaj alarmów predykcyjnych',
    helpPredictiveMainBody: 'Opiera się na ważonym trendzie ostatnich pomiarów (ok. 12–15 minut) i rysuje w prawej strefie za linią „Teraz” prognozę na 60 minut naprzód ze stopniowym tłumieniem w czasie, aby reagować wcześnie na początku i nie przewidywać nierealnych skrajności po godzinie. Jeśli ta krzywa zmierza do przekroczenia wybranej granicy w ustawionym wyprzedzeniu, widżet podświetli się na niebiesko (kliknięcie otwiera od razu wykres), a na karcie Dane pojawi się alert z możliwością Odłożenia na 30 minut. Po wyłączeniu ukrywa się też krzywa predykcji na wykresie, a standardowy alarm ma zawsze pierwszeństwo.',
    helpPredictiveSourceLead: 'Uruchamiaj alarm predykcyjny według',
    helpPredictiveLeadLead: 'Ostrzegaj z wyprzedzeniem (10–30 min)',
    helpPredictiveLeadBody: 'Określa, ile minut przed prognozowanym przekroczeniem wybranej granicy ma pojawić się niebieskie ostrzeżenie predykcyjne.',
    helpPredictiveEnableTitle: 'Używaj alarmów predykcyjnych',
    helpPredictiveEnableBody: 'Włącza krzywą predykcji na wykresie oraz wczesne powiadomienia o zbliżającej się wysokiej lub niskiej glikemii obliczone na podstawie bieżącego trendu. Po wyłączeniu krzywa predykcji nie jest wyświetlana na wykresie, a aplikacja ostrzeże dopiero po faktycznym przekroczeniu progu alarmu.',
    helpPredictiveSourceTitle: 'Uruchamiaj alarm predykcyjny według',
    helpPredictiveSourceBody: 'Określa, względem jakich granic oceniana jest prognoza. Obie opcje pobierają wartości ustawione przez Ciebie w sekcji Ustawienia – albo progi wysokiego i niskiego alarmu, albo granice zakresu docelowego.',
    helpWidgetTitle: 'Właściwości widżetu',
    helpWidgetDisplayLead: 'Położenie i wygląd na pasku zadań',
    helpWidgetB1: 'Wyświetlanie widżetu i ekran – określa, czy glikemia ma być pokazywana na pasku zadań, przy zegarze, czy w obu miejscach jednocześnie, oraz na którym monitorze.',
    helpWidgetB2: 'Wyrównanie i przesunięcie – przypina widżet do lewej krawędzi paska lub po prawej stronie, tuż na lewo od obszaru powiadomień, z możliwością przesunięcia widżetu o kilka pikseli według własnych preferencji.',
    helpWidgetB3: 'Rozmiar i obramowanie – wybiera standardową lub kompaktową wysokość widżetu na pasku oraz grubość jego ramki.',
    helpWidgetContentLead: 'Dane wyświetlane w widżecie',
    helpWidgetB4: 'Pokaż jednostkę – dodaje obok wartości glikemii etykietę jednostki (mmol/l lub mg/dl).',
    helpWidgetB5: 'Pokazuj deltę (zmianę glikemii) – wyświetla w widżecie na pasku zadań liczbową różnicę względem poprzedniego pomiaru (np. +0,2 lub −0,3).',
    helpWidgetB6: 'Pokaż wiek odczytu i format – pokazuje za strzałką trendu czas od ostatniego pomiaru w minutach lub sekundach.',
    helpWidgetB7: 'Wyszarzaj tekst przy starym odczycie – po przekroczeniu limitu braku nowych danych widżet staje się szary, a ewentualne alarmy wizualne i miganie zostają wstrzymane do nadejścia świeżego odczytu z sensora.',
    errNetworkConnection: 'Nawiązywanie połączenia z serwerem LibreLinkUp',
    wizActiveTooltip: 'Aby używać aplikacji, ukończ kreator pierwszego uruchomienia',
  },
  en: {
    tabData: 'Data',
    tabSettings: 'Settings',
    tabAbout: 'About',
    current: 'Current',
    change: 'Change',
    inRangeTitle: 'In Range',
    readingAge: 'Reading Age',
    inTargetRange: 'In target range',
    belowTargetRange: 'Below target range',
    aboveTargetRange: 'Above target range',
    olderThanMin: (m) => `Older than ${m} min`,
    chartTrendTitle: (h, low, high, unit) => `${h}-hour trend · Target range ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Updated ${time}`,
    dataFooterSensorDay: (day, total) => `Sensor: day ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Sensor: day ${day}/${total} · SN ${sn}` : `Sensor: day ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Sensor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Sensor: ${rem} · SN ${sn}` : `Sensor: ${rem}`),
    dataFooterSensorExpired: 'Sensor: expired',
    sensorRemHr1: (n) => `${n} hour left`,
    sensorRemHr2_4: (n) => `${n} hours left`,
    sensorRemHr5Plus: (n) => `${n} hours left`,
    sensorRemMin1: (n) => `${n} minute left`,
    sensorRemMin2_4: (n) => `${n} minutes left`,
    sensorRemMin5Plus: (n) => `${n} minutes left`,
    alarmLowTitle: 'Low glucose alarm',
    alarmHighTitle: 'High glucose alarm',
    snoozeAlarm: 'Snooze',
    snoozeUntilNormalSub: 'The alarm will alert again only after returning between the configured alarm thresholds and crossing a threshold again',
    snoozeForMin: (m) => `Snooze alarm for ${m} min`,
    btnSnoozeMinutesShort: (m) => `Snooze ${m} min`,
    snoozeForMinSub: 'Alerts again if reading remains past the alarm threshold',
    openApp: 'Open LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Alarm is snoozed until the next alarm threshold crossing.',
    alarmPersonLabel: (name) => `Person: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarm snoozed until ${u} (alerts again in ~${r} min).`,
    alarmBlinkingBanner: 'Alarm is active. Snooze it for the configured duration or until an alarm threshold is crossed again.',
    alarmBannerSolidSub: 'Alarm is active (widget is lit). Snooze it for the configured duration or until an alarm threshold is crossed again.',
    btnSignIn: 'Sign in',
    btnLaunchWizard: 'Run setup wizard',
    predictiveBannerLow: (val, unit, min) => `▽ Low glucose prediction (approx. ${val} ${unit} in ${min} min)`,
    predictiveBannerHigh: (val, unit, min) => `△ High glucose prediction (approx. ${val} ${unit} in ${min} min)`,
    predictiveBannerSub: 'Snoozing hides this warning for 30 minutes. If an alarm threshold is crossed, the standard alarm triggers as usual.',
    chartNowLabel: 'Now',
    confirmBtn: 'Confirm',
    secConnectionTitle: 'Connected accounts & profiles',
    helpConnectionTitle: 'Connected accounts & profiles',
    helpConnectionLead: 'Multiple accounts, profiles & password security',
    helpConnectionBody:
      "FreeStyle Libre (LibreLinkUp): Enter the login credentials for a follower account (LibreLinkUp). One follower account can monitor multiple people at once.\n\nDexcom (G6, G7, ONE+): Enter your primary Dexcom account credentials (username, email, or phone) with Share enabled and at least one Follow subscriber invited.\n\nAll passwords are encrypted locally using Windows Data Protection (DPAPI) and sent only directly to the provider's official servers.",
    helpConnectionOptionsLead: 'Display, order, and account management',
    helpConnectionB1: 'Show widget on taskbar – toggles displaying that person\'s glucose directly on the Windows taskbar (at least one person must stay visible).',
    helpConnectionB2: 'Show person\'s name in widget – shows a short name or custom nickname right next to the glucose reading on the taskbar, making it easier to tell multiple people apart.',
    helpConnectionB3: 'Order of people (▲ / ▼) – arrows (shown when multiple people are connected) let you reorder entries both in the list and left-to-right on the taskbar.',
    helpConnectionB4: 'Show name in top bar – displays the currently selected person\'s name in the header of the open app window.',
    helpConnectionB5: 'Sign out – removes saved credentials from this computer while keeping your appearance, widget, and alarm settings, then takes you back to sign in.',
    helpConnectionB6: 'Clear app data – completely deletes saved credentials, all settings, and reading history, and disables starting with Windows. The LibreBar11.exe file stays on disk (the dialog lets you open its folder to delete it manually).',
    helpConnectionB7: 'Launch first-run wizard – button (visible when no account is connected) restarts the setup wizard to walk through language, theme, connection, and alarms step by step.',
    dataFooterUpdatedWithAge: (t, a) => `Updated ${t} | Reading age: ${a}`,
    settingsAccountsTitle: 'Connected accounts',
    settingsProfilesTitle: 'Monitored people',
    settingsAddAccountBtn: '+ Add another account',
    settingsAddAccountShortBtn: '+ Add account',
    settingsRemoveAccountBtn: 'Remove account',
    removeAccountConfirmTitle: 'Remove account?',
    removeAccountConfirmBody: (email, n) => `Are you sure you want to remove account ${email} and all linked monitored people (${n})?`,
    lblDisplayName: 'Display name',
    nameModeFromServerFmt: (remote) => `From server (${remote})`,
    nameModeCustom: 'Custom',
    lblCustomNameDexcom: 'Custom name for monitored person',
    nameCustomPlaceholder: 'e.g. Alex',
    chkShowOnTaskbar: 'Show widget on taskbar',
    chkShowProfileNameInWidget: "Show person's name in widget",
    errLastVisibleProfile: 'At least one monitored person must remain visible on the taskbar.',
    lblProvider: 'Service',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'Coming soon',
    providerHintLibreLinkUp: 'Enter the credentials for a follower account (LibreLinkUp). A single follower account can monitor multiple people at once.',
    providerHintDexcom: 'Enter your main Dexcom account credentials (the account from the main sensor app – Dexcom Follow login is not supported). Make sure Share is enabled in the Dexcom mobile app with at least one follower invited. If you monitor yourself and nobody follows you, simply invite your own secondary email to Follow.',
    lblDexcomUsername: 'Username, email, or phone number',
    regionDexcomOus: 'Outside US (Europe & others)',
    regionDexcomUs: 'US',
    dexcomDisclaimerOne: 'Dexcom Share provides readings at 5-minute intervals without sensor age or serial number details.',
    dexcomDisclaimerPrediction: 'Predictive alarms and the forecast curve have lower precision on Dexcom than on 1-minute FreeStyle Libre data.',
    trendArrowDexcomOnlyNote: 'Dexcom accounts always use the native 7-level arrow scale (including ⇈ and ⇊).',
    trendArrowMixedNote: 'LibreLinkUp accounts follow the selected mode; Dexcom accounts always use native 7-level arrows (including ⇈ and ⇊).',
    helpTrendDexcomTitle: 'Dexcom trend arrows',
    helpTrendDexcomLead: 'Native Dexcom arrows (7 levels)',
    helpTrendDexcomBody: 'Dexcom Share provides its own official 7-level trend rating directly from the sensor (including double arrows ⇈ and ⇊). This setting cannot be switched for Dexcom accounts.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'No data from Dexcom Share',
    shareHelpTitle: 'Why is Dexcom Share data missing?',
    shareHelpBody: '1. In the Dexcom mobile app, confirm that Share is turned on.\n2. Make sure at least one follower is invited and active in Dexcom Follow.\n3. Verify the phone has internet access and that the sensor is not currently warming up.',
    shareHelpCloseBtn: 'Close',
    addAccountModalTitle: 'Add another account',
    wizDiscoveredProfilesFmt: (n) => `Monitored people found: ${n}`,
    disclaimerSharedAlarmsMulti: 'Currently, alarm thresholds and target range are shared across all monitored people. If you would prefer separate settings for each person, please let us know.',
    disclaimerProviderOnlyLlu: 'Default target range and alarm thresholds were imported automatically from your LibreLinkUp account (from the main FreeStyle LibreLink app) – you can adjust them freely here. Automatic import works only for LibreLinkUp accounts; Dexcom does not transfer these values.',
    disclaimerProviderOnlyDexcom: 'Dexcom connections do not transfer target range or alarm thresholds from the main app – please configure them here as needed. (Automatic import is supported only for LibreLinkUp accounts.)',
    disclaimerProviderMixed: 'Default values were imported from the connected LibreLinkUp account (Dexcom accounts do not transfer target range or alarm thresholds) and apply to all monitored people – you can adjust them freely here.',
    settingsSharedThresholdsNote: 'In this version, alarm thresholds and target range are shared across all monitored people.',
    connected: 'Connected',
    disconnected: 'Disconnected',
    email: 'LibreLinkUp E-mail',
    password: 'Password',
    region: 'Region',
    regionAuto: 'Automatic (recommended)',
    secWidgetProps: 'Widget Properties',
    widgetSize: 'Widget size',
    sizeStandard: 'Standard',
    sizeCompact: 'Compact',
    borderWidthLabel: 'Widget border',
    borderThin: 'Thin',
    borderStandard: 'Standard',
    placement: 'Widget display',
    placeBoth: 'Taskbar + System tray',
    placeLeft: 'Taskbar only',
    placeTray: 'System tray only',
    monitorTargetLabel: 'Display',
    monitorDisplayFmt: (n) => `Display ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Display ${n} (disconnected)`,
    monitorModelWithNumberFmt: (model, n) => `Display ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (disconnected)`,
    monitorInternalDefaultName: 'Laptop display',
    taskbarAlignmentLabel: 'Taskbar alignment',
    alignLeft: 'Left',
    alignRight: 'Right',
    leftOffsetPx: 'Left offset (px)',
    rightOffsetPx: 'Right offset (px)',
    showUnitLabel: (u) => `Show unit (${u})`,
    showDeltaLabel: 'Show delta (glucose change)',
    showAgeLabel: (s) => `Show reading age (${s})`,
    ageFormatLabel: 'Reading age format',
    ageMin: (s) => `Minutes (${s})`,
    ageSec: (s) => `Seconds (${s})`,
    enableStaleGrayout: 'Gray out text on stale readings',
    staleMinutesLabel: 'Gray out stale data after (min)',
    secTargetsChart: 'Target Range, Chart & Glycemic Course',
    units: 'Units',
    pollInterval: 'Refresh interval (min)',
    targetFrom: (u) => `Target low (${u})`,
    targetTo: (u) => `Target high (${u})`,
    chartLength: 'Chart span (1–24 h)',
    secAlarms: 'Alarms',
    secPredictiveAlarms: 'Predictive Alarms',
    alarmLowLabel: (u) => `Low alarm (${u})`,
    alarmHighLabel: (u) => `High alarm (${u})`,
    snoozeMinutesLabel: 'Snooze (min)',
    blinkOnAlarmLabel: 'Enable alarms',
    radAlarmModeBlink: 'Blink when alarm threshold is exceeded',
    radAlarmModeSolid: 'Light up widget when alarm threshold is exceeded',
    predictiveAlarmsLabel: 'Use predictive alarms',
    predictiveThresholdSourceLabel: 'Trigger predictive alarm based on',
    predSourceAlarms: 'Alarm thresholds',
    predSourceTarget: 'Target range',
    predictiveLeadLabel: 'Alert in advance',
    predictiveLeadOptionFmt: (m) => `${m} min`,
    showOverFullscreenOnAlarmLabel: 'Show blinking widget with alarm when an app is running fullscreen',
    showOverFullscreenOnAlarmSolidLabel: 'Show lit widget with alarm when an app is running fullscreen',
    keepBorderOnTimedSnoozeLabel: 'Keep widget border during timed alarm snooze',
    secGeneral: 'General, Theme & Language',
    languageLabel: 'Language',
    themeLabel: 'App theme',
    themeAuto: 'Automatic (Windows)',
    themeDark: 'Dark',
    themeLight: 'Light',
    themeOled: 'OLED',
    fontSizeLabel: 'Font size',
    fontSizeMinimalist: 'Minimalist',
    fontSizeLarger: 'Larger',
    fontSizeLargest: 'Largest',
    lblSensorDuration: 'Sensor lifespan',
    sensorDuration15: '15 days (Libre 2+, Libre 3+)',
    sensorDuration14: '14 days (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 days (Dexcom)',
    showNameInHeader: 'Show patient name in header',
    startWithWindows: 'Start automatically with Windows 11',
    saveBtn: 'Save',
    savedBtnLabel: '✓ Saved',
    saveConnectBtn: 'Save & Connect',
    logoutBtn: 'Sign out',
    clearDataBtn: 'Clear app data',
    loggedOutNotice: 'Account signed out.',
    exitBtn: 'Exit app',
    savedNotice: '✓ Settings saved',
    logoutConfirmTitle: 'Sign out of account',
    logoutConfirmBody1: 'Are you sure you want to sign out of your LibreLinkUp account?',
    logoutConfirmBody2: 'Your saved login credentials will be removed, while your appearance and alarm settings will be preserved.',
    logoutConfirmYes: 'Sign out',
    logoutConfirmCancel: 'Cancel',
    clearDataConfirmTitle: 'Clear app data',
    clearDataConfirmBody1: 'Are you sure you want to delete all saved LibreBar11 data?',
    clearDataConfirmBody2: 'This action will remove your login credentials, settings, measurement history, and turn off automatic startup with Windows. The program executable itself (LibreBar11.exe) will not be deleted automatically – if you no longer wish to use the app, delete it manually.',
    clearDataConfirmYes: 'Clear data and exit',
    clearDataOpenFolderBtn: 'Open file folder',
    clearDataConfirmCancel: 'Cancel',
    clearDataOpenFolderSimHint: 'In the actual Windows 11 app, File Explorer opens the folder containing LibreBar11.exe here.',
    aboutDesc: 'Current glucose value from Freestyle Libre sensors, trend arrows, and smart alerts directly on the Windows 11 taskbar.',
    aboutLinksTitle: 'Links & Support',
    aboutLinksIntro: 'The application is available for free and its development is open on GitHub. If it makes your daily glucose monitoring easier and you are happy with it, you can support its further development with a voluntary contribution. Every bit of support is appreciated and helps keep improving the app.',
    aboutLinksSupportNote1: 'To support the project, you can use a QR code for payments in Czech koruna (CZK) or IBAN for a SEPA transfer in euros (EUR). Payments in other currencies, such as USD, are not directly offered yet, mainly due to related fees and administrative overhead.',
    aboutLinksSupportNote2: 'If you would like to support me in another way than financially, please send me an e-mail and we will try to find a suitable way.',
    aboutLinksThanks: 'Thank you ♥',
    supportRevealBtn: 'I want to support the project',
    supportCzkBtn: 'Support in CZK',
    supportEurBtn: 'Support in EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Account number: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Revolut URL: ',
    supportCopyBtn: 'Copy',
    supportCopied: '✓ Copied',
    supportEurNoQrNote: 'For technical reasons, QR payment is only available in CZK. To support in EUR, please use a SEPA bank transfer to the IBAN above.',
    supportRevolutPreferNote: 'If possible, I kindly prefer using the CZK QR code first, or a SEPA transfer in EUR.',
    supportOperatorInfo: 'Operator and recipient of voluntary support: Jiří Frydrych, Business ID: 17622352, Registered address: Dolní 2301, 760 01 Zlín, Czech republic, self-employed individual registered in the Trade Register of the Czech Republic. Not a VAT payer.',
    aboutContactTitle: 'Contact & Feedback',
    aboutContactBody1Pre: "Have an idea that would make the app even better? Ran into something that doesn't work as expected, or simply enjoying the app? Write to me at ",
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Every suggestion, idea, or kind message makes me happy and helps improve the app further.',
    aboutContactBody2: 'If you run into a bug, please try to describe it in as much detail as possible, ideally including what you were doing and what happened. That gives me a much better chance of finding and fixing it in an upcoming release.',
    aboutContactBody3: 'Looking forward to hearing from you!',
    aboutContactCopyBtn: 'Copy e-mail',
    aboutContactMailBtn: 'Open email client',
    aboutWebBtn: 'Project GitHub',
    aboutSupportBtn: 'Releases & (.exe)',
    aboutCommunityTitle: 'LibreBar11 User Community',
    aboutCommunityBody: 'Join our Facebook group for updates on new app versions, important service announcements, and other news. It is also a place to share experiences, help each other, and exchange tips on using LibreBar11.',
    aboutCommunityBtn: 'Join the Facebook Group',
    aboutHelpTitle: 'Help & Tips',
    helpDeltaLead: 'Delta (glucose change): ',
    helpDeltaBody: 'Shows the difference between the current sensor value and the previous reading (e.g. +0.4 or −0.3 mmol/l), helping you gauge how fast levels are moving.',
    helpStaleLead: 'Stale-data grayout: ',
    helpStaleBody: 'If no new sensor reading arrives for a while (e.g. lost phone signal), the value turns gray so you never rely on outdated data. Default is 10 min for LibreLinkUp and 11 min for Dexcom Share; you can change it anytime in Settings.',
    helpBetaLead: 'Beta / testing versions: ',
    helpBetaBody: 'Enabling this option in General lets you test upcoming features before the final release. Beta builds may contain unfinished elements or minor bugs, though every release is still developed with maximum reliability in mind. Thank you in advance for reporting any issues and sharing feedback on GitHub or by e-mail.',
    helpUpdatesLead: 'Update checks: ',
    helpUpdatesBody: 'Once a day at 14:00 local time, the app checks GitHub for new releases. That way you don\'t have to worry about anything and won\'t miss a new version. You can also check for updates manually at any time on the "About" tab.',
    helpFeaturesTitle: 'Smart features of LibreBar11',
    helpFeaturesBody:
      '• Continuous overview right on your Windows 11 taskbar – keep current glucose, trend direction, and color status always visible without opening a browser or phone.\n• Glucose prediction – calculates an upcoming curve from your current trend and warns early before crossing a configured boundary.\n• Fullscreen visual alarms – optional flashing alerts visible even while watching fullscreen videos or playing games.\n• Smart alarm snooze – silence an alarm for a chosen number of minutes or automatically until glucose returns back between alarm thresholds.\n• Stale-data protection – automatically grays out readings when server updates stop so you never rely on outdated data.\n• Maximum privacy with zero tracking – credentials are encrypted locally in Windows and the app sends no analytics or telemetry.',
    helpGeneralUpdatesTitle: 'General, Theme & Language',
    helpGenAppearanceLead: 'Appearance & themes',
    helpGenThemeAutoDarkLight: 'Automatic / Dark / Light: Automatic follows your Windows light or dark mode (it never turns OLED on by itself). Dark and Light lock the chosen appearance.',
    helpGenThemeOled: 'OLED: Manually selected true black (#000000) background without shadows or translucent layers, with softer text contrast and muted status colors for OLED screens. In normal state the taskbar widget shows no visible fill or border (clicks remain active).',
    helpGenFontSize: 'Font size: Adjusts text size (Minimalist, Larger, Largest) only inside the opened main window. The taskbar widget and tray icon remain unchanged.',
    helpGenSeasonal: 'Seasonal themes: Adds subtle holiday details to the chart and alert banners on selected days of the year (such as Christmas or New Year\'s Eve). The taskbar widget and tray icon stay unchanged.',
    helpGenAppLead: 'Language, sensor & behavior',
    helpGenLanguage: 'App language: Choose one of 7 languages (Czech, Slovak, Polish, English, German, Spanish, Ukrainian) or automatic detection based on your Windows language (falling back to English).',
    helpGenSensorDuration: 'Sensor lifespan: Sets the sensor duration (15 days for Libre 2+/3+, 14 days for Libre 2/3) for the remaining-time counter in the Data tab footer. For Dexcom sensors (10 days), Dexcom Share does not provide sensor age details, so the countdown is not shown for those accounts.',
    helpGenAutoStart: 'Start automatically with Windows 11: Launches LibreBar11 automatically when you sign in so your glucose is immediately visible.',
    helpGenCloseOnlyX: 'Close main window only with X: When enabled, clicking outside the window will not close it; it stays open until you click the × button. The open app window then remains visible on the desktop without ever covering running apps or windows.',
    helpGenOledShift: 'OLED burn-in protection (widget shift): Works independently of the selected theme. Every 4 minutes it slightly shifts the taskbar widget across a 3×3 grid (-2 / 0 / +2 px) to reduce OLED burn-in risk. Turning it off resets the position immediately.',
    helpGenUpdatesLead: 'Updates & release notes',
    helpGenWhatsNew: 'What\'s New after update: Displays a short summary of changes right on the Data tab after installing a new version.',
    includeBetaUpdatesLabel: 'Include pre-release (beta) versions when checking for updates',
    showWhatsNewLabel: 'Show What\'s New summary after app update',
    closeWindowOnlyWithXLabel: 'Close main window only with the close button (X)',
    closeWindowOnlyWithXTip: 'When enabled, the main window will not close when clicking outside of it, remaining in the background until closed with the X button.',
    enableSeasonalThemesLabel: 'Seasonal app themes',
    enableSeasonalThemesTip: 'Displays subtle festive decorations on the chart and alert banners on selected days of the year.',
    oledPixelShiftLabel: 'OLED burn-in protection (widget shift)',
    oledPixelShiftTip: 'Every 4 minutes shifts widgets together up to 12 px horizontally into free space and 2–6 px vertically based on available space on each monitor (keeping a 2 px margin from the taskbar edges) to reduce OLED burn-in risk. Works with all themes.',
    discardChangesBtn: 'Discard changes',
    exitConfirmTitle: 'Exit LibreBar11?',
    exitConfirmBody: 'The app will stop showing glucose readings on the taskbar and in the system tray. Are you sure you want to exit?',
    exitConfirmYes: 'Exit app',
    exitConfirmNo: 'Cancel',
    wizTaskbarAlignNote: 'Windows 11 layout tip: With Left alignment (default), the widget pins left of centered taskbar icons and can be positioned via Left offset (px) — e.g. beside Windows Widgets. With Right alignment, the widget dynamically anchors immediately left of the notification area (adapting to tray icon width) using Right offset (px). You can also turn off Windows Widgets in Settings → Personalization → Taskbar → Taskbar items → Widgets.',
    wizOpenTaskbarSettingsBtn: 'Open Windows Taskbar settings',
    whatsNewBadge: (ver) => `What's new in ${ver}`,
    whatsNewTitle: 'Update highlights',
    whatsNewVersionHeader: (ver) => `Version ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Ukrainian as the 7th app language: added complete Ukrainian localization (Українська) with a crisp vector flag, automatic Windows language detection, proper plural forms, and help texts. In the setup wizard it appears under More languages, and in Settings directly alongside the other languages.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Subtle seasonal themes in the main window: during Christmas (Dec 21 – Dec 30), the chart, What\'s New view, and update panel show gentle falling snow, minimalist pine accents, and festive banner touches; on New Year\'s Eve and New Year\'s Day (Dec 31 – Jan 1), softly rising champagne bubbles, fine gold accents, and the upcoming year appear. The taskbar widget and tray icon remain completely untouched.',
          'Enabled by default and easy to turn off: seasonal themes are turned on by default and can be disabled anytime in Settings (General, theme and language).',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Steadier taskbar widget with less flicker: switching between normal windows and apps no longer triggers unnecessary repositioning, keeping the widget reliably visible above the taskbar.',
          'More reliable alarms and names across multiple accounts: timed snoozes, predictive cooldowns, stale grayout transitions, and default widget names now work properly for every connected person simultaneously.',
          'Clearer errors, safer sign-in, and consistent decimal dot: server errors now display a readable HTTP code, switching providers or going back is disabled while signing in, the minimum Dexcom stale time is unified at 11 minutes, and the trend arrow help table uses a decimal dot across all languages.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Account lockout and overlap protection: sign-in, verification, and manual refresh actions guard against double-clicks and overlapping background polls; on login errors, required verification, or temporary lockouts the app pauses automatic retries and respects LibreLinkUp (min 1 min) and Dexcom Share (5 min + 15 s) intervals.',
          'Reliable blue predictive banner snooze: clicking Snooze on the predictive banner now properly silences the alert for the active person for 30 minutes.',
          'Consistent decimal dot and default stale time: widget delta values now use a decimal dot across all languages and the default stale grayout threshold is unified at 10 minutes (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'More accurate chart and prediction after refresh: the dashed prediction curve now always connects smoothly from the last real chart point, uses earlier contiguous server history right after startup, and stays hidden whenever fresh contiguous data is insufficient.',
          'Reliable LibreLinkUp server name display: the monitored person\'s name is properly loaded from the server, and the person card header in Settings and the Wizard always keeps the original server name even when a custom name is used for the widget and window header.',
          'Smooth custom name typing: the custom name field no longer loses focus after the first character and lets you type spaces between words naturally.',
          'Cleaner update progress view: the hint about updating later is now hidden while downloading and installing a new version so the progress bar and status message appear cleanly in its place.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Smoother forms and sign-in: placeholder text now clears immediately on focus and pressing Enter submits login forms. Empty-form validation distinguishes between LibreLinkUp and Dexcom Share and clears as soon as you switch provider.',
          'Clearer multi-account Wizard: + Add another account now sits below the connected account block, the new account form opens beneath a horizontal divider without clearing previous accounts, the next step displays readings for all connected accounts, and updating a Dexcom custom name saves right away. Added practical refresh-interval guidance for LibreLinkUp (1 min) and Dexcom Share (5 min), with default stale thresholds set to 10 min (LibreLinkUp) and 11 min (Dexcom Share).',
          'Cleaner Data tab and chart: the #2 badge disappears immediately after removing other accounts, the 2–4 person switcher uses space more effectively, Time in range (12 h) stays on a single line, and future +30 m / +1 h axis labels are softly dimmed.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Stable width for all dynamic buttons: buttons such as Check for updates, Copy, Save, Sign in, and alarm snooze now keep a fixed width based on their longest state in the active language so they never jump or clip text.',
          'Faster data recovery on startup and after updates: LibreLinkUp sessions are now safely cached via Windows DPAPI, and transient startup errors trigger quick retries (5 s and 10 s) instead of waiting a full polling interval.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Refined window, widget, and tray behavior: the popup always opens flush left on a left-aligned taskbar, switching between widgets works in a single click, and widgets stay stably above the taskbar after opening Start or hidden tray icons. With 2+ accounts, the tray shows a priority-colored dot with a multi-line tooltip and a context menu listing every person.',
          'Cleaner account and profile management: people are grouped under their parent account with reorder buttons (▲/▼) and a per-person name toggle on the widget. All Settings toggles now save strictly on Save with live preview, and inline credentials carry over to the Wizard.',
          'Clearer chart and calmer prediction: chart lines break across sensor gaps longer than 20 minutes, the damped prediction curve is more conservative, and the footer uses the unified Updated HH:mm | Reading age: X min ago format.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Clearer Y-axis scaling: chart grid lines return to readable even steps of 2.0 mmol/l (40 mg/dl) instead of awkward 1.5 mmol/l increments.',
          'Tighter margins without a fixed ceiling: top and bottom canvas bounds follow the actual data with minimal padding and no wasted space, anchoring the bottom at 2.0 mmol/l (40 mg/dl) only during real hypoglycemia.',
          'Cleaner grid edges: labels too close to the top or bottom boundary are hidden to prevent clipping, complemented by subtle horizontal boundary lines.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Full Dexcom support (G6, G7, ONE+): connect your Dexcom account via Dexcom Share (Outside US or US server) in the setup wizard or when adding an account in Settings, with a custom person label.',
          'Tailored for 5-minute Dexcom data: uses adaptive polling aligned to each new reading, native 7-level trend arrows including ⇈ / ⇊, hides the sensor age footer, and enforces a 10-min stale minimum.',
          'Missing Share data guidance: when Dexcom Share temporarily returns no reading, the chart footer shows a warning with a ? button explaining how to fix it.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Sign in again without restarting: after logging out, Settings shows an inline login form alongside a button to launch the setup wizard on demand. The Data tab clears cleanly and the widget stays inactive with dashes (--); signing back in immediately resumes live data without restarting.',
          'Safer credential copy-paste: while the email or password field has keyboard focus, the main window stays open when switching to a password manager or pressing Alt+Tab.',
          'Clearer alarm copy and banner layout: snooze descriptions now clearly explain re-alerting after returning between thresholds, and action buttons on low/high alarm banners sit on their own row beneath the full-width description.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          "Full multi-account and multi-profile support: connect one LibreLinkUp account with multiple people or combine several separate accounts side by side. Each monitored person has isolated readings, chart history, alarms, and an independent taskbar widget with a 2 px gap.",
          "One-click profile switcher in Data tab: when 2+ profiles exist, reading age moves to the footer and the 4th KPI card becomes a compact segmented switcher with color status dots. Clicking a widget opens that exact person's view.",
          "Account management, custom names & Dexcom readiness: add or remove accounts in Settings or the Setup Wizard, choose server or custom display names, and toggle taskbar visibility. The login flow is ready for future Dexcom Share support.",
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'More natural 60-minute glucose prediction: both the chart curve and predictive alerts now use a weighted trend from the last ~12–15 minutes with gradual exponential damping over time, keeping early alerts responsive in the first 15–20 minutes while avoiding unrealistic extremes at the 1-hour horizon.',
          'Unified chart curve & alert banner: threshold crossing alerts are evaluated directly along the same damped curve shown on the chart, and the Predictive Alarms help text has been updated accordingly.',
          'Accurate time-weighted Time in Range (TIR): TIR is now strictly weighted by actual elapsed time with linear threshold-crossing interpolation, excludes sensor gaps over 20 minutes, and shows a neutral “--” when insufficient data is available.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Cleaner Settings organization: Alarms and Predictive Alarms now have their own dedicated sections with contextual help, Glycemic Course merged into Target Range, Chart & Glycemic Course, and LibreLinkUp Connection gained a dedicated help guide.',
          'New “Light up widget” alarm mode & live Wizard preview: instead of blinking, the taskbar widget can now stay steadily lit in the alert color, with a live preview of both modes right inside the Setup Wizard.',
          "Consistent alarm coloring & compact banner: while exceeding an alarm threshold, the Data tab value and the widget's status dot and trend arrow keep the alarm color even when snoozed, and the top alarm banner now sits cleanly in a compact layout.",
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Cleaner prediction timeline labels in the chart: labels in the right-hand future zone (+30 m and +1 h) no longer overlap each other or crowd the current-time divider line.',
          'Smoother update handoff without pausing at 100%: once downloading finishes, the status switches immediately to “Preparing to launch the new version” without stalling.',
          'Clearer account and data controls in Settings: the connection section now features dedicated confirmation dialogs to sign out while keeping appearance and alarm preferences, or to completely erase all app data with quick access to the program folder.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Better update banner controls: in the banner above the chart, you can now install an update right away, hide it for the current window open with Later, or permanently skip that version with a reminder that it remains available on the About tab.',
          'Calmer status messages & cleaner Y-axis: connection outages calmly display "Establishing connection to LibreLinkUp server", trailing ellipses were removed from status notices, and the chart maintains a clean scale from 3.0 mmol/l with tight top headroom.',
          'Clearer Help, Wizard & display names: the About tab now highlights 6 core smart features, beta/update help moved into Settings, internal panels show as Laptop display, and the Wizard finishes with a dedicated completion page.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'More accurate predictions without false alarms: trend calculation now uses a smoothed 15–20 minute regression (xDrip-style), the chart projects steadily 60 minutes ahead into a dedicated right-hand zone (“Now”), and predictive alarms can be switched off completely to hide the curve too.',
          'More flexible early alerts: choose whether predictive alerts trigger against your alarm thresholds or your target range, set a 10–30 minute lead time, click the blue widget to jump straight to the chart, or snooze the banner for 30 minutes.',
          'New First-Run Wizard step: a dedicated Predictive Alarms step now follows the standard alarms step.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Smooth touchpad scrolling: scrolling Settings, Help, and the About tab now moves smoothly without jumping on Windows precision touchpads.',
          'Simplified “Snooze” option & standard alarm priority: the snooze action was shortened to “Snooze” with clearer help text, and standard threshold alarms always take priority over predictive alerts.',
          'Clearer first-run order: before the timed legal notice, the app first explains how it runs on the taskbar and how to use it.',
          'Refined predictive alert & more accurate delta: the predictive banner now fits cleanly on one line with a direction triangle (△ / ▽), the dashed prediction line has a clearer color with no end dot, and Delta reflects the ~5-minute change accurately.',
          'Reliable update progress: downloading now shows a slim progress bar and verification step without getting stuck at 100% before restarting.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Accurate alarm threshold lines in the chart: the top orange and bottom red dashed lines on the Data tab now follow your actual high and low alarm thresholds rather than the edges of the green target range.',
          'Reliable hardware display recognition: monitor selection now identifies displays by model and hardware identity instead of screen number, keeping the widget on your preferred external monitor even in Second screen only mode and preventing it from jumping onto another plugged-in screen (such as a TV) when disconnected.',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Smoother post-update handoff and startup indicator: after installing a new version, the window showing "Starting the updated app." stays visible until the new version opens, and regular startups display a lightweight "Starting the app" banner as early as possible.',
          'Reliable click-outside dismissal: the What\'s New view (and the main window whenever close-only-with-X is off) now always closes when clicking anywhere outside, even if it opened after startup without foreground focus.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Unified Windows 11 taskbar icon: your pinned taskbar icon remains consistent across updates, and launching the app while it is already running activates the existing window instead of creating a duplicate.',
          'One-click in-place update: both the new-version banner and the About tab now feature a Download and install button that verifies the downloaded file, replaces the executable, and restarts the app automatically.',
          'Automatic open after update: once an update completes, the main window opens immediately to show the latest changes.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Faster data recovery after wake: after resuming from sleep or hibernation, the app retries fetching a fresh reading up to three times in the first few seconds instead of waiting for the next timer cycle.',
          'More resilient LibreLinkUp communication: during repeated network failures or server rate limits, the polling interval automatically backs off, and temporary connection errors no longer mark the saved account as disconnected or hide the sign-out button.',
          'Protection of active snoozes and acknowledged predictions in Settings: changes to thresholds, prediction settings, or stale limits only affect alarm evaluation once you click Save, so discarding changes never clears an active snooze.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'More reliable settings and startup: configuration saving is now protected against write interruption, and moving the app to another folder automatically updates the Windows startup path.',
          'Accurate statistics and instant theme updates: time-in-range percentages now always add up to exactly 100 %, taskbar and tray icons immediately reflect theme or style changes even before the first reading arrives, and closing the window with Alt+F4 reliably restores fullscreen detection.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Taskbar delta display: Widget properties now includes Show delta (glucose change), displaying the numeric change from the previous reading right next to your glucose value without increasing the taskbar pill height.',
          'Contextual help (?): the Widget properties header now provides a quick help guide explaining all widget layout, placement, and display options.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Predictive alarms: the app now tracks the current glucose slope and alerts early with a solid blue taskbar widget fill and a Data-tab banner with a Confirm button whenever levels are projected to cross your low or high alarm threshold within the chosen prediction horizon (5–30 min).',
          'Dashed prediction curve in the chart: when fresh data is available, a dashed blue prediction line ending in a hollow circle is drawn from the latest reading according to the selected horizon.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Unified alarm visuals: both the taskbar widget and tray icon always reflect the active alarm color, while turning off blinking now hides the main-window alarm banner as well and disables all dependent options in the Alarms section.',
          'Reliable snooze preservation: editing Settings fields before saving or switching units no longer resets an active snooze; saving thresholds preserves an active snooze when staying on the same alarm side, and snoozing or expiry updates fullscreen visibility immediately.',
          'Better wake-up and outage resilience: resuming from sleep triggers an immediate fresh fetch and re-anchors the taskbar widget, the tray icon keeps its network error status without forcing a re-login, and the First-Run Wizard stays intact across display changes.',
          'More accurate sensor and threshold handling: switching sensor duration (14 or 15 days) updates the current sensor countdown immediately, double trend arrows (↑↑ / ↓↓) remain consistent on older readings, and manually editing a lower threshold immediately adjusts its companion upper threshold.',
          'Smoother glucose chart curve: the chart on the Data tab once again renders as a smooth antialiased curve without jagged steps from 1-minute readings or overshooting beyond actual values.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Unified font size for explanatory notes across the entire First-Run Wizard for improved readability.',
          'Added a final tip card on the last step of the Wizard recommending that you explore detailed options and explanations in Settings later.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Fixed alarm snooze logic: "Snooze until next alarm threshold crossing" now stays reliably snoozed even during fluctuations or identical readings past the threshold and re-alerts only after returning to normal and crossing the threshold again (signal loss / stale grayout safely resets snooze state).',
          'Updated alarm banner and menu action labels to "Snooze until next alarm threshold crossing" with clean text wrapping.',
          'Reorganized Settings Alarms section (blink toggle at the top dimming low/high thresholds when unchecked) plus a new contextual help button (?) next to the Alarms header.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Post-update release notes now show only changes from versions newer than your previously installed version, grouped cleanly by version number from newest to oldest.',
          'Unseen release notes stay visible until you confirm them using the button inside the panel (closing the window with X or clicking outside will not dismiss them).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'New Settings option "Close main window only with the close button (X)" so clicking outside keeps the window open in the background, and cleanly re-anchors it above the taskbar on the next fresh open even after dragging.',
          'Safe automatic closing of open popups when display resolution changes, a monitor is disconnected, or the PC goes to sleep.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Smoother opening of the main window and alarm menu directly above the taskbar without a brief flash in the top-left corner of the screen when clicking the widget, during an active alarm, or from the tray icon context menu.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Fixed extended trend arrow calculation (↑↑ / ↓↓) using xDrip+ methodology and unified display across the chart, taskbar widget, and tray tooltip.',
          'Blue accent highlight for ↑↑ / ↓↓ rows in the trend help table, strict version comparison during update checks, and improved About tab with a dedicated Download new version button beside the check result that resets cleanly when closing the window.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Sensor lifespan choice (15 days for Libre 2+/3+ or 14 days for Libre 2/3) in Settings and Setup Wizard, precision final-day countdown in hours and minutes, and "Sensor: expired" state with auto-gray and alarm suppression.',
          'Alarm suppression for stale data, full date shown on older readings, minimum grayout linked to refresh interval, accidental-close protection during First-Run Wizard, localized LibreLinkUp network errors, improved Save button behavior, and ↑↑ / ↓↓ arrows in tray tooltip.',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Clearer manual update check result in About (informing stable-channel users when a test version is available) and renamed the default trend arrow mode to "Standard".',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'New Settings section "Glycemic Course" with Trend Arrow Display mode (Standard 5-level vs. Extended 7-level featuring ↑↑ / ↓↓ arrows on rapid changes > 2.5 mmol/l per 15 min), refresh interval narrowed to 1–5 minutes, and a reusable in-Settings contextual help panel (?).',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Automatic clearing of the manual update check status message in the About tab when closing, hiding, or minimizing the window.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Reliable daily automatic update check at 14:00 (including after waking from sleep and with beta support), silent update notice with release notes directly in the Data tab, instant beta-channel evaluation, and direct download of the latest version.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Specific display selector for the taskbar widget in Settings and Setup Wizard (Display 1, Display 2…) preserving disconnected monitor choices, plus smooth switching between displays even across mixed-DPI scaling.',
          'Opening panels directly above the active widget, smooth mouse cursor movement without stuttering after idling, and independent fullscreen auto-hide for games and videos on the active monitor.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Taskbar alignment option (Left / Right) with separate left and right offsets (0–7680 px) and unified "Widget display" naming.',
        ],
      },
    ],
    whatsNewDismissBtn: 'Got it, show chart',
    err920: 'LibreLinkUp requires a newer client version (status 920). Please update LibreBar11 to the latest version.',
    errInvalidTimestamp: 'The reading timestamp from the server is missing or unreadable. Keeping the last valid reading.',
    liveNoDataLabel: 'No sensor data yet',
    checkUpdatesBtn: 'Check for updates',
    btnDownloadNewVersion: 'Download and install',
    updateBtnInstall: 'Install',
    updateBtnLater: 'Later',
    updateBtnSkipVersion: 'Skip this version',
    updateSkippedLaterHint: 'You can run this update anytime later on the About tab.',
    updateStatusDownloading: (pct) => `Downloading update (${pct}%)`,
    updateStatusVerifying: 'Preparing to launch the new version',
    updateStatusRestarting: 'Restarting app',
    updateInstallError: 'The update could not be completed. Please download and install the new version manually from the project page on GitHub.',
    updatePanelHeadline: (ver) => `An update to version ${ver} is available.`,
    updatePanelChangesIntro: 'This version includes the following changes:',
    updatePanelFallbackNote: 'Includes new improvements, optimizations, and bug fixes.',
    updateSimResultStable: '✓ Stable channel · repo frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Beta channel (incl. Pre-release) · repo frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ You are on the latest version (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ You are on the latest main version (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ A test version (${betaVer}) is available. To try it, enable including test (beta) versions in Settings.`,
    updateAvailable: (ver) => `★ New version available to download: ${ver}`,
    startupInfoTitle: 'How LibreBar11 Runs on the Taskbar',
    startupInfoBody:
      'Once set up, LibreBar11 runs quietly right on the Windows 11 taskbar and in the notification area near the clock.\n\n• Left-click the widget or tray icon to open the overview, chart, and settings.\n• Right-click the tray icon near the clock for the quick menu to refresh data, open settings, or exit.\n• The widget automatically hides while watching fullscreen videos or playing games.',
    startupInfoContinueBtn: 'Continue',
    disclaimerModalTitle: 'Important Notice Before First Use',
    disclaimerModalBody: 'LibreBar11 is not a medical device, and displayed glucose values may be delayed or unavailable. Never use this app for insulin dosing – always verify readings with an official app, reader, or blood glucose meter before making any treatment decisions. Your credentials are used solely for direct connection to LibreLinkUp and Dexcom Share and are never sent elsewhere.',
    disclaimerModalButton: 'I Understand and Agree',
    disclaimerModalCountdownButton: (sec) => `I Understand and Agree (${sec} s)`,
    legalTitle: 'Legal Disclaimer, Privacy & Limitation of Liability',
    legalMedicalLead: 'Medical Disclaimer: ',
    legalMedicalBody: 'LibreBar11 is an independent informational utility intended solely for convenience display purposes and is not a certified medical device. This application does not replace the official FreeStyle LibreLink or Dexcom app, reader/receiver, or professional medical advice. Displayed values are retrieved from the LibreLinkUp and Dexcom Share services and may be delayed, incomplete, or unavailable due to network outages or third-party service disruptions. Never rely on data from this application as the sole basis for treatment decisions or insulin dosing – always verify your blood glucose levels using an official app (FreeStyle LibreLink or Dexcom), reader/receiver, or blood glucose meter prior to making any medical decisions. The author assumes no liability for any personal injury, health issues, or other damages resulting from the use of this software or reliance on the data displayed.',
    legalPrivacyLead: 'Privacy & Data Security: ',
    legalPrivacyBody: 'This application runs strictly locally on your computer. Your LibreLinkUp login credentials and health data are never transmitted to or stored on any servers belonging to the author or third parties (other than direct authentication and communication with the official LibreLinkUp service).',
    legalTrademarksLead: 'Trademarks: ',
    legalTrademarksBody: 'LibreBar11 is an independent project and is not affiliated with, sponsored, endorsed, or supported by Abbott Laboratories, Dexcom, Inc., or Microsoft Corporation. FreeStyle, Libre, LibreLink, and LibreLinkUp are trademarks of the Abbott group of companies; Dexcom and Dexcom Share are trademarks of Dexcom, Inc.; Windows is a trademark of Microsoft Corporation. Any use of these names is strictly for descriptive purposes to indicate technical compatibility.',
    legalAiLead: 'AI Transparency Notice (EU AI Act): ',
    legalAiBody: 'In accordance with AI transparency requirements, non-Czech language translations and selected parts of the application source code were created with assistance from generative AI tools. All outputs were reviewed and tested by the author; we apologize for any minor translation inaccuracies.',
    wizTitle: 'First-Run Setup Wizard',
    wizStep1Title: 'Welcome to LibreBar11',
    wizStep1Sub: 'Pick your language, theme, glucose units, and Windows startup preference.',
    wizAiLangDisclaimer: 'Notice: Language translations other than Czech were created with the help of AI. We apologize for any minor inaccuracies.',
    wizContinueLogin: 'Continue to sign in',
    wizStep2Title: 'Connect LibreLinkUp',
    wizStep2Sub: 'Sign in with your LibreLinkUp follower account credentials.',
    wizRegionNote: 'The server is selected automatically for your account. Change this only if you know your account is registered in another region.',
    wizConnectBtn: 'Connect & show reading',
    wizBack: 'Back',
    wizStep3Title: 'Connected! Your glucose is live on the taskbar',
    wizStep3Sub: 'LibreBar11 is already running on your Windows 11 taskbar. Would you like a quick 4-step walkthrough of widget size, alarms, predictive alerts & chart, or start right away?',
    wizStartTourBtn: 'Walk through settings (4 steps)',
    wizFinishNowBtn: 'Finish now',
    wizStep4Title: 'Step 1/4 · Widget Properties',
    wizStep4Sub: 'Changes apply live on the taskbar — compare Compact vs. Standard size.',
    wizStaleGrayNote: 'Ideal setting guide: if no new reading arrives from the server, the widget turns gray and alarms pause so you never rely on outdated data. For LibreLinkUp (1-min updates) we recommend 10 min; for Dexcom Share (5-min updates) use at least 11 min so a brief delay won\'t cause false grayout. Minimum is always Refresh interval + 1 min.',
    wizStep5Title: 'Step 2/4 · Target Range & Alarms',
    wizStep5Sub: 'Target range is used to calculate TIR (% time in target range) and visual zones in the chart; alarms make the taskbar widget blink or light up.',
    wizStep6Title: 'Step 3/4 · Predictive Alarms',
    wizStep6Headline: 'Predictive Alarms',
    wizStep6Sub: 'LibreBar11 can estimate an upcoming boundary crossing from your current trend before it happens. Choose whether to show the prediction curve on the chart and receive early alerts, and set your lead time.',
    wizStep7Title: 'Step 4/4 · Chart & Refresh',
    wizStep7Sub: 'Adjust chart span, refresh interval, and showing patient name in the header.',
    wizPollIntervalNote: 'LibreLinkUp sends data every 1 minute (recommended 1 min). Dexcom Share sends data every 5 minutes (recommended 5 min — polling more often will not fetch newer readings).',
    dataFooterFillCreds: 'Connect an account in the Settings tab.',
    errMissingCredsLlu: 'Enter your LibreLinkUp e-mail and password.',
    errMissingCredsDexcom: 'Enter your Dexcom Share username and password.',
    wizUpdateDetailsBtn: 'Update details',
    wizStep8Title: 'Basic setup is complete',
    wizStep8Sub: 'LibreBar11 is ready for everyday use.',
    wizStep8FinishBtn: 'Finish wizard and view chart',
    wizFinalSettingsNote: 'Your basic setup is now complete. The wizard helped configure the essentials, but the app offers much more. I recommend reviewing the individual items in Settings later, where you will find additional customization options along with a more detailed explanation of each setting.',
    wizNext: 'Next',
    wizFinishBtn: 'Finish wizard',
    wizMoreLanguages: 'More languages',
    langAutoFmt: (d) => `Automatic (${d})`,
    trend1: 'Falling fast',
    trend2: 'Falling slowly',
    trend3: 'Stable',
    trend4: 'Rising slowly',
    trend5: 'Rising fast',
    secGlycemicCourse: 'Glycemic Course',
    trendArrowModeLabel: 'Trend arrow display',
    trendModeOfficial: 'Standard',
    trendModeExtended: 'Extended',
    trendExtUpFast: 'Rising fast',
    trendExtUp: 'Rising',
    trendExtDown: 'Falling',
    trendExtDownFast: 'Falling fast',
    helpTopicTooltip: 'Setting help',
    btnBackToSettings: '← Back to settings',
    helpTrendTitle: 'Trend arrow display',
    helpTrendOfficialLead: 'Standard (FreeStyle Libre 5-level scale)',
    helpTrendOfficialBody: 'Displays the exact trend arrow and label sent by the sensor via LibreLinkUp (↑, ↗, →, ↘, ↓). A single ↑ or ↓ arrow indicates a change greater than ±1.7 mmol/l over 15 minutes.',
    helpTrendExtendedLead: 'Extended (7-level scale with ↑↑ and ↓↓)',
    helpTrendExtendedBody: 'During very rapid glucose changes (above +2.5 mmol/l or below −2.5 mmol/l over 15 minutes), the app splits the fastest trend into standard Rising/Falling (↑ / ↓) and rapid change (↑↑ / ↓↓). Double arrows ↑↑ / ↓↓ only appear on fresh readings with a confirmed slope over the past 5–20 minutes.',
    helpTrendTableTitle: '7-level scale overview in Extended mode:',
    helpTrendColArrow: 'Arrow',
    helpTrendColMeaning: 'Meaning',
    helpTrendCol15Min: '15-min change',
    helpTrendColPerMin: 'Rate / min',
    helpTrendRangeFmt: (from, to) => `${from} to ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Refresh interval (1–5 min)',
    helpPollRecLead: 'Recommended interval: 1 minute',
    helpPollRecBody: 'FreeStyle Libre 2+ sensors update glucose readings every minute (1-min polling keeps data freshest). Dexcom Share accounts are polled adaptively about every 5 minutes based on the latest reading timestamp.',
    helpPollWhenLead: 'When to choose 2–5 minutes',
    helpPollWhenBody: 'A longer interval saves data on a mobile hotspot, limits network requests when running multiple tracking apps, or reduces network activity on battery power.',
    helpPollMaxLead: 'Why the maximum is 5 minutes',
    helpPollMaxBody: 'Intervals longer than 5 minutes could noticeably delay alerts for rapid glucose changes and reduce the accuracy of ↑↑ / ↓↓ extended trend arrow detection.',
    helpStaleTitle: 'Gray out stale data after (min)',
    helpStaleRuleLead: 'Why the minimum is always 1 minute above the refresh interval',
    helpStaleRuleBody: 'If the data refresh interval in the section below is set to 5 minutes, for example, the next incoming reading is expected after 5 minutes. If grayout triggered earlier, the value would needlessly turn gray before the next regular glucose update. Therefore, the minimum grayout time is always Refresh interval + 1 minute (e.g., 2 min minimum for 1-min polling, 6 min minimum for 5-min polling, etc.).',
    helpStaleEffectLead: 'What happens once the limit is reached',
    helpStaleEffectBody: 'As soon as the latest known reading exceeds this threshold, the value grays out on the taskbar, in the tray icon, and in the dashboard, and visual alarms and blinking are paused until a fresh sensor reading arrives.',
    helpAlarmsTitle: 'Alarms and snooze modes',
    helpAlarmsTargetLead: 'Target range vs. alarm thresholds',
    helpAlarmsTargetB1: 'Target range defines the shaded chart band, green glucose status, and TIR statistics, without triggering alarms on its own.',
    helpAlarmsTargetB2: 'Alarm thresholds are completely independent — you can place them inside the target range for early warning or further outside it with extra buffer.',
    helpAlarmsSnoozeLead: 'How alarm snooze works',
    helpAlarmsSnoozeB1: 'Timed snooze (e.g. 15 min): pauses the alarm for the configured minutes, then triggers again if glucose is still past the configured alarm threshold.',
    helpAlarmsSnoozeB2Mmol: 'Snooze – silences the current alarm until glucose returns back between the alarm thresholds and subsequently crosses an alarm threshold again.',
    helpAlarmsSnoozeB2Mgdl: 'Snooze – silences the current alarm until glucose returns back between the alarm thresholds and subsequently crosses an alarm threshold again.',
    helpAlarmsSnoozeB3: 'Safety reset on signal loss: if data turns stale and grays out (or the sensor expires), any active snooze is automatically cleared so a critical reading alerts promptly once fresh data returns.',
    helpAlarmsChecksLead: 'What each alarm option controls',
    helpAlarmsChecksB1: 'Enable alarms & alert style — turns standard threshold alarms on or off (when unchecked, the threshold alarm banner is also hidden and all options in the Alarms section are disabled). Choose either Blink when alarm threshold is exceeded (the widget flashes) or Light up widget when alarm threshold is exceeded (the widget stays steadily lit in the alert color without blinking).',
    helpAlarmsChecksB2: 'Show widget over fullscreen apps — lets the blinking or lit alarm widget appear temporarily even over fullscreen games or videos while an alarm is active.',
    helpAlarmsChecksB3: 'Keep widget border during timed alarm snooze — keeps a colored outline around the widget during a timed snooze so you can tell an alarm is temporarily paused.',
    helpAlarmsChecksB4: 'Use predictive alarms — track a weighted trend from the last ~12–15 minutes and draw a gradually damped 60-minute forecast beyond the “Now” line. When the curve heads past the chosen boundary within your lead time, the widget turns blue (clicking opens the chart directly) and a Data-tab banner lets you Snooze for 30 minutes.',
    helpAlarmsChecksB5: 'Predictive boundary & lead time — choose whether predictions evaluate against your alarm thresholds or target range, and select the alert lead time (10, 15, 20, or 30 min).',
    helpPredictiveTitle: 'Predictive Alarms',
    helpPredictiveMainLead: 'Use predictive alarms',
    helpPredictiveMainBody: 'Uses a weighted trend of recent readings (~12–15 minutes) to draw a 60-minute forecast beyond the “Now” line that gradually tapers off over time, staying responsive in the near term without projecting unrealistic extremes at the 1-hour mark. When this curve heads past the chosen boundary within your lead time, the widget turns blue (clicking opens the chart directly) and a Data-tab banner lets you Snooze for 30 minutes. Disabling hides the prediction curve on the chart as well, and standard alarms always take priority.',
    helpPredictiveSourceLead: 'Trigger predictive alarm based on',
    helpPredictiveLeadLead: 'Alert in advance (10–30 min)',
    helpPredictiveLeadBody: 'Sets how many minutes before an expected boundary crossing the blue predictive alert should appear.',
    helpPredictiveEnableTitle: 'Use predictive alarms',
    helpPredictiveEnableBody: 'Enables the chart prediction curve and early alerts for approaching high or low glucose calculated from the current trend. When turned off, the prediction curve is hidden on the chart and the app only alerts once an alarm threshold is actually crossed.',
    helpPredictiveSourceTitle: 'Trigger predictive alarm based on',
    helpPredictiveSourceBody: 'Defines which boundaries predictions are evaluated against. Both options use the values you configured in Settings — either your high and low alarm thresholds or your target range limits.',
    helpWidgetTitle: 'Widget properties',
    helpWidgetDisplayLead: 'Taskbar placement and appearance',
    helpWidgetB1: 'Widget placement and display – chooses whether glucose appears on the taskbar, in the system tray, or both, and selects the target monitor.',
    helpWidgetB2: 'Alignment and offset – anchors the widget to the left edge of the taskbar or on the right just to the left of the system tray, letting you nudge it by a few pixels to your preference.',
    helpWidgetB3: 'Widget size and border – selects standard or compact taskbar widget height and border thickness.',
    helpWidgetContentLead: 'Values shown inside the widget',
    helpWidgetB4: 'Show unit – adds the unit label (mmol/l or mg/dl) next to the glucose value.',
    helpWidgetB5: 'Show delta (glucose change) – displays the numeric difference from the previous reading directly inside the taskbar widget (e.g. +0,2 or −0,3).',
    helpWidgetB6: 'Show reading age and format – shows the time since the last reading after the trend arrow in minutes or seconds.',
    helpWidgetB7: 'Gray out stale text – turns the widget gray once readings exceed the stale age limit, pausing visual alarms and blinking until a fresh sensor reading arrives.',
    errNetworkConnection: 'Establishing connection to LibreLinkUp server',
    wizActiveTooltip: 'Complete the First-Run Setup Wizard to use the app',
  },
  de: {
    tabData: 'Daten',
    tabSettings: 'Einstellungen',
    tabAbout: 'Über',
    current: 'Aktuell',
    change: 'Trend',
    inRangeTitle: 'Zielbereich',
    readingAge: 'Messalter',
    inTargetRange: 'Im Zielbereich',
    belowTargetRange: 'Unter Zielbereich',
    aboveTargetRange: 'Über Zielbereich',
    olderThanMin: (m) => `Älter als ${m} Min.`,
    chartTrendTitle: (h, low, high, unit) => `${h}-Stunden-Verlauf · Zielbereich ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Aktualisiert ${time}`,
    dataFooterSensorDay: (day, total) => `Sensor: Tag ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Sensor: Tag ${day}/${total} · SN ${sn}` : `Sensor: Tag ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Sensor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Sensor: ${rem} · SN ${sn}` : `Sensor: ${rem}`),
    dataFooterSensorExpired: 'Sensor: abgelaufen',
    sensorRemHr1: (n) => `noch ${n} Stunde`,
    sensorRemHr2_4: (n) => `noch ${n} Stunden`,
    sensorRemHr5Plus: (n) => `noch ${n} Stunden`,
    sensorRemMin1: (n) => `noch ${n} Minute`,
    sensorRemMin2_4: (n) => `noch ${n} Minuten`,
    sensorRemMin5Plus: (n) => `noch ${n} Minuten`,
    alarmLowTitle: 'Niedrig-Alarm',
    alarmHighTitle: 'Hoch-Alarm',
    snoozeAlarm: 'Schlummern',
    snoozeUntilNormalSub: 'Der Alarm meldet sich erst wieder, wenn der Wert zwischen die eingestellten Alarmschwellen zurückkehrt und erneut überschritten wird',
    snoozeForMin: (m) => `Alarm für ${m} Min. schlummern`,
    btnSnoozeMinutesShort: (m) => `${m} Min. schlummern`,
    snoozeForMinSub: 'Erinnert erneut, falls der Wert jenseits der Alarmschwelle bleibt',
    openApp: 'LibreBar11 öffnen',
    alarmSnoozedUntilNormalBanner: 'Alarm ist bis zum nächsten Überschreiten der Alarmschwelle pausiert.',
    alarmPersonLabel: (name) => `Person: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarm pausiert bis ${u} (erneut in ca. ${r} Min.).`,
    alarmBlinkingBanner: 'Alarm ist aktiv. Stellen Sie ihn für die eingestellte Dauer oder bis zum erneuten Überschreiten der Alarmschwelle stumm.',
    alarmBannerSolidSub: 'Alarm ist aktiv (Widget leuchtet). Stellen Sie ihn für die eingestellte Dauer oder bis zum erneuten Überschreiten der Alarmschwelle stumm.',
    btnSignIn: 'Anmelden',
    btnLaunchWizard: 'Einrichtungsassistent starten',
    predictiveBannerLow: (val, unit, min) => `▽ Vorhersage niedriger Glukose (ca. ${val} ${unit} in ${min} Min.)`,
    predictiveBannerHigh: (val, unit, min) => `△ Vorhersage hoher Glukose (ca. ${val} ${unit} in ${min} Min.)`,
    predictiveBannerSub: 'Durch Schlummern wird dieser Hinweis für 30 Minuten ausgeblendet. Bei Überschreiten einer Alarmschwelle erscheint der Alarm wie gewohnt.',
    chartNowLabel: 'Jetzt',
    confirmBtn: 'Bestätigen',
    secConnectionTitle: 'Verbundene Konten und Personen',
    helpConnectionTitle: 'Verbundene Konten und Personen',
    helpConnectionLead: 'Mehrere Konten, Personen & Passwortsicherheit',
    helpConnectionBody: 'FreeStyle Libre (LibreLinkUp): Geben Sie die Zugangsdaten eines Follower-Kontos (LibreLinkUp) ein. Ein Konto kann mehrere überwachte Personen gleichzeitig anzeigen.\n\nDexcom (G6, G7, ONE+): Geben Sie die Daten Ihres Haupt-Dexcom-Kontos (Benutzername, E-Mail oder Telefon) mit aktiviertem Share und mindestens einem eingeladenen Follower ein.\n\nAlle Passwörter werden lokal in Windows (DPAPI) verschlüsselt und ausschließlich direkt an die offiziellen Server des jeweiligen Dienstes gesendet.',
    helpConnectionOptionsLead: 'Anzeige, Reihenfolge und Kontoverwaltung',
    helpConnectionB1: 'Widget in der Taskleiste anzeigen – aktiviert oder deaktiviert die Anzeige des Glukosewerts dieser Person direkt in der Windows-Taskleiste (mindestens eine Person muss sichtbar bleiben).',
    helpConnectionB2: 'Name der Person im Widget anzeigen – zeigt einen kurzen Namen oder Spitznamen direkt neben dem Glukosewert in der Taskleiste an, ideal bei mehreren verbundenen Personen.',
    helpConnectionB3: 'Reihenfolge der Personen (▲ / ▼) – Pfeile (sichtbar bei mehreren Personen) ändern die Reihenfolge sowohl in der Liste als auch von links nach rechts in der Taskleiste.',
    helpConnectionB4: 'Name in der oberen Leiste anzeigen – zeigt den Namen der aktuell gewählten Person in der Kopfzeile des geöffneten App-Fensters an.',
    helpConnectionB5: 'Abmelden – entfernt gespeicherte Zugangsdaten von diesem Computer, behält jedoch Design-, Widget- und Alarmeinstellungen bei und führt zurück zur Anmeldung.',
    helpConnectionB6: 'App-Daten löschen – löscht gespeicherte Zugangsdaten, alle Einstellungen und den Verlauf vollständig und deaktiviert den Windows-Autostart. Die Datei LibreBar11.exe bleibt auf dem Datenträger (im Dialog können Sie deren Ordner zum manuellen Löschen öffnen).',
    helpConnectionB7: 'Einrichtungsassistent starten – Schaltfläche (sichtbar, wenn kein Konto verbunden ist) startet den Assistenten erneut für die schrittweise Einrichtung von Sprache, Design, Verbindung und Alarmen.',
    dataFooterUpdatedWithAge: (t, a) => `Aktualisiert ${t} | Alter: ${a}`,
    settingsAccountsTitle: 'Verbundene Konten',
    settingsProfilesTitle: 'Überwachte Personen',
    settingsAddAccountBtn: '+ Weiteres Konto hinzufügen',
    settingsAddAccountShortBtn: '+ Konto hinzufügen',
    settingsRemoveAccountBtn: 'Konto entfernen',
    removeAccountConfirmTitle: 'Konto entfernen?',
    removeAccountConfirmBody: (email, n) => `Möchten Sie das Konto ${email} und alle verknüpften Personen (${n}) wirklich entfernen?`,
    lblDisplayName: 'Anzeigename',
    nameModeFromServerFmt: (remote) => `Vom Server (${remote})`,
    nameModeCustom: 'Eigener',
    lblCustomNameDexcom: 'Eigener Name für die Person',
    nameCustomPlaceholder: 'z. B. Lukas',
    chkShowOnTaskbar: 'Widget auf der Taskleiste anzeigen',
    chkShowProfileNameInWidget: 'Namen im Widget anzeigen',
    errLastVisibleProfile: 'Mindestens eine Person muss auf der Taskleiste sichtbar bleiben.',
    lblProvider: 'Dienst',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'In Vorbereitung',
    providerHintLibreLinkUp: 'Geben Sie die Zugangsdaten des Follower-Kontos (LibreLinkUp) ein. Ein Follower-Konto kann mehrere Personen gleichzeitig anzeigen.',
    providerHintDexcom: 'Geben Sie die Zugangsdaten Ihres Haupt-Dexcom-Kontos ein (aus der Sensor-App – Dexcom Follow wird nicht unterstützt). Aktivieren Sie Share in der Dexcom-App und laden Sie mindestens einen Follower ein (bei Bedarf einfach Ihre eigene zweite E-Mail).',
    lblDexcomUsername: 'Benutzername, E-Mail oder Telefon',
    regionDexcomOus: 'Außerhalb USA (Europa u. a.)',
    regionDexcomUs: 'USA',
    dexcomDisclaimerOne: 'Dexcom Share liefert Daten im 5-Minuten-Intervall ohne Angaben zu Sensoralter oder Seriennummer.',
    dexcomDisclaimerPrediction: 'Prädiktive Alarme und die Prognosekurve sind bei Dexcom weniger genau als bei 1-minütigen FreeStyle-Libre-Daten.',
    trendArrowDexcomOnlyNote: 'Bei Dexcom-Konten wird immer die native 7-stufige Pfeilskala (inkl. ⇈ und ⇊) verwendet.',
    trendArrowMixedNote: 'Für LibreLinkUp-Konten gilt der gewählte Modus; Dexcom-Konten nutzen immer native 7-stufige Pfeile (inkl. ⇈ und ⇊).',
    helpTrendDexcomTitle: 'Dexcom-Trendpfeile',
    helpTrendDexcomLead: 'Native Dexcom-Pfeile (7 Stufen)',
    helpTrendDexcomBody: 'Dexcom Share liefert eine eigene offizielle 7-stufige Trendbewertung direkt vom Sensor (einschließlich Doppelpfeilen ⇈ und ⇊). Diese Einstellung ist bei Dexcom-Konten fest vorgegeben.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Keine Daten von Dexcom Share',
    shareHelpTitle: 'Warum fehlen Daten von Dexcom Share?',
    shareHelpBody: '1. Prüfen Sie in der Dexcom-App, ob Share eingeschaltet ist.\n2. Stellen Sie sicher, dass mindestens ein Follower in Dexcom Follow eingeladen und aktiv ist.\n3. Prüfen Sie die Internetverbindung des Telefons und ob der Sensor noch aufwärmt.',
    shareHelpCloseBtn: 'Schließen',
    addAccountModalTitle: 'Weiteres Konto hinzufügen',
    wizDiscoveredProfilesFmt: (n) => `Gefundene Personen: ${n}`,
    disclaimerSharedAlarmsMulti: 'Aktuell gelten Alarmschwellen und Zielbereich gemeinsam für alle überwachten Personen. Wenn Sie individuelle Einstellungen pro Person wünschen, geben Sie uns gerne Bescheid.',
    disclaimerProviderOnlyLlu: 'Standardwerte für Zielbereich und Alarmschwellen wurden automatisch aus Ihrem LibreLinkUp-Konto (aus FreeStyle LibreLink) übernommen und können hier angepasst werden. Dies funktioniert nur bei LibreLinkUp; Dexcom überträgt diese Werte nicht.',
    disclaimerProviderOnlyDexcom: 'Dexcom überträgt keinen Zielbereich und keine Alarmschwellen aus der Haupt-App – bitte stellen Sie diese hier nach Bedarf ein. (Die automatische Übernahme funktioniert nur bei LibreLinkUp.)',
    disclaimerProviderMixed: 'Standardwerte wurden aus dem verbundenen LibreLinkUp-Konto übernommen (Dexcom überträgt diese Werte nicht) und gelten gemeinsam für alle überwachten Personen – hier frei anpassbar.',
    settingsSharedThresholdsNote: 'Alarmschwellen und Zielbereich gelten in dieser Version gemeinsam für alle überwachten Personen.',
    connected: 'Verbunden',
    disconnected: 'Getrennt',
    email: 'LibreLinkUp E-Mail',
    password: 'Passwort',
    region: 'Region',
    regionAuto: 'Automatisch (empfohlen)',
    secWidgetProps: 'Widget-Eigenschaften',
    widgetSize: 'Widget-Größe',
    sizeStandard: 'Standard',
    sizeCompact: 'Kompakt',
    borderWidthLabel: 'Widget-Rahmen',
    borderThin: 'Schmal',
    borderStandard: 'Standard',
    placement: 'Widget-Anzeige',
    placeBoth: 'Taskleiste + Infobereich',
    placeLeft: 'Nur auf Taskleiste',
    placeTray: 'Nur Infobereich',
    monitorTargetLabel: 'Bildschirm',
    monitorDisplayFmt: (n) => `Bildschirm ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Bildschirm ${n} (getrennt)`,
    monitorModelWithNumberFmt: (model, n) => `Bildschirm ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (getrennt)`,
    monitorInternalDefaultName: 'Laptop-Display',
    taskbarAlignmentLabel: 'Taskleisten-Ausrichtung',
    alignLeft: 'Links',
    alignRight: 'Rechts',
    leftOffsetPx: 'Abstand links (px)',
    rightOffsetPx: 'Abstand rechts (px)',
    showUnitLabel: (u) => `Einheit anzeigen (${u})`,
    showDeltaLabel: 'Delta (Glukoseänderung) anzeigen',
    showAgeLabel: (s) => `Messwert-Alter anzeigen (${s})`,
    ageFormatLabel: 'Altersformat',
    ageMin: (s) => `Minuten (${s})`,
    ageSec: (s) => `Sekunden (${s})`,
    enableStaleGrayout: 'Veraltete Werte grau darstellen',
    staleMinutesLabel: 'Ausgrauen nach (Min.)',
    secTargetsChart: 'Zielbereich, Verlauf & Trendanzeige',
    units: 'Einheiten',
    pollInterval: 'Abrufintervall (Min.)',
    targetFrom: (u) => `Ziel von (${u})`,
    targetTo: (u) => `Ziel bis (${u})`,
    chartLength: 'Verlaufsdauer (1–24 h)',
    secAlarms: 'Alarme',
    secPredictiveAlarms: 'Prädiktive Alarme',
    alarmLowLabel: (u) => `Niedrig-Alarm (${u})`,
    alarmHighLabel: (u) => `Hoch-Alarm (${u})`,
    snoozeMinutesLabel: 'Schlummern (Min.)',
    blinkOnAlarmLabel: 'Alarme verwenden',
    radAlarmModeBlink: 'Bei Überschreiten der Alarmschwelle blinken',
    radAlarmModeSolid: 'Widget bei Überschreiten der Alarmschwelle beleuchten',
    predictiveAlarmsLabel: 'Prädiktive Alarme verwenden',
    predictiveThresholdSourceLabel: 'Prädiktiven Alarm auslösen nach',
    predSourceAlarms: 'Alarmschwellen',
    predSourceTarget: 'Zielbereich',
    predictiveLeadLabel: 'Im Voraus warnen',
    predictiveLeadOptionFmt: (m) => `${m} Min.`,
    showOverFullscreenOnAlarmLabel: 'Blinkendes Widget mit Alarm anzeigen, wenn eine App im Vollbild läuft',
    showOverFullscreenOnAlarmSolidLabel: 'Leuchtendes Widget mit Alarm anzeigen, wenn eine App im Vollbild läuft',
    keepBorderOnTimedSnoozeLabel: 'Widget-Rahmen bei zeitlich begrenzter Alarmschlummerfunktion behalten',
    secGeneral: 'Allgemein, Design & Sprache',
    languageLabel: 'Sprache',
    themeLabel: 'App-Design',
    themeAuto: 'Automatisch (Windows)',
    themeDark: 'Dunkel',
    themeLight: 'Hell',
    themeOled: 'OLED',
    fontSizeLabel: 'Schriftgröße',
    fontSizeMinimalist: 'Minimalistisch',
    fontSizeLarger: 'Größer',
    fontSizeLargest: 'Am größten',
    lblSensorDuration: 'Sensorlaufzeit',
    sensorDuration15: '15 Tage (Libre 2+, Libre 3+)',
    sensorDuration14: '14 Tage (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 Tage (Dexcom)',
    showNameInHeader: 'Namen in der Kopfzeile anzeigen',
    startWithWindows: 'Automatisch mit Windows 11 starten',
    saveBtn: 'Speichern',
    savedBtnLabel: '✓ Gespeichert',
    saveConnectBtn: 'Speichern & Verbinden',
    logoutBtn: 'Abmelden',
    clearDataBtn: 'App-Daten löschen',
    loggedOutNotice: 'Konto abgemeldet.',
    exitBtn: 'App beenden',
    savedNotice: '✓ Einstellungen gespeichert',
    logoutConfirmTitle: 'Vom Konto abmelden',
    logoutConfirmBody1: 'Möchten Sie sich wirklich von Ihrem LibreLinkUp-Konto abmelden?',
    logoutConfirmBody2: 'Ihre gespeicherten Zugangsdaten werden entfernt, während Ihre Darstellungs- und Alarmeinstellungen erhalten bleiben.',
    logoutConfirmYes: 'Abmelden',
    logoutConfirmCancel: 'Abbrechen',
    clearDataConfirmTitle: 'App-Daten löschen',
    clearDataConfirmBody1: 'Möchten Sie wirklich alle gespeicherten Daten von LibreBar11 löschen?',
    clearDataConfirmBody2: 'Diese Aktion entfernt Ihre Zugangsdaten, Einstellungen, den Messverlauf und deaktiviert den automatischen Start mit Windows. Die ausführbare Programmdatei (LibreBar11.exe) wird nicht automatisch gelöscht – falls Sie die App nicht mehr verwenden möchten, löschen Sie sie manuell.',
    clearDataConfirmYes: 'Daten löschen und beenden',
    clearDataOpenFolderBtn: 'Dateiordner öffnen',
    clearDataConfirmCancel: 'Abbrechen',
    clearDataOpenFolderSimHint: 'In der echten Windows 11-App öffnet der Explorer hier den Ordner mit LibreBar11.exe.',
    aboutDesc: 'Aktueller Glukosewert von Freestyle Libre-Sensoren, Trendpfeile und intelligente Warnungen direkt auf der Windows 11-Taskleiste.',
    aboutLinksTitle: 'Links & Unterstützung',
    aboutLinksIntro: 'Die Anwendung ist kostenlos verfügbar und ihre Entwicklung ist auf GitHub offen. Wenn sie Ihnen die tägliche Überwachung der Glukosewerte erleichtert und Sie damit zufrieden sind, können Sie die Weiterentwicklung mit einem freiwilligen Beitrag unterstützen. Jede Unterstützung freut mich und hilft, die App weiter zu verbessern.',
    aboutLinksSupportNote1: 'Zur Unterstützung können Sie einen QR-Code für Zahlungen in Tschechischen Kronen (CZK) oder die IBAN für eine SEPA-Überweisung in Euro (EUR) nutzen. Zahlungen in anderen Währungen, beispielsweise in USD, biete ich vorerst nicht direkt an – vor allem wegen der damit verbundenen Gebühren und des Verwaltungsaufwands.',
    aboutLinksSupportNote2: 'Wenn Sie mich anders als finanziell unterstützen möchten, schreiben Sie mir bitte eine E-Mail und wir finden gemeinsam einen passenden Weg.',
    aboutLinksThanks: 'Vielen Dank ♥',
    supportRevealBtn: 'Projekt unterstützen',
    supportCzkBtn: 'Unterstützung in CZK',
    supportEurBtn: 'Unterstützung in EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Kontonummer: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Revolut URL: ',
    supportCopyBtn: 'Kopieren',
    supportCopied: '✓ Kopiert',
    supportEurNoQrNote: 'Aus technischen Gründen ist eine QR-Zahlung nur in CZK möglich. Für Unterstützung in EUR nutzen Sie bitte eine SEPA-Banküberweisung an die angegebene IBAN.',
    supportRevolutPreferNote: 'Wenn möglich, freue ich mich vorrangig über den QR-Code in CZK oder eine SEPA-Überweisung in EUR.',
    supportOperatorInfo: 'Betreiber und Empfänger freiwilliger Unterstützung: Jiří Frydrych, Unternehmens-ID (IČO): 17622352, Sitz: Dolní 2301, 760 01 Zlín, Tschechische Republik, im tschechischen Gewerberegister eingetragene natürliche Person. Nicht mehrwertsteuerpflichtig.',
    aboutContactTitle: 'Kontakt & Feedback',
    aboutContactBody1Pre: 'Haben Sie eine Idee, was die App noch verbessern könnte? Funktioniert etwas nicht wie erwartet oder bereitet Ihnen die App einfach Freude? Schreiben Sie mir an ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Über jeden Hinweis, Vorschlag oder eine nette Nachricht freue ich mich sehr – sie helfen mir, die App weiterzuentwickeln.',
    aboutContactBody2: 'Falls Sie auf einen Fehler stoßen, beschreiben Sie ihn bitte möglichst genau, idealerweise einschließlich dessen, was Sie gerade getan haben und was passiert ist. So habe ich eine deutlich bessere Chance, das Problem zu finden und in einer der nächsten Versionen zu beheben.',
    aboutContactBody3: 'Ich freue mich auf Ihre Nachrichten!',
    aboutContactCopyBtn: 'E-Mail kopieren',
    aboutContactMailBtn: 'E-Mail-Programm öffnen',
    aboutWebBtn: 'Projekt-GitHub',
    aboutSupportBtn: 'Releases & (.exe)',
    aboutCommunityTitle: 'LibreBar11-Benutzercommunity',
    aboutCommunityBody: 'Treten Sie unserer Facebook-Gruppe bei, um aktuelle Informationen zu neuen App-Versionen, wichtige Betriebshinweise und weitere Neuigkeiten zu erhalten. Die Gruppe dient außerdem dem Erfahrungsaustausch, der gegenseitigen Hilfe und Tipps rund um die Nutzung von LibreBar11.',
    aboutCommunityBtn: 'Der Facebook-Gruppe beitreten',
    aboutHelpTitle: 'Hilfe & Tipps',
    helpDeltaLead: 'Delta (Glukoseänderung): ',
    helpDeltaBody: 'Zeigt die Differenz zwischen aktuellem und vorherigem Sensorwert (z. B. +0,4 oder −0,3 mmol/l), um das Tempo des Anstiegs oder Abfalls schnell einzuschätzen.',
    helpStaleLead: 'Ausgrauen veralteter Daten: ',
    helpStaleBody: 'Kommt längere Zeit kein neuer Sensorwert (z. B. bei Verbindungsverlust), wird der Wert grau dargestellt, damit Sie sich nicht auf veraltete Daten verlassen. Standard sind 10 Min. für LibreLinkUp und 11 Min. für Dexcom Share (jederzeit in den Einstellungen anpassbar).',
    helpBetaLead: 'Testversionen (Beta): ',
    helpBetaBody: 'Durch Aktivieren dieser Option unter Allgemein testen Sie kommende Funktionen vor der finalen Veröffentlichung. Beta-Versionen können unfertige Elemente oder kleinere Fehler enthalten, werden aber stets mit dem Ziel größtmöglicher Funktionalität entwickelt. Vielen Dank im Voraus für Hinweise zu solchen Mängeln und Feedback auf GitHub oder per E-Mail.',
    helpUpdatesLead: 'Update-Prüfung: ',
    helpUpdatesBody: 'Die Anwendung prüft einmal täglich um 14:00 Uhr Ortszeit auf neue Releases auf GitHub. So müssen Sie sich um nichts kümmern und verpassen keine neue Version. Sie können jedoch jederzeit auf der Registerkarte "Über" manuell nach Updates suchen.',
    helpFeaturesTitle: 'Smarte Funktionen von LibreBar11',
    helpFeaturesBody:
      '• Ständiger Überblick direkt in der Windows-11-Taskleiste – aktuelle Glukose, Trendrichtung und Farbstatus stets im Blick, ohne Browser oder Telefon öffnen zu müssen.\n• Glukosevorhersage – berechnet aus dem aktuellen Trend eine zukünftige Kurve und warnt rechtzeitig vor dem Überschreiten der gesetzten Grenze.\n• Visuelle Alarme auch im Vollbildmodus – optionale blinkende Hinweise selbst beim Videoschauen oder Spielen im Vollbild.\n• Intelligentes Schlummern von Alarmen – schaltet den Alarm für eine gewählte Minutenzahl stumm oder automatisch bis zur Rückkehr zwischen die Alarmschwellen.\n• Schutz vor veralteten Daten – graut den Wert automatisch aus, wenn die Serverübertragung abreißt, damit Sie sich nie auf alte Daten verlassen.\n• Maximale Privatsphäre ohne Tracking – Zugangsdaten werden direkt in Windows verschlüsselt und die App sendet weder Analysen noch Telemetrie.',
    helpGeneralUpdatesTitle: 'Allgemein, Design & Sprache',
    helpGenAppearanceLead: 'Darstellung & Designs',
    helpGenThemeAutoDarkLight: 'Automatisch / Dunkel / Hell: Automatisch wechselt anhand von Windows zwischen hellem und dunklem Design (aktiviert OLED niemals automatisch). Dunkel und Hell legen das Design fest.',
    helpGenThemeOled: 'OLED: Manuell wählbarer tiefschwarzer Hintergrund (#000000) ohne Schatten und halbtransparente Flächen, mit angenehmerem Textkontrast und leicht entsättigten Statusfarben für OLED-Bildschirme. Das Taskleisten-Widget ist im Normalzustand ohne sichtbare Füllung und Rahmen (Klicks bleiben aktiv).',
    helpGenFontSize: 'Schriftgröße: Passt die Schriftgröße (Minimalistisch, Größer, Am größten) nur im geöffneten Hauptfenster an. Taskleisten-Widget und Infobereich-Symbol bleiben unverändert.',
    helpGenSeasonal: 'Saisonale Designs: Zeigt an ausgewählten Tagen im Jahr dezente festliche Details in Diagramm und Bannern (z. B. Weihnachten oder Silvester). Taskleisten-Widget und Infobereich-Symbol bleiben unverändert.',
    helpGenAppLead: 'Sprache, Sensor & Verhalten',
    helpGenLanguage: 'App-Sprache: Wählen Sie eine von 7 Sprachen (Tschechisch, Slowakisch, Polnisch, Englisch, Deutsch, Spanisch, Ukrainisch) oder die automatische Erkennung anhand der Windows-Sprache (mit Englisch als Fallback).',
    helpGenSensorDuration: 'Sensorlaufzeit: Legt die Laufzeit des Sensors fest (15 Tage für Libre 2+/3+, 14 Tage für Libre 2/3), damit die Restzeit in der Fußzeile des Tabs Daten stimmt. Für Dexcom-Sensoren (10 Tage) liefert Dexcom Share keine Angaben zum Sensoralter, daher wird dort kein Countdown angezeigt.',
    helpGenAutoStart: 'Automatisch mit Windows 11 starten: Startet LibreBar11 direkt nach der Anmeldung, damit der Glukosewert sofort sichtbar ist.',
    helpGenCloseOnlyX: 'Hauptfenster nur per X schließen: Wenn aktiviert, schließt sich das Fenster nicht beim Klick daneben, sondern erst über die Schaltfläche ×. Das geöffnete App-Fenster bleibt so stets auf dem Desktop sichtbar, überdeckt aber niemals laufende Apps oder Fenster.',
    helpGenOledShift: 'OLED-Einbrennschutz (Widget-Verschiebung): Funktioniert unabhängig vom gewählten Design. Verschiebt das Taskleisten-Widget alle 4 Minuten leicht in einem 3×3-Raster (-2 / 0 / +2 px), um das Risiko des Einbrennens auf OLED-Displays zu verringern. Beim Ausschalten springt es sofort zurück.',
    helpGenUpdatesLead: 'Updates & Neuigkeiten',
    helpGenWhatsNew: 'Neuigkeiten nach Update: Zeigt nach dem Installieren einer neuen Version eine kurze Übersicht der Änderungen direkt im Tab Daten an.',
    includeBetaUpdatesLabel: 'Vorabversionen (Beta) bei Update-Prüfung einbeziehen',
    showWhatsNewLabel: 'Neuigkeiten-Übersicht nach App-Update anzeigen',
    closeWindowOnlyWithXLabel: 'Hauptfenster nur mit dem Schließen-Kreuz schließen',
    closeWindowOnlyWithXTip: 'Wenn aktiviert, schließt sich das Hauptfenster nicht beim Klicken außerhalb, sondern bleibt im Hintergrund, bis Sie auf das Kreuz klicken.',
    enableSeasonalThemesLabel: 'Saisonale App-Designs',
    enableSeasonalThemesTip: 'Zeigt an ausgewählten Tagen im Jahr z. B. dezente festliche Dekorationen im Diagramm und in Warnbannern an.',
    oledPixelShiftLabel: 'OLED-Einbrennschutz (Widget-Verschiebung)',
    oledPixelShiftTip: 'Verschiebt die Widgets alle 4 Minuten gemeinsam um bis zu 12 px waagerecht in den freien Raum und 2–6 px senkrecht je nach Platz auf jedem Monitor (mit 2 px Reserve zum Taskleistenrand), um das Einbrennrisiko bei OLED-Displays zu verringern. Funktioniert mit allen Designs.',
    discardChangesBtn: 'Änderungen verwerfen',
    exitConfirmTitle: 'LibreBar11 beenden?',
    exitConfirmBody: 'Die App zeigt keine Glukosewerte mehr auf der Taskleiste und im Infobereich an. Möchten Sie sie wirklich beenden?',
    exitConfirmYes: 'App beenden',
    exitConfirmNo: 'Abbrechen',
    wizTaskbarAlignNote: 'Windows 11-Tipp: Bei Ausrichtung Links (Standard) dockt das Widget links neben zentrierten Taskleistensymbolen an und wird über Abstand links (px) positioniert – z. B. neben Windows-Widgets. Bei Ausrichtung Rechts verankert es sich dynamisch direkt links neben dem Infobereich (passt sich der Breite an) über Abstand rechts (px). Windows-Widgets lassen sich bei Bedarf deaktivieren unter Einstellungen → Personalisierung → Taskleiste → Taskleistenelemente → Widgets.',
    wizOpenTaskbarSettingsBtn: 'Windows-Taskleisteneinstellungen öffnen',
    whatsNewBadge: (ver) => `Neuigkeiten in ${ver}`,
    whatsNewTitle: 'Übersicht der Neuerungen',
    whatsNewVersionHeader: (ver) => `Version ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Ukrainisch als 7. App-Sprache: Vollständige ukrainische Lokalisierung (Українська) mit scharfer Vektorflagge, automatischer Windows-Spracherkennung, korrekten Pluralformen und Hilfetexten hinzugefügt. Im Einrichtungsassistenten finden Sie sie unter Weitere Sprachen, in den Einstellungen direkt bei den übrigen Sprachen.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Dezente saisonale Designs im Hauptfenster: In der Weihnachtszeit (21.12. – 30.12.) zeigen Diagramm, Neuigkeiten und Update-Bereich sanften Schneefall, schlichte Tannendekorationen und festliche Details in Warnbannern; an Silvester und Neujahr (31.12. – 1.1.) erscheinen fein aufsteigende Bläschen, goldene Akzente und die neue Jahreszahl. Taskleisten-Widget und Infobereich-Symbol bleiben unverändert.',
          'Standardmäßig aktiviert und jederzeit abschaltbar: Saisonale Designs sind standardmäßig aktiviert und können jederzeit in den Einstellungen (Allgemein, Design und Sprache) deaktiviert werden.',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Stabileres Taskleisten-Widget ohne Flackern: Normales Wechseln zwischen Fenstern und Apps löst kein unnötiges Neuausrichten mehr aus, sodass das Widget zuverlässig über der Taskleiste sichtbar bleibt.',
          'Zuverlässigere Alarme und Namen bei mehreren Konten: Schlummerfristen, Vorhersagepausen, das Ausgrauen veralteter Daten und die standardmäßige Namensanzeige im Widget funktionieren nun für alle verbundenen Personen gleichzeitig korrekt.',
          'Klarere Fehler, sicherere Anmeldung und einheitlicher Dezimalpunkt: Serverfehler zeigen nun einen lesbaren HTTP-Code, während der Anmeldung sind Anbieterwechsel und Zurück-Taste gesperrt, die Mindestzeit zum Ausgrauen für Dexcom ist auf 11 Minuten vereinheitlicht und die Trendpfeil-Hilfe nutzt in allen Sprachen einen Dezimalpunkt.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Schutz vor Kontosperrung und überlappenden Abrufen: Anmelde-, Prüf- und Aktualisierungsaktionen verhindern Doppelklicks und überlappende Hintergrundabfragen; bei Anmeldefehlern, erforderlicher Bestätigung oder vorübergehender Sperre wartet die App auf eine Benutzeraktion und hält die Intervalle für LibreLinkUp (mind. 1 Min.) und Dexcom Share (5 Min. + 15 s) strikt ein.',
          'Zuverlässiges Schlummern des blauen Vorhersage-Banners: Ein Klick auf Schlummern blendet die Vorhersagewarnung für die aktive Person nun zuverlässig für 30 Minuten aus.',
          'Einheitlicher Dezimalpunkt und Standardzeit fürs Ausgrauen: Der Differenzwert (Delta) im Widget nutzt in allen Sprachen einen Dezimalpunkt und die Standardzeit für veraltete Daten ist auf 10 Minuten vereinheitlicht (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Genaueres Diagramm und Prognose nach Aktualisierung: Die gestrichelte Prognoselinie schließt nun immer nahtlos am letzten echten Diagrammpunkt an, nutzt direkt nach dem ersten Datenabruf auch ältere zusammenhängende Server-Verlaufspunkte und bleibt ausgeblendet, wenn zu wenige aktuelle Daten vorliegen.',
          'Zuverlässiger LibreLinkUp-Servername: Der Name der überwachten Person wird korrekt vom Server geladen, und die Kopfzeile der Personenkarte in Einstellungen und Assistent zeigt stets den ursprünglichen Servernamen – auch wenn ein eigener Name für Widget und Fensterkopf verwendet wird.',
          'Flüssiges Tippen des eigenen Namens: Das Eingabefeld verliert nach dem ersten Zeichen nicht mehr den Fokus und erlaubt Leerzeichen zwischen Wörtern.',
          'Aufgeräumtere Update-Fortschrittsanzeige: Während des Herunterladens und Installierens einer neuen Version wird der Hinweis auf ein späteres Update ausgeblendet und durch Statusmeldung und Fortschrittsbalken ersetzt.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Angenehmere Formulare und Anmeldung: Platzhaltertext verschwindet sofort beim Klicken und Anmeldeformulare lassen sich mit Enter absenden. Die Prüfung leerer Felder unterscheidet zwischen LibreLinkUp und Dexcom Share und blendet Fehler beim Dienstwechsel sofort aus.',
          'Übersichtlicheres Hinzufügen mehrerer Konten im Assistenten: + Weiteres Konto hinzufügen steht nun unterhalb des verbundenen Kontoblocks, das neue Formular öffnet sich unter einer Trennlinie ohne Verlust der vorherigen Daten, der nächste Schritt zeigt Werte aller Konten und ein benutzerdefinierter Dexcom-Name wird sofort gespeichert. Zudem gibt es klare Hinweise zum Abrufintervall für LibreLinkUp (1 Min.) und Dexcom Share (5 Min.) sowie Standardwerte fürs Ausgrauen von 10 Min. (LibreLinkUp) und 11 Min. (Dexcom Share).',
          'Aufgeräumterer Daten-Tab und Verlauf: Nach dem Entfernen anderer Konten verschwindet #2 sofort, der Umschalter für 2–4 Personen nutzt den Platz besser, Zeit im Ziel (12 h) bleibt einzeilig und zukünftige Achsenbeschriftungen +30 m und +1 h sind dezent abgedunkelt.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Stabile Breite für alle dynamischen Schaltflächen: Schaltflächen wie Nach Updates suchen, Kopieren, Speichern, Anmelden oder Schlummern behalten nun die Breite ihres längsten Zustands in der aktuellen Sprache und springen oder schneiden keinen Text mehr ab.',
          'Schnellere Datenwiederherstellung nach Start und Update: Gültige LibreLinkUp-Sitzungen werden sicher per Windows DPAPI zwischengespeichert, und vorübergehende Startfehler lösen schnelle Neuversuche (nach 5 und 10 s) statt einer vollen Abfragepause aus.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Verbessertes Fenster-, Widget- und Tray-Verhalten: Bei links ausgerichteter Taskleiste öffnet das Fenster immer ganz links, der Wechsel zwischen Widgets klappt mit einem Klick, und Widgets bleiben auch nach Startmenü oder ausgeblendeten Symbolen stabil sichtbar. Ab 2 Konten zeigt der Infobereich einen priorisierten Farbpunkt mit mehrzeiligem Tooltip und Personenliste im Kontextmenü.',
          'Übersichtlichere Konten- und Personenverwaltung: Personen werden unter ihrem Konto gruppiert, lassen sich per ▲/▼ umsortieren und haben eine eigene Option für den Namen im Widget. Alle Einstellungen werden erst per Speichern übernommen, und eingegebene Zugangsdaten wandern direkt in den Assistenten.',
          'Klareres Diagramm und ruhigere Prognose: Bei Sensorausfällen über 20 Min. wird die Linie unterbrochen, die gedämpfte Prognose verläuft konservativer und die Fußzeile nutzt das Format Aktualisiert HH:mm | Alter: vor X Min.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Klarere Y-Achsen-Skalierung: Das Raster kehrt zu gut lesbaren geraden Schritten von 2,0 mmol/l (40 mg/dl) statt unpraktischer 1,5-mmol/l-Schritte zurück.',
          'Engere Ränder ohne feste Obergrenze: Obere und untere Diagrammgrenzen folgen den tatsächlichen Daten mit knappem Abstand und ohne Leerflächen; bei echter Hypoglykämie ankert die Untergrenze bei 2,0 mmol/l (40 mg/dl).',
          'Saubere Rasterkanten: Beschriftungen zu nah am oberen oder unteren Rand werden gegen Abschneiden ausgeblendet, ergänzt durch dezente Randlinien.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Volle Dexcom-Unterstützung (G6, G7, ONE+): Im Assistenten und beim Hinzufügen eines Kontos in den Einstellungen können Sie jetzt ein Dexcom-Konto über Dexcom Share (Außerhalb USA oder USA) mit eigenem Namen verbinden.',
          'Angepasst für 5-Minuten-Daten von Dexcom: Nutzt adaptives Abfragen neuer Messwerte, native 7-stufige Trendpfeile inkl. ⇈ / ⇊, blendet die Sensorlaufzeit aus und setzt mindestens 10 Min. für veraltete Werte.',
          'Hilfe bei fehlenden Share-Daten: Wenn Dexcom Share vorübergehend keine Daten liefert, zeigt die Fußzeile einen Hinweis mit ?-Schaltfläche zur Fehlerbehebung.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Erneute Anmeldung ohne Neustart: Nach dem Abmelden zeigt die Einstellungsansicht direkt ein Anmeldeformular sowie eine Schaltfläche zum Starten des Einrichtungsassistenten. Der Tab Daten wird geleert und das Widget zeigt Bindestriche (--); nach dem Anmelden laufen die Live-Daten sofort weiter.',
          'Sicheres Kopieren von Zugangsdaten: Solange der Fokus im E-Mail- oder Passwortfeld liegt, schließt sich das Hauptfenster beim Wechsel zum Passwortmanager oder per Alt+Tab nicht.',
          'Klarere Alarmtexte und Schaltflächenanordnung: Die Schlummerhinweise beschreiben die erneute Meldung nach Rückkehr zwischen die Schwellen nun präzise, und die Schaltflächen im Niedrig-/Hoch-Alarmbanner stehen in einer eigenen Zeile unter dem Beschreibungstext.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Volle Unterstützung für mehrere Personen und Konten: Verbinden Sie ein LibreLinkUp-Konto mit mehreren Personen oder kombinieren Sie mehrere separate Konten. Jede Person besitzt getrennte Daten, Diagrammhistorie, Alarme und ein eigenes Taskleisten-Widget mit 2 px Abstand.',
          'Schneller Personenwechsel im Tab Daten: Ab 2 Personen wandert das Alter in die Fußzeile und die vierte KPI-Karte wird zum kompakten Umschalter mit farbigem Statuspunkt. Ein Klick auf ein Widget öffnet direkt diese Person.',
          'Kontoverwaltung, eigene Namen & Dexcom-Vorbereitung: Konten in Einstellungen oder Assistent hinzufügen/entfernen, Server- oder Wunschnamen wählen und Sichtbarkeit steuern. Der Anmeldedialog ist bereits für künftiges Dexcom Share vorbereitet.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Realistischere 60-Minuten-Glukosevorhersage: Sowohl die Diagrammkurve als auch prädiktive Alarme basieren nun auf einem gewichteten Trend der letzten ca. 12–15 Minuten mit sanfter exponentieller Dämpfung über die Zeit – früh reaktionsschnell in den ersten 15–20 Minuten und ohne übertriebene Ausreißer am 1-Stunden-Horizont.',
          'Einheitliche Berechnung für Diagramm und Warnbanner: Das Überschreiten der Schwelle wird exakt entlang derselben gedämpften Kurve berechnet, die im Diagramm sichtbar ist; zudem wurde der Hilfetext der prädiktiven Alarme präzisiert.',
          'Zeitgewichtete Zeit im Zielbereich (TIR): Die Statistik wird nun streng nach verstrichener Zeit mit linearer Interpolation der Grenzübergänge berechnet, schließt Sensorlücken über 20 Minuten aus und zeigt bei fehlenden Daten neutral „--“ an.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Klarere Gliederung der Einstellungen: Alarme und Prädiktive Alarme besitzen nun eigene Bereiche mit Hilfetext, die Trendanzeige ist mit Zielbereich & Verlauf zusammengeführt und die LibreLinkUp-Verbindung bietet eine eigene Hilfe.',
          'Neuer Alarmmodus „Widget beleuchten“ & Live-Vorschau im Assistenten: Statt zu blinken kann das Widget bei Alarm dauerhaft in der Warnfarbe leuchten – beide Modi lassen sich im Assistenten direkt live testen.',
          'Einheitliche Alarmfarbe & kompaktes Banner: Beim Überschreiten einer Alarmschwelle behalten auch der Wert im Tab Daten sowie Punkt und Pfeil im Widget die Alarmfarbe (auch im Schlummermodus), und das obere Alarmbanner nutzt nun ein kompakteres Layout.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Besser lesbare Zeitmarken der Vorhersage im Diagramm: Die Beschriftungen in der rechten Zukunftszone (+30 m und +1 h) überlappen sich nicht mehr und halten klaren Abstand zur Trennlinie der aktuellen Zeit.',
          'Flüssigerer Update-Übergang ohne Stillstand bei 100 %: Direkt nach dem Download wechselt der Status ohne Hängenbleiben auf „Start der neuen Version wird vorbereitet“.',
          'Übersichtlichere Konto- und Datenverwaltung in den Einstellungen: Der Verbindungsbereich bietet nun eigene Bestätigungsdialoge zum Abmelden unter Beibehaltung der Darstellungs- und Alarmeinstellungen sowie zum vollständigen Löschen aller App-Daten samt direktem Öffnen des Programmordners.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Bessere Steuerung des Update-Hinweises: Im Banner über dem Diagramm können Sie das Update jetzt direkt installieren, mit Später für das aktuelle Öffnen ausblenden oder diese Version dauerhaft überspringen – inklusive Hinweis auf den Tab Über.',
          'Ruhigere Meldungen & sauberere Y-Achse: Bei Verbindungsausfällen erscheint ruhig „Verbindung zum LibreLinkUp-Server wird hergestellt“, Auslassungspunkte in Statusmeldungen wurden entfernt und die Y-Achse startet sauber bei 3,0 mmol/l mit knappem oberen Rand.',
          'Klarere Hilfe, Assistent & Bildschirmnamen: Der Tab Über fasst 6 smarte Kernfunktionen zusammen, Hinweise zu Beta und Updates stehen in den Einstellungen, das interne Panel heißt Laptop-Display und der Assistent schließt mit einer eigenen Abschlussseite.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Präzisere Vorhersagen ohne Fehlalarme: Die Trendberechnung nutzt nun eine geglättete Regression der letzten 15–20 Minuten (nach xDrip-Art), die Kurve wird fest 60 Minuten voraus in einer eigenen rechten Zone („Jetzt“) gezeichnet und prädiktive Alarme lassen sich samt Kurve komplett abschalten.',
          'Flexiblere Frühwarnungen: Wählen Sie zwischen Alarmschwellen oder Zielbereich als Bezugsgrenze, stellen Sie einen Vorlauf von 10–30 Minuten ein, springen Sie per Klick auf das blaue Widget direkt zum Diagramm oder blenden Sie die Warnung per Schlummern für 30 Minuten aus.',
          'Neuer Schritt im Einrichtungsassistenten: Direkt nach den Standardalarmen folgt nun ein eigener Schritt für prädiktive Alarme.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Sanftes Touchpad-Scrollen: Das Scrollen in Einstellungen, Hilfe und Über die App verläuft auf Windows-Präzisionstouchpads nun ruhig ohne Sprünge.',
          'Vereinheitlichte Option „Schlummern“ & Vorrang regulärer Alarme: Die Schlummer-Schaltfläche wurde auf „Schlummern“ verkürzt, mit verständlicherer Erklärung in der Hilfe, und reguläre Alarme haben beim Überschreiten der Schwelle stets Vorrang vor Vorhersagewarnungen.',
          'Klarerer Ablauf beim ersten Start: Vor dem rechtlichen Hinweis mit Countdown zeigt die App nun zuerst kurz, wie sie in der Taskleiste arbeitet und bedient wird.',
          'Verfeinerte Vorhersage & genauere Delta: Das Vorhersagebanner zeigt die Richtung (△ / ▽) kompakt einzeilig, die gestrichelte Vorhersagelinie trägt eine klarere Farbe ohne Endpunkt und die Delta spiegelt den 5-Minuten-Unterschied zuverlässig wider.',
          'Zuverlässiger Update-Fortschritt: Der Download zeigt nun einen schmalen Fortschrittsbalken sowie den Prüfschritt ohne Hängenbleiben bei 100 % vor dem Neustart.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Präzise Alarmschwellenlinien im Diagramm: Die obere orangefarbene und die untere rote gestrichelte Linie auf dem Tab Daten entsprechen nun Ihren tatsächlichen Alarmschwellen statt den Grenzen des grünen Zielbereichs.',
          'Zuverlässige Hardware-Erkennung von Monitoren: Die Bildschirmauswahl erkennt angeschlossene Displays anhand von Modell und Hardware-ID statt der Anzeigenummer, sodass das Widget auch im Modus „Nur zweiter Bildschirm“ auf Ihrem bevorzugten externen Monitor bleibt und beim Trennen nicht auf ein anderes Gerät (z. B. einen Fernseher) springt.',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Nahtloserer Übergang nach Updates und Startanzeige: Nach der Installation einer neuen Version bleibt das Fenster mit „Aktualisierte App wird gestartet.“ sichtbar, bis die neue Version öffnet, und bei normalen Starts erscheint frühestmöglich ein kompaktes Hinweis-Banner „App wird gestartet“.',
          'Zuverlässiges Schließen beim Klick außerhalb: Das Fenster mit den Neuerungen (sowie das Hauptfenster bei deaktivierter Nur-mit-X-schließen-Option) schließt sich nun immer zuverlässig beim Klick außerhalb, auch wenn es nach dem Start ohne aktiven Fokus geöffnet wurde.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Einheitliches Symbol in der Windows-11-Taskleiste: Das angeheftete App-Symbol bleibt auch nach Updates erhalten, und ein erneuter Start bei bereits laufender App holt das vorhandene Fenster in den Vordergrund.',
          'Schnelles Direkt-Update per Klick: Sowohl im Hinweis auf eine neue Version als auch im Tab „Über“ steht nun die Schaltfläche Herunterladen und installieren bereit, die das Update prüft, die Datei ersetzt und die App automatisch neu startet.',
          'Automatisches Öffnen nach dem Update: Nach Abschluss der Aktualisierung öffnet sich sofort das Hauptfenster mit den Neuerungen.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Schnellere Datenaktualisierung nach dem Aufwachen: Nach Ruhezustand oder Standby versucht die App in den ersten Sekunden bis zu dreimal, einen neuen Messwert abzurufen, statt auf das nächste Intervall zu warten.',
          'Robustere Kommunikation mit LibreLinkUp: Bei wiederholten Netzwerkfehlern oder Server-Ratenbegrenzungen verlängert sich das Abfrageintervall schrittweise, und vorübergehende Verbindungsfehler blenden weder das gespeicherte Konto noch die Abmelden-Schaltfläche aus.',
          'Schutz aktiver Schlummerzustände und bestätigter Prognosen in den Einstellungen: Änderungen an Schwellenwerten, Prognosen oder Veraltungszeiten wirken sich erst nach Klick auf Speichern auf Alarme aus, sodass beim Verwerfen kein aktiver Schlummerzustand verloren geht.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Zuverlässigere Einstellungen und Autostart: Das Speichern der Konfiguration ist nun gegen Unterbrechungen geschützt, und beim Verschieben der App in einen anderen Ordner wird der Windows-Autostartpfad automatisch aktualisiert.',
          'Genauere Statistik und sofortige Designanpassung: Die Prozentwerte im Zielbereich ergeben nun immer genau 100 %, das Erscheinungsbild von Taskleistensymbol und Widget passt sich noch vor dem ersten Messwert sowie bei automatischem Windows-Designwechsel sofort an, und das Schließen per Alt+F4 stellt die Vollbilderkennung zuverlässig wieder her.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Delta-Anzeige in der Taskleiste: In den Widget-Eigenschaften gibt es jetzt die Option Delta (Glukoseänderung) anzeigen, die den Zahlenunterschied zur vorherigen Messung direkt neben dem Glukosewert darstellt, ohne die Widget-Höhe zu vergrößern.',
          'Kontexthilfe (?): Neben der Überschrift Widget-Eigenschaften finden Sie nun eine übersichtliche Hilfe zu allen Darstellungs- und Positionierungsoptionen.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Prädiktive Alarme: Die App analysiert nun die aktuelle Kurvensteigung und warnt rechtzeitig mit blau hinterlegtem Taskleisten-Widget sowie einem Hinweisbanner mit der Schaltfläche Bestätigen auf dem Tab Daten, falls der Verlauf innerhalb des gewählten Vorhersagehorizonts (5–30 Min.) die Niedrig- oder Hoch-Alarmschwelle voraussichtlich überschreitet.',
          'Gestrichelte Vorhersagekurve im Diagramm: Bei aktuellen Daten wird ab dem letzten Messpunkt eine gestrichelte blaue Vorhersagelinie mit hohlem Endkreis entsprechend dem eingestellten Horizont gezeichnet.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Einheitliche Alarmanzeige: Taskleisten-Widget und Tray-Icon zeigen nun stets zuverlässig die aktive Alarmfarbe, und beim Deaktivieren des Blinkens werden auch das Alarmbanner im Hauptfenster ausgeblendet sowie alle zugehörigen Optionen im Bereich Alarme deaktiviert.',
          'Zuverlässiger Schlummerschutz: Änderungen in den Einstellungen vor dem Speichern oder ein Einheitenwechsel beenden eine laufende Schlummerpause nicht mehr vorzeitig; beim Speichern bleibt die Pause auf derselben Alarmseite erhalten und beim Schlummern oder Ablauf wird die Vollbildsichtbarkeit sofort angepasst.',
          'Bessere Stabilität nach Standby und Ausfällen: Nach dem Aufwachen aus dem Energiesparmodus werden sofort frische Daten geladen und die Taskleisten-Position neu verankert, das Tray-Icon behält bei Netzstörungen seinen Fehlerhinweis ohne erneute Anmeldung und der Einrichtungsassistent bleibt bei Monitorwechseln erhalten.',
          'Präzisere Berechnung und Schwellenwerte: Der Wechsel der Sensorlaufzeit (14 oder 15 Tage) wirkt sich sofort auf die Restlaufzeit des laufenden Sensors aus, doppelte Trendpfeile (↑↑ / ↓↓) bleiben auch bei älteren Werten konsistent und beim Bearbeiten eines unteren Grenzwerts wird der obere sofort mitangepasst.',
          'Glattere Blutzuckerkurve im Diagramm: Die Kurve auf dem Tab Daten wird wieder als ruhige, geglättete Linie ohne gezackte Stufen bei Minutenwerten und ohne Überschwinger über die Messwerte hinaus gezeichnet.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Einheitliche Schriftgröße für erklärende Hinweise im gesamten Einrichtungsassistenten für bessere Lesbarkeit.',
          'Abschließender Hinweis im letzten Schritt des Assistenten mit der Empfehlung, später auch die detaillierten Optionen und Erklärungen in den Einstellungen durchzugehen.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Korrigierte Schlummerlogik: „Schlummern bis zum nächsten Überschreiten der Alarmschwelle“ bleibt bei Schwankungen oder identischen Werten jenseits der Schwelle pausiert und warnt erst nach Rückkehr und erneutem Überschreiten wieder (bei Datenausfall/Ausgrauen wird die Pause sicher zurückgesetzt).',
          'Umbenennung von Banner-Button und Menüeinträgen auf „Schlummern bis zum nächsten Überschreiten der Alarmschwelle“ mit sauberem Zeilenumbruch.',
          'Übersichtlichere Sektion Alarme in den Einstellungen (Blink-Schalter oben, graut die Grenzwerte beim Deaktivieren aus) sowie neue Kontexthilfe (?) neben der Überschrift Alarme.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Die Übersicht der Neuerungen nach einem Update zeigt nun ausschließlich Änderungen aus Versionen an, die neuer als Ihre zuvor installierte Version sind – übersichtlich nach Versionsnummer absteigend gruppiert.',
          'Ungelesene Neuerungen bleiben sichtbar, bis Sie sie direkt über die Schaltfläche im Panel bestätigen (ein Schließen per Kreuz oder Klick außerhalb blendet sie nicht dauerhaft aus).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Neue Einstellungsoption „Hauptfenster nur mit dem Schließen-Kreuz schließen“, sodass das Fenster beim Klicken außerhalb im Hintergrund geöffnet bleibt und sich nach dem Verschieben beim nächsten Öffnen wieder über der Taskleiste verankert.',
          'Sicheres automatisches Schließen geöffneter Fenster bei Auflösungs- oder Monitoränderungen sowie beim Energiesparmodus.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Flüssigeres Öffnen des Hauptfensters und des Alarmmenüs direkt über der Taskleiste ohne kurzes Aufblitzen in der oberen linken Bildschirmecke beim Klicken auf das Widget, bei aktivem Alarm oder über das Kontextmenü im Infobereich.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Korrigierte Berechnung der erweiterten Trendpfeile (↑↑ / ↓↓) nach xDrip+-Methodik samt einheitlicher Anzeige in Diagramm, Taskleisten-Widget und Infobereich-Tooltip.',
          'Blaue Hervorhebung der ↑↑ / ↓↓-Zeilen in der Trendpfeil-Hilfetabelle, strikter Versionsvergleich bei der Update-Prüfung sowie verbesserter Tab „Über“ mit separatem Button Neue Version herunterladen neben dem Prüfergebnis und Zurücksetzen beim Schließen.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Wählbare Sensorlaufzeit (15 Tage für Libre 2+/3+ oder 14 Tage für Libre 2/3) in Einstellungen und Assistent, genauer Countdown am letzten Tag in Stunden und Minuten sowie Status „Sensor: abgelaufen“ mit Ausgrauen und Alarm-Unterdrückung.',
          'Unterdrückung von Alarmen bei veralteten Daten, Datumsanzeige bei älterer Aktualisierung, Ausgrau-Minimum an Abrufintervall gekoppelt, Schutz des Assistenten vor versehentlichem Schließen, lokalisierte LibreLinkUp-Netzwerkfehler sowie verbessertes Speichern und ↑↑ / ↓↓ im Infobereich-Tooltip.',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Klarere manuelle Update-Statusmeldung im Tab „Über“ (mit Hinweis auf verfügbare Testversionen für Nutzer des stabilen Kanals) sowie Umbenennung des Standard-Trendpfeilmodus in „Standard“.',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Neuer Einstellungsbereich „Glukoseverlauf“ zur Auswahl der Trendpfeil-Anzeige (Standard 5-stufig vs. Erweitert 7-stufig mit ↑↑ / ↓↓ bei schneller Änderung > 2,5 mmol/l in 15 Min.), auf 1–5 Minuten begrenztes Abrufintervall und integrierte Kontexthilfe (?) direkt in den Einstellungen.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Automatisches Zurücksetzen der Statusmeldung nach manueller Update-Prüfung im Tab „Über“ beim Schließen, Ausblenden oder Minimieren des Fensters.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Zuverlässige tägliche Update-Prüfung um 14:00 Uhr (auch nach dem Aufwachen aus dem Energiesparmodus und mit Beta-Unterstützung), dezenter Update-Hinweis mit Änderungsliste im Tab „Daten“, sofortige Hintergrundprüfung beim Beta-Wechsel und direkter Download der neuesten Version.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Gezielte Bildschirmauswahl für das Taskleisten-Widget in Einstellungen und Assistent (Bildschirm 1, Bildschirm 2…) mit Beibehaltung getrennter Monitore sowie reibungsloser Wechsel zwischen Bildschirmen auch bei unterschiedlicher DPI-Skalierung.',
          'Öffnen der Fenster direkt über dem aktiven Widget, flüssige Mauszeiger-Bewegung ohne Ruckeln nach Inaktivität und unabhängiges automatisches Ausblenden im Vollbildmodus.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Option „Taskleisten-Ausrichtung“ (Links / Rechts) mit getrenntem linken und rechten Abstand (0–7680 px) sowie einheitliche Bezeichnung „Widget-Anzeige“.',
        ],
      },
    ],
    whatsNewDismissBtn: 'Verstanden, Diagramm zeigen',
    err920: 'LibreLinkUp erfordert eine neuere Client-Version (Status 920). Bitte aktualisieren Sie LibreBar11 auf die neueste Version.',
    errInvalidTimestamp: 'Der Zeitstempel der Messung fehlt oder ist unlesbar. Der letzte gültige Wert bleibt erhalten.',
    liveNoDataLabel: 'Noch keine Sensordaten',
    checkUpdatesBtn: 'Nach Updates suchen',
    btnDownloadNewVersion: 'Herunterladen und installieren',
    updateBtnInstall: 'Installieren',
    updateBtnLater: 'Später',
    updateBtnSkipVersion: 'Diese Version überspringen',
    updateSkippedLaterHint: 'Sie können dieses Update jederzeit später auf dem Tab Über starten.',
    updateStatusDownloading: (pct) => `Update wird heruntergeladen (${pct} %)`,
    updateStatusVerifying: 'Start der neuen Version wird vorbereitet',
    updateStatusRestarting: 'App wird neu gestartet',
    updateInstallError: 'Das Update konnte nicht abgeschlossen werden. Bitte laden Sie die neue Version manuell von der Projektseite auf GitHub herunter und installieren Sie sie.',
    updatePanelHeadline: (ver) => `Ein Update auf Version ${ver} ist verfügbar.`,
    updatePanelChangesIntro: 'Diese Version enthält folgende Änderungen:',
    updatePanelFallbackNote: 'Enthält neue Verbesserungen, Optimierungen und Fehlerbehebungen.',
    updateSimResultStable: '✓ Stabiler Kanal · Repo frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Beta-Kanal (inkl. Pre-release) · Repo frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Sie nutzen die aktuellste Version (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Sie nutzen die aktuellste Hauptversion (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ Eine Testversion (${betaVer}) ist verfügbar. Um sie auszuprobieren, aktivieren Sie in den Einstellungen die Einbeziehung von Testversionen (Beta).`,
    updateAvailable: (ver) => `★ Neue Version zum Herunterladen: ${ver}`,
    startupInfoTitle: 'So funktioniert LibreBar11 in der Taskleiste',
    startupInfoBody:
      'Nach der Einrichtung läuft LibreBar11 dezent direkt in der Windows-11-Taskleiste und im Infobereich neben der Uhr.\n\n• Klicken Sie mit der linken Maustaste auf das Widget oder Tray-Symbol, um Übersicht, Diagramm und Einstellungen zu öffnen.\n• Ein Rechtsklick auf das Tray-Symbol neben der Uhr öffnet das Schnellmenü zum Aktualisieren, für Einstellungen oder zum Beenden.\n• Bei Vollbildvideos oder Spielen blendet sich das Widget automatisch aus.',
    startupInfoContinueBtn: 'Weiter',
    disclaimerModalTitle: 'Wichtiger Hinweis vor der ersten Verwendung',
    disclaimerModalBody: 'LibreBar11 ist kein Medizinprodukt und die angezeigten Werte können verzögert oder nicht verfügbar sein. Dosieren Sie Insulin niemals auf Grundlage dieser Anzeige – überprüfen Sie den Wert vor jeder Therapieentscheidung immer mit einer offiziellen App, einem Lesegerät oder einem Blutzuckermessgerät. Ihre Zugangsdaten dienen ausschließlich der direkten Verbindung mit LibreLinkUp und Dexcom Share und werden nirgendwohin gesendet.',
    disclaimerModalButton: 'Verstanden und akzeptieren',
    disclaimerModalCountdownButton: (sec) => `Verstanden und akzeptieren (${sec} s)`,
    legalTitle: 'Rechtlicher Hinweis, Datenschutz und Haftungsausschluss',
    legalMedicalLead: 'Medizinischer Hinweis: ',
    legalMedicalBody: 'LibreBar11 ist ein unabhängiges Informationsprogramm, das ausschließlich zur übersichtlichen Anzeige von Daten dient, und ist kein zertifiziertes Medizinprodukt. Die Anwendung ersetzt weder die offizielle FreeStyle LibreLink- oder Dexcom-App noch das Lesegerät/den Empfänger oder eine ärztliche Beratung. Die angezeigten Werte werden über die Dienste LibreLinkUp und Dexcom Share abgerufen und können aufgrund von Netzwerkstörungen oder Ausfällen von Drittanbieterdiensten verzögert, unvollständig oder nicht verfügbar sein. Verwenden Sie die Daten dieser Anwendung niemals als alleinige Grundlage für Therapieentscheidungen oder die Insulindosierung – überprüfen Sie Ihren Glukosewert vor jeder medizinischen Maßnahme immer mit einer offiziellen App (FreeStyle LibreLink oder Dexcom), einem Lesegerät/Empfänger oder durch eine Blutzuckermessung. Der Autor übernimmt keinerlei Haftung für gesundheitliche Schäden oder sonstige Verluste, die aus der Nutzung dieser Software oder dem Vertrauen auf die angezeigten Daten entstehen.',
    legalPrivacyLead: 'Datenschutz und Datensicherheit: ',
    legalPrivacyBody: 'Die Anwendung arbeitet rein lokal auf Ihrem Computer. Ihre LibreLinkUp-Zugangsdaten sowie Ihre Gesundheitsdaten werden weder an Server des Autors noch an Dritte übermittelt oder dort gespeichert (abgesehen von der direkten Authentifizierung und Kommunikation mit dem offiziellen LibreLinkUp-Dienst).',
    legalTrademarksLead: 'Markenzeichen: ',
    legalTrademarksBody: 'LibreBar11 ist ein unabhängiges Projekt und steht in keiner Verbindung zu Abbott Laboratories, Dexcom, Inc. oder der Microsoft Corporation und wird von diesen weder gesponsert noch genehmigt oder unterstützt. FreeStyle, Libre, LibreLink und LibreLinkUp sind Marken der Abbott-Unternehmensgruppe; Dexcom und Dexcom Share sind Marken von Dexcom, Inc.; Windows ist eine Marke der Microsoft Corporation. Die Nennung dieser Namen dient ausschließlich der Beschreibung der technischen Kompatibilität.',
    legalAiLead: 'KI-Transparenzhinweis (EU AI Act): ',
    legalAiBody: 'Gemäß den Transparenzanforderungen für künstliche Intelligenz weisen wir darauf hin, dass Sprachübersetzungen außerhalb des Tschechischen sowie ausgewählte Programmteile mithilfe generativer KI erstellt wurden. Alle Ergebnisse wurden vom Autor geprüft und getestet; für kleinere sprachliche Ungenauigkeiten bitten wir um Nachsicht.',
    wizTitle: 'Ersteinrichtungs-Assistent',
    wizStep1Title: 'Willkommen bei LibreBar11',
    wizStep1Sub: 'Wählen Sie Sprache, Design, Einheit und Windows-Autostart.',
    wizAiLangDisclaimer: 'Hinweis: Sprachversionen außerhalb des Tschechischen wurden mithilfe künstlicher Intelligenz erstellt. Etwaige kleinere Ungenauigkeiten bitten wir zu entschuldigen.',
    wizContinueLogin: 'Weiter zur Anmeldung',
    wizStep2Title: 'LibreLinkUp verbinden',
    wizStep2Sub: 'Melden Sie sich mit Ihrem LibreLinkUp Follower-Konto an.',
    wizRegionNote: 'Der Server wird automatisch für Ihr Konto gewählt. Ändern Sie diese Option nur, wenn Sie wissen, dass Ihr Konto in einer anderen Region registriert ist.',
    wizConnectBtn: 'Verbinden & Wert anzeigen',
    wizBack: 'Zurück',
    wizStep3Title: 'Verbunden! Wert erscheint auf der Taskleiste',
    wizStep3Sub: 'LibreBar11 läuft bereits. Möchten Sie Widget, Alarme, prädiktive Alarme & Verlauf in 4 kurzen Schritten anpassen oder direkt starten?',
    wizStartTourBtn: 'Einstellungen durchgehen (4 Schritte)',
    wizFinishNowBtn: 'Sofort abschließen',
    wizStep4Title: 'Schritt 1/4 · Widget-Eigenschaften',
    wizStep4Sub: 'Änderungen wirken sofort – vergleichen Sie Kompakt und Standard.',
    wizStaleGrayNote: 'Empfohlene Einstellung: Trifft länger kein neuer Wert vom Server ein, wird das Widget grau und Alarme pausieren, damit Sie sich nicht auf veraltete Daten verlassen. Für LibreLinkUp (1-Min.-Takt) empfehlen wir 10 Min., für Dexcom Share (5-Min.-Takt) mindestens 11 Min., damit kurze Verzögerungen kein unnötiges Ausgrauen auslösen. Minimum ist immer Abfrageintervall + 1 Min.',
    wizStep5Title: 'Schritt 2/4 · Zielbereich & Alarme',
    wizStep5Sub: 'Der Zielbereich dient zur Berechnung von TIR (% Zeit im Zielbereich) und der optischen Hervorhebung im Diagramm; Alarme lassen das Widget in der Taskleiste blinken oder leuchten.',
    wizStep6Title: 'Schritt 3/4 · Prädiktive Alarme',
    wizStep6Headline: 'Prädiktive Alarme',
    wizStep6Sub: 'LibreBar11 kann anhand des aktuellen Trends ein bevorstehendes Überschreiten einer Grenze frühzeitig abschätzen. Wählen Sie, ob die Vorhersagekurve im Diagramm sowie Vorwarnungen aktiv sein sollen, und legen Sie den Vorlauf fest.',
    wizStep7Title: 'Schritt 4/4 · Verlauf & Abruf',
    wizStep7Sub: 'Passen Sie Verlaufsdauer, Abrufintervall und die Anzeige des Namens in der Kopfzeile an.',
    wizPollIntervalNote: 'LibreLinkUp sendet jede 1 Minute neue Daten (empfohlen: 1 Min.). Dexcom Share sendet alle 5 Minuten (empfohlen: 5 Min. — häufigeres Abfragen liefert keine neueren Werte).',
    dataFooterFillCreds: 'Verbinden Sie ein Konto im Tab Einstellungen.',
    errMissingCredsLlu: 'Bitte E-Mail und Passwort für Ihr LibreLinkUp-Konto eingeben.',
    errMissingCredsDexcom: 'Bitte Benutzername und Passwort für Ihr Dexcom Share-Konto eingeben.',
    wizUpdateDetailsBtn: 'Daten aktualisieren',
    wizStep8Title: 'Grundeinrichtung abgeschlossen',
    wizStep8Sub: 'LibreBar11 ist bereit für den täglichen Einsatz.',
    wizStep8FinishBtn: 'Assistenten beenden und Diagramm anzeigen',
    wizFinalSettingsNote: 'Damit ist die Grundeinrichtung abgeschlossen. Der Assistent hat das Wichtigste konfiguriert, doch die App bietet noch deutlich mehr. Ich empfehle daher, später auch die einzelnen Punkte in den Einstellungen durchzugehen – dort finden Sie weitere Anpassungsmöglichkeiten samt ausführlicherer Erklärung.',
    wizNext: 'Weiter',
    wizFinishBtn: 'Assistent abschließen',
    wizMoreLanguages: 'Weitere Sprachen',
    langAutoFmt: (d) => `Automatisch (${d})`,
    trend1: 'Fällt schnell',
    trend2: 'Fällt langsam',
    trend3: 'Stabil',
    trend4: 'Steigt langsam',
    trend5: 'Steigt schnell',
    secGlycemicCourse: 'Glukoseverlauf',
    trendArrowModeLabel: 'Trendpfeil-Anzeige',
    trendModeOfficial: 'Standard',
    trendModeExtended: 'Erweitert',
    trendExtUpFast: 'Steigt schnell',
    trendExtUp: 'Steigt',
    trendExtDown: 'Fällt',
    trendExtDownFast: 'Fällt schnell',
    helpTopicTooltip: 'Hilfe zur Einstellung',
    btnBackToSettings: '← Zurück zu den Einstellungen',
    helpTrendTitle: 'Trendpfeil-Anzeige',
    helpTrendOfficialLead: 'Standard (5-stufige FreeStyle Libre-Skala)',
    helpTrendOfficialBody: 'Zeigt exakt den Trendpfeil und die Beschreibung an, die der Sensor über LibreLinkUp sendet (↑, ↗, →, ↘, ↓). Ein einzelner Pfeil ↑ oder ↓ steht für eine Änderung über ±1,7 mmol/l in 15 Minuten.',
    helpTrendExtendedLead: 'Erweitert (7-stufige Skala mit ↑↑ und ↓↓)',
    helpTrendExtendedBody: 'Bei sehr schnellen Glukoseänderungen (über +2,5 mmol/l oder unter −2,5 mmol/l in 15 Minuten) teilt die App den schnellsten Trend in normales Steigen/Fallen (↑ / ↓) und schnelle Änderung (↑↑ / ↓↓) auf. Die Doppelpfeile ↑↑ / ↓↓ erscheinen nur bei aktuellen Messwerten mit bestätigter Steigung in den letzten 5–20 Minuten.',
    helpTrendTableTitle: 'Übersicht der 7-stufigen Skala im erweiterten Modus:',
    helpTrendColArrow: 'Pfeil',
    helpTrendColMeaning: 'Bedeutung',
    helpTrendCol15Min: 'Änderung in 15 Min.',
    helpTrendColPerMin: 'Rate / Min.',
    helpTrendRangeFmt: (from, to) => `${from} bis ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Abrufintervall (1–5 Min.)',
    helpPollRecLead: 'Empfohlenes Intervall: 1 Minute',
    helpPollRecBody: 'FreeStyle Libre 2+ Sensoren aktualisieren den Messwert jede Minute (1-Minuten-Intervall für aktuellste Daten). Dexcom-Share-Konten werden adaptiv etwa alle 5 Minuten passend zum letzten Messwert abgerufen.',
    helpPollWhenLead: 'Wann 2–5 Minuten sinnvoll sind',
    helpPollWhenBody: 'Ein längeres Intervall spart Datenvolumen bei mobilem Hotspot, reduziert Netzwerkanfragen bei parallelen Tracking-Apps oder senkt die Netzwerkaktivität im Akkubetrieb.',
    helpPollMaxLead: 'Warum das Maximum bei 5 Minuten liegt',
    helpPollMaxBody: 'Intervalle über 5 Minuten könnten Warnungen bei schnellen Glukoseänderungen deutlich verzögern und die Genauigkeit der erweiterten Trendpfeile ↑↑ / ↓↓ beeinträchtigen.',
    helpStaleTitle: 'Ausgrauen nach (Min.)',
    helpStaleRuleLead: 'Warum das Minimum immer 1 Minute über dem Abrufintervall liegt',
    helpStaleRuleBody: 'Ist das Abrufintervall im Abschnitt unten beispielsweise auf 5 Minuten eingestellt, wird der nächste Messwert nach 5 Minuten erwartet. Würde vorher ausgegraut, erschiene der Wert noch vor der regulären Glukoseaktualisierung unnötig grau. Die Mindestdauer fürs Ausgrauen beträgt daher immer Abrufintervall + 1 Minute (z. B. mindestens 2 Min. bei 1 Min., mindestens 6 Min. bei 5 Min. usw.).',
    helpStaleEffectLead: 'Was nach Überschreiten des Limits geschieht',
    helpStaleEffectBody: 'Sobald der letzte bekannte Messwert älter als das eingestellte Limit ist, wird der Wert in Taskleiste, Infobereich und Übersicht grau dargestellt und visuelle Alarme sowie das Blinken werden bis zum Eintreffen eines neuen Sensorwerts pausiert.',
    helpAlarmsTitle: 'Alarme und Schlummermodi',
    helpAlarmsTargetLead: 'Zielbereich vs. Alarmschwellen',
    helpAlarmsTargetB1: 'Der Zielbereich bestimmt die Farben im Verlauf, den grünen Status und die TIR-Statistik, löst aber selbst keinen Alarm aus.',
    helpAlarmsTargetB2: 'Alarmschwellen sind völlig unabhängig — Sie können sie für eine Frühwarnung bereits innerhalb des Zielbereichs oder mit Puffer außerhalb davon festlegen.',
    helpAlarmsSnoozeLead: 'Wie das Schlummern von Alarmen funktioniert',
    helpAlarmsSnoozeB1: 'Zeitgesteuertes Schlummern (z. B. 15 Min.): pausiert das Blinken für die eingestellte Zeit und blinkt danach erneut, falls der Wert noch außerhalb liegt.',
    helpAlarmsSnoozeB2Mmol: 'Schlummern – schaltet den aktuellen Alarm stumm, bis die Glukose wieder zwischen die Alarmschwellen zurückkehrt und anschließend erneut eine Alarmschwelle überschreitet.',
    helpAlarmsSnoozeB2Mgdl: 'Schlummern – schaltet den aktuellen Alarm stumm, bis die Glukose wieder zwischen die Alarmschwellen zurückkehrt und anschließend erneut eine Alarmschwelle überschreitet.',
    helpAlarmsSnoozeB3: 'Sicherheits-Reset bei Datenausfall: Grauen veraltete Daten aus (oder läuft der Sensor ab), wird jede Schlummerpause automatisch gelöscht, damit kritische Werte nach Wiederverbindung sofort warnen.',
    helpAlarmsChecksLead: 'Bedeutung der Kontrollkästchen',
    helpAlarmsChecksB1: 'Alarme verwenden & Darstellungsmodus — aktiviert oder deaktiviert Standardalarme (wenn deaktiviert, wird auch das Alarmbanner ausgeblendet und die Optionen im Bereich Alarme werden gesperrt). Wählen Sie zwischen Blinken bei Überschreiten der Alarmschwelle oder Widget beleuchten (das Widget leuchtet ohne Blinken dauerhaft in der Warnfarbe).',
    helpAlarmsChecksB2: 'Anzeige über Vollbild-Apps — blendet das blinkende oder leuchtende Alarm-Widget vorübergehend auch über Vollbildvideos oder Spielen ein, solange ein Alarm aktiv ist.',
    helpAlarmsChecksB3: 'Widget-Rahmen bei zeitlich begrenzter Alarmschlummerfunktion behalten — behält während des laufenden Schlummer-Timers einen farbigen Rahmen um das Widget bei, damit sichtbar bleibt, dass der Alarm vorübergehend pausiert ist.',
    helpAlarmsChecksB4: 'Prädiktive Alarme verwenden — verfolgen einen gewichteten Trend der letzten ca. 12–15 Minuten und zeichnen rechts der „Jetzt“-Linie eine allmählich abklingende 60-Minuten-Vorhersage. Nähert sich die Kurve innerhalb des Vorlaufs der gewählten Grenze, färbt sich das Widget blau (Klick öffnet direkt den Verlauf) und im Tab Daten lässt sich die Warnung für 30 Minuten schlummern.',
    helpAlarmsChecksB5: 'Bezugsgrenze & Vorlaufzeit — legt fest, ob gegen Alarmschwellen oder Zielbereich geprüft wird und wie viele Minuten vorher (10, 15, 20 oder 30 Min.) gewarnt wird.',
    helpPredictiveTitle: 'Prädiktive Alarme',
    helpPredictiveMainLead: 'Prädiktive Alarme verwenden',
    helpPredictiveMainBody: 'Basiert auf einem gewichteten Trend der letzten Messwerte (ca. 12–15 Minuten) und zeichnet rechts der „Jetzt“-Linie eine 60-Minuten-Vorhersage, deren Steigung über die Zeit allmählich abklingt – so bleibt sie anfangs reaktionsschnell, projiziert aber auf 1 Stunde keine unrealistischen Extremwerte. Nähert sich diese Kurve innerhalb des Vorlaufs der gewählten Grenze, färbt sich das Widget blau (Klick öffnet direkt den Verlauf) und im Tab Daten lässt sich die Warnung für 30 Minuten schlummern. Beim Deaktivieren verschwindet auch die Vorhersagekurve im Diagramm; reguläre Alarme haben stets Vorrang.',
    helpPredictiveSourceLead: 'Prädiktiven Alarm auslösen nach',
    helpPredictiveLeadLead: 'Im Voraus warnen (10–30 Min.)',
    helpPredictiveLeadBody: 'Legt fest, wie viele Minuten vor einem erwarteten Überschreiten der gewählten Grenze die blaue Vorwarnung erscheint.',
    helpPredictiveEnableTitle: 'Prädiktive Alarme verwenden',
    helpPredictiveEnableBody: 'Aktiviert die Vorhersagekurve im Diagramm sowie rechtzeitige Hinweise auf eine bevorstehende hohe oder niedrige Glukose anhand des aktuellen Trends. Wenn deaktiviert, wird auch keine Vorhersagekurve im Diagramm angezeigt und Alarme erscheinen erst beim tatsächlichen Überschreiten.',
    helpPredictiveSourceTitle: 'Prädiktiven Alarm auslösen nach',
    helpPredictiveSourceBody: 'Bestimmt, gegen welche Grenzen die Vorhersage geprüft wird. Beide Optionen übernehmen Ihre selbst eingestellten Werte aus den Einstellungen – entweder Ihre Hoch-/Niedrig-Alarmschwellen oder Ihren Zielbereich.',
    helpWidgetTitle: 'Widget-Eigenschaften',
    helpWidgetDisplayLead: 'Position und Aussehen in der Taskleiste',
    helpWidgetB1: 'Widget-Anzeige und Bildschirm – legt fest, ob der Wert in der Taskleiste, im Infobereich oder an beiden Orten erscheint, und auf welchem Monitor.',
    helpWidgetB2: 'Ausrichtung und Abstand – verankert das Widget links in der Taskleiste oder rechts direkt neben dem Infobereich mit der Möglichkeit, es nach Belieben um einige Pixel zu verschieben.',
    helpWidgetB3: 'Größe und Rahmen – wählt zwischen Standard- und Kompakt-Höhe des Taskleisten-Widgets sowie der Rahmenstärke.',
    helpWidgetContentLead: 'Angezeigte Angaben im Widget',
    helpWidgetB4: 'Einheit anzeigen – fügt neben dem Glukosewert die Einheit (mmol/l oder mg/dl) hinzu.',
    helpWidgetB5: 'Delta (Glukoseänderung) anzeigen – zeigt im Taskleisten-Widget den Zahlenunterschied zur vorherigen Messung an (z. B. +0,2 oder −0,3).',
    helpWidgetB6: 'Alter des Werts und Format – zeigt hinter dem Trendpfeil die Zeit seit dem letzten Messwert in Minuten oder Sekunden an.',
    helpWidgetB7: 'Bei veraltetem Wert ausgrauen – färbt das Widget nach dem eingestellten Zeitlimit grau und pausiert visuelle Alarme sowie Blinken, bis ein frischer Sensorwert eintrifft.',
    errNetworkConnection: 'Verbindung zum LibreLinkUp-Server wird hergestellt',
    wizActiveTooltip: 'Zum Nutzen der App den Einrichtungsassistenten abschließen',
  },
  es: {
    tabData: 'Datos',
    tabSettings: 'Ajustes',
    tabAbout: 'Acerca de',
    current: 'Actual',
    change: 'Cambio',
    inRangeTitle: 'En rango',
    readingAge: 'Antigüedad',
    inTargetRange: 'En rango objetivo',
    belowTargetRange: 'Por debajo del rango',
    aboveTargetRange: 'Por encima del rango',
    olderThanMin: (m) => `Mayor de ${m} min`,
    chartTrendTitle: (h, low, high, unit) => `Tendencia ${h} h · Rango objetivo ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Actualizado ${time}`,
    dataFooterSensorDay: (day, total) => `Sensor: día ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Sensor: día ${day}/${total} · SN ${sn}` : `Sensor: día ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Sensor: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Sensor: ${rem} · SN ${sn}` : `Sensor: ${rem}`),
    dataFooterSensorExpired: 'Sensor: finalizado',
    sensorRemHr1: (n) => `queda ${n} hora`,
    sensorRemHr2_4: (n) => `quedan ${n} horas`,
    sensorRemHr5Plus: (n) => `quedan ${n} horas`,
    sensorRemMin1: (n) => `queda ${n} minuto`,
    sensorRemMin2_4: (n) => `quedan ${n} minutos`,
    sensorRemMin5Plus: (n) => `quedan ${n} minutos`,
    alarmLowTitle: 'Alarma de glucosa baja',
    alarmHighTitle: 'Alarma de glucosa alta',
    snoozeAlarm: 'Posponer',
    snoozeUntilNormalSub: 'La alarma volverá a avisar solo después de regresar entre los umbrales configurados y volver a superarlos',
    snoozeForMin: (m) => `Posponer alarma ${m} min`,
    btnSnoozeMinutesShort: (m) => `Posponer ${m} min`,
    snoozeForMinSub: 'Volverá a avisar si la lectura sigue superando el umbral de alarma',
    openApp: 'Abrir LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Alarma pospuesta hasta la próxima superación del umbral de alarma.',
    alarmPersonLabel: (name) => `Persona: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Alarma pospuesta hasta las ${u} (aviso en ~${r} min).`,
    alarmBlinkingBanner: 'La alarma está activa. Pospóngala durante el tiempo configurado o hasta que se vuelva a superar un umbral.',
    alarmBannerSolidSub: 'La alarma está activa (widget iluminado). Pospóngala durante el tiempo configurado o hasta que se vuelva a superar un umbral.',
    btnSignIn: 'Iniciar sesión',
    btnLaunchWizard: 'Ejecutar asistente inicial',
    predictiveBannerLow: (val, unit, min) => `▽ Predicción de glucosa baja (aprox. ${val} ${unit} en ${min} min)`,
    predictiveBannerHigh: (val, unit, min) => `△ Predicción de glucosa alta (aprox. ${val} ${unit} en ${min} min)`,
    predictiveBannerSub: 'Al posponer, el aviso se ocultará durante 30 minutos. Si se supera un umbral de alarma, sonará la alarma habitual.',
    chartNowLabel: 'Ahora',
    confirmBtn: 'Confirmar',
    secConnectionTitle: 'Cuentas conectadas y personas',
    helpConnectionTitle: 'Cuentas conectadas y personas',
    helpConnectionLead: 'Varias cuentas, personas y seguridad',
    helpConnectionBody: 'FreeStyle Libre (LibreLinkUp): Introduce los datos de una cuenta de seguidor (LibreLinkUp). Una sola cuenta puede mostrar varias personas a la vez.\n\nDexcom (G6, G7, ONE+): Introduce los datos de tu cuenta principal de Dexcom (usuario, correo o teléfono) con Share activado y al menos un seguidor invitado en Follow.\n\nTodas las contraseñas se cifran localmente en Windows (DPAPI) y solo se envían directamente a los servidores oficiales de cada servicio.',
    helpConnectionOptionsLead: 'Visualización, orden y gestión de la cuenta',
    helpConnectionB1: 'Mostrar widget en la barra de tareas – activa o desactiva la glucosa de esa persona directamente en la barra de tareas de Windows (al menos una persona debe permanecer visible).',
    helpConnectionB2: 'Mostrar nombre de la persona en el widget – añade el nombre corto o apodo personalizado junto al valor en la barra de tareas, útil cuando hay varias personas conectadas.',
    helpConnectionB3: 'Orden de personas (▲ / ▼) – las flechas (visibles con varias personas conectadas) permiten cambiar el orden en la lista y de izquierda a derecha en la barra de tareas.',
    helpConnectionB4: 'Mostrar nombre en la barra superior – muestra el nombre de la persona seleccionada en la cabecera de la ventana abierta.',
    helpConnectionB5: 'Cerrar sesión – elimina las credenciales guardadas en este equipo manteniendo los ajustes de tema, widget y alarmas, y te devuelve al inicio de sesión.',
    helpConnectionB6: 'Borrar datos de la aplicación – elimina por completo credenciales, ajustes e historial de mediciones y desactiva el inicio con Windows. El archivo LibreBar11.exe permanece en el disco (el diálogo permite abrir su carpeta para borrarlo manualmente).',
    helpConnectionB7: 'Iniciar asistente de configuración – botón (visible cuando no hay ninguna cuenta conectada) que vuelve a abrir el asistente para configurar paso a paso idioma, tema, conexión y alarmas.',
    dataFooterUpdatedWithAge: (t, a) => `Actualizado ${t} | Antigüedad: ${a}`,
    settingsAccountsTitle: 'Cuentas conectadas',
    settingsProfilesTitle: 'Personas monitorizadas',
    settingsAddAccountBtn: '+ Añadir otra cuenta',
    settingsAddAccountShortBtn: '+ Añadir cuenta',
    settingsRemoveAccountBtn: 'Quitar cuenta',
    removeAccountConfirmTitle: '¿Quitar cuenta?',
    removeAccountConfirmBody: (email, n) => `¿Seguro que quieres quitar la cuenta ${email} y todas las personas vinculadas (${n})?`,
    lblDisplayName: 'Nombre visible',
    nameModeFromServerFmt: (remote) => `Del servidor (${remote})`,
    nameModeCustom: 'Personalizado',
    lblCustomNameDexcom: 'Nombre personalizado de la persona',
    nameCustomPlaceholder: 'p. ej. Lucía',
    chkShowOnTaskbar: 'Mostrar widget en la barra de tareas',
    chkShowProfileNameInWidget: 'Mostrar nombre en el widget',
    errLastVisibleProfile: 'Al menos una persona debe permanecer visible en la barra de tareas.',
    lblProvider: 'Servicio',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'Próximamente',
    providerHintLibreLinkUp: 'Introduce las credenciales de una cuenta de seguidor (LibreLinkUp). Una sola cuenta puede mostrar varias personas a la vez.',
    providerHintDexcom: 'Introduce las credenciales de tu cuenta principal de Dexcom (la de la app del sensor; no se admite Dexcom Follow). Activa Share en la app móvil Dexcom e invita al menos a un seguidor (si es para ti mismo, invita tu otro correo a Follow).',
    lblDexcomUsername: 'Usuario, correo electrónico o teléfono',
    regionDexcomOus: 'Fuera de EE. UU. (Europa y otros)',
    regionDexcomUs: 'EE. UU.',
    dexcomDisclaimerOne: 'Dexcom Share ofrece datos cada 5 minutos sin información sobre la antigüedad ni el número de serie del sensor.',
    dexcomDisclaimerPrediction: 'Las alarmas predictivas y la curva de pronóstico tienen menor precisión en Dexcom que en FreeStyle Libre de 1 minuto.',
    trendArrowDexcomOnlyNote: 'En cuentas Dexcom siempre se usa la escala nativa de 7 flechas (incluyendo ⇈ y ⇊).',
    trendArrowMixedNote: 'En cuentas LibreLinkUp se aplica el modo elegido; las cuentas Dexcom siempre usan flechas nativas de 7 niveles (incluyendo ⇈ y ⇊).',
    helpTrendDexcomTitle: 'Flechas de tendencia de Dexcom',
    helpTrendDexcomLead: 'Flechas nativas de Dexcom (7 niveles)',
    helpTrendDexcomBody: 'Dexcom Share envía su propia clasificación oficial de tendencia en 7 niveles directamente desde el sensor (incluyendo dobles flechas ⇈ y ⇊). Esta opción no se puede cambiar en cuentas Dexcom.',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Sin datos de Dexcom Share',
    shareHelpTitle: '¿Por qué faltan datos de Dexcom Share?',
    shareHelpBody: '1. En la app móvil Dexcom, confirma que Share esté activado.\n2. Asegúrate de tener al menos un seguidor invitado y activo en Dexcom Follow.\n3. Verifica la conexión a internet del teléfono y que el sensor no esté en fase de calentamiento.',
    shareHelpCloseBtn: 'Cerrar',
    addAccountModalTitle: 'Añadir otra cuenta',
    wizDiscoveredProfilesFmt: (n) => `Personas encontradas: ${n}`,
    disclaimerSharedAlarmsMulti: 'Actualmente los umbrales de alarma y el rango objetivo se configuran en común para todas las personas. Si prefieres ajustes individuales, cuéntanoslo.',
    disclaimerProviderOnlyLlu: 'Los valores iniciales del rango objetivo y los umbrales de alarma se importaron automáticamente desde tu cuenta de LibreLinkUp (FreeStyle LibreLink) y puedes ajustarlos aquí. La importación automática solo funciona con LibreLinkUp; Dexcom no transfiere estos valores.',
    disclaimerProviderOnlyDexcom: 'Dexcom no transfiere el rango objetivo ni los umbrales de alarma desde la app principal; configúralos aquí según tus necesidades. (La importación automática solo funciona con LibreLinkUp.)',
    disclaimerProviderMixed: 'Los valores iniciales se importaron desde la cuenta de LibreLinkUp conectada (Dexcom no transfiere estos valores) y se aplican a todas las personas; puedes ajustarlos aquí libremente.',
    settingsSharedThresholdsNote: 'En esta versión, los umbrales de alarma y el rango objetivo son comunes para todas las personas.',
    connected: 'Conectado',
    disconnected: 'Desconectado',
    email: 'Correo LibreLinkUp',
    password: 'Contraseña',
    region: 'Región',
    regionAuto: 'Automático (recomendado)',
    secWidgetProps: 'Propiedades del widget',
    widgetSize: 'Tamaño del widget',
    sizeStandard: 'Estándar',
    sizeCompact: 'Compacto',
    borderWidthLabel: 'Borde del widget',
    borderThin: 'Fino',
    borderStandard: 'Estándar',
    placement: 'Visualización del widget',
    placeBoth: 'En la barra + Bandeja',
    placeLeft: 'Solo en la barra',
    placeTray: 'Solo icono en bandeja',
    monitorTargetLabel: 'Pantalla',
    monitorDisplayFmt: (n) => `Pantalla ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Pantalla ${n} (desconectada)`,
    monitorModelWithNumberFmt: (model, n) => `Pantalla ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (desconectada)`,
    monitorInternalDefaultName: 'Pantalla del portátil',
    taskbarAlignmentLabel: 'Alineación en la barra',
    alignLeft: 'Izquierda',
    alignRight: 'Derecha',
    leftOffsetPx: 'Desplazamiento izq. (px)',
    rightOffsetPx: 'Desplazamiento der. (px)',
    showUnitLabel: (u) => `Mostrar unidad (${u})`,
    showDeltaLabel: 'Mostrar delta (cambio de glucosa)',
    showAgeLabel: (s) => `Mostrar antigüedad (${s})`,
    ageFormatLabel: 'Formato de antigüedad',
    ageMin: (s) => `Por minutos (${s})`,
    ageSec: (s) => `Por segundos (${s})`,
    enableStaleGrayout: 'Atenuar en gris datos antiguos',
    staleMinutesLabel: 'Atenuar en gris tras (min)',
    secTargetsChart: 'Rango objetivo, gráfica y curso glucémico',
    units: 'Unidades',
    pollInterval: 'Intervalo de actualización (min)',
    targetFrom: (u) => `Objetivo desde (${u})`,
    targetTo: (u) => `Objetivo hasta (${u})`,
    chartLength: 'Duración gráfica (1–24 h)',
    secAlarms: 'Alarmas',
    secPredictiveAlarms: 'Alarmas predictivas',
    alarmLowLabel: (u) => `Alarma baja (${u})`,
    alarmHighLabel: (u) => `Alarma alta (${u})`,
    snoozeMinutesLabel: 'Posponer (min)',
    blinkOnAlarmLabel: 'Usar alarmas',
    radAlarmModeBlink: 'Parpadear al superar el umbral de alarma',
    radAlarmModeSolid: 'Iluminar el widget al superar el umbral de alarma',
    predictiveAlarmsLabel: 'Usar alarmas predictivas',
    predictiveThresholdSourceLabel: 'Activar alarma predictiva según',
    predSourceAlarms: 'Umbrales de alarma',
    predSourceTarget: 'Rango objetivo',
    predictiveLeadLabel: 'Avisar con antelación',
    predictiveLeadOptionFmt: (m) => `${m} min`,
    showOverFullscreenOnAlarmLabel: 'Mostrar el widget parpadeante con alarma cuando una aplicación se ejecute a pantalla completa',
    showOverFullscreenOnAlarmSolidLabel: 'Mostrar el widget iluminado con alarma cuando una aplicación se ejecute a pantalla completa',
    keepBorderOnTimedSnoozeLabel: 'Mantener el borde del widget durante el aplazamiento temporal de la alarma',
    secGeneral: 'General, tema e idioma',
    languageLabel: 'Idioma',
    themeLabel: 'Tema de la app',
    themeAuto: 'Automático (Windows)',
    themeDark: 'Oscuro',
    themeLight: 'Claro',
    themeOled: 'OLED',
    fontSizeLabel: 'Tamaño de fuente',
    fontSizeMinimalist: 'Minimalista',
    fontSizeLarger: 'Grande',
    fontSizeLargest: 'Muy grande',
    lblSensorDuration: 'Duración del sensor',
    sensorDuration15: '15 días (Libre 2+, Libre 3+)',
    sensorDuration14: '14 días (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 días (Dexcom)',
    showNameInHeader: 'Mostrar nombre en la cabecera',
    startWithWindows: 'Iniciar automáticamente con Windows 11',
    saveBtn: 'Guardar',
    savedBtnLabel: '✓ Guardado',
    saveConnectBtn: 'Guardar y conectar',
    logoutBtn: 'Cerrar sesión',
    clearDataBtn: 'Borrar datos de la app',
    loggedOutNotice: 'Sesión cerrada.',
    exitBtn: 'Salir',
    savedNotice: '✓ Ajustes guardados',
    logoutConfirmTitle: 'Cerrar sesión de la cuenta',
    logoutConfirmBody1: '¿Seguro que quieres cerrar sesión en tu cuenta de LibreLinkUp?',
    logoutConfirmBody2: 'Se eliminarán las credenciales guardadas, pero se conservarán tus ajustes de apariencia y alarmas.',
    logoutConfirmYes: 'Cerrar sesión',
    logoutConfirmCancel: 'Cancelar',
    clearDataConfirmTitle: 'Borrar datos de la app',
    clearDataConfirmBody1: '¿Seguro que quieres eliminar todos los datos guardados de LibreBar11?',
    clearDataConfirmBody2: 'Esta acción eliminará tus credenciales, ajustes, historial de mediciones y desactivará el inicio automático con Windows. El archivo ejecutable del programa (LibreBar11.exe) no se eliminará automáticamente; si ya no deseas usar la aplicación, elimínalo manualmente.',
    clearDataConfirmYes: 'Borrar datos y salir',
    clearDataOpenFolderBtn: 'Abrir carpeta del archivo',
    clearDataConfirmCancel: 'Cancelar',
    clearDataOpenFolderSimHint: 'En la aplicación real para Windows 11, el Explorador abrirá aquí la carpeta con LibreBar11.exe.',
    aboutDesc: 'Valor actual de glucosa de los sensores Freestyle Libre, flechas de tendencia y alertas inteligentes directamente en la barra de tareas de Windows 11.',
    aboutLinksTitle: 'Enlaces y soporte',
    aboutLinksIntro: 'La aplicación está disponible de forma gratuita y su desarrollo es abierto en GitHub. Si te facilita el seguimiento diario de la glucosa y estás satisfecho con ella, puedes apoyar su desarrollo mediante una contribución voluntaria. Cualquier apoyo se agradece y ayuda a seguir mejorando la aplicación.',
    aboutLinksSupportNote1: 'Para apoyar el proyecto puedes usar el código QR para pagos en coronas checas (CZK) o el IBAN para una transferencia SEPA en euros (EUR). Por el momento no ofrezco directamente pagos en otras divisas, como USD, debido principalmente a las comisiones y a la gestión administrativa asociadas.',
    aboutLinksSupportNote2: 'Si deseas apoyarme de otra forma que no sea económica, escríbeme por correo electrónico e intentaremos encontrar una manera adecuada.',
    aboutLinksThanks: 'Gracias ♥',
    supportRevealBtn: 'Quiero apoyar el proyecto',
    supportCzkBtn: 'Apoyo en CZK',
    supportEurBtn: 'Apoyo en EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Número de cuenta: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'URL de Revolut: ',
    supportCopyBtn: 'Copiar',
    supportCopied: '✓ Copiado',
    supportEurNoQrNote: 'Por motivos técnicos, el pago con código QR solo está disponible en CZK. Para apoyar en EUR, utiliza una transferencia bancaria SEPA al IBAN indicado.',
    supportRevolutPreferNote: 'Si es posible, agradezco utilizar principalmente el código QR en CZK o una transferencia SEPA en EUR.',
    supportOperatorInfo: 'Operador y beneficiario del apoyo voluntario: Jiří Frydrych, ID empresarial (IČO): 17622352, domicilio: Dolní 2301, 760 01 Zlín, República Checa, persona física inscrita en el Registro Mercantil de la República Checa. No sujeto al IVA.',
    aboutContactTitle: 'Contacto y comentarios',
    aboutContactBody1Pre: '¿Tienes una idea que podría mejorar aún más la aplicación? ¿Has encontrado algo que no funciona como esperabas o, por el contrario, la aplicación te resulta útil? Escríbeme a ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Cada sugerencia, propuesta o mensaje amable me alegra y me ayuda a seguir desarrollando la aplicación.',
    aboutContactBody2: 'Si encuentras un error, intenta describirlo con el mayor detalle posible, incluyendo idealmente qué estabas haciendo y qué ocurrió. Así tendré muchas más posibilidades de localizarlo y corregirlo en una próxima versión.',
    aboutContactBody3: '¡Espero tus mensajes!',
    aboutContactCopyBtn: 'Copiar correo',
    aboutContactMailBtn: 'Abrir cliente de correo',
    aboutWebBtn: 'GitHub del proyecto',
    aboutSupportBtn: 'Versiones y (.exe)',
    aboutCommunityTitle: 'Comunidad de usuarios de LibreBar11',
    aboutCommunityBody: 'Únete a nuestro grupo de Facebook para recibir información actualizada sobre nuevas versiones, avisos importantes y otras novedades. El grupo también sirve para compartir experiencias, ayudarse mutuamente y dar consejos sobre el uso de LibreBar11.',
    aboutCommunityBtn: 'Unirse al grupo de Facebook',
    aboutHelpTitle: 'Ayuda y consejos',
    helpDeltaLead: 'Delta (cambio de glucosa): ',
    helpDeltaBody: 'Muestra la diferencia entre el valor actual y la lectura anterior del sensor (p. ej. +0,4 o −0,3 mmol/l) para estimar rápidamente si sube o baja.',
    helpStaleLead: 'Atenuación de datos antiguos: ',
    helpStaleBody: 'Si no llegan lecturas nuevas del sensor durante un tiempo (p. ej. pérdida de señal), el valor se vuelve gris para no fiarse de un dato desactualizado. El límite predeterminado es 10 min para LibreLinkUp y 11 min para Dexcom Share; puede cambiarse en Ajustes.',
    helpBetaLead: 'Versiones de prueba (beta): ',
    helpBetaBody: 'Al marcar esta opción en General participarás en las pruebas de las próximas funciones antes del lanzamiento final. Las versiones beta pueden contener elementos sin terminar o pequeños fallos, pero siempre se desarrollan con el objetivo de lograr la máxima funcionalidad posible. Muchas gracias de antemano por informar de cualquier fallo y enviar tus comentarios en GitHub o por correo electrónico.',
    helpUpdatesLead: 'Comprobación de actualizaciones: ',
    helpUpdatesBody: 'La aplicación comprueba una vez al día a las 14:00 (hora local) si hay nuevas versiones en GitHub. Así no tienes que preocuparte por nada y no te perderás ninguna actualización. No obstante, en cualquier momento puedes comprobar manualmente si hay actualizaciones en la pestaña "Acerca de".',
    helpFeaturesTitle: 'Funciones inteligentes de LibreBar11',
    helpFeaturesBody:
      '• Vista continua directamente en la barra de tareas de Windows 11: ten siempre a la vista la glucosa actual, la dirección de la tendencia y el estado por color sin abrir el navegador ni el teléfono.\n• Predicción de glucosa: calcula la curva futura a partir de la tendencia actual y avisa con antelación antes de cruzar el límite configurado.\n• Alarmas visuales también a pantalla completa: opción de mostrar el aviso parpadeante incluso viendo vídeos o jugando a pantalla completa.\n• Aplazamiento inteligente de alarmas: silencia la alarma durante unos minutos o automáticamente hasta que la glucosa vuelva entre los umbrales.\n• Protección frente a datos antiguos: atenúa automáticamente el valor en gris cuando se interrumpe la transmisión del servidor para no fiarse de lecturas antiguas.\n• Máxima privacidad sin rastreo: las credenciales se cifran localmente en Windows y la aplicación no envía analíticas ni telemetría.',
    helpGeneralUpdatesTitle: 'General, tema e idioma',
    helpGenAppearanceLead: 'Apariencia y temas',
    helpGenThemeAutoDarkLight: 'Automático / Oscuro / Claro: Automático alterna entre claro y oscuro según Windows (nunca activa OLED por sí solo). Oscuro y Claro fijan el estilo elegido.',
    helpGenThemeOled: 'OLED: Fondo negro puro (#000000) de selección manual, sin sombras ni capas semitransparentes, con contraste de texto más suave y colores de estado moderados para pantallas OLED. En estado normal, el widget de la barra de tareas no muestra relleno ni borde visibles (los clics siguen activos).',
    helpGenFontSize: 'Tamaño de fuente: Ajusta el tamaño del texto (Minimalista, Grande, Muy grande) solo dentro de la ventana principal abierta. El widget de la barra y el icono junto al reloj no cambian.',
    helpGenSeasonal: 'Temas estacionales: Añade sutiles detalles festivos en la gráfica y los banners durante días seleccionados del año (por ejemplo, Navidad o Nochevieja). El widget de la barra y el icono junto al reloj no cambian.',
    helpGenAppLead: 'Idioma, sensor y comportamiento',
    helpGenLanguage: 'Idioma de la aplicación: Elige uno de los 7 idiomas (Checo, Eslovaco, Polaco, Inglés, Alemán, Español, Ucraniano) o la detección automática según el idioma de Windows (con inglés como respaldo).',
    helpGenSensorDuration: 'Duración del sensor: Define la vida útil del sensor (15 días para Libre 2+/3+, 14 días para Libre 2/3) para calcular el tiempo restante en el pie de la pestaña Datos. Para los sensores Dexcom (10 días), Dexcom Share no proporciona datos de edad del sensor, por lo que no se muestra la cuenta atrás.',
    helpGenAutoStart: 'Iniciar automáticamente con Windows 11: Abre LibreBar11 automáticamente al iniciar sesión para tener tu glucosa a la vista desde el primer momento.',
    helpGenCloseOnlyX: 'Cerrar la ventana principal solo con X: Si está activo, la ventana no se cierra al hacer clic fuera de ella, sino únicamente al pulsar el botón ×. Así, la ventana abierta permanece siempre visible en el escritorio sin tapar nunca otras aplicaciones o ventanas abiertas.',
    helpGenOledShift: 'Protección OLED (desplazamiento del widget): Funciona independientemente del tema elegido. Cada 4 minutos desplaza ligeramente el widget de la barra en una cuadrícula 3×3 (-2 / 0 / +2 px) para reducir el riesgo de quemado en pantallas OLED. Al desactivarlo vuelve al instante a su posición.',
    helpGenUpdatesLead: 'Actualizaciones y novedades',
    helpGenWhatsNew: 'Resumen de novedades tras actualizar: Tras instalar una nueva versión muestra un breve resumen de los cambios directamente en la pestaña Datos.',
    includeBetaUpdatesLabel: 'Incluir versiones beta (pre-release) al buscar actualizaciones',
    showWhatsNewLabel: 'Mostrar resumen de novedades tras actualizar',
    closeWindowOnlyWithXLabel: 'Cerrar la ventana principal solo con la cruz (X)',
    closeWindowOnlyWithXTip: 'Si está activado, la ventana principal no se cerrará al hacer clic fuera, sino que permanecerá en segundo plano hasta que haga clic en la cruz.',
    enableSeasonalThemesLabel: 'Temas estacionales de la aplicación',
    enableSeasonalThemesTip: 'Muestra, por ejemplo, sutiles decoraciones festivas en la gráfica y en los avisos durante días concretos del año.',
    oledPixelShiftLabel: 'Protección OLED (desplazamiento del widget)',
    oledPixelShiftTip: 'Cada 4 minutos desplaza los widgets juntos hasta 12 px en horizontal hacia el espacio libre y 2–6 px en vertical según el espacio disponible en cada monitor (con 2 px de margen respecto al borde de la barra), para reducir el riesgo de quemado OLED. Funciona con todos los temas.',
    discardChangesBtn: 'Descartar cambios',
    exitConfirmTitle: '¿Salir de LibreBar11?',
    exitConfirmBody: 'La aplicación dejará de mostrar la glucosa en la barra de tareas y la bandeja del sistema. ¿Seguro que quieres salir?',
    exitConfirmYes: 'Salir de la app',
    exitConfirmNo: 'Cancelar',
    wizTaskbarAlignNote: 'Consejo para Windows 11: Con alineación a la Izquierda (predeterminada), el widget se fija a la izquierda de los iconos centrados y se ajusta con Desplazamiento izq. (px), p. ej. junto a los Widgets de Windows. Con alineación a la Derecha, se ancla dinámicamente justo a la izquierda del área de notificación (adaptándose a su ancho) mediante Desplazamiento der. (px). Puedes desactivar los Widgets en Configuración → Personalización → Barra de tareas → Elementos de la barra de tareas → Widgets.',
    wizOpenTaskbarSettingsBtn: 'Abrir configuración de barra de tareas',
    whatsNewBadge: (ver) => `Novedades en ${ver}`,
    whatsNewTitle: 'Resumen de cambios de la actualización',
    whatsNewVersionHeader: (ver) => `Versión ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Ucraniano como 7.º idioma de la aplicación: se añadió la localización completa al ucraniano (Українська) con bandera vectorial nítida, detección automática del idioma de Windows, formas plurales correctas y textos de ayuda. En el asistente aparece en Más idiomas y en Configuración junto al resto de idiomas.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Sutiles temas estacionales en la ventana principal: durante Navidad (21/12 – 30/12), la gráfica, el panel de novedades y el aviso de actualización muestran nieve cayendo suavemente, adornos de pino minimalistas y detalles festivos en los banners de alerta; en Nochevieja y Año Nuevo (31/12 – 1/1), burbujas doradas ascendentes, finos acentos dorados y el año entrante. El widget de la barra de tareas y el icono junto al reloj no cambian.',
          'Activados por defecto y fáciles de desactivar: los temas estacionales están activados de forma predeterminada y se pueden desactivar en cualquier momento en Ajustes (General, tema e idioma).',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Widget en la barra de tareas más estable y sin parpadeos: cambiar entre ventanas y aplicaciones normales ya no provoca reposicionamientos innecesarios y el widget permanece visible sobre la barra.',
          'Alarmas y nombres más fiables con varias cuentas: la posposición de alarmas y predicciones, la atenuación de datos antiguos y el nombre predeterminado en el widget ahora funcionan correctamente para todas las personas conectadas a la vez.',
          'Errores más claros, inicio de sesión más seguro y punto decimal unificado: los errores del servidor muestran un código HTTP legible, no se puede cambiar de servicio ni volver atrás durante el acceso, el mínimo de atenuación para Dexcom se unifica en 11 minutos y la ayuda de flechas de tendencia usa punto decimal en todos los idiomas.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Protección contra bloqueo de cuenta y consultas solapadas: las acciones de inicio de sesión, verificación y actualización manual evitan dobles clics y consultas en paralelo; ante errores de acceso, verificación requerida o bloqueo temporal, la aplicación detiene los reintentos automáticos y respeta los intervalos de LibreLinkUp (mín. 1 min) y Dexcom Share (5 min + 15 s).',
          'Posposición fiable del aviso predictivo azul: el botón Posponer silencia correctamente la alerta predictiva de la persona activa durante 30 minutos.',
          'Punto decimal unificado y tiempo predeterminado de datos antiguos: la variación (delta) en el widget usa punto decimal en todos los idiomas y el umbral predeterminado para atenuar datos antiguos queda en 10 minutos (LibreLinkUp).',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Gráfica y predicción más precisas tras actualizar: la línea discontinua de predicción ahora siempre parte de forma continua desde el último punto real, aprovecha el historial continuo previo del servidor desde la primera lectura y se oculta si faltan suficientes datos recientes.',
          'Nombre del servidor LibreLinkUp fiable: el nombre de la persona seguida se carga correctamente desde el servidor y el encabezado de su ficha en Ajustes y en el Asistente mantiene siempre el nombre original del servidor aunque uses un nombre personalizado en el widget y la ventana.',
          'Escritura fluida del nombre personalizado: el campo de texto ya no pierde el foco tras el primer carácter y permite escribir espacios entre palabras con normalidad.',
          'Progreso de actualización más limpio: durante la descarga e instalación se oculta el aviso para actualizar más tarde y en su lugar aparecen el estado y la barra de progreso.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Formularios e inicio de sesión más cómodos: el texto de ejemplo desaparece al instante al hacer clic y puedes pulsar Enter para iniciar sesión. La validación de campos vacíos distingue entre LibreLinkUp y Dexcom Share y se borra al cambiar de servicio.',
          'Asistente más claro para varias cuentas y Dexcom: el botón + Añadir otra cuenta ahora está debajo del bloque conectado, el nuevo formulario aparece bajo una línea divisoria sin borrar la cuenta anterior, el siguiente paso muestra lecturas de todas las cuentas y el nombre personalizado de Dexcom se guarda al momento. Se añadió guía práctica para LibreLinkUp (1 min) y Dexcom Share (5 min), con umbrales predeterminados de datos antiguos de 10 min (LibreLinkUp) y 11 min (Dexcom Share).',
          'Pestaña Datos y gráfica más limpias: la etiqueta #2 desaparece al instante al quitar otras cuentas, el selector de 2–4 personas aprovecha mejor el ancho, Tiempo en rango (12 h) se mantiene en una sola línea y las etiquetas futuras +30 m y +1 h del eje X se atenúan suavemente.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Ancho estable en todos los botones dinámicos: botones como Buscar actualizaciones, Copiar, Guardar, Iniciar sesión o posponer alarma mantienen ahora el ancho del estado más largo en el idioma activo para evitar saltos o recortes.',
          'Recuperación más rápida al iniciar y tras actualizar: la sesión válida de LibreLinkUp se guarda de forma segura mediante Windows DPAPI y los fallos transitorios al arrancar reintentan rápido (a los 5 y 10 s) en lugar de esperar todo el intervalo.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Mejor comportamiento de ventanas, widgets e icono de bandeja: con la barra a la izquierda la ventana siempre se abre pegada a la izquierda, se cambia entre widgets con un clic y permanecen estables sobre la barra tras abrir Inicio o los iconos ocultos. Con 2 o más cuentas la bandeja muestra un círculo de color por prioridad con descripción multilínea y lista de personas.',
          'Gestión más clara de cuentas y personas: las personas se agrupan bajo su cuenta con reordenación (▲/▼) y opción individual para mostrar su nombre en el widget. Todos los ajustes se guardan solo al pulsar Guardar y las credenciales escritas pasan al Asistente.',
          'Gráfico más claro y predicción más conservadora: la línea se corta en huecos mayores de 20 min, la curva amortiguada es más prudente y el pie unifica el formato Actualizado HH:mm | Antigüedad: hace X min.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Escala más clara en el eje Y: la cuadrícula vuelve a pasos pares legibles de 2,0 mmol/l (40 mg/dl) en lugar de los incómodos incrementos de 1,5 mmol/l.',
          'Márgenes ajustados sin techo fijo: los límites superior e inferior del gráfico siguen los datos reales con poco margen y sin espacio vacío innecesario, anclando el fondo en 2,0 mmol/l (40 mg/dl) solo en hipoglucemia real.',
          'Bordes de cuadrícula más limpios: las etiquetas demasiado cerca del borde superior o inferior se ocultan para evitar recortes, junto con líneas horizontales sutiles de contorno.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Soporte completo para Dexcom (G6, G7, ONE+): conecta tu cuenta Dexcom mediante Dexcom Share (Fuera de EE. UU. o EE. UU.) desde el asistente o al añadir cuenta en Ajustes, con nombre personalizado.',
          'Adaptado a datos de 5 minutos de Dexcom: sondeo adaptativo alineado con cada lectura, flechas nativas de 7 niveles con ⇈ / ⇊, ocultación de la antigüedad del sensor y mínimo de 10 min para datos antiguos.',
          'Ayuda si faltan datos de Share: cuando Dexcom Share no devuelve lecturas, el pie del gráfico muestra un aviso con un botón ? para solucionarlo.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Volver a iniciar sesión sin reiniciar: tras cerrar sesión, Ajustes muestra el formulario de inicio de sesión directo y un botón para abrir el asistente inicial. La pestaña Datos se limpia y el widget queda inactivo con guiones (--); al volver a acceder todo se reanuda al instante.',
          'Copia segura de credenciales: mientras el campo de correo o contraseña tiene el foco, la ventana principal no se cierra al cambiar al gestor de contraseñas ni con Alt+Tab.',
          'Textos y diseño de alarmas más claros: las descripciones de posposición explican mejor el nuevo aviso tras volver entre los umbrales y los botones del banner de alarma baja/alta pasan a una fila propia bajo el texto.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Soporte completo para varias personas y cuentas: conecta una cuenta LibreLinkUp con varias personas o combina varias cuentas independientes. Cada persona tiene datos, historial de gráfica, alarmas y su propio widget en la barra de tareas con 2 px de separación.',
          'Cambio rápido en la pestaña Datos: con 2 o más personas, la antigüedad pasa al pie y la 4.ª tarjeta se convierte en un selector compacto con punto de estado. Hacer clic en un widget abre directamente esa persona.',
          'Gestión de cuentas, nombres y preparación para Dexcom: añade o quita cuentas en Ajustes o en el Asistente, elige nombre del servidor o personalizado y controla la visibilidad. El formulario está listo para el futuro soporte de Dexcom.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Predicción de glucosa a 60 minutos más realista: tanto la curva de la gráfica como las alarmas predictivas se basan ahora en una tendencia ponderada de los últimos ~12–15 minutos con amortiguación exponencial gradual, manteniendo una respuesta temprana en los primeros 15–20 minutos sin proyectar extremos irreales al cabo de una hora.',
          'Coincidencia exacta entre gráfica y banner: los avisos predictivos calculan el cruce directamente sobre la misma curva amortiguada dibujada en la gráfica, y se ha actualizado la ayuda contextual de Alarmas predictivas.',
          'Tiempo en rango (TIR) ponderado por tiempo real: el cálculo se pondera estrictamente por tiempo transcurrido con interpolación lineal en los cruces de límite, excluye cortes del sensor superiores a 20 minutos y muestra «--» si no hay datos suficientes.',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Ajustes mejor organizados: Alarmas y Alarmas predictivas ahora tienen sus propias secciones con ayuda, Curso glucémico se fusionó con Rango objetivo, gráfica y curso glucémico, y Conexión LibreLinkUp cuenta con ayuda propia.',
          'Nuevo modo de alarma «Iluminar el widget» y vista previa en el Asistente: en lugar de parpadear, el widget puede permanecer iluminado de forma fija en el color de alerta, con prueba en directo de ambos modos en el Asistente.',
          'Color de alarma unificado y banner compacto: al superar un umbral de alarma, tanto el valor en la pestaña Datos como el punto y la flecha del widget conservan el color de alarma incluso al posponerlo, y el banner superior es ahora más compacto.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Etiquetas de tiempo de predicción más legibles en la gráfica: las etiquetas de la zona futura derecha (+30 m y +1 h) ya no se superponen entre sí ni chocan con la línea divisoria del momento actual.',
          'Transición de actualización más fluida sin pausas al 100 %: al terminar la descarga, el estado cambia de inmediato a «Preparando el inicio de la nueva versión» sin bloqueos.',
          'Gestión más clara de la cuenta y datos en Ajustes: la sección de conexión ahora incluye diálogos de confirmación propios para cerrar sesión conservando los ajustes de apariencia y alarmas, o borrar todos los datos de la app con acceso directo a la carpeta del programa.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Mejor control del aviso de actualización: en el banner sobre la gráfica ahora puedes instalar la actualización al instante, ocultarla para la apertura actual con Más tarde o omitir esa versión de forma permanente con un recordatorio para hacerlo en Acerca de.',
          'Mensajes más claros y eje Y más limpio: ante cortes de conexión se muestra con calma «Estableciendo conexión con el servidor de LibreLinkUp», se eliminaron los puntos suspensivos de los estados y el eje Y parte de 3,0 mmol/l con un margen superior ajustado.',
          'Ayuda, Asistente y pantallas más claros: Acerca de resume ahora 6 funciones clave, la ayuda sobre versiones beta y actualizaciones pasó a Ajustes, el panel interno se muestra como Pantalla del portátil y el Asistente termina con una página final dedicada.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Predicciones más precisas sin falsas alarmas: el cálculo de tendencia ahora usa una regresión suavizada de los últimos 15–20 minutos (al estilo xDrip), la curva se proyecta de forma estable a 60 minutos en una zona derecha dedicada («Ahora») y las alarmas predictivas se pueden desactivar por completo ocultando también la curva.',
          'Avisos anticipados más flexibles: elige si las alarmas predictivas se basan en tus umbrales de alarma o en tu rango objetivo, ajusta una antelación de 10–30 minutos, haz clic en el widget azul para ir directo a la gráfica o pospón el aviso durante 30 minutos.',
          'Nuevo paso en el Asistente inicial: justo tras el paso de alarmas estándar se incluye ahora un paso específico para las alarmas predictivas.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Desplazamiento suave con el panel táctil: navegar por Ajustes, Ayuda y Acerca de ahora es fluido y sin saltos en paneles táctiles de precisión de Windows.',
          'Opción unificada «Posponer» y prioridad de alarmas estándar: la opción de posponer pasa a llamarse «Posponer» con una explicación más clara en la ayuda, y las alarmas estándar tienen siempre prioridad sobre las predictivas.',
          'Primer inicio más claro: antes del aviso legal con cuenta atrás, la aplicación muestra primero cómo funciona en la barra de tareas y cómo manejarla.',
          'Predicción mejorada y delta más precisa: el aviso predictivo muestra la dirección (△ / ▽) en una sola línea compacta, la línea discontinua de predicción usa un color más claro sin punto final y la delta refleja con mayor precisión el cambio de 5 minutos.',
          'Progreso de actualización fiable: la descarga muestra ahora una barra de progreso fina y el paso de verificación sin quedarse bloqueada al 100 % antes de reiniciar.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Líneas de alarma precisas en la gráfica: las líneas discontinuas naranja superior y roja inferior en la pestaña Datos ahora siguen los umbrales reales de alarma en lugar de los bordes del rango objetivo verde.',
          'Reconocimiento fiable del monitor por hardware: el selector de pantalla identifica ahora los monitores por su modelo e identidad de hardware en lugar del número de orden, manteniendo el widget en tu monitor externo preferido incluso en el modo Solo segunda pantalla y evitando que salte a otro dispositivo conectado (como un televisor) al desconectarlo.',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Transición más fluida tras actualizar e indicador de inicio: tras instalar una nueva versión, el mensaje «Iniciando la aplicación actualizada.» permanece visible hasta que abre la nueva versión, y en inicios normales se muestra lo antes posible un pequeño aviso «Iniciando la aplicación».',
          'Cierre fiable al hacer clic fuera: la ventana de novedades (y la ventana principal cuando está desactivado cerrar solo con la X) ahora se cierra siempre al hacer clic fuera, incluso si se abrió sin foco inicial.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Icono unificado en la barra de tareas de Windows 11: el icono anclado se mantiene coherente entre actualizaciones y, al abrir la aplicación mientras ya está en ejecución, se activa la ventana existente.',
          'Actualización rápida en un clic: tanto el aviso de nueva versión como la pestaña Acerca de incluyen ahora el botón Descargar e instalar, que verifica el archivo, sustituye el ejecutable y reinicia la aplicación automáticamente.',
          'Apertura automática tras actualizar: al completarse la actualización, la ventana principal se abre de inmediato con el resumen de novedades.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Recuperación más rápida al reanudar Windows: tras salir de suspensión o hibernación, la aplicación reintenta obtener una lectura nueva hasta tres veces en los primeros segundos sin esperar al siguiente ciclo.',
          'Comunicación más resistente con LibreLinkUp: ante fallos repetidos de red o límites del servidor, el intervalo de consulta se amplía progresivamente y los errores temporales de conexión ya no marcan la cuenta como desconectada ni ocultan el botón de cerrar sesión.',
          'Protección de posposiciones y predicciones confirmadas en Ajustes: los cambios en umbrales, predicción o tiempo de datos obsoletos solo afectan a la evaluación de alarmas al pulsar Guardar, evitando pérdidas si descartas los cambios.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Configuración e inicio más fiables: el guardado de la configuración ahora está protegido frente a interrupciones y, al mover la aplicación a otra carpeta, se actualiza automáticamente la ruta de inicio con Windows.',
          'Estadísticas más precisas y actualización visual inmediata: los porcentajes en rango ahora suman siempre exactamente 100 %, el icono y el widget se adaptan al instante incluso antes de la primera lectura y al cambiar el tema de Windows, y cerrar la ventana con Alt+F4 restablece de forma fiable la detección de pantalla completa.',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Delta en la barra de tareas: en Propiedades del widget se ha añadido la opción Mostrar delta (cambio de glucosa), que muestra la diferencia numérica respecto a la lectura anterior junto al valor de glucosa sin aumentar la altura del widget.',
          'Ayuda contextual (?): junto al título Propiedades del widget ahora hay una guía rápida con todas las opciones de visualización y posición.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Alarmas predictivas: la aplicación ahora analiza la pendiente actual de la curva y avisa con antelación tiñendo de azul el widget en la barra y mostrando un aviso con el botón Confirmar en la pestaña Datos si la glucosa apunta a cruzar el umbral bajo o alto dentro del horizonte elegido (5–30 min).',
          'Línea discontinua de predicción en la gráfica: cuando hay datos recientes, se dibuja desde el último punto una línea azul discontinua con un círculo hueco al final según el horizonte configurado.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Visualización de alarmas unificada: tanto el widget en la barra como el icono de bandeja muestran siempre el color de la alarma activa, y al desactivar el parpadeo también se oculta el aviso de alarma de la ventana principal y se desactivan todas las opciones de la sección Alarmas.',
          'Protección del aplazamiento activo: editar campos en Ajustes antes de guardar o cambiar de unidad ya no cancela un aplazamiento en curso; al guardar umbrales se mantiene si la alarma sigue en el mismo lado y al aplazar o caducar se actualiza al instante la visibilidad sobre pantalla completa.',
          'Mayor fiabilidad al reanudar y ante cortes: al despertar el equipo se descargan datos nuevos de inmediato y se reancla la posición en la barra, el icono de bandeja mantiene su aviso de error de red sin pedir nuevo inicio de sesión y el Asistente inicial no se pierde al cambiar de monitor.',
          'Cálculo y umbrales más precisos: cambiar la duración del sensor (14 o 15 días) actualiza al instante el tiempo restante del sensor actual, las flechas dobles de tendencia (↑↑ / ↓↓) siguen siendo coherentes en lecturas antiguas y al editar un umbral inferior se ajusta al instante su umbral superior asociado.',
          'Curva de glucosa más suave en el gráfico: la línea de la pestaña Datos vuelve a dibujarse de forma fluida y suavizada, sin dientes de sierra en las lecturas por minuto ni sobreimpulsos fuera de los valores reales.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Tamaño de fuente unificado para las notas explicativas en todo el Asistente de inicio para mejorar la lectura.',
          'Añadido un consejo final en el último paso del Asistente recomendando revisar más adelante las opciones detalladas y sus explicaciones en Ajustes.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Lógica de aplazamiento corregida: «Posponer hasta la próxima superación del umbral de alarma» ahora permanece pospuesta de forma fiable ante fluctuaciones o lecturas idénticas más allá del umbral y vuelve a avisar solo tras regresar a valores normales y cruzar de nuevo el umbral (al atenuarse por pérdida de señal se reinicia por seguridad).',
          'Renombrado del botón y menús a «Posponer hasta la próxima superación del umbral de alarma» con ajuste de línea limpio en el aviso.',
          'Sección Alarmas más clara en Ajustes (opción de parpadeo arriba que atenúa los umbrales al desactivarse) y nueva ayuda contextual (?) junto al título Alarmas.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'El resumen de novedades tras actualizar muestra ahora únicamente los cambios de versiones más recientes que su versión anterior instalada, ordenados claramente por número de versión de más reciente a más antigua.',
          'Las novedades pendientes permanecen visibles hasta que las confirme con el botón del propio panel (cerrar la ventana con la cruz o hacer clic fuera no las ocultará de forma permanente).',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Nueva opción en Ajustes «Cerrar la ventana principal solo con la cruz (X)» para que la ventana permanezca abierta en segundo plano al hacer clic fuera y vuelva a anclarse sobre la barra al abrirse de nuevo aunque se haya arrastrado.',
          'Cierre automático seguro de las ventanas abiertas al cambiar la resolución, desconectar un monitor o suspender el equipo.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Apertura más fluida de la ventana principal y del menú de alarma directamente sobre la barra de tareas sin un breve destello en la esquina superior izquierda de la pantalla al hacer clic en el widget, durante una alarma activa o desde el menú contextual de la bandeja.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Cálculo corregido de flechas de tendencia ampliadas (↑↑ / ↓↓) según la metodología xDrip+ y visualización unificada entre el gráfico, el widget y la bandeja del sistema.',
          'Resaltado en azul de las filas ↑↑ / ↓↓ en la tabla de ayuda de flechas, comparación estricta de versiones al buscar actualizaciones y pestaña Acerca de mejorada con un botón independiente Descargar nueva versión junto al resultado y limpieza al cerrar la ventana.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Elección de duración del sensor (15 días para Libre 2+/3+ o 14 días para Libre 2/3) en Ajustes y Asistente, cuenta atrás precisa del último día en horas y minutos y estado «Sensor: finalizado» con atenuación gris y pausa de alarmas.',
          'Pausa de alarmas en lecturas antiguas, fecha en actualizaciones de días anteriores, límite mínimo de atenuación ligado al intervalo, protección del Asistente frente a cierres accidentales, errores de red de LibreLinkUp localizados y mejoras en el botón Guardar y flechas ↑↑ / ↓↓ en la bandeja.',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Resultado más claro de la comprobación manual en Acerca de (informando a usuarios del canal estable si hay una versión de prueba disponible) y cambio de nombre del modo predeterminado de flechas a «Estándar».',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Nueva sección de Ajustes «Curso glucémico» para elegir la visualización de flechas de tendencia (Estándar de 5 niveles frente a Ampliado de 7 niveles con ↑↑ / ↓↓ ante cambios rápidos > 2,5 mmol/l en 15 min), intervalo de actualización acotado a 1–5 minutos y panel integrado de ayuda contextual (?) dentro de Ajustes.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Borrado automático del mensaje de estado de la comprobación manual en Acerca de al cerrar, ocultar o minimizar la ventana.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Comprobación diaria automática y fiable a las 14:00 (incluso tras reanudar desde suspensión y con soporte beta), aviso silencioso con cambios en la pestaña Datos, reevaluación inmediata del canal beta y descarga siempre de la versión más reciente.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Selector de pantalla específica para el widget en Ajustes y Asistente (Pantalla 1, Pantalla 2…) conservando monitores desconectados y cambio fluido entre pantallas incluso con diferente escala DPI.',
          'Apertura de paneles justo sobre el widget activo, movimiento fluido del cursor del ratón sin tirones tras una pausa y ocultación automática independiente a pantalla completa.',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Opción «Alineación en barra de tareas» (Izquierda / Derecha) con desplazamientos independientes a izquierda y derecha (0–7680 px) y nombre unificado «Visualización del widget».',
        ],
      },
    ],
    whatsNewDismissBtn: 'Entendido, ver gráfico',
    err920: 'LibreLinkUp requiere una versión más reciente del cliente (estado 920). Actualiza LibreBar11 a la última versión.',
    errInvalidTimestamp: 'La hora de la lectura falta o no se puede leer. Se conserva el último valor válido.',
    liveNoDataLabel: 'Sin datos del sensor aún',
    checkUpdatesBtn: 'Buscar actualizaciones',
    btnDownloadNewVersion: 'Descargar e instalar',
    updateBtnInstall: 'Instalar',
    updateBtnLater: 'Más tarde',
    updateBtnSkipVersion: 'Omitir esta versión',
    updateSkippedLaterHint: 'Puedes iniciar esta actualización en cualquier momento más adelante desde la pestaña Acerca de.',
    updateStatusDownloading: (pct) => `Descargando actualización (${pct}%)`,
    updateStatusVerifying: 'Preparando el inicio de la nueva versión',
    updateStatusRestarting: 'Reiniciando la aplicación',
    updateInstallError: 'No se pudo completar la actualización. Descarga e instala la nueva versión manualmente desde la página del proyecto en GitHub.',
    updatePanelHeadline: (ver) => `Hay una actualización disponible a la versión ${ver}.`,
    updatePanelChangesIntro: 'Esta versión incluye los siguientes cambios:',
    updatePanelFallbackNote: 'Incluye nuevas mejoras, optimizaciones y correcciones de errores.',
    updateSimResultStable: '✓ Canal estable · repo frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Canal beta (incl. Pre-release) · repo frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Ya tienes la versión más reciente (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Ya tienes la versión principal más reciente (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ Hay una versión de prueba disponible (${betaVer}). Si deseas probarla, activa la inclusión de versiones de prueba (beta) en Ajustes.`,
    updateAvailable: (ver) => `★ Nueva versión para descargar: ${ver}`,
    startupInfoTitle: 'Cómo funciona LibreBar11 en la barra de tareas',
    startupInfoBody:
      'Tras la configuración, LibreBar11 funciona discretamente en la barra de tareas de Windows 11 y en el área de notificación junto al reloj.\n\n• Haz clic izquierdo en el widget o icono para abrir el resumen, la gráfica y los ajustes.\n• Haz clic derecho en el icono junto al reloj para abrir el menú rápido de actualización, ajustes o salida.\n• Al ver vídeos o jugar en pantalla completa, el widget se oculta automáticamente.',
    startupInfoContinueBtn: 'Continuar',
    disclaimerModalTitle: 'Aviso importante antes del primer uso',
    disclaimerModalBody: 'LibreBar11 no es un producto sanitario y los valores mostrados pueden sufrir retrasos o no estar disponibles. Nunca administre insulina basándose en estos datos; verifique siempre la glucosa con una aplicación oficial, un lector o un glucómetro antes de tomar decisiones médicas. Sus credenciales se utilizan únicamente para conectarse directamente a LibreLinkUp y Dexcom Share y no se envían a ningún otro lugar.',
    disclaimerModalButton: 'Entiendo y acepto',
    disclaimerModalCountdownButton: (sec) => `Entiendo y acepto (${sec} s)`,
    legalTitle: 'Aviso legal, privacidad y exención de responsabilidad',
    legalMedicalLead: 'Advertencia médica: ',
    legalMedicalBody: 'LibreBar11 es una herramienta informativa independiente diseñada únicamente para la visualización rápida de datos y no es un producto sanitario certificado. Esta aplicación no sustituye a la aplicación oficial FreeStyle LibreLink ni a Dexcom, al lector/receptor ni al consejo médico profesional. Los valores mostrados se obtienen de los servicios LibreLinkUp y Dexcom Share y pueden sufrir retrasos, estar incompletos o no estar disponibles debido a fallos de red o interrupciones de servicios de terceros. Nunca utilice los datos de esta aplicación como única base para tomar decisiones de tratamiento o dosificación de insulina; verifique siempre sus niveles de glucosa mediante una aplicación oficial (FreeStyle LibreLink o Dexcom), un lector/receptor o una medición en sangre antes de tomar cualquier decisión médica. El autor no asume ninguna responsabilidad por lesiones personales, problemas de salud u otros daños derivados del uso de este software o de la confianza depositada en los datos mostrados.',
    legalPrivacyLead: 'Privacidad y seguridad de los datos: ',
    legalPrivacyBody: 'Esta aplicación funciona de forma estrictamente local en su ordenador. Sus credenciales de inicio de sesión de LibreLinkUp y sus datos de salud nunca se envían ni se almacenan en servidores del autor ni de terceros (salvo la autenticación y comunicación directa con el servicio oficial LibreLinkUp).',
    legalTrademarksLead: 'Marcas comerciales: ',
    legalTrademarksBody: 'LibreBar11 es un proyecto independiente y no está afiliado, patrocinado, aprobado ni respaldado por Abbott Laboratories, Dexcom, Inc. ni Microsoft Corporation. FreeStyle, Libre, LibreLink y LibreLinkUp son marcas comerciales del grupo de empresas Abbott; Dexcom y Dexcom Share son marcas comerciales de Dexcom, Inc.; Windows es una marca comercial de Microsoft Corporation. El uso de estos nombres tiene como único fin indicar la compatibilidad técnica.',
    legalAiLead: 'Transparencia sobre el uso de IA (EU AI Act): ',
    legalAiBody: 'De acuerdo con los requisitos de transparencia sobre inteligencia artificial, informamos de que las traducciones a idiomas distintos del checo y determinadas partes del código de esta aplicación se realizaron con ayuda de IA generativa. Todo el contenido fue revisado y probado por el autor; pedimos disculpas por cualquier pequeña imprecisión lingüística.',
    wizTitle: 'Asistente de configuración inicial',
    wizStep1Title: 'Bienvenido a LibreBar11',
    wizStep1Sub: 'Elige tu idioma, tema, unidades e inicio automático con Windows.',
    wizAiLangDisclaimer: 'Aviso: Las traducciones fuera del checo se crearon con ayuda de inteligencia artificial. Pedimos disculpas por posibles pequeñas imprecisiones.',
    wizContinueLogin: 'Continuar al inicio de sesión',
    wizStep2Title: 'Conectar cuenta LibreLinkUp',
    wizStep2Sub: 'Introduce los datos de tu cuenta de seguidor (Follower).',
    wizRegionNote: 'El servidor se selecciona automáticamente según tu cuenta. Cambia esta opción solo si sabes que tu cuenta está registrada en otra región.',
    wizConnectBtn: 'Conectar y mostrar lectura',
    wizBack: 'Atrás',
    wizStep3Title: '¡Listo! Tu lectura ya está en la barra',
    wizStep3Sub: 'La app ya funciona en la barra de Windows 11. ¿Quieres ajustar tamaño, alarmas, alarmas predictivas y gráfica en 4 pasos rápidos o empezar ahora?',
    wizStartTourBtn: 'Recorrer ajustes (4 pasos)',
    wizFinishNowBtn: 'Finalizar ahora',
    wizStep4Title: 'Paso 1/4 · Propiedades del widget',
    wizStep4Sub: 'Los cambios se aplican al instante: prueba el tamaño Compacto o Estándar.',
    wizStaleGrayNote: 'Cómo ajustarlo idealmente: si no llegan lecturas nuevas del servidor, el widget se vuelve gris y las alarmas se pausan para no fiarse de un valor antiguo. Para LibreLinkUp (datos cada 1 min) recomendamos 10 min; para Dexcom Share (datos cada 5 min) usa al menos 11 min para evitar atenuaciones por pequeños retrasos. El mínimo es siempre Intervalo de actualización + 1 min.',
    wizStep5Title: 'Paso 2/4 · Rango objetivo y alarmas',
    wizStep5Sub: 'El rango objetivo sirve para calcular el TIR (% de tiempo en rango objetivo) y la diferenciación visual en la gráfica; las alarmas hacen que el widget parpadee o se ilumine en la barra.',
    wizStep6Title: 'Paso 3/4 · Alarmas predictivas',
    wizStep6Headline: 'Alarmas predictivas',
    wizStep6Sub: 'LibreBar11 puede estimar a partir de la tendencia actual si estás cerca de cruzar un límite antes de que ocurra. Elige si quieres mostrar la curva de predicción en la gráfica y recibir avisos anticipados, y ajusta su antelación.',
    wizStep7Title: 'Paso 4/4 · Gráfica y actualización',
    wizStep7Sub: 'Ajusta la duración de la gráfica, el intervalo y si se muestra el nombre en la cabecera.',
    wizPollIntervalNote: 'LibreLinkUp envía datos cada 1 minuto (recomendado: 1 min). Dexcom Share envía datos cada 5 minutos (recomendado: 5 min; consultar con más frecuencia no aporta valores nuevos).',
    dataFooterFillCreds: 'Conecta una cuenta en la pestaña Ajustes.',
    errMissingCredsLlu: 'Introduce el correo y la contraseña de tu cuenta LibreLinkUp.',
    errMissingCredsDexcom: 'Introduce el usuario y la contraseña de tu cuenta Dexcom Share.',
    wizUpdateDetailsBtn: 'Actualizar datos',
    wizStep8Title: 'La configuración básica está lista',
    wizStep8Sub: 'LibreBar11 está listo para el uso diario.',
    wizStep8FinishBtn: 'Finalizar el asistente y ver la gráfica',
    wizFinalSettingsNote: 'Con esto queda lista la configuración básica. El asistente te ayudó a ajustar lo más importante, pero la aplicación ofrece mucho más. Por ello recomiendo revisar más adelante cada apartado en Ajustes, donde encontrarás más opciones de personalización junto con una explicación más detallada de cada una.',
    wizNext: 'Siguiente',
    wizFinishBtn: 'Finalizar asistente',
    wizMoreLanguages: 'Más idiomas',
    langAutoFmt: (d) => `Automático (${d})`,
    trend1: 'Bajando rápido',
    trend2: 'Bajando despacio',
    trend3: 'Estable',
    trend4: 'Subiendo despacio',
    trend5: 'Subiendo rápido',
    secGlycemicCourse: 'Curso glucémico',
    trendArrowModeLabel: 'Visualización de flechas de tendencia',
    trendModeOfficial: 'Estándar',
    trendModeExtended: 'Ampliado',
    trendExtUpFast: 'Subiendo rápido',
    trendExtUp: 'Subiendo',
    trendExtDown: 'Bajando',
    trendExtDownFast: 'Bajando rápido',
    helpTopicTooltip: 'Ayuda del ajuste',
    btnBackToSettings: '← Volver a ajustes',
    helpTrendTitle: 'Visualización de flechas de tendencia',
    helpTrendOfficialLead: 'Estándar (escala de 5 niveles de FreeStyle Libre)',
    helpTrendOfficialBody: 'Muestra exactamente la flecha de tendencia y la etiqueta enviadas por el sensor mediante LibreLinkUp (↑, ↗, →, ↘, ↓). Una sola flecha ↑ o ↓ corresponde a un cambio superior a ±1,7 mmol/l en 15 minutos.',
    helpTrendExtendedLead: 'Ampliado (escala de 7 niveles con ↑↑ y ↓↓)',
    helpTrendExtendedBody: 'Ante cambios muy rápidos de glucosa (más de +2,5 mmol/l o menos de −2,5 mmol/l en 15 minutos), la app divide la tendencia más rápida en subida/bajada normal (↑ / ↓) y cambio rápido (↑↑ / ↓↓). Las flechas dobles ↑↑ / ↓↓ solo se muestran con lecturas recientes y una pendiente confirmada en los últimos 5–20 minutos.',
    helpTrendTableTitle: 'Resumen de la escala de 7 niveles en modo Ampliado:',
    helpTrendColArrow: 'Flecha',
    helpTrendColMeaning: 'Significado',
    helpTrendCol15Min: 'Cambio en 15 min',
    helpTrendColPerMin: 'Velocidad / min',
    helpTrendRangeFmt: (from, to) => `${from} a ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Intervalo de actualización (1–5 min)',
    helpPollRecLead: 'Intervalo recomendado: 1 minuto',
    helpPollRecBody: 'Los sensores FreeStyle Libre 2+ actualizan la lectura cada minuto (intervalo de 1 min para datos más recientes). Las cuentas Dexcom Share se consultan de forma adaptativa cada ~5 minutos según la hora de la última lectura.',
    helpPollWhenLead: 'Cuándo elegir 2–5 minutos',
    helpPollWhenBody: 'Un intervalo mayor ahorra datos en un punto de acceso móvil, reduce las peticiones de red si usas varias apps de seguimiento a la vez o disminuye la actividad de red con batería.',
    helpPollMaxLead: 'Por qué el máximo es de 5 minutos',
    helpPollMaxBody: 'Esperar más de 5 minutos podría retrasar notablemente los avisos ante un cambio rápido de glucosa y reducir la precisión de las flechas ampliadas ↑↑ / ↓↓.',
    helpStaleTitle: 'Atenuar datos antiguos tras (min)',
    helpStaleRuleLead: 'Por qué el mínimo es siempre 1 minuto superior al intervalo',
    helpStaleRuleBody: 'Si el intervalo de actualización en la sección inferior está en 5 minutos, por ejemplo, la siguiente lectura se espera a los 5 minutos. Si se atenuara antes, el valor se volvería gris innecesariamente antes de la próxima actualización normal de glucosa. Por ello, el tiempo mínimo de atenuación es siempre Intervalo de actualización + 1 minuto (p. ej., mínimo 2 min para 1 min, mínimo 6 min para 5 min, etc.).',
    helpStaleEffectLead: 'Qué ocurre al superar el límite',
    helpStaleEffectBody: 'En cuanto la última lectura conocida supera este límite, el valor se atenúa en gris en la barra, la bandeja y el panel principal, y las alarmas visuales y el parpadeo se pausan hasta recibir un dato nuevo del sensor.',
    helpAlarmsTitle: 'Alarmas y modos de aplazamiento',
    helpAlarmsTargetLead: 'Rango objetivo frente a umbrales de alarma',
    helpAlarmsTargetB1: 'El rango objetivo define los colores de la gráfica, el estado verde y la estadística TIR, pero no activa alarmas por sí solo.',
    helpAlarmsTargetB2: 'Los umbrales de alarma son totalmente independientes — puedes colocarlos dentro del rango objetivo como aviso temprano o por fuera con margen adicional.',
    helpAlarmsSnoozeLead: 'Cómo funciona el aplazamiento de alarmas',
    helpAlarmsSnoozeB1: 'Aplazamiento temporal (p. ej. 15 min): detiene el parpadeo durante los minutos indicados y vuelve a avisar si la glucosa sigue más allá del umbral.',
    helpAlarmsSnoozeB2Mmol: 'Posponer – silencia la alarma actual hasta que la glucosa vuelva a situarse entre los umbrales de alarma y posteriormente vuelva a superar un umbral de alarma.',
    helpAlarmsSnoozeB2Mgdl: 'Posponer – silencia la alarma actual hasta que la glucosa vuelva a situarse entre los umbrales de alarma y posteriormente vuelva a superar un umbral de alarma.',
    helpAlarmsSnoozeB3: 'Reinicio de seguridad tras pérdida de señal: si los datos se atenúan por antigüedad (o finaliza el sensor), cualquier aplazamiento se borra automáticamente para avisar a tiempo al volver la señal.',
    helpAlarmsChecksLead: 'Qué controla cada casilla',
    helpAlarmsChecksB1: 'Usar alarmas y modo de aviso — activa o desactiva las alarmas estándar (si se desactiva, también se oculta el banner de alarma y se deshabilitan las opciones de la sección Alarmas). Puedes elegir entre Parpadear al superar el umbral de alarma o Iluminar el widget al superar el umbral de alarma (el widget permanece iluminado de forma fija sin parpadear).',
    helpAlarmsChecksB2: 'Mostrar sobre aplicaciones a pantalla completa — permite mostrar temporalmente el widget parpadeante o iluminado incluso sobre vídeos o juegos a pantalla completa cuando hay una alarma activa.',
    helpAlarmsChecksB3: 'Mantener el borde del widget durante el aplazamiento temporal de la alarma — conserva un contorno de color alrededor del widget mientras dura el aplazamiento por minutos para indicar que la alarma está pausada temporalmente.',
    helpAlarmsChecksB4: 'Usar alarmas predictivas — siguen una tendencia ponderada de los últimos ~12–15 minutos y dibujan una previsión a 60 minutos con atenuación gradual más allá de la línea «Ahora». Si la curva se dirige a cruzar el límite elegido dentro de la antelación configurada, el widget se vuelve azul (al hacer clic abre la gráfica directamente) y el aviso en la pestaña Datos permite Posponer 30 minutos.',
    helpAlarmsChecksB5: 'Referencia y antelación predictiva — elige si se evalúa respecto a los umbrales de alarma o al rango objetivo, y define la antelación del aviso (10, 15, 20 o 30 min).',
    helpPredictiveTitle: 'Alarmas predictivas',
    helpPredictiveMainLead: 'Usar alarmas predictivas',
    helpPredictiveMainBody: 'Parte de una tendencia ponderada de las lecturas recientes (~12–15 minutos) y dibuja más allá de la línea «Ahora» una previsión a 60 minutos que se atenúa gradualmente con el tiempo para responder a tiempo al inicio sin proyectar extremos irreales a una hora vista. Si esta curva se dirige a cruzar el límite elegido dentro de la antelación configurada, el widget se vuelve azul (al hacer clic abre la gráfica directamente) y el aviso en la pestaña Datos permite Posponer 30 minutos. Al desactivarlas también se oculta la curva en la gráfica y las alarmas estándar siempre tienen prioridad.',
    helpPredictiveSourceLead: 'Activar alarma predictiva según',
    helpPredictiveLeadLead: 'Avisar con antelación (10–30 min)',
    helpPredictiveLeadBody: 'Define cuántos minutos antes de cruzar el límite previsto se mostrará la alerta predictiva azul.',
    helpPredictiveEnableTitle: 'Usar alarmas predictivas',
    helpPredictiveEnableBody: 'Activa la curva de predicción en la gráfica y los avisos anticipados ante una próxima glucosa alta o baja calculados a partir de la tendencia actual. Si la desactivas, la curva de predicción no se mostrará en la gráfica y la app solo avisará al superar realmente un umbral de alarma.',
    helpPredictiveSourceTitle: 'Activar alarma predictiva según',
    helpPredictiveSourceBody: 'Define frente a qué límites se evalúa la predicción. Ambas opciones toman los valores configurados por ti en Ajustes: bien tus umbrales de alarma alta y baja, o bien los límites de tu rango objetivo.',
    helpWidgetTitle: 'Propiedades del widget',
    helpWidgetDisplayLead: 'Ubicación y aspecto en la barra de tareas',
    helpWidgetB1: 'Ubicación del widget y pantalla – define si la glucosa se muestra en la barra de tareas, junto al reloj o en ambos sitios, y en qué monitor.',
    helpWidgetB2: 'Alineación y margen – fija el widget al borde izquierdo de la barra o a la derecha justo antes del área de notificación, con la opción de desplazarlo unos píxeles según tus preferencias.',
    helpWidgetB3: 'Tamaño y bordes – elige altura estándar o compacta del widget en la barra y el grosor del borde.',
    helpWidgetContentLead: 'Datos mostrados en el widget',
    helpWidgetB4: 'Mostrar unidad – añade la etiqueta de unidad (mmol/l o mg/dl) junto al valor de glucosa.',
    helpWidgetB5: 'Mostrar delta (cambio de glucosa) – muestra en el widget de la barra de tareas la diferencia numérica respecto a la lectura anterior (p. ej., +0,2 o −0,3).',
    helpWidgetB6: 'Mostrar antigüedad del valor y formato – indica tras la flecha de tendencia el tiempo desde la última lectura en minutos o segundos.',
    helpWidgetB7: 'Atenuar texto cuando el valor sea antiguo – vuelve gris el widget tras el límite configurado y pausa las alarmas visuales y el parpadeo hasta recibir una lectura reciente del sensor.',
    errNetworkConnection: 'Estableciendo conexión con el servidor de LibreLinkUp',
    wizActiveTooltip: 'Completa el asistente inicial para usar la aplicación',
  },
  uk: {
    tabData: 'Дані',
    tabSettings: 'Налаштування',
    tabAbout: 'Про застосунок',
    current: 'Поточна',
    change: 'Зміна',
    inRangeTitle: 'Діапазон',
    readingAge: 'Давність показника',
    inTargetRange: 'У цільовому діапазоні',
    belowTargetRange: 'Нижче цільового діапазону',
    aboveTargetRange: 'Вище цільового діапазону',
    olderThanMin: (m) => `Старіше ніж ${m} хв`,
    chartTrendTitle: (h, low, high, unit) => `Тренд за ${h} год · Цільовий діапазон ${low}–${high} ${unit}`,
    dataFooterUpdated: (time) => `Оновлено ${time}`,
    dataFooterSensorDay: (day, total) => `Сенсор: день ${day}/${total}`,
    dataFooterSensorDaySn: (day, total, sn) => (sn ? `Сенсор: день ${day}/${total} · SN ${sn}` : `Сенсор: день ${day}/${total}`),
    dataFooterSensorRem: (rem) => `Сенсор: ${rem}`,
    dataFooterSensorRemSn: (rem, sn) => (sn ? `Сенсор: ${rem} · SN ${sn}` : `Сенсор: ${rem}`),
    dataFooterSensorExpired: 'Сенсор: завершив роботу',
    sensorRemHr1: (n) => `залишилася ${n} година`,
    sensorRemHr2_4: (n) => `залишилося ${n} години`,
    sensorRemHr5Plus: (n) => `залишилося ${n} годин`,
    sensorRemMin1: (n) => `залишилася ${n} хвилина`,
    sensorRemMin2_4: (n) => `залишилося ${n} хвилини`,
    sensorRemMin5Plus: (n) => `залишилося ${n} хвилин`,
    alarmLowTitle: 'Сповіщення про низьку глікемію',
    alarmHighTitle: 'Сповіщення про високу глікемію',
    snoozeAlarm: 'Відкласти',
    snoozeUntilNormalSub: 'Сповіщення спрацює знову лише після повернення між установлені пороги та повторного їх перетину',
    snoozeForMin: (m) => `Відкласти сповіщення на ${m} хв`,
    btnSnoozeMinutesShort: (m) => `Відкласти на ${m} хв`,
    snoozeForMinSub: 'Повторно попередить, якщо значення залишиться за межею сповіщення',
    openApp: 'Відкрити LibreBar11',
    alarmSnoozedUntilNormalBanner: 'Сповіщення відкладено до наступного перетину порога.',
    alarmPersonLabel: (name) => `Особа: ${name}`,
    alarmSnoozedTimedBanner: (u, r) => `Сповіщення відкладено до ${u} (повторно попередить приблизно за ${r} хв).`,
    alarmBlinkingBanner: 'Сповіщення активне. Відкладіть його на заданий час або до наступного перетину порога.',
    alarmBannerSolidSub: 'Сповіщення активне (віджет підсвічено). Відкладіть його на заданий час або до наступного перетину порога.',
    btnSignIn: 'Увійти',
    btnLaunchWizard: 'Запустити майстер першого налаштування',
    predictiveBannerLow: (val, unit, min) => `▽ Прогноз низької глікемії (прибл. ${val} ${unit} за ${min} хв)`,
    predictiveBannerHigh: (val, unit, min) => `△ Прогноз високої глікемії (прибл. ${val} ${unit} за ${min} хв)`,
    predictiveBannerSub: 'Відкладення приховає попередження на 30 хвилин. У разі перетину порога сповіщення спрацює як зазвичай.',
    chartNowLabel: 'Зараз',
    confirmBtn: 'Підтвердити',
    secConnectionTitle: 'Підключені облікові записи та особи',
    helpConnectionTitle: 'Підключені облікові записи та особи',
    helpConnectionLead: 'Кілька облікових записів, осіб і захист пароля',
    helpConnectionBody:
      'FreeStyle Libre (LibreLinkUp): введіть облікові дані акаунта спостерігача (LibreLinkUp). Один такий обліковий запис може відображати кілька осіб одночасно.\n\nDexcom (G6, G7, ONE+): введіть дані основного облікового запису Dexcom (логін, електронна пошта або телефон) з увімкненою функцією Share і щонайменше одним запрошеним спостерігачем у Follow.\n\nУсі паролі безпечно шифруються локально безпосередньо у Windows (DPAPI) та надсилаються лише на офіційні сервери відповідної служби.',
    helpConnectionOptionsLead: 'Відображення, порядок і керування обліковим записом',
    helpConnectionB1: 'Показувати віджет на панелі завдань — вмикає або вимикає показ глікемії цієї людини безпосередньо на панелі завдань Windows (щонайменше одна особа має залишатися видимою).',
    helpConnectionB2: 'Показувати ім’я людини у віджеті — додає коротке ім’я чи власну назву поруч із показником на панелі завдань, що зручно за кількох підключених осіб.',
    helpConnectionB3: 'Порядок осіб (▲ / ▼) — стрілки (видні за кількох осіб) дають змогу змінювати порядок у списку та зліва направо на панелі завдань.',
    helpConnectionB4: 'Показувати ім’я у верхній панелі — додає ім’я поточної особи до заголовка відкритого вікна застосунку.',
    helpConnectionB5: 'Вийти — видаляє збережені облікові дані з цього комп’ютера, але зберігає налаштування теми, віджета й сповіщень, після чого повертає до входу.',
    helpConnectionB6: 'Очистити дані застосунку — повністю видаляє облікові дані, усі налаштування та історію вимірювань і вимикає автозапуск Windows. Файл LibreBar11.exe залишається на диску (у вікні можна відкрити теку для ручного видалення).',
    helpConnectionB7: 'Запустити майстер першого запуску — кнопка (видима, коли жоден обліковий запис не підключено) знову відкриває майстер покрокового налаштування мови, теми, підключення та сповіщень.',
    dataFooterUpdatedWithAge: (t, a) => `Оновлено ${t} | Давність показника: ${a}`,
    settingsAccountsTitle: 'Підключені облікові записи',
    settingsProfilesTitle: 'Особи під наглядом',
    settingsAddAccountBtn: '+ Додати ще один акаунт',
    settingsAddAccountShortBtn: '+ Додати акаунт',
    settingsRemoveAccountBtn: 'Видалити акаунт',
    removeAccountConfirmTitle: 'Видалити акаунт?',
    removeAccountConfirmBody: (email, n) => `Ви дійсно хочете видалити обліковий запис ${email} та всіх пов’язаних із ним осіб (${n})?`,
    lblDisplayName: 'Відображуване ім’я',
    nameModeFromServerFmt: (remote) => `Із сервера (${remote})`,
    nameModeCustom: 'Власне',
    lblCustomNameDexcom: 'Власна назва особи під наглядом',
    nameCustomPlaceholder: 'Напр. Софія',
    chkShowOnTaskbar: 'Показувати віджет на панелі завдань',
    chkShowProfileNameInWidget: 'Показувати ім’я особи у віджеті',
    errLastVisibleProfile: 'Щонайменше одна особа має залишатися видимою на панелі завдань.',
    lblProvider: 'Служба',
    providerLibreLinkUp: 'FreeStyle Libre (LibreLinkUp)',
    providerDexcom: 'Dexcom',
    badgeComingSoon: 'Незабаром',
    providerHintLibreLinkUp: 'Введіть облікові дані акаунта спостерігача (LibreLinkUp). Один акаунт спостерігача може показувати кількох осіб одночасно.',
    providerHintDexcom: 'Введіть облікові дані основного акаунта Dexcom (з головної програми сенсора — вхід через Dexcom Follow не підтримується). Для надсилання даних на сервер у застосунку Dexcom має бути ввімкнено Share і запрошено щонайменше одного спостерігача. Якщо ви налаштовуєте програму для себе, просто запросіть у Follow власну іншу електронну адресу.',
    lblDexcomUsername: 'Ім’я користувача, ел. пошта або телефон',
    regionDexcomOus: 'Поза США (Європа та інші)',
    regionDexcomUs: 'США',
    dexcomDisclaimerOne: 'Dexcom Share надає дані з інтервалом 5 хвилин без інформації про вік чи серійний номер сенсора.',
    dexcomDisclaimerPrediction: 'Прогнозні сповіщення та крива прогнозу для Dexcom мають нижчу точність, ніж для 1-хвилинного FreeStyle Libre.',
    trendArrowDexcomOnlyNote: 'Для акаунтів Dexcom завжди використовується власна 7-ступенева шкала стрілок (включно з ⇈ та ⇊).',
    trendArrowMixedNote: 'Для LibreLinkUp діє обраний режим; акаунти Dexcom завжди використовують власні 7-ступеневі стрілки (⇈ та ⇊).',
    helpTrendDexcomTitle: 'Стрілки тренду Dexcom',
    helpTrendDexcomLead: 'Власні стрілки Dexcom (7 ступенів)',
    helpTrendDexcomBody: 'Dexcom Share надає власну офіційну 7-ступеневу оцінку тренду безпосередньо із сенсора (включно з подвійними стрілками ⇈ та ⇊).',
    helpTrendLibreSection: 'FreeStyle Libre (LibreLinkUp)',
    helpTrendDexcomSection: 'Dexcom (G6, G7, ONE+)',
    shareMissingFooter: 'Немає даних від Dexcom Share',
    shareHelpTitle: 'Чому немає даних від Dexcom Share?',
    shareHelpBody: '1. У застосунку Dexcom перевірте, чи ввімкнено функцію Share.\n2. Переконайтеся, що у Dexcom Follow є принаймні один активний спостерігач.\n3. Перевірте інтернет на телефоні та чи не триває розігрів сенсора.',
    shareHelpCloseBtn: 'Закрити',
    addAccountModalTitle: 'Додати ще один акаунт',
    wizDiscoveredProfilesFmt: (n) => `Знайдено осіб під наглядом: ${n}`,
    disclaimerSharedAlarmsMulti: 'Наразі пороги сповіщень і цільовий діапазон налаштовуються спільно для всіх осіб під наглядом. Якщо вам потрібні окремі параметри для кожного, будь ласка, дайте знати.',
    disclaimerProviderOnlyLlu: 'Типові значення цільового діапазону та порогів сповіщень автоматично завантажено з вашого облікового запису LibreLinkUp (із FreeStyle LibreLink) — ви можете будь-коли їх змінити. Автоматичне перенесення працює лише для LibreLinkUp; для Dexcom ці значення не передаються.',
    disclaimerProviderOnlyDexcom: 'Підключення Dexcom не передає цільовий діапазон і пороги сповіщень із основного застосунку — налаштуйте їх тут відповідно до ваших потреб. (Автоматичне перенесення працює лише для LibreLinkUp.)',
    disclaimerProviderMixed: 'Типові значення завантажено з підключеного акаунта LibreLinkUp (для Dexcom вони не передаються) і діють спільно для всіх осіб — за потреби змініть їх тут.',
    settingsSharedThresholdsNote: 'У цій версії пороги сповіщень і цільовий діапазон є спільними для всіх осіб під наглядом.',
    connected: 'Підключено',
    disconnected: 'Не підключено',
    email: 'Ел. пошта LibreLinkUp',
    password: 'Пароль',
    region: 'Регіон',
    regionAuto: 'Автоматично (рекомендовано)',
    secWidgetProps: 'Властивості віджета',
    widgetSize: 'Розмір віджета',
    sizeStandard: 'Стандартний',
    sizeCompact: 'Компактний',
    borderWidthLabel: 'Рамка віджета',
    borderThin: 'Тонка',
    borderStandard: 'Стандартна',
    placement: 'Відображення віджета',
    placeBoth: 'На панелі + значок біля годинника',
    placeLeft: 'Лише на панелі',
    placeTray: 'Лише значок біля годинника',
    monitorTargetLabel: 'Монітор',
    monitorDisplayFmt: (n) => `Монітор ${n}`,
    monitorDisplayDisconnectedFmt: (n) => `Монітор ${n} (відключено)`,
    monitorModelWithNumberFmt: (model, n) => `Монітор ${n} (${model})`,
    monitorModelDisconnectedFmt: (model) => `${model} (відключено)`,
    monitorInternalDefaultName: 'Дисплей ноутбука',
    taskbarAlignmentLabel: 'Вирівнювання віджета на панелі',
    alignLeft: 'Ліворуч',
    alignRight: 'Праворуч',
    leftOffsetPx: 'Відступ зліва (px)',
    rightOffsetPx: 'Відступ справа (px)',
    showUnitLabel: (u) => `Показувати одиницю виміру (${u})`,
    showDeltaLabel: 'Показувати дельту (зміну глікемії)',
    showAgeLabel: (s) => `Показувати давність показника (${s})`,
    ageFormatLabel: 'Формат давності показника',
    ageMin: (s) => `У хвилинах (${s})`,
    ageSec: (s) => `У секундах (${s})`,
    enableStaleGrayout: 'Робити текст сірим для застарілих даних',
    staleMinutesLabel: 'Робити дані сірими через (хв)',
    secTargetsChart: 'Цільовий діапазон, графік і перебіг глікемії',
    units: 'Одиниці виміру',
    pollInterval: 'Інтервал оновлення (хв)',
    targetFrom: (u) => `Ціль від (${u})`,
    targetTo: (u) => `Ціль до (${u})`,
    chartLength: 'Тривалість графіка (1–24 год)',
    secAlarms: 'Сповіщення',
    secPredictiveAlarms: 'Прогнозні сповіщення',
    alarmLowLabel: (u) => `Сповіщення про низьку (${u})`,
    alarmHighLabel: (u) => `Сповіщення про високу (${u})`,
    snoozeMinutesLabel: 'Відкладення (хв)',
    blinkOnAlarmLabel: 'Використовувати сповіщення',
    radAlarmModeBlink: 'Блимати при перетині порога сповіщення',
    radAlarmModeSolid: 'Підсвічувати віджет при перетині порога сповіщення',
    predictiveAlarmsLabel: 'Використовувати прогнозні сповіщення',
    predictiveThresholdSourceLabel: 'Спрацьовування прогнозного сповіщення за',
    predSourceAlarms: 'Порогами сповіщень',
    predSourceTarget: 'Цільовим діапазоном',
    predictiveLeadLabel: 'Попереджати заздалегідь',
    predictiveLeadOptionFmt: (m) => `${m} хв`,
    showOverFullscreenOnAlarmLabel: 'Показувати віджет зі сповіщенням поверх повноекранних застосунків (блимання)',
    showOverFullscreenOnAlarmSolidLabel: 'Показувати підсвічений віджет зі сповіщенням поверх повноекранних застосунків',
    keepBorderOnTimedSnoozeLabel: 'Залишати рамку віджета під час тимчасового відкладення сповіщення',
    secGeneral: 'Загальні, тема та мова',
    languageLabel: 'Мова застосунку',
    themeLabel: 'Тема застосунку',
    themeAuto: 'Автоматично (Windows)',
    themeDark: 'Темна',
    themeLight: 'Світла',
    themeOled: 'OLED',
    fontSizeLabel: 'Розмір шрифту',
    fontSizeMinimalist: 'Мінімалістичний',
    fontSizeLarger: 'Більший',
    fontSizeLargest: 'Найбільший',
    lblSensorDuration: 'Термін роботи сенсора',
    sensorDuration15: '15 днів (Libre 2+, Libre 3+)',
    sensorDuration14: '14 днів (Libre 2, Libre 3)',
    sensorDuration10Dexcom: '10 днів (Dexcom)',
    showNameInHeader: 'Показувати ім’я у верхній панелі',
    startWithWindows: 'Запускати автоматично разом із Windows 11',
    saveBtn: 'Зберегти',
    savedBtnLabel: '✓ Збережено',
    saveConnectBtn: 'Зберегти та підключити',
    logoutBtn: 'Вийти',
    clearDataBtn: 'Очистити дані застосунку',
    loggedOutNotice: 'Ви вийшли з облікового запису.',
    exitBtn: 'Закрити застосунок',
    savedNotice: '✓ Налаштування збережено',
    logoutConfirmTitle: 'Вийти з облікового запису',
    logoutConfirmBody1: 'Ви дійсно хочете вийти з вашого облікового запису LibreLinkUp?',
    logoutConfirmBody2: 'Збережені облікові дані буде видалено, але ваші налаштування вигляду та сповіщень збережуться.',
    logoutConfirmYes: 'Вийти',
    logoutConfirmCancel: 'Скасувати',
    clearDataConfirmTitle: 'Очистити дані застосунку',
    clearDataConfirmBody1: 'Ви дійсно хочете очистити всі збережені дані LibreBar11?',
    clearDataConfirmBody2: 'Ця дія видалить ваші облікові дані, налаштування, історію вимірювань і вимкне автозапуск із Windows. Сам файл програми (LibreBar11.exe) не видаляється автоматично — якщо застосунок більше не потрібен, видаліть його вручну.',
    clearDataConfirmYes: 'Очистити дані та вийти',
    clearDataOpenFolderBtn: 'Відкрити теку з файлом',
    clearDataConfirmCancel: 'Скасувати',
    clearDataOpenFolderSimHint: 'У застосунку для Windows 11 Провідник відкриє теку з файлом LibreBar11.exe.',
    aboutDesc: 'Поточний рівень глікемії із сенсорів FreeStyle Libre та Dexcom, стрілки тренду й розумні сповіщення безпосередньо на панелі завдань Windows 11.',
    aboutLinksTitle: 'Посилання та підтримка розвитку',
    aboutLinksIntro: 'Застосунок є безкоштовним, а його розробка відкрита на GitHub. Якщо він полегшує щоденне відстеження глікемії та вам подобається, ви можете добровільно підтримати подальший розвиток. Будь-яка підтримка допомагає вдосконалювати застосунок.',
    aboutLinksSupportNote1: 'Для підтримки доступний QR-код для оплати в чеських кронах (CZK) або IBAN для переказу SEPA в євро (EUR). Платежі в інших валютах, наприклад USD, наразі напряму не підтримуються через комісії та адміністрування.',
    aboutLinksSupportNote2: 'Якщо хочете підтримати проєкт інакше, ніж фінансово, напишіть на електронну пошту.',
    aboutLinksThanks: 'Дякую ♥',
    supportRevealBtn: 'Підтримати проєкт',
    supportCzkBtn: 'Підтримка в CZK',
    supportEurBtn: 'Підтримка в EUR',
    supportRevolutBtn: 'Revolut',
    supportAccountLabel: 'Номер рахунку: ',
    supportIbanLabel: 'IBAN: ',
    supportRevolutUrlLabel: 'Revolut URL: ',
    supportCopyBtn: 'Копіювати',
    supportCopied: '✓ Скопійовано',
    supportEurNoQrNote: 'З технічних причин QR-оплата доступна лише в CZK. Для підтримки в EUR скористайтеся банківським переказом SEPA на вказаний IBAN.',
    supportRevolutPreferNote: 'За можливості надайте перевагу QR-коду в CZK або переказу SEPA в EUR.',
    supportOperatorInfo: 'Розробник і отримувач добровільної підтримки: Jiří Frydrych, IČO: 17622352, адреса: Dolní 2301, 760 01 Zlín, Чеська Республіка, фізична особа-підприємець. Не є платником ПДВ.',
    aboutContactTitle: 'Контакти та зворотний зв’язок',
    aboutContactBody1Pre: 'Маєте ідею, як покращити застосунок? Помітили щось, що працює не так, як очікувалося, або просто хочете поділитися враженнями? Напишіть на ',
    aboutContactEmail: 'librebar11@jirifrydrych.cz',
    aboutContactBody1Post: '. Кожна порада, пропозиція та тепле слово допомагають розвивати проєкт.',
    aboutContactBody2: 'Якщо виявили помилку, опишіть її якомога детальніше: що саме ви робили та що сталося. Це допоможе швидше знайти причину й виправити її в наступній версії.',
    aboutContactBody3: 'Чекаю на ваші повідомлення!',
    aboutContactCopyBtn: 'Копіювати ел. пошту',
    aboutContactMailBtn: 'Відкрити поштовий клієнт',
    aboutWebBtn: 'GitHub проєкту',
    aboutSupportBtn: 'Випуски та файли (.exe)',
    aboutCommunityTitle: 'Спільнота користувачів LibreBar11',
    aboutCommunityBody: 'Приєднуйтеся до нашої групи у Facebook, де публікуються новини про версії, важливі оголошення та поради. Учасники також діляться досвідом і допомагають одне одному з налаштуванням LibreBar11.',
    aboutCommunityBtn: 'Приєднатися до групи у Facebook',
    aboutHelpTitle: 'Довідка та поради',
    helpDeltaLead: 'Дельта (зміна глікемії): ',
    helpDeltaBody: 'Показує різницю між поточним і попереднім вимірюванням із сенсора (напр. +0.4 або −0.3 mmol/l). Допомагає швидко оцінити, наскільки стрімко змінюється рівень.',
    helpStaleLead: 'Сірий колір застарілих даних: ',
    helpStaleBody: 'Якщо від сенсора довго немає нових даних (напр. через втрату зв’язку з телефоном), показник на панелі та у вікні стає сірим, щоб ви не покладалися на застаріле значення. Типова межа — 10 хв для LibreLinkUp і 11 хв для Dexcom Share; її можна змінити в Налаштуваннях.',
    helpBetaLead: 'Тестові (бета) версії: ',
    helpBetaBody: 'Позначивши цей пункт у розділі Загальні, ви отримуватимете нові функції раніше за офіційний випуск. Бета-версії можуть містити незначні помилки, але розробляються з акцентом на стабільність. Дякуємо за відгуки та повідомлення про помилки на GitHub або електронною поштою.',
    helpUpdatesLead: 'Перевірка оновлень: ',
    helpUpdatesBody: 'Раз на день о 14:00 за місцевим часом застосунок перевіряє нові випуски на GitHub, щоб ви не пропустили важливих оновлень. Ви також можете будь-коли перевірити наявність оновлень вручну на вкладці "Про застосунок".',
    helpFeaturesTitle: 'Розумні можливості LibreBar11',
    helpFeaturesBody: '• Постійний огляд на панелі завдань Windows 11 — поточна глікемія, стрілка тренду та колірний статус завжди перед очима без відкриття браузера чи телефона.\n• Прогноз зміни глікемії — побудова кривої прогнозу за поточним трендом і завчасне попередження до перетину порога.\n• Візуальні сповіщення поверх повного екрана — показ віджета зі сповіщенням навіть під час перегляду відео чи ігор.\n• Розумне відкладення сповіщень — на задану кількість хвилин або автоматично до повернення показника між пороги.\n• Захист від застарілих даних — автоматичне посіріння показника у разі збою передачі, щоб не орієнтуватися на старе значення.\n• Максимальна приватність без стеження — облікові дані шифруються локально у Windows, жодної аналітики чи телеметрії.',
    helpGeneralUpdatesTitle: 'Загальні, тема та мова',
    helpGenAppearanceLead: 'Вигляд і теми',
    helpGenThemeAutoDarkLight: 'Автоматично / Темна / Світла: режим Автоматично перемикає світлу та темну теми відповідно до налаштувань Windows (ніколи не вмикає OLED самостійно). Темна і Світла фіксують обрану тему.',
    helpGenThemeOled: 'OLED: чистий чорний фон (#000000) без тіней і напівпрозорих поверхонь із м’якішим контрастом тексту та приглушеними кольорами статусів для OLED-екранів. Віджет на панелі у звичайному стані прозорий без заливки й рамки (натискання працюють як завжди).',
    helpGenFontSize: 'Розмір шрифту: змінює масштаб тексту (Мінімалістичний, Більший, Найбільший) лише всередині відкритого вікна. Віджет на панелі та значок біля годинника не змінюються.',
    helpGenSeasonal: 'Сезонні теми застосунку: у святкові дні додає делікатні декоративні елементи на графік і банери (напр. Різдво або Новий рік). Віджет і значок біля годинника залишаються без змін.',
    helpGenAppLead: 'Мова, сенсор і поведінка',
    helpGenLanguage: 'Мова застосунку: оберіть одну із 7 мов (Чеська, Словацька, Польська, Англійська, Німецька, Іспанська, Українська) або автоматичне визначення за мовою Windows (з англійською як резервною).',
    helpGenSensorDuration: 'Термін роботи сенсора: задає тривалість роботи сенсора (15 днів для Libre 2+/3+, 14 днів для Libre 2/3) для точного відліку часу внизу вкладки Дані. Для сенсорів Dexcom (10 днів) сервіс Dexcom Share не передає вік сенсора, тому відлік для них не відображається.',
    helpGenAutoStart: 'Запускати автоматично разом із Windows 11: автоматично відкриває LibreBar11 після входу в систему, щоб глікемія одразу була перед очима.',
    helpGenCloseOnlyX: 'Закривати головне вікно лише хрестиком: якщо ввімкнено, вікно не закривається після кліку поза його межами, а залишається відкритим, доки ви не натиснете ×. Відкрите вікно застосунку залишатиметься видимим на робочому столі, але ніколи не перекриватиме запущені застосунки чи вікна.',
    helpGenOledShift: 'Захист OLED-дисплея (зсув віджета): працює незалежно від теми. Кожні 4 хвилини непомітно зсуває віджет на панелі в сітці 3×3 (-2 / 0 / +2 px), щоб зменшити ризик вигоряння OLED-матриці.',
    helpGenUpdatesLead: 'Оновлення та новинки',
    helpGenWhatsNew: 'Огляд змін після оновлення: після встановлення нової версії показує короткий список змін безпосередньо на вкладці Дані.',
    includeBetaUpdatesLabel: 'Включати тестові (бета) версії під час перевірки оновлень',
    showWhatsNewLabel: 'Показувати огляд змін після оновлення застосунку',
    closeWindowOnlyWithXLabel: 'Закривати головне вікно застосунку лише хрестиком',
    closeWindowOnlyWithXTip: 'Якщо ввімкнено, головне вікно не закривається після кліку поза ним, а залишається відкритим до натискання хрестика.',
    enableSeasonalThemesLabel: 'Сезонні теми застосунку',
    enableSeasonalThemesTip: 'Показує делікатні святкові деталі на графіку та банерах у вибрані дні року.',
    oledPixelShiftLabel: 'Захист OLED-дисплея (зсув віджета)',
    oledPixelShiftTip: 'Кожні 4 хвилини зсуває віджети разом до 12 px по горизонталі у вільне місце та на 2–6 px по вертикалі залежно від вільного простору на кожному моніторі (із запасом 2 px від краю панелі), щоб зменшити ризик вигоряння OLED-екрана. Працює в усіх темах.',
    discardChangesBtn: 'Скасувати зміни',
    exitConfirmTitle: 'Закрити LibreBar11?',
    exitConfirmBody: 'Застосунок припинить показувати глікемію на панелі завдань і в області сповіщень. Ви дійсно хочете його закрити?',
    exitConfirmYes: 'Закрити застосунок',
    exitConfirmNo: 'Залишитися',
    wizTaskbarAlignNote: 'Порада щодо панелі завдань Windows 11: за вирівнювання ліворуч (типово) віджет закріплюється зліва, що зручно при значках програм по центру. Якщо ви користуєтеся системними віджетами (погода тощо), скоригуйте положення через Відступ зліва (px). За вирівнювання праворуч віджет розташовується поруч з областю сповіщень із можливим налаштуванням через Відступ справа (px).',
    wizOpenTaskbarSettingsBtn: 'Відкрити налаштування панелі завдань Windows',
    whatsNewBadge: (ver) => `Новинки у версії ${ver}`,
    whatsNewTitle: 'Огляд змін після оновлення',
    whatsNewVersionHeader: (ver) => `Версія ${ver}`,
    whatsNewEntries: [
      {
        version: '1.4.4',
        bullets: [
          'Українська як 7-ма мова застосунку: додано повну українську локалізацію (Українська) із чітким векторним прапором, автовизначенням мови Windows, правильними формами множини та довідкою. У майстрі першого запуску вона міститься в розділі Інші мови, а в Налаштуваннях — поруч з іншими мовами.',
        ],
      },
      {
        version: '1.3.33',
        bullets: [
          'Делікатні сезонні теми у вікні застосунку: різдвяні сніжинки та новорічні акценти на графіку й банерах, які можна будь-коли вимкнути в Налаштуваннях.',
        ],
      },
      {
        version: '1.3.32',
        bullets: [
          'Стабільніший віджет без мерехтіння, надійніші сповіщення для кількох акаунтів і зрозуміліші повідомлення про помилки.',
        ],
      },
      {
        version: '1.3.31',
        bullets: [
          'Захист акаунта від блокування та перекриття запитів, відкладення прогнозного попередження на 30 хв і єдиний десятковий формат.',
        ],
      },
      {
        version: '1.3.30',
        bullets: [
          'Точніший графік і прогноз після оновлення, правильні імена із сервера LibreLinkUp і плавне введення власної назви.',
        ],
      },
      {
        version: '1.3.29',
        bullets: [
          'Покращені форми входу, додавання кількох акаунтів і Dexcom у майстрі, а також охайніша картка Дані.',
        ],
      },
      {
        version: '1.3.28',
        bullets: [
          'Стабільна ширина кнопок під час зміни тексту та швидше відновлення даних після запуску.',
        ],
      },
      {
        version: '1.3.27',
        bullets: [
          'Точніша поведінка вікон і віджетів, групування осіб під акаунтами та покращений розрив лінії графіка при паузі понад 20 хв.',
        ],
      },
      {
        version: '1.3.26',
        bullets: [
          'Зручніша вертикальна шкала Y на графіку з кроком 2.0 mmol/l (40 mg/dl) та щільнішими межами.',
        ],
      },
      {
        version: '1.3.25',
        bullets: [
          'Повна підтримка Dexcom (G6, G7, ONE+) через Dexcom Share із власними 7-ступеневими стрілками тренду.',
        ],
      },
      {
        version: '1.3.24',
        bullets: [
          'Повторний вхід без перезапуску, безпечне копіювання даних входу та зрозуміліші тексти сповіщень.',
        ],
      },
      {
        version: '1.3.23',
        bullets: [
          'Повна підтримка кількох осіб під наглядом та кількох облікових записів з окремими віджетами на панелі завдань.',
        ],
      },
      {
        version: '1.3.22',
        bullets: [
          'Природніший 60-хвилинний прогноз глікемії та точніший розрахунок часу в діапазоні (TIR).',
        ],
      },
      {
        version: '1.3.21',
        bullets: [
          'Зрозуміліше компонування Налаштувань і режим підсвічування віджета при сповіщенні.',
        ],
      },
      {
        version: '1.3.20',
        bullets: [
          'Чіткіші підписи часу прогнозу (+30 хв і +1 год), плавний прогрес оновлення та окремі діалоги виходу й очищення даних.',
        ],
      },
      {
        version: '1.3.19',
        bullets: [
          'Покращений банер оновлень із кнопками Встановити, Пізніше та Пропустити версію.',
        ],
      },
      {
        version: '1.3.18',
        bullets: [
          'Згладжений прогноз глікемії з розділеною віссю X і гнучкими прогнозними сповіщеннями.',
        ],
      },
      {
        version: '1.3.17',
        bullets: [
          'Плавне прокручування на тачпаді та пріоритет стандартних сповіщень над прогнозом.',
        ],
      },
      {
        version: '1.3.16',
        bullets: [
          'Точні лінії порогів сповіщень на графіку та надійне розпізнавання моніторів.',
        ],
      },
      {
        version: '1.3.15',
        bullets: [
          'Плавний перехід після оновлення та надійне закриття вікна новин кліком поза ним.',
        ],
      },
      {
        version: '1.3.14',
        bullets: [
          'Єдина іконка на панелі завдань та швидке оновлення в один клік.',
        ],
      },
      {
        version: '1.3.13',
        bullets: [
          'Швидше отримання даних після сну комп’ютера та захист відкладених сповіщень.',
        ],
      },
      {
        version: '1.3.12',
        bullets: [
          'Стійкіше збереження конфігурації та точне округлення відсотків TIR (сума 100 %).',
        ],
      },
      {
        version: '1.3.11',
        bullets: [
          'Показ дельти (зміни глікемії) поруч зі значенням на панелі завдань.',
        ],
      },
      {
        version: '1.3.10',
        bullets: [
          'Прогнозні сповіщення та пунктирна крива прогнозу на графіку.',
        ],
      },
      {
        version: '1.3.9',
        bullets: [
          'Уніфіковане відображення сповіщень на віджеті й біля годинника та плавніша крива графіка.',
        ],
      },
      {
        version: '1.3.8',
        bullets: [
          'Єдиний розмір шрифту підказок у майстрі та фінальна порада.',
        ],
      },
      {
        version: '1.3.7',
        bullets: [
          'Виправлено відкладення до наступного перетину порога та додано довідку в розділі Сповіщення.',
        ],
      },
      {
        version: '1.3.6',
        bullets: [
          'Огляд змін показує лише новинки, новіші за вашу попередню версію.',
        ],
      },
      {
        version: '1.3.5',
        bullets: [
          'Додано опцію закриття головного вікна лише хрестиком.',
        ],
      },
      {
        version: '1.3.4',
        bullets: [
          'Плавне відкриття вікна й меню сповіщення над панеллю завдань без мерехтіння.',
        ],
      },
      {
        version: '1.3.3',
        bullets: [
          'Виправлено розрахунок розширених стрілок тренду (↑↑ / ↓↓) за методикою xDrip+.',
        ],
      },
      {
        version: '1.3.2',
        bullets: [
          'Вибір терміну роботи сенсора (15 або 14 днів) і точний відлік останнього дня.',
        ],
      },
      {
        version: '1.3.1',
        bullets: [
          'Зрозуміліший результат ручної перевірки оновлень на вкладці Про застосунок.',
        ],
      },
      {
        version: '1.3.0',
        bullets: [
          'Додано вибір стандартних або розширених стрілок тренду й інтервал оновлення 1–5 хв.',
        ],
      },
      {
        version: '1.2.9',
        bullets: [
          'Очищення повідомлення про ручну перевірку оновлень після закриття вікна.',
        ],
      },
      {
        version: '1.2.8',
        bullets: [
          'Надійна щоденна перевірка оновлень о 14:00 та тихе сповіщення на вкладці Дані.',
        ],
      },
      {
        version: '1.2.7',
        bullets: [
          'Вибір конкретного монітора для віджета із підтримкою різного масштабування (DPI).',
        ],
      },
      {
        version: '1.1.0',
        bullets: [
          'Вирівнювання віджета ліворуч або праворуч з окремими відступами (0–7680 px).',
        ],
      },
    ],
    whatsNewDismissBtn: 'Зрозуміло, показати графік',
    err920: 'Служба LibreLinkUp вимагає новішої версії клієнта (статус 920). Оновіть LibreBar11 до останньої версії.',
    errInvalidTimestamp: 'Час вимірювання із сервера відсутній або пошкоджений. Зберігається останнє дійсне значення.',
    liveNoDataLabel: 'Даних із сенсора поки немає',
    checkUpdatesBtn: 'Перевірити оновлення',
    btnDownloadNewVersion: 'Завантажити та встановити',
    updateBtnInstall: 'Встановити',
    updateBtnLater: 'Пізніше',
    updateBtnSkipVersion: 'Пропустити цю версію',
    updateSkippedLaterHint: 'Ви можете встановити оновлення будь-коли пізніше на вкладці Про застосунок.',
    updateStatusDownloading: (pct) => `Завантаження оновлення (${pct} %)`,
    updateStatusVerifying: 'Підготовка до запуску нової версії',
    updateStatusRestarting: 'Перезапуск застосунку',
    updateInstallError: 'Не вдалося завершити оновлення. Завантажте та встановіть нову версію вручну зі сторінки проєкту на GitHub.',
    updatePanelHeadline: (ver) => `Доступне оновлення до версії ${ver}.`,
    updatePanelChangesIntro: 'Ця версія містить такі зміни:',
    updatePanelFallbackNote: 'Містить нові покращення, оптимізації та виправлення помилок.',
    updateSimResultStable: '✓ Стабільний канал · репозиторій frydrychjiri/LibreBar11',
    updateSimResultBeta: '✓ Бета-канал (вкл. Pre-release) · репозиторій frydrychjiri/LibreBar11',
    updateUpToDate: (ver) => `✓ Ви використовуєте найновішу версію (${ver}).`,
    updateUpToDateMainOnly: (ver) => `✓ Ви використовуєте найновішу стабільну версію (${ver}).`,
    updateBetaAvailableHint: (betaVer) => `ℹ Доступна тестова версія ${betaVer}. Щоб спробувати її, увімкніть тестові (бета) версії в Налаштуваннях.`,
    updateAvailable: (ver) => `★ Доступна нова версія: ${ver}`,
    startupInfoTitle: 'Як LibreBar11 працює на панелі завдань',
    startupInfoBody:
      'Після налаштування LibreBar11 непомітно працюватиме безпосередньо на панелі завдань Windows 11 і в області сповіщень біля годинника.\n\n• Клік лівою кнопкою по віджету або значку відкриває огляд, графік і налаштування.\n• Клік правою кнопкою по значку відкриває швидке меню оновлення даних, налаштувань або виходу.\n• Під час перегляду відео чи ігор на весь екран віджет автоматично приховується.',
    startupInfoContinueBtn: 'Продовжити',
    disclaimerModalTitle: 'Важливе повідомлення перед першим використанням',
    disclaimerModalBody: 'LibreBar11 не є медичним виробом, а показані значення можуть надходити із затримкою або бути недоступними. Ніколи не використовуйте їх для розрахунку дози інсуліну — перед кожним лікувальним рішенням перевірте глікемію офіційним застосунком, сканером або глюкометром. Ваші облікові дані використовуються лише для прямого зв’язку зі службами LibreLinkUp і Dexcom Share і нікуди більше не надсилаються.',
    disclaimerModalButton: 'Розумію та погоджуюся',
    disclaimerModalCountdownButton: (sec) => `Розумію та погоджуюся (${sec} с)`,
    legalTitle: 'Правове повідомлення, конфіденційність і відмова від відповідальності',
    legalMedicalLead: 'Медичне застереження: ',
    legalMedicalBody: 'LibreBar11 є незалежним інформаційним інструментом для зручного перегляду даних і не є сертифікованим медичним виробом. Застосунок не замінює офіційні програми FreeStyle LibreLink або Dexcom, приймач чи професійну медичну допомогу. Показані значення отримуються зі служб LibreLinkUp і Dexcom Share та можуть бути затриманими, неповними або недоступними через збій мережі чи сторонніх сервісів. Ніколи не використовуйте дані з цього застосунку як єдину підставу для лікування або дозування інсуліну — перед будь-яким рішенням перевірте рівень глікемії офіційною програмою (FreeStyle LibreLink або Dexcom), сканером чи вимірюванням із крові. Автор не несе жодної відповідальності за шкоду здоров’ю чи інші збитки, пов’язані з використанням цього програмного забезпечення.',
    legalPrivacyLead: 'Конфіденційність і захист даних: ',
    legalPrivacyBody: 'Застосунок працює виключно локально на вашому комп’ютері. Ваші облікові дані та медичні показники не надсилаються на жодні сервери автора або третіх сторін (крім прямої авторизації та зв’язку з LibreLinkUp і Dexcom Share).',
    legalTrademarksLead: 'Торговельні марки: ',
    legalTrademarksBody: 'LibreBar11 є незалежним проєктом і жодним чином не пов’язаний, не спонсорується, не схвалений і не підтримується компаніями Abbott Laboratories, Dexcom, Inc. або Microsoft Corporation. FreeStyle, Libre, LibreLink і LibreLinkUp є торговельними марками Abbott; Dexcom і Dexcom Share є торговельними марками Dexcom, Inc.; Windows є торговельною маркою Microsoft Corporation.',
    legalAiLead: 'Прозорість використання ШІ (AI Act): ',
    legalAiBody: 'Відповідно до вимог прозорості повідомляємо, що переклади мовами, окрім чеської, а також окремі частини коду створено за допомогою генеративного штучного інтелекту. Результати перевірені й протестовані автором; перепрошуємо за можливі незначні мовні неточності.',
    wizTitle: 'Майстер першого запуску',
    wizStep1Title: 'Ласкаво просимо до LibreBar11',
    wizStep1Sub: 'Оберіть мову, тему, одиниці виміру та автозапуск із Windows.',
    wizAiLangDisclaimer: 'Примітка: переклади мовами, окрім чеської, створено за допомогою штучного інтелекту. Перепрошуємо за можливі дрібні неточності.',
    wizContinueLogin: 'Перейти до входу',
    wizStep2Title: 'Підключення до LibreLinkUp',
    wizStep2Sub: 'Введіть дані облікового запису спостерігача (Follower).',
    wizRegionNote: 'Сервер визначається автоматично за вашим обліковим записом. Змінюйте цю опцію лише тоді, коли точно знаєте регіон реєстрації.',
    wizConnectBtn: 'Підключити та показати значення',
    wizBack: 'Назад',
    wizStep3Title: 'Готово! Значення вже відображається на панелі',
    wizStep3Sub: 'Застосунок уже працює на панелі завдань Windows 11. Бажаєте за 4 короткі кроки переглянути властивості віджета, сповіщення, прогноз і графік чи одразу почати користуватися?',
    wizStartTourBtn: 'Пройти налаштування (4 кроки)',
    wizFinishNowBtn: 'Завершити одразу',
    wizStep4Title: 'Крок 1/4 · Властивості віджета',
    wizStep4Sub: 'Зміни одразу видно на панелі — спробуйте Компактний і Стандартний розмір.',
    wizStaleGrayNote: 'Оптимальне налаштування: якщо нових даних довго немає, віджет стає сірим, а сповіщення призупиняються. Для LibreLinkUp (дані щохвилини) радимо 10 хв, для Dexcom Share (кожні 5 хв) — щонайменше 11 хв. Мінімум завжди: Інтервал оновлення + 1 хв.',
    wizStep5Title: 'Крок 2/4 · Цільовий діапазон і сповіщення',
    wizStep5Sub: 'Цільовий діапазон використовується для TIR та підсвічування графіка; сповіщення вмикають блимання або підсвічування віджета.',
    wizStep6Title: 'Крок 3/4 · Прогнозні сповіщення',
    wizStep6Headline: 'Прогнозні сповіщення',
    wizStep6Sub: 'LibreBar11 може за поточним трендом передбачити наближення до межі ще до її перетину. Оберіть, чи показувати прогноз на графіку й отримувати завчасні попередження.',
    wizStep7Title: 'Крок 4/4 · Графік і оновлення',
    wizStep7Sub: 'Налаштуйте тривалість графіка, інтервал оновлення та показ імені у верхній панелі.',
    wizPollIntervalNote: 'LibreLinkUp надсилає дані щохвилини (рекомендовано 1 хв). Dexcom Share надсилає дані кожні 5 хвилин (рекомендовано 5 хв — частіші запити не дадуть нових значень).',
    dataFooterFillCreds: 'Підключіть обліковий запис на вкладці Налаштування.',
    errMissingCredsLlu: 'Введіть електронну пошту та пароль LibreLinkUp.',
    errMissingCredsDexcom: 'Введіть ім’я користувача та пароль Dexcom Share.',
    wizUpdateDetailsBtn: 'Оновити дані',
    wizStep8Title: 'Базове налаштування завершено',
    wizStep8Sub: 'Застосунок LibreBar11 готовий до щоденного використання.',
    wizStep8FinishBtn: 'Завершити майстер і показати графік',
    wizFinalSettingsNote: 'Базове налаштування завершено. Майстер допоміг задати головні параметри, але застосунок пропонує значно більше. Пізніше перегляньте Налаштування, де доступні додаткові параметри та докладні підказки.',
    wizNext: 'Далі',
    wizFinishBtn: 'Завершити майстер',
    wizMoreLanguages: 'Інші мови',
    langAutoFmt: (d) => `Автоматично (${d})`,
    trend1: 'Швидко знижується',
    trend2: 'Помірно знижується',
    trend3: 'Стабільно',
    trend4: 'Помірно зростає',
    trend5: 'Швидко зростає',
    secGlycemicCourse: 'Перебіг глікемії',
    trendArrowModeLabel: 'Відображення стрілок тренду',
    trendModeOfficial: 'Стандартні',
    trendModeExtended: 'Розширені',
    trendExtUpFast: 'Швидко зростає',
    trendExtUp: 'Зростає',
    trendExtDown: 'Знижується',
    trendExtDownFast: 'Швидко знижується',
    helpTopicTooltip: 'Довідка до налаштувань',
    btnBackToSettings: '← Назад до налаштувань',
    helpTrendTitle: 'Відображення стрілок тренду',
    helpTrendOfficialLead: 'Стандартні (5-ступенева шкала FreeStyle Libre)',
    helpTrendOfficialBody: 'Показує ту саму стрілку тренду та опис, що надсилає сенсор через LibreLinkUp (↑, ↗, →, ↘, ↓). Одна стрілка ↑ або ↓ відповідає зміні понад ±1.7 mmol/l за 15 хвилин.',
    helpTrendExtendedLead: 'Розширені (7-ступенева шкала зі стрілками ↑↑ і ↓↓)',
    helpTrendExtendedBody: 'За дуже швидкої зміни глікемії (понад +2.5 mmol/l або нижче −2.5 mmol/l за 15 хвилин) застосунок розділяє найшвидший тренд на звичайне зростання/зниження (↑ / ↓) та стрімку зміну (↑↑ / ↓↓). Подвійні стрілки з’являються лише за свіжих даних і підтвердженого нахилу за останні 5–20 хвилин.',
    helpTrendTableTitle: 'Огляд 7-ступеневої шкали в розширеному режимі:',
    helpTrendColArrow: 'Стрілка',
    helpTrendColMeaning: 'Значення',
    helpTrendCol15Min: 'Зміна за 15 хв',
    helpTrendColPerMin: 'Швидкість / хв',
    helpTrendRangeFmt: (from, to) => `від ${from} до ${to}`,
    helpTrendNote: '',
    helpPollTitle: 'Інтервал оновлення даних (1–5 хв)',
    helpPollRecLead: 'Рекомендований інтервал: 1 хвилина',
    helpPollRecBody: 'Сенсори FreeStyle Libre 2+ оновлюють показник щохвилини (інтервал 1 хв дає найсвіжіші дані). Акаунти Dexcom Share опитуються автоматично приблизно кожні 5 хвилин.',
    helpPollWhenLead: 'Коли обрати 2–5 хвилин',
    helpPollWhenBody: 'Довший інтервал економить трафік через мобільну точку доступу, зменшує навантаження на мережу при роботі кількох програм і трохи знижує споживання енергії від батареї.',
    helpPollMaxLead: 'Чому максимум — 5 хвилин',
    helpPollMaxBody: 'Затримка понад 5 хвилин може суттєво відкласти сповіщення про різку зміну глікемії та знизити точність розширених стрілок ↑↑ / ↓↓.',
    helpStaleTitle: 'Робити дані сірими через (хв)',
    helpStaleRuleLead: 'Чому мінімум завжди на 1 хвилину більший за інтервал оновлення',
    helpStaleRuleBody: 'Якщо інтервал оновлення даних у розділі нижче встановлено, наприклад, на 5 хвилин, наступне значення очікується через 5 хвилин. Якби посіріння настало раніше, показник без потреби ставав би сірим до наступного звичайного оновлення глікемії. Тому мінімальний час посіріння завжди становить Інтервал оновлення + 1 хвилина (напр. для 1 хв — мінімум 2 хв, для 5 хв — мінімум 6 хв тощо).',
    helpStaleEffectLead: 'Що відбувається після перевищення ліміту',
    helpStaleEffectBody: 'Щойно останнє вимірювання стає старшим за задану межу, значення на панелі, біля годинника та в головному вікні стає сірим, а сповіщення та блимання призупиняються до отримання свіжих даних.',
    helpAlarmsTitle: 'Сповіщення та способи відкладення',
    helpAlarmsTargetLead: 'Цільовий діапазон і пороги сповіщень',
    helpAlarmsTargetB1: 'Цільовий діапазон задає кольорову смугу на графіку, зелений статус і статистику TIR (час у діапазоні), але сам по собі сповіщення не вмикає.',
    helpAlarmsTargetB2: 'Пороги сповіщень повністю незалежні — їх можна встановити перед межами цільового діапазону для завчасного попередження або із запасом за ними.',
    helpAlarmsSnoozeLead: 'Як працює відкладення сповіщення',
    helpAlarmsSnoozeB1: 'Тимчасове відкладення (напр. 15 хв): вимикає сповіщення на обраний час. Якщо після його завершення глікемія все ще за межею, сповіщення спрацює знову.',
    helpAlarmsSnoozeB2Mmol: 'Відкласти — приглушує активне сповіщення, доки глікемія не повернеться між пороги сповіщень і знову не перетне поріг.',
    helpAlarmsSnoozeB2Mgdl: 'Відкласти — приглушує активне сповіщення, доки глікемія не повернеться між пороги сповіщень і знову не перетне поріг.',
    helpAlarmsSnoozeB3: 'Скидання після втрати зв’язку: якщо дані стають сірими через відсутність сигналу (або сенсор завершився), відкладення автоматично скасовується для вашої безпеки.',
    helpAlarmsChecksLead: 'Значення опцій сповіщень',
    helpAlarmsChecksB1: 'Використовувати сповіщення та режим відображення — вмикає або вимикає стандартні сповіщення. Можна обрати Блимати при перетині порога або Підсвічувати віджет постійним кольором.',
    helpAlarmsChecksB2: 'Показ поверх повноекранних застосунків — дозволяє тимчасово показати віджет зі сповіщенням навіть поверх відео або гри.',
    helpAlarmsChecksB3: 'Залишати рамку під час тимчасового відкладення — зберігає кольорову рамку навколо віджета, доки сповіщення тимчасово приглушене.',
    helpAlarmsChecksB4: 'Використовувати прогнозні сповіщення — аналізують тренд за останні 12–15 хвилин і будують 60-хвилинний прогноз справа від лінії «Зараз». У разі ризику перетину межі віджет стає синім, а на вкладці Дані з’являється попередження.',
    helpAlarmsChecksB5: 'Джерело порога та час завчасного попередження — оберіть, чи прогноз порівнюється з порогами сповіщень, чи з цільовим діапазоном, і вкажіть інтервал (10, 15, 20 або 30 хв).',
    helpPredictiveTitle: 'Прогнозні сповіщення',
    helpPredictiveMainLead: 'Використовувати прогнозні сповіщення',
    helpPredictiveMainBody: 'Базується на зваженому тренді останніх 12–15 хвилин і відображає прогноз на 60 хвилин із плавним згасанням. Якщо крива прямує до перетину обраної межі у заданому інтервалі, віджет стає синім (клік відкриває графік), а попередження можна відкласти на 30 хвилин. Стандартні сповіщення завжди мають пріоритет.',
    helpPredictiveSourceLead: 'Спрацьовування прогнозного сповіщення за',
    helpPredictiveLeadLead: 'Попереджати заздалегідь (10–30 хв)',
    helpPredictiveLeadBody: 'Задає кількість хвилин до очікуваного перетину межі, коли має з’явитися синє прогнозне попередження.',
    helpPredictiveEnableTitle: 'Використовувати прогнозні сповіщення',
    helpPredictiveEnableBody: 'Вмикає криву прогнозу на графіку та завчасні попередження про наближення високої або низької глікемії за поточним трендом. Після вимкнення крива прогнозу приховується.',
    helpPredictiveSourceTitle: 'Спрацьовування прогнозного сповіщення за',
    helpPredictiveSourceBody: 'Визначає, відносно яких меж оцінюється прогноз: ваших порогів сповіщень чи меж цільового діапазону.',
    helpWidgetTitle: 'Властивості віджета',
    helpWidgetDisplayLead: 'Розташування та вигляд на панелі завдань',
    helpWidgetB1: 'Відображення віджета і монітор — визначає, де показується глікемія (на панелі, біля годинника або всюди) та на якому моніторі.',
    helpWidgetB2: 'Вирівнювання і відступ — закріплює віджет біля лівого краю панелі або праворуч одразу ліворуч від області сповіщень із можливістю змістити його на кілька пікселів на власний смак.',
    helpWidgetB3: 'Розмір і рамка — задає стандартну або компактну висоту віджета на панелі завдань та товщину його рамки.',
    helpWidgetContentLead: 'Вміст віджета',
    helpWidgetB4: 'Показувати одиницю виміру — додає позначення mmol/l або mg/dl поруч із показником.',
    helpWidgetB5: 'Показувати дельту (зміну глікемії) — додає числову різницю з попереднім вимірюванням (напр. +0.2 або −0.3).',
    helpWidgetB6: 'Показувати давність показника і формат — виводить час від останнього вимірювання у хвилинах або секундах.',
    helpWidgetB7: 'Робити текст сірим для застарілих даних — у разі відсутності нових даних після заданого ліміту віджет стає сірим, а візуальні сповіщення й блимання призупиняються до надходження свіжого показника із сенсора.',
    errNetworkConnection: 'Встановлення з’єднання із сервером LibreLinkUp',
    wizActiveTooltip: 'Щоб користуватися застосунком, завершіть майстер першого запуску',
  },
};

export function getAppStrings(lang: AppLanguage): AppStrings {
  return STRINGS[resolveWebLanguage(lang)];
}

function selectPluralCountKey(resolved: ResolvedLanguage, count: number): '1' | '2_4' | '5Plus' {
  if (resolved === 'cs' || resolved === 'sk') {
    if (count === 1) return '1';
    if (count >= 2 && count <= 4) return '2_4';
    return '5Plus';
  }
  if (resolved === 'pl' || resolved === 'uk') {
    if (count === 1) return '1';
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return '2_4';
    return '5Plus';
  }
  return count === 1 ? '1' : '5Plus';
}

export function formatSensorStatus(
  lang: AppLanguage,
  activationTimeMs: number | undefined,
  fallbackDay: number,
  durationDays: number,
  serial?: string,
  nowMs: number = Date.now(),
): string {
  const resolved = resolveWebLanguage(lang);
  const t = STRINGS[resolved];
  const totalDays = durationDays === 14 ? 14 : 15;
  const sn = (serial ?? '').trim();

  if (typeof activationTimeMs === 'number' && Number.isFinite(activationTimeMs) && activationTimeMs > 0) {
    const expiryMs = activationTimeMs + totalDays * 86400000;
    const remMs = expiryMs - nowMs;
    if (remMs <= 0) {
      return t.dataFooterSensorExpired;
    }
    const remHours = remMs / 3600000;
    if (remHours <= 1) {
      const mins = Math.min(60, Math.max(1, Math.ceil(remMs / 60000)));
      const pk = selectPluralCountKey(resolved, mins);
      const minStr = pk === '1' ? t.sensorRemMin1(mins) : pk === '2_4' ? t.sensorRemMin2_4(mins) : t.sensorRemMin5Plus(mins);
      return sn ? t.dataFooterSensorRemSn(minStr, sn) : t.dataFooterSensorRem(minStr);
    }
    if (remHours <= 24) {
      const hrs = Math.min(24, Math.max(2, Math.ceil(remHours)));
      const pk = selectPluralCountKey(resolved, hrs);
      const hrStr = pk === '1' ? t.sensorRemHr1(hrs) : pk === '2_4' ? t.sensorRemHr2_4(hrs) : t.sensorRemHr5Plus(hrs);
      return sn ? t.dataFooterSensorRemSn(hrStr, sn) : t.dataFooterSensorRem(hrStr);
    }
    const elapsedDays = Math.floor((nowMs - activationTimeMs) / 86400000) + 1;
    const day = Math.min(totalDays, Math.max(1, elapsedDays));
    return sn ? t.dataFooterSensorDaySn(day, totalDays, sn) : t.dataFooterSensorDay(day, totalDays);
  }

  const clampedDay = Math.min(totalDays, Math.max(1, Math.round(fallbackDay || 1)));
  return sn ? t.dataFooterSensorDaySn(clampedDay, totalDays, sn) : t.dataFooterSensorDay(clampedDay, totalDays);
}

function parseBaseSemVerTuple(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^v/i, '').split('-')[0].split('+')[0];
  const parts = cleaned.split('.');
  if (parts.length < 2 || parts.length > 4) return null;
  const maj = Number(parts[0]);
  const min = Number(parts[1]);
  const pat = parts.length >= 3 ? Number(parts[2]) : 0;
  if (!Number.isInteger(maj) || !Number.isInteger(min) || !Number.isInteger(pat)) return null;
  if (maj < 0 || min < 0 || pat < 0) return null;
  return [maj, min, pat];
}

export function compareBaseSemVer(a: string, b: string): number {
  const pa = parseBaseSemVerTuple(a);
  const pb = parseBaseSemVerTuple(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  if (pa[0] !== pb[0]) return pa[0] - pb[0];
  if (pa[1] !== pb[1]) return pa[1] - pb[1];
  return pa[2] - pb[2];
}

export function getWhatsNewEntriesSince(
  entries: WhatsNewVersionEntry[],
  lastSeenVersion: string,
  currentVersion: string,
): WhatsNewVersionEntry[] {
  if (!parseBaseSemVerTuple(lastSeenVersion) || !parseBaseSemVerTuple(currentVersion)) {
    return [];
  }
  return entries.filter(
    (entry) =>
      compareBaseSemVer(entry.version, lastSeenVersion) > 0 &&
      compareBaseSemVer(entry.version, currentVersion) <= 0,
  );
}

