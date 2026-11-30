import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, FileCode2, Terminal } from 'lucide-react';
import type { AppLanguage, WidgetSizeMode, WindowsAppConfig } from '../types/glucose';
import {
  downloadWindowsProjectZip,
  generateWindowsProjectFiles,
} from '../utils/windowsProjectGenerator';
import { mgdlToMmol, mmolToMgdl, unitLabel } from '../utils/glucoseHelpers';
import { LANGUAGE_OPTIONS } from '../utils/appTranslations';
import { CountryFlagIcon } from './CountryFlagIcon';

interface ProjectExportViewProps {
  config: WindowsAppConfig;
  onConfigChange: (patch: Partial<WindowsAppConfig>) => void;
}

export const ProjectExportView: React.FC<ProjectExportViewProps> = ({
  config,
  onConfigChange,
}) => {
  const files = useMemo(() => generateWindowsProjectFiles(config), [config]);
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
      await downloadWindowsProjectZip(config);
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
              Kompletní Windows 11 projekt (.NET 8 WPF) připravený ke kompilaci LibreBar11.exe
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
            <div className="text-sm font-medium text-slate-900 mt-1">Nainstalujte .NET 8 SDK</div>
            <code className="block mt-2 text-xs font-mono bg-white border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 select-all">
              winget install Microsoft.DotNet.SDK.8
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
              Po spuštění <span className="font-mono">.exe</span> zadejte e-mail a heslo účtu{' '}
              <em>LibreLinkUp (účet sledujícího)</em>. Heslo se uloží šifrovaně přes Windows DPAPI.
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
            <input
              type="number"
              step={config.unit === 'mmol' ? '0.1' : '5'}
              value={config.unit === 'mmol' ? mgdlToMmol(config.targetLowMgDl) : config.targetLowMgDl}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                const mgdl = config.unit === 'mmol' ? mmolToMgdl(raw) : Math.round(raw);
                onConfigChange({ targetLowMgDl: Math.max(45, Math.min(160, mgdl)) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cílové rozmezí do ({unitStr})
            </label>
            <input
              type="number"
              step={config.unit === 'mmol' ? '0.1' : '5'}
              value={config.unit === 'mmol' ? mgdlToMmol(config.targetHighMgDl) : config.targetHighMgDl}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                const mgdl = config.unit === 'mmol' ? mmolToMgdl(raw) : Math.round(raw);
                onConfigChange({ targetHighMgDl: Math.max(100, Math.min(350, mgdl)) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Alarm nízké glykémie ({config.unit === 'mmol' ? `${mgdlToMmol(config.lowThresholdMgDl).toFixed(1)} mmol/l` : `${config.lowThresholdMgDl} mg/dl`})
            </label>
            <input
              type="number"
              step={config.unit === 'mmol' ? '0.1' : '5'}
              value={config.unit === 'mmol' ? mgdlToMmol(config.lowThresholdMgDl) : config.lowThresholdMgDl}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                const mgdl = config.unit === 'mmol' ? mmolToMgdl(raw) : Math.round(raw);
                onConfigChange({ lowThresholdMgDl: Math.max(45, Math.min(160, mgdl)) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Alarm vysoké glykémie ({config.unit === 'mmol' ? `${mgdlToMmol(config.highThresholdMgDl).toFixed(1)} mmol/l` : `${config.highThresholdMgDl} mg/dl`})
            </label>
            <input
              type="number"
              step={config.unit === 'mmol' ? '0.1' : '5'}
              value={config.unit === 'mmol' ? mgdlToMmol(config.highThresholdMgDl) : config.highThresholdMgDl}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                const mgdl = config.unit === 'mmol' ? mmolToMgdl(raw) : Math.round(raw);
                onConfigChange({ highThresholdMgDl: Math.max(110, Math.min(400, mgdl)) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Interval dotazování</label>
            <select
              value={config.pollIntervalSec}
              onChange={(e) => onConfigChange({ pollIntervalSec: Number(e.target.value) })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value={60}>Každých 60 sekund (doporučeno)</option>
              <option value={120}>Každé 2 minuty</option>
              <option value={300}>Každých 5 minut</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Odložení alarmu (min)</label>
            <input
              type="number"
              min={1}
              max={240}
              value={config.snoozeMinutes}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                onConfigChange({ snoozeMinutes: Math.max(1, Math.min(240, Math.round(raw))) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Zešednutí starých hodnot (min)</label>
            <input
              type="number"
              min={1}
              max={180}
              value={config.staleMinutes}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                onConfigChange({ staleMinutes: Math.max(1, Math.min(180, Math.round(raw))) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Délka grafu (1–24 h)</label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onConfigChange({ chartHours: Math.max(1, config.chartHours - 1) })}
                className="w-10 h-10 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={24}
                value={config.chartHours}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (!Number.isFinite(raw)) return;
                  onConfigChange({ chartHours: Math.max(1, Math.min(24, Math.round(raw))) });
                }}
                className="w-full h-10 px-2 text-center text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
              />
              <button
                type="button"
                onClick={() => onConfigChange({ chartHours: Math.min(24, config.chartHours + 1) })}
                className="w-10 h-10 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Formát stáří hodnoty</label>
            <select
              value={config.ageDisplayMode}
              onChange={(e) => onConfigChange({ ageDisplayMode: e.target.value as WindowsAppConfig['ageDisplayMode'] })}
              className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="minutes">Po minutách (např. 0 m)</option>
              <option value="seconds">Po vteřinách (např. 23 s)</option>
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
            </select>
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
            <label className="block text-xs font-medium text-slate-600 mb-1">Jazyk aplikace (6 jazyků)</label>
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
                    {opt.code === 'auto' ? 'Automaticky (dle Windows)' : opt.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Posun widgetu zleva (px)</label>
            <input
              type="number"
              min={0}
              max={1200}
              value={config.leftOffsetPx}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (!Number.isFinite(raw)) return;
                onConfigChange({ leftOffsetPx: Math.max(0, Math.min(1200, Math.round(raw))) });
              }}
              className="w-full h-10 px-3 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
            />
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
                checked={config.showAgeInTaskbar}
                onChange={(e) => onConfigChange({ showAgeInTaskbar: e.target.checked })}
                className="rounded border-slate-300 accent-[#2D5F8B]"
              />
              <span>Zobrazovat stáří hodnoty (· 0 m)</span>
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
              <span>Blikat při překročení prahů alarmu</span>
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
                  alt="LibreBar 11 app.ico"
                  className="w-16 h-16 rounded-xl shadow-xs shrink-0"
                />
                <img
                  src="/assets/aistudio/LibreBar11_f499fedd.png"
                  alt="LibreBar 11 32px"
                  className="w-8 h-8 rounded-md shrink-0"
                />
                <img
                  src="/assets/aistudio/LibreBar11_f499fedd.png"
                  alt="LibreBar 11 16px"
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
