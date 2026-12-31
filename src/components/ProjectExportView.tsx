import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, FileCode2, Terminal } from 'lucide-react';
import type { AlarmVisualMode, AppLanguage, PlacementMode, PredictiveThresholdSource, TrendArrowMode, WidgetBorderWidthMode, WidgetSizeMode, WidgetTaskbarSide, WindowsAppConfig } from '../types/glucose';
import {
  downloadWindowsProjectZip,
  generateWindowsProjectFiles,
} from '../utils/windowsProjectGenerator';
import { windowsSoundAssetUrls, windowsSources } from '../utils/windowsSourcesWeb';
import {
  clampPollMinutes,
  clampPredictiveLeadMinutes,
  clampStaleMinutes,
  clampThresholdHighMgDl,
  clampThresholdLowMgDl,
  mgdlToMmol,
  mmolToMgdl,
  unitLabel,
} from '../utils/glucoseHelpers';
import { getNativeLanguageName, LANGUAGE_OPTIONS, resolveWebLanguage } from '../utils/appTranslations';
import { CountryFlagIcon } from './CountryFlagIcon';
import { NumericStepperInput } from './NumericStepperInput';

interface ProjectExportViewProps {
  config: WindowsAppConfig;
  onConfigChange: (patch: Partial<WindowsAppConfig>) => void;
}

