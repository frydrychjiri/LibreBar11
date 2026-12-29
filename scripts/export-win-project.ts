import fs from 'node:fs';
import path from 'node:path';
import { generateWindowsProjectFiles } from '../src/utils/windowsProjectGenerator';
import { verifyGeneratedWindowsProject } from './verify-win-project';
import { loadWindowsSources } from './lib/windowsSources';
import type { WindowsAppConfig } from '../src/types/glucose';

const outDir = path.resolve(process.argv[2] ?? 'win-build');

const defaultConfig: WindowsAppConfig = {
  unit: 'mmol',
  placementMode: 'both',
  widgetTaskbarSide: 'left',
  taskbarMonitorTarget: '',
  trayStyle: 'solid_card',
  widgetSize: 'standard',
  widgetBorderWidth: 'thin',
  targetLowMgDl: 70,
  targetHighMgDl: 180,
  lowThresholdMgDl: 70,
  highThresholdMgDl: 180,
  pollIntervalSec: 60,
  snoozeMinutes: 15,
  enableStaleGrayout: true,
  staleMinutes: 10,
  chartHours: 12,
  ageDisplayMode: 'minutes',
  sensorDurationDays: 15,
  region: 'auto',
  taskbarTheme: 'auto',
  language: 'auto',
  fontSize: 'minimalist',
  leftOffsetPx: 64,
  rightOffsetPx: 8,
  showUnitInTaskbar: true,
  showDeltaInTaskbar: false,
  showAgeInTaskbar: true,
  showPatientNameInHeader: true,
  blinkOnAlarm: true,
  alarmVisualMode: 'blink',
  enablePredictiveAlarms: true,
  predictiveThresholdSource: 'alarm_thresholds',
  predictiveLeadMinutes: 20,
  showOverFullscreenOnAlarm: false,
  keepBorderOnTimedSnooze: false,
  startWithWindows: true,
  includeBetaUpdates: false,
  showWhatsNewAfterUpdate: true,
  closeWindowOnlyWithX: false,
  enableSeasonalThemes: true,
  trendArrowMode: 'official',
  expandConnectionSection: false,
  expandWidgetSection: true,
  expandTargetChartSection: true,
  expandAlarmsSection: true,
  expandPredictiveAlarmsSection: true,
  expandGeneralSection: true,
  expandAboutCommunitySection: true,
  expandAboutHelpSection: true,
  expandAboutContactSection: true,
  expandAboutLinksSection: true,
};

const files = generateWindowsProjectFiles(defaultConfig, loadWindowsSources());
const { errors } = verifyGeneratedWindowsProject(files);
if (errors.length > 0) {
  console.error(`Windows project verification failed (${errors.length} error(s)):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const file of files) {
  const dest = path.join(outDir, file.path);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (file.binaryContent) {
    fs.writeFileSync(dest, file.binaryContent);
  } else {
    fs.writeFileSync(dest, file.content, 'utf8');
  }
}

console.log(`Exported ${files.length} files to ${outDir}`);
