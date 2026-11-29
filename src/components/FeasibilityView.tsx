import React from 'react';
import { Check, AlertTriangle, Info, ArrowRight } from 'lucide-react';

interface FeasibilityViewProps {
  onGoToExport: () => void;
  onGoToSimulator: () => void;
}

export const FeasibilityView: React.FC<FeasibilityViewProps> = ({
  onGoToExport,
  onGoToSimulator,
}) => {
  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="text-xs font-mono text-cyan-700 uppercase tracking-wider mb-1">
              Technický rozbor pro Windows 11 a FreeStyle Libre 2+
            </div>
            <h2 className="text-xl font-semibold text-slate-900">
              Proveditelnost je 100%, ale Windows 11 vyžaduje správnou techniku uchycení
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Ve Windows 11 Microsoft odstranil klasické lištové pluginy (tzv. <em>DeskBands</em> známé z Windows 10).
              Do nativního tlačítka Widgety vlevo proto aplikace třetí strany nemůže přímo zapisovat vlastní číslo.
              Elegantním, stabilním a bez zásahu do systémových knihoven proveditelným řešením je{' '}
              <strong>kombinace bezrámečkového Topmost overlay widgetu ukotveného na levou část lišty + dynamické System Tray ikony vpravo</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoToSimulator}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Otevřít simulátor
            </button>
            <button
              type="button"
              onClick={onGoToExport}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2D5F8B] hover:bg-[#244E73] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Generovat .EXE projekt</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Matrix of Windows 11 Placements */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Porovnání možností zobrazení na ploše Windows 11
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <th className="py-3 px-5 font-medium">Varianta umístění</th>
                <th className="py-3 px-5 font-medium">Proveditelnost</th>
                <th className="py-3 px-5 font-medium">Čitelnost</th>
                <th className="py-3 px-5 font-medium">Technická úskalí a jak je řešíme</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-4 px-5 font-medium text-slate-900 align-top">
                  1. Plovoucí widget vlevo na liště
                  <div className="text-xs font-normal text-slate-500 mt-0.5">Vedle tlačítka Widgety (Shell_TrayWnd)</div>
                </td>
                <td className="py-4 px-5 align-top">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                    <Check className="w-3.5 h-3.5" />
                    Doporučeno
                  </span>
                </td>
                <td className="py-4 px-5 align-top font-mono text-xs text-slate-900">
                  Výborná (156×38 px, písmo 15 pt)
                </td>
                <td className="py-4 px-5 text-xs leading-relaxed text-slate-600">
                  Používáme WPF okno s příznakem <span className="font-mono text-slate-800">WS_EX_TOOLWINDOW</span>{' '}
                  (neobjevuje se v Alt+Tab). Pomocí Win32 <span className="font-mono text-slate-800">FindWindow("Shell_TrayWnd")</span>{' '}
                  se drží na liště a přes <span className="font-mono text-slate-800">SHQueryUserNotificationState</span>{' '}
                  se samo skryje při sledování videa nebo hrách na celou obrazovku.
                </td>
              </tr>
              <tr>
                <td className="py-4 px-5 font-medium text-slate-900 align-top">
                  2. Dynamická ikona u hodin (System Tray)
                  <div className="text-xs font-normal text-slate-500 mt-0.5">NotifyIcon + GDI+ Bitmapa</div>
                </td>
                <td className="py-4 px-5 align-top">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                    <Check className="w-3.5 h-3.5" />
                    Plně funkční
                  </span>
                </td>
                <td className="py-4 px-5 align-top font-mono text-xs text-slate-900">
                  Menší (16×16 px / 24×24 px)
                </td>
                <td className="py-4 px-5 text-xs leading-relaxed text-slate-600">
                  Vaše obava ze čitelnosti byla oprávněná: při 100% DPI má ikona jen 16×16 px. Hodnoty typu{' '}
                  <span className="font-mono">5.8</span> lze vykreslit ostře tučným písmem na kontrastní destičce,
                  ale 4 znaky (<span className="font-mono">12.4</span>) jsou už drobné. Klíčové je po každém překreslení
                  uvolnit GDI handle přes <span className="font-mono">DestroyIcon()</span>, aby po hodinách běhu nedošla paměť.
                </td>
              </tr>
              <tr>
                <td className="py-4 px-5 font-medium text-slate-900 align-top">
                  3. Dynamická ikona aplikace na liště
                  <div className="text-xs font-normal text-slate-500 mt-0.5">Window.Icon / TaskbarItemInfo</div>
                </td>
                <td className="py-4 px-5 align-top">
                  <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium text-xs">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    S kompromisem
                  </span>
                </td>
                <td className="py-4 px-5 align-top font-mono text-xs text-slate-900">
                  Střední (24×24 px ikona tlačítka)
                </td>
                <td className="py-4 px-5 text-xs leading-relaxed text-slate-600">
                  Dynamické <span className="font-mono">Window.Icon</span> funguje, ale vyžaduje mít neustále otevřené
                  okno na hlavní liště (zabírá místo v centru lišty mezi spuštěnými programy). Překryvný odznak
                  (<span className="font-mono">Overlay</span>) má jen 16×16 px a pro čísla není vhodný.
                </td>
              </tr>
              <tr>
                <td className="py-4 px-5 font-medium text-slate-900 align-top">
                  4. Nativní panel Widgetů Windows 11 (Win+W)
                  <div className="text-xs font-normal text-slate-500 mt-0.5">Windows App SDK Widget Provider</div>
                </td>
                <td className="py-4 px-5 align-top">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium text-xs">
                    <Info className="w-3.5 h-3.5" />
                    Omezeno Microsoftem
                  </span>
                </td>
                <td className="py-4 px-5 align-top font-mono text-xs text-slate-900">
                  Skryté pod kliknutím Win+W
                </td>
                <td className="py-4 px-5 text-xs leading-relaxed text-slate-600">
                  Karty Adaptive Cards se zobrazí až po otevření panelu Widgetů (Win+W). Přímo na liště vedle tlačítka
                  Start rotuje Microsoft pouze vlastní karty (Počasí, Akcie, Sport) — třetí strany tam číslo trvale neukotví.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Flow & Security Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Jak tečou data ze senzoru Libre 2+ do Windows
          </h3>
          <ol className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-700 mt-0.5">01</span>
              <span>
                <strong>Senzor Libre 2+ → Mobilní aplikace LibreLink:</strong> Senzor vysílá každou minutu přes
                Bluetooth do telefonu, odkud se data okamžitě odesílají do cloudu LibreView.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-700 mt-0.5">02</span>
              <span>
                <strong>LibreLink → účet sledujícího (LibreLinkUp):</strong> V telefonu povolíte sdílení na druhý
                e-mail (stejně jako pro Home Assistant). Přihlašovací údaje primárního účtu se nikde nezadávají.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-700 mt-0.5">03</span>
              <span>
                <strong>Windows .EXE → LibreLinkUp API v4.16.0:</strong> Aplikace se jednou přihlásí na{' '}
                <span className="font-mono text-xs">api-eu.libreview.io</span>, spočítá povinnou hlavičku{' '}
                <span className="font-mono text-xs">Account-Id</span> (SHA-256 hash ID uživatele) a každých 60 sekund
                stahuje aktuální glykémii, trendovou šipku i 12hodinovou historii.
              </span>
            </li>
          </ol>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-slate-900 mb-3">
            Proč volíme nativní C# (.NET 8 WPF) místo Electronu nebo Pythonu
          </h3>
          <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-emerald-700 mt-0.5">✓</span>
                <span>
                  <strong>Nízké systémové nároky (~60–90 MB RAM):</strong> Electron spouští celý Chromium prohlížeč
                  (150–250 MB RAM), zatímco nativní WPF běží lehce na pozadí bez vlastního rendereru prohlížeče.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-emerald-700 mt-0.5">✓</span>
                <span>
                  <strong>Šifrování hesla přes Windows DPAPI:</strong> Přihlašovací údaje jsou v{' '}
                  <span className="font-mono text-xs">config.json</span> zašifrovány systémovým klíčem vašeho Windows
                  uživatele (<span className="font-mono text-xs">CryptProtectData</span>).
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-emerald-700 mt-0.5">✓</span>
                <span>
                  <strong>Bez falešných antivirových poplachů:</strong> PyInstaller často spouští Windows Defender
                  varování; <span className="font-mono text-xs">dotnet publish</span> vytvoří čistý nativní{' '}
                  <span className="font-mono text-xs">LibreBar11.exe</span>.
                </span>
              </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