export const ProjectExportView: React.FC<ProjectExportViewProps> = ({
  config,
  onConfigChange,
}) => {
  const files = useMemo(() => generateWindowsProjectFiles(config, windowsSources), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const selectedFile = files.find((f) => f.path === selectedPath) ?? files[0];
  const unitStr = unitLabel(config.unit);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadWindowsProjectZip(config, windowsSources, windowsSoundAssetUrls);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest runtime note + Main CTA */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-xl font-semibold text-slate-900">
              Kompletní Windows 11 projekt (.NET 10 WPF) připravený ke kompilaci LibreBar11.exe
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Tento webový nástroj běží v linuxovém cloudu bez kompilátoru Windows, proto vám níže připraví kompletní
              zdrojový projekt včetně skriptu <span className="font-mono text-slate-900">build-exe.bat</span> a ikony{' '}
              <span className="font-mono text-slate-900">app.ico</span>. Na Windows 11 pak jedním kliknutím vytvoříte
              samostatný soubor <span className="font-mono text-slate-900">LibreBar11.exe</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="px-5 py-3 text-sm font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] disabled:opacity-60 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Balím ZIP archiv...' : 'Stáhnout Windows projekt (.zip)'}</span>
          </button>
        </div>

        {/* 3-Step Windows Build Guide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-mono text-cyan-700 font-semibold">KROK 1 · WINDOWS TERMINÁL</div>
            <div className="text-sm font-medium text-slate-900 mt-1">Nainstalujte .NET 10 SDK</div>
            <code className="block mt-2 text-xs font-mono bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 select-all">
              winget install Microsoft.DotNet.SDK.10
            </code>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-700 font-semibold">KROK 2 · IKONA A BUILD</div>
                <div className="text-sm font-medium text-slate-900 mt-1">Spusťte build-exe.bat</div>
              </div>
              <img
                src="/assets/aistudio/LibreBar11_f499fedd.png"
                alt="Ikona app.ico"
                className="w-9 h-9 rounded-lg border border-slate-200 shrink-0"
              />
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Vícerozlišená ikona <span className="font-mono">app.ico</span> (16×16 až 256×256) je již zapojena.
              Rozbalte ZIP a spusťte <span className="font-mono">build-exe.bat</span> pro vznik{' '}
              <span className="font-mono">LibreBar11.exe</span>.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
            <div className="text-xs font-mono text-cyan-700 font-semibold">KROK 3 · LIBRELINKUP ÚČET</div>
            <div className="text-sm font-medium text-slate-900 mt-1">Připojte sledování</div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Po spuštění <span className="font-mono">.exe</span> zadejte přihlašovací údaje účtu{' '}
              <em>LibreLinkUp (účet sledujícího)</em>. Lze připojit více sledovaných osob i více účtů současně (hesla se ukládají šifrovaně přes Windows DPAPI).
            </p>
          </div>
        </div>
      </div>

      {/* Configurator */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4">
          Výchozí parametry zapečené do staženého projektu
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Jednotky glukózy</label>
            <select
              value={config.unit}
              onChange={(e) => onConfigChange({ unit: e.target.value as WindowsAppConfig['unit'] })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="mmol">mmol/l (Česká republika / EU)</option>
              <option value="mgdl">mg/dl</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Region LibreView</label>
            <select
              value={config.region}
              onChange={(e) => onConfigChange({ region: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="auto">Auto (api.libreview.io — doporučeno)</option>
              <option value="eu">EU (api-eu.libreview.io)</option>
              <option value="eu2">EU2 (api-eu2.libreview.io)</option>
              <option value="de">DE (api-de.libreview.io)</option>
              <option value="us">US (api-us.libreview.io)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cílové rozmezí od ({unitStr})
            </label>
            <NumericStepperInput
              heightClass="h-10"
              ariaLabel={`Cílové rozmezí od (${unitStr})`}
              commitOnType={false}
              value={config.unit === 'mmol' ? mgdlToMmol(config.targetLowMgDl) : config.targetLowMgDl}
              step={config.unit === 'mmol' ? 0.1 : 5}
              min={config.unit === 'mmol' ? 1.0 : 18}
              max={config.unit === 'mmol' ? 14.5 : 261}
              decimals={config.unit === 'mmol' ? 1 : 0}
              onCommit={(v) => {
                const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                onConfigChange({ targetLowMgDl: mgdl });
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cílové rozmezí do ({unitStr})
            </label>
            <NumericStepperInput
              heightClass="h-10"
              ariaLabel={`Cílové rozmezí do (${unitStr})`}
              commitOnType={false}
              value={config.unit === 'mmol' ? mgdlToMmol(config.targetHighMgDl) : config.targetHighMgDl}
              step={config.unit === 'mmol' ? 0.1 : 5}
              min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.targetLowMgDl) + 0.5) * 10) / 10) : Math.max(27, config.targetLowMgDl + 9)}
              max={config.unit === 'mmol' ? 15.0 : 270}
              decimals={config.unit === 'mmol' ? 1 : 0}
              onCommit={(v) => {
                const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.targetLowMgDl);
                onConfigChange({ targetHighMgDl: mgdl });
              }}
            />
          </div>

          <div className={!config.blinkOnAlarm && !(config.enablePredictiveAlarms && config.predictiveThresholdSource !== 'target_range') ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Alarm nízké glykémie ({config.unit === 'mmol' ? `${mgdlToMmol(config.lowThresholdMgDl).toFixed(1)} mmol/l` : `${config.lowThresholdMgDl} mg/dl`})
            </label>
            <NumericStepperInput
              heightClass="h-10"
              disabled={!config.blinkOnAlarm && !(config.enablePredictiveAlarms && config.predictiveThresholdSource !== 'target_range')}
              commitOnType={false}
              ariaLabel={`Alarm nízké glykémie (${unitStr})`}
              value={config.unit === 'mmol' ? mgdlToMmol(config.lowThresholdMgDl) : config.lowThresholdMgDl}
              step={config.unit === 'mmol' ? 0.1 : 5}
              min={config.unit === 'mmol' ? 1.0 : 18}
              max={config.unit === 'mmol' ? 14.5 : 261}
              decimals={config.unit === 'mmol' ? 1 : 0}
              onCommit={(v) => {
                const mgdl = clampThresholdLowMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v);
                onConfigChange({ lowThresholdMgDl: mgdl });
              }}
            />
          </div>

          <div className={!config.blinkOnAlarm && !(config.enablePredictiveAlarms && config.predictiveThresholdSource !== 'target_range') ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Alarm vysoké glykémie ({config.unit === 'mmol' ? `${mgdlToMmol(config.highThresholdMgDl).toFixed(1)} mmol/l` : `${config.highThresholdMgDl} mg/dl`})
            </label>
            <NumericStepperInput
              heightClass="h-10"
              disabled={!config.blinkOnAlarm && !(config.enablePredictiveAlarms && config.predictiveThresholdSource !== 'target_range')}
              commitOnType={false}
              ariaLabel={`Alarm vysoké glykémie (${unitStr})`}
              value={config.unit === 'mmol' ? mgdlToMmol(config.highThresholdMgDl) : config.highThresholdMgDl}
              step={config.unit === 'mmol' ? 0.1 : 5}
              min={config.unit === 'mmol' ? Math.max(1.5, Math.round((mgdlToMmol(config.lowThresholdMgDl) + 0.5) * 10) / 10) : Math.max(27, config.lowThresholdMgDl + 9)}
              max={config.unit === 'mmol' ? 15.0 : 270}
              decimals={config.unit === 'mmol' ? 1 : 0}
              onCommit={(v) => {
                const mgdl = clampThresholdHighMgDl(config.unit === 'mmol' ? mmolToMgdl(v) : v, config.lowThresholdMgDl);
                onConfigChange({ highThresholdMgDl: mgdl });
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Interval obnovy (1–5 min)</label>
            <NumericStepperInput
              heightClass="h-10"
              ariaLabel="Interval obnovy (min)"
              value={clampPollMinutes(config.pollIntervalSec / 60)}
              step={1}
              min={1}
              max={5}
              onCommit={(m) => {
                const nextMin = clampPollMinutes(m);
                onConfigChange({
                  pollIntervalSec: nextMin * 60,
                  staleMinutes: clampStaleMinutes(config.staleMinutes, nextMin),
                });
              }}
            />
          </div>

          <div className={!config.blinkOnAlarm ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Odložení alarmu (min)</label>
            <NumericStepperInput
              heightClass="h-10"
              disabled={!config.blinkOnAlarm}
              ariaLabel="Odložení alarmu (min)"
              value={config.snoozeMinutes}
              step={1}
              min={1}
              max={240}
              onCommit={(v) => onConfigChange({ snoozeMinutes: v })}
            />
          </div>

          <div className={!config.blinkOnAlarm ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Vizuální styl alarmu</label>
            <select
              value={config.alarmVisualMode}
              disabled={!config.blinkOnAlarm}
              onChange={(e) => onConfigChange({ alarmVisualMode: e.target.value as AlarmVisualMode })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value="blink">Blikat při překročení prahu alarmu</option>
              <option value="solid">Rozsvítit widget při překročení prahu alarmu</option>
            </select>
          </div>

          <div className={!config.enablePredictiveAlarms ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Spouštět prediktivní alarm podle</label>
            <select
              value={config.predictiveThresholdSource}
              disabled={!config.enablePredictiveAlarms}
              onChange={(e) => onConfigChange({ predictiveThresholdSource: e.target.value as PredictiveThresholdSource })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value="alarm_thresholds">Prahů alarmů</option>
              <option value="target_range">Cílového rozmezí</option>
            </select>
          </div>

          <div className={!config.enablePredictiveAlarms ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1 truncate" title="Upozornit s předstihem">
              Upozornit s předstihem
            </label>
            <select
              value={clampPredictiveLeadMinutes(config.predictiveLeadMinutes)}
              disabled={!config.enablePredictiveAlarms}
              onChange={(e) => onConfigChange({ predictiveLeadMinutes: clampPredictiveLeadMinutes(Number(e.target.value)) })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value={10}>10 min</option>
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Zešednutí starých hodnot (min)</label>
            <NumericStepperInput
              heightClass="h-10"
              ariaLabel="Zešednutí starých hodnot (min)"
              value={config.staleMinutes}
              step={1}
              min={clampPollMinutes(config.pollIntervalSec / 60) + 1}
              max={180}
              onCommit={(v) =>
                onConfigChange({
                  staleMinutes: clampStaleMinutes(v, clampPollMinutes(config.pollIntervalSec / 60)),
                })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Délka grafu (1–24 h)</label>
            <NumericStepperInput
              heightClass="h-10"
              ariaLabel="Délka grafu (1–24 h)"
              value={config.chartHours}
              step={1}
              min={1}
              max={24}
              onCommit={(v) => onConfigChange({ chartHours: v })}
            />
          </div>

          <div className={!config.showAgeInTaskbar ? 'opacity-45 pointer-events-none' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Formát stáří hodnoty</label>
            <select
              value={config.ageDisplayMode}
              disabled={!config.showAgeInTaskbar}
              onChange={(e) => onConfigChange({ ageDisplayMode: e.target.value as WindowsAppConfig['ageDisplayMode'] })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value="minutes">Po minutách (např. 0 m)</option>
              <option value="seconds">Po vteřinách (např. 23 s)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Zobrazování trendových šipek</label>
            <select
              value={config.trendArrowMode}
              onChange={(e) => onConfigChange({ trendArrowMode: e.target.value as TrendArrowMode })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="official">Standardní</option>
              <option value="extended">Rozšířené</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Motiv aplikace</label>
            <select
              value={config.taskbarTheme}
              onChange={(e) => onConfigChange({ taskbarTheme: e.target.value as WindowsAppConfig['taskbarTheme'] })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="auto">Automaticky z registru Windows</option>
              <option value="dark">Vždy tmavý styl</option>
              <option value="light">Vždy světlý styl</option>
              <option value="oled">OLED (čistá černá)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Zobrazení widgetu</label>
            <select
              value={config.placementMode}
              onChange={(e) => onConfigChange({ placementMode: e.target.value as PlacementMode })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="both">Na liště + ikona u hodin</option>
              <option value="taskbar_left">Pouze na liště</option>
              <option value="tray_only">Pouze ikona u hodin</option>
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' ? 'opacity-50' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Obrazovka</label>
            <select
              value={config.taskbarMonitorTarget}
              disabled={config.placementMode === 'tray_only'}
              onChange={(e) => onConfigChange({ taskbarMonitorTarget: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value="display:1">Obrazovka 1</option>
              <option value="display:2">Obrazovka 2</option>
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' ? 'opacity-50' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Zarovnání widgetu na liště</label>
            <select
              value={config.widgetTaskbarSide}
              disabled={config.placementMode === 'tray_only'}
              onChange={(e) => onConfigChange({ widgetTaskbarSide: e.target.value as WidgetTaskbarSide })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 disabled:cursor-not-allowed"
            >
              <option value="left">Vlevo</option>
              <option value="right">Vpravo</option>
            </select>
          </div>

          <div className={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right' ? 'opacity-50' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Odsazení zleva (px)</label>
            <NumericStepperInput
              heightClass="h-10"
              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide === 'right'}
              ariaLabel="Odsazení zleva (px)"
              value={config.leftOffsetPx}
              step={4}
              min={0}
              max={7680}
              onCommit={(v) => onConfigChange({ leftOffsetPx: v })}
            />
          </div>

          <div className={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right' ? 'opacity-50' : ''}>
            <label className="block text-xs font-medium text-slate-600 mb-1">Odsazení zprava (px)</label>
            <NumericStepperInput
              heightClass="h-10"
              disabled={config.placementMode === 'tray_only' || config.widgetTaskbarSide !== 'right'}
              ariaLabel="Odsazení zprava (px)"
              value={config.rightOffsetPx}
              step={2}
              min={0}
              max={7680}
              onCommit={(v) => onConfigChange({ rightOffsetPx: v })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Velikost widgetu</label>
            <select
              value={config.widgetSize}
              onChange={(e) => onConfigChange({ widgetSize: e.target.value as WidgetSizeMode })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="standard">Standardní (vyvážený)</option>
              <option value="compact">Kompaktní (menší odsazení)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Okraje widgetu</label>
            <select
              value={config.widgetBorderWidth}
              onChange={(e) => onConfigChange({ widgetBorderWidth: e.target.value as WidgetBorderWidthMode })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="thin">Úzké (1,0 px · výchozí)</option>
              <option value="standard">Standardní (1,5 px)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Životnost senzoru</label>
            <select
              value={config.sensorDurationDays}
              onChange={(e) => onConfigChange({ sensorDurationDays: Number(e.target.value) === 14 ? 14 : 15 })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value={15}>15 dní (Libre 2+, Libre 3+)</option>
              <option value={14}>14 dní (Libre 2, Libre 3)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Jazyk aplikace (7 jazyků)</label>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                <CountryFlagIcon code={config.language} className="w-5 h-3.5" />
              </div>
              <select
                value={config.language}
                onChange={(e) => onConfigChange({ language: e.target.value as AppLanguage })}
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.code === 'auto'
                      ? `Automaticky (${getNativeLanguageName(resolveWebLanguage('auto'))})`
                      : opt.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showUnitInTaskbar}
                onChange={(e) => onConfigChange({ showUnitInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat jednotku ({unitStr})</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showDeltaInTaskbar}
                onChange={(e) => onConfigChange({ showDeltaInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat deltu (změnu glykémie)</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showAgeInTaskbar}
                onChange={(e) => onConfigChange({ showAgeInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat stáří hodnoty (0 m)</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableStaleGrayout}
                onChange={(e) => onConfigChange({ enableStaleGrayout: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zešednout text při staré hodnotě</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.blinkOnAlarm}
                onChange={(e) => onConfigChange({ blinkOnAlarm: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Používat alarmy</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enablePredictiveAlarms}
                onChange={(e) => onConfigChange({ enablePredictiveAlarms: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Používat prediktivní alarmy</span>
            </label>
            <label className={`flex items-center gap-2.5 text-sm text-slate-700 ${config.blinkOnAlarm ? 'cursor-pointer' : 'opacity-45 pointer-events-none cursor-not-allowed'}`}>
              <input
                type="checkbox"
                disabled={!config.blinkOnAlarm}
                checked={config.showOverFullscreenOnAlarm}
                onChange={(e) => onConfigChange({ showOverFullscreenOnAlarm: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>
                {config.alarmVisualMode === 'solid'
                  ? 'Zobrazit rozsvícený widget s alarmem, když běží nějaká aplikace přes celou obrazovku'
                  : 'Zobrazit blikající widget s alarmem, když běží nějaká aplikace přes celou obrazovku'}
              </span>
            </label>
            <label className={`flex items-center gap-2.5 text-sm text-slate-700 ${config.blinkOnAlarm ? 'cursor-pointer' : 'opacity-45 pointer-events-none cursor-not-allowed'}`}>
              <input
                type="checkbox"
                disabled={!config.blinkOnAlarm}
                checked={config.keepBorderOnTimedSnooze}
                onChange={(e) => onConfigChange({ keepBorderOnTimedSnooze: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Nechat widget orámovaný v případě časového odložení alarmu</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showPatientNameInHeader}
                onChange={(e) => onConfigChange({ showPatientNameInHeader: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat jméno v horním panelu okna</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.startWithWindows}
                onChange={(e) => onConfigChange({ startWithWindows: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Automatické spuštění s Windows 11</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.showWhatsNewAfterUpdate}
                onChange={(e) => onConfigChange({ showWhatsNewAfterUpdate: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazit přehled novinek po aktualizaci aplikace</span>
            </label>
            <label
              className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
              title="Pokud je zapnuto, hlavní okno se při kliknutí mimo něj nezavře, ale zůstane na pozadí, dokud nekliknete na křížek."
            >
              <input
                type="checkbox"
                checked={config.closeWindowOnlyWithX}
                onChange={(e) => onConfigChange({ closeWindowOnlyWithX: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zavírat hlavní okno aplikace pouze křížkem</span>
            </label>
          </div>
        </div>
      </div>

      {/* Code Browser */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-3">
          <div className="px-2 py-1.5 text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Soubory v archivu ({files.length})</span>
          </div>
          <div className="mt-1 space-y-1 max-h-[440px] overflow-y-auto">
            {files.map((file) => {
              const active = file.path === selectedFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border border-slate-200 text-slate-900 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-mono truncate">{file.path}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-200 bg-white">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-slate-900 truncate">{selectedFile.path}</div>
              <div className="text-xs text-slate-500 truncate mt-0.5">{selectedFile.description}</div>
            </div>
            {selectedFile.language !== 'binary' && (
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Zkopírováno' : 'Kopírovat'}</span>
              </button>
            )}
          </div>
          {selectedFile.language === 'binary' && selectedFile.path === 'app.ico' ? (
            <div className="p-6 bg-slate-50/50 space-y-5">
              <div className="flex flex-wrap items-center gap-6 bg-white border border-slate-200 rounded-xl p-5">
                <img
                  src="/assets/aistudio/LibreBar11_f499fedd.png"
                  alt="LibreBar11 app.ico"
                  className="w-16 h-16 rounded-xl shadow-xs shrink-0"
                />
                <img
                  src="/assets/aistudio/LibreBar11_f499fedd.png"
                  alt="LibreBar11 32px"
                  className="w-8 h-8 rounded-md shrink-0"
                />
                <img
                  src="/assets/aistudio/LibreBar11_f499fedd.png"
                  alt="LibreBar11 16px"
                  className="w-4 h-4 rounded-[3px] shrink-0"
                />
                <div className="text-xs text-slate-600 space-y-1">
                  <div className="font-semibold text-slate-900">Náhled vložené ikony Windows 11 (64 px / 32 px / 16 px)</div>
                  <div>Převedeno do čtvercového `.ico` se 7 velikostmi: 256, 128, 64, 48, 32, 24 a 16 px (RGBA).</div>
                </div>
              </div>
              <pre className="p-4 text-xs font-mono leading-relaxed text-slate-800 bg-white border border-slate-200 rounded-xl overflow-auto">
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          ) : (
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/50 overflow-auto max-h-[440px]">
              <code>{selectedFile.content}</code>
            </pre>
          )}
        </div>
      </div>

      {/* Alternative manual command */}
      <div className="bg-slate-900 text-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Terminal className="w-5 h-5 text-cyan-400 shrink-0" />
          <div className="text-xs leading-relaxed">
            <div className="font-semibold text-white">Ruční příkaz pro kompilaci (pokud nepoužijete build-exe.bat)</div>
            <div className="font-mono text-slate-300 mt-0.5">
              dotnet publish LibreBar11.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
