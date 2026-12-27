import React from 'react';
import type { AppLanguage } from '../types/glucose';
import { resolveWebLanguage } from '../utils/appTranslations';

interface CountryFlagIconProps {
  code: AppLanguage;
  className?: string;
}

export const CountryFlagIcon: React.FC<CountryFlagIconProps> = ({ code, className = 'w-4 h-3' }) => {
  const effectiveCode = code === 'auto' ? resolveWebLanguage('auto') : code;
  switch (effectiveCode) {
    case 'cs':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#D7141A" />
          <polygon points="0,0 12,8 0,16" fill="#11457E" />
        </svg>
      );
    case 'sk':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="5.33" fill="#FFFFFF" />
          <rect y="5.33" width="24" height="5.34" fill="#0B4EA2" />
          <rect y="10.67" width="24" height="5.33" fill="#EE1C25" />
          <path d="M5,4 H10 V8.5 C10,11 7.5,12.5 7.5,12.5 C7.5,12.5 5,11 5,8.5 Z" fill="#EE1C25" stroke="#FFFFFF" strokeWidth="0.7" />
          <path d="M7.5,5.2 V10.3 M6.2,6.8 H8.8 M5.9,8.4 H9.1" stroke="#FFFFFF" strokeWidth="0.9" />
        </svg>
      );
    case 'pl':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#DC143C" />
        </svg>
      );
    case 'en':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.8" />
          <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.5" />
          <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.6" />
        </svg>
      );
    case 'de':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="5.33" fill="#111827" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
        </svg>
      );
    case 'es':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
          <rect x="5" y="5.5" width="3" height="5" rx="0.6" fill="#AA151B" />
        </svg>
      );
    case 'uk':
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-black/15 shrink-0`} aria-hidden="true">
          <rect width="24" height="8" fill="#0057B7" />
          <rect y="8" width="24" height="8" fill="#FFD700" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] border border-slate-400/30 shrink-0`} aria-hidden="true">
          <rect width="24" height="16" fill="#2D5F8B" />
          <circle cx="12" cy="8" r="5" fill="none" stroke="#E0F2FE" strokeWidth="1.2" />
          <ellipse cx="12" cy="8" rx="2.4" ry="5" fill="none" stroke="#E0F2FE" strokeWidth="1" />
          <line x1="7" y1="8" x2="17" y2="8" stroke="#E0F2FE" strokeWidth="1" />
        </svg>
      );
  }
};
