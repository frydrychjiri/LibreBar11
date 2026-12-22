import React, { useEffect, useState } from 'react';
import { X, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface ConnectModalProps {
  isOpen: boolean;
  defaultRegion: string;
  onClose: () => void;
  onConnect: (email: string, password: string, region: string) => Promise<void>;
}

export const ConnectModal: React.FC<ConnectModalProps> = ({
  isOpen,
  defaultRegion,
  onClose,
  onConnect,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [region, setRegion] = useState(defaultRegion || 'auto');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setRegion(defaultRegion || 'auto');
    }
  }, [isOpen, defaultRegion]);

  if (!isOpen) return null;

  const handleClose = () => {
    setPassword('');
    setShowPassword(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await onConnect(email.trim(), password, region);
      setPassword('');
      setShowPassword(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Připojení k LibreLinkUp selhalo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 id="connect-modal-title" className="text-base font-semibold text-slate-900">
            Připojit živý účet LibreLinkUp
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Zavřít okno"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
            Zadejte e-mail a heslo účtu z aplikace <strong>LibreLinkUp (účet sledujícího)</strong>, na který máte z mobilní
            aplikace FreeStyle LibreLink nasdílený svůj senzor Libre 2+.
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="llu-email" className="block text-xs font-medium text-slate-700 mb-1">
              E-mail LibreLinkUp
            </label>
            <input
              id="llu-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sledujici@example.cz"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-600"
            />
          </div>

          <div>
            <label htmlFor="llu-password" className="block text-xs font-medium text-slate-700 mb-1">
              Heslo
            </label>
            <div className="relative">
              <input
                id="llu-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 pr-10 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label={showPassword ? 'Skrýt heslo' : 'Zobrazit heslo'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="llu-region" className="block text-xs font-medium text-slate-700 mb-1">
              Regionální server
            </label>
            <select
              id="llu-region"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-cyan-600"
            >
              <option value="auto">Automatická detekce (doporučeno — EU / EU2 / DE / US)</option>
              <option value="eu">Evropa (eu)</option>
              <option value="eu2">Evropa 2 (eu2)</option>
              <option value="de">Německo (de)</option>
              <option value="us">USA (us)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Heslo se nikam neukládá; relace běží pouze v aktuálním okně.</span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-grid place-items-center px-4 py-2 text-xs font-semibold text-white bg-[#2D5F8B] hover:bg-[#244E73] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <span className={`col-start-1 row-start-1 whitespace-nowrap ${loading ? 'invisible' : ''}`}>
                Připojit senzor
              </span>
              <span className={`col-start-1 row-start-1 whitespace-nowrap ${loading ? '' : 'invisible'}`}>
                Ověřuji v LibreView
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
