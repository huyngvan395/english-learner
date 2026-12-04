import React from 'react';
import { CefrBadge, resolveCefrTone } from './CefrBadge';

interface DeckCoverArtProps {
  theme: string;
  gradient?: string;
  badgeText: string;
  levelLabel: string;
}

const TOP_BAR_BY_TONE: Record<ReturnType<typeof resolveCefrTone>, string> = {
  basic: 'bg-emerald-500/80 dark:bg-emerald-400/70',
  intermediate: 'bg-blue-600 dark:bg-blue-500',
  advanced: 'bg-slate-600 dark:bg-slate-400',
  range: 'bg-blue-600/85 dark:bg-blue-500/85',
};

export const DeckCoverArt: React.FC<DeckCoverArtProps> = ({
  theme,
  badgeText,
  levelLabel,
}) => {
  const tone = resolveCefrTone(levelLabel);
  const topAccentBar = TOP_BAR_BY_TONE[tone];

  const renderIconSvg = () => {
    switch (theme) {
      case 'toeic-600':
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <rect x="8" y="14" width="42" height="36" rx="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M16 26h26M16 34h18M16 42h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="68" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <text x="68" y="36" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">600</text>
          </svg>
        );
      case 'toeic-ets':
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <rect x="18" y="10" width="60" height="44" rx="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M18 22h60" stroke="currentColor" strokeWidth="1.4" />
            <text x="48" y="42" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="700" letterSpacing="1">ETS</text>
          </svg>
        );
      case 'toeic-idioms':
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <rect x="10" y="12" width="46" height="28" rx="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M20 23h26M20 31h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="40" y="26" width="46" height="26" rx="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M50 37h26M50 44h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        );
      case 'oxford-3000':
      case 'oxford-5000':
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <path d="M14 16 C30 12, 42 15, 48 20 C54 15, 66 12, 82 16 L82 50 C66 46, 54 49, 48 54 C42 49, 30 46, 14 50 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <line x1="48" y1="20" x2="48" y2="54" stroke="currentColor" strokeWidth="1.5" />
            <path d="M22 27h16M22 35h14M58 27h16M58 35h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );
      case 'common-1000':
      case 'communication':
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <circle cx="36" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="60" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M29 32h14M53 32h14M36 25v14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 96 64" className="w-20 h-14 text-zinc-400/75 dark:text-zinc-600 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 transition-colors">
            <path d="M48 12 L82 26 L48 40 L14 26 Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M28 33 V47 C28 52, 68 52, 68 47 V33" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <line x1="78" y1="28" x2="78" y2="46" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        );
    }
  };

  return (
    <div
      data-deck-cover="true"
      className="relative h-28 w-full bg-zinc-50/90 dark:bg-[#151821] border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col justify-between overflow-hidden"
    >
      {/* Crisp 2px top accent hairline — flush to parent rounded clip, zero corner gap */}
      <div className={`h-0.5 w-full shrink-0 ${topAccentBar}`} />

      <div className="flex-1 px-4 py-3 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-zinc-200/90 dark:border-zinc-700/80 bg-white dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-medium tracking-wide text-zinc-600 dark:text-zinc-300">
            {badgeText}
          </span>
          <CefrBadge label={levelLabel} />
        </div>

        <div className="flex items-end justify-end">{renderIconSvg()}</div>
      </div>
    </div>
  );
};
