import React, { useEffect, useState } from 'react';
import { parseFlexibleDecimal } from '../utils/glucoseHelpers';

interface NumericStepperInputProps {
  value: number;
  step: number;
  min: number;
  max: number;
  decimals?: number;
  disabled?: boolean;
  ariaLabel?: string;
  dark?: boolean;
  heightClass?: string;
  fontSizeClass?: string;
  commitOnType?: boolean;
  onCommit: (nextValue: number) => void;
}

export const NumericStepperInput: React.FC<NumericStepperInputProps> = ({
  value,
  step,
  min,
  max,
  decimals = 0,
  disabled = false,
  ariaLabel,
  dark = false,
  heightClass = 'h-8.5',
  fontSizeClass = 'text-xs',
  commitOnType = true,
  onCommit,
}) => {
  const formatVal = (v: number) =>
    decimals > 0 ? v.toFixed(decimals) : String(Math.round(v));

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() => formatVal(value));

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, decimals, focused]);

  const clampVal = (v: number) => {
    const clamped = Math.max(min, Math.min(max, v));
    return decimals > 0 ? Math.round(clamped * 10 ** decimals) / 10 ** decimals : Math.round(clamped);
  };

  const commitDraft = (raw: string) => {
    const parsed = parseFlexibleDecimal(raw);
    const next = parsed === null ? clampVal(value) : clampVal(parsed);
    setDraft(formatVal(next));
    onCommit(next);
  };

  const handleStep = (dir: -1 | 1) => {
    if (disabled) return;
    const base = parseFlexibleDecimal(draft) ?? value;
    const next = clampVal(base + dir * step);
    setDraft(formatVal(next));
    onCommit(next);
  };

  const btnCls = dark
    ? 'bg-[#2A313D] border-[#3C4556] text-slate-200 hover:bg-[#363F4E]'
    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200';

  const inputCls = dark
    ? 'bg-[#141820] border-[#333C4D] text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleStep(-1)}
        aria-label={ariaLabel ? `${ariaLabel} −` : 'Snížit'}
        className={`w-8 ${heightClass} rounded-md border font-bold text-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-45 ${btnCls}`}
      >
        −
      </button>
      <input
        type="text"
        inputMode={decimals > 0 ? 'decimal' : 'numeric'}
        disabled={disabled}
        aria-label={ariaLabel}
        value={draft}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          const nextRaw = e.target.value;
          setDraft(nextRaw);
          if (commitOnType && !nextRaw.endsWith('.') && !nextRaw.endsWith(',')) {
            const parsed = parseFlexibleDecimal(nextRaw);
            if (parsed !== null && parsed >= min && parsed <= max) {
              onCommit(decimals > 0 ? Math.round(parsed * 10 ** decimals) / 10 ** decimals : Math.round(parsed));
            }
          }
        }}
        onBlur={() => {
          setFocused(false);
          commitDraft(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commitDraft(draft);
            (e.target as HTMLInputElement).blur();
          }
        }}
        className={`w-full min-w-0 ${heightClass} px-1.5 text-center rounded-md border font-mono ${fontSizeClass} disabled:opacity-45 focus:outline-none focus:ring-1 focus:ring-[#4782B5] ${inputCls}`}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleStep(1)}
        aria-label={ariaLabel ? `${ariaLabel} +` : 'Zvýšit'}
        className={`w-8 ${heightClass} rounded-md border font-bold text-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-45 ${btnCls}`}
      >
        +
      </button>
    </div>
  );
};
