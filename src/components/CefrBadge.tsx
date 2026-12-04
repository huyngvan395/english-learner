import React from 'react';

export type CefrTone = 'basic' | 'intermediate' | 'advanced' | 'range';

/**
 * Resolve CEFR tone from any single level ("A1", "CEFR B2", "5000 • C1")
 * or range ("A2–B2", "B1–C1", "A1 – A2", "Band 4.5 – 8.5").
 */
export function resolveCefrTone(label: string): CefrTone {
  const cleaned = (label || '').trim().toUpperCase();
  if (!cleaned) return 'range';

  // Range detection: hyphen / en-dash / em-dash separating two levels or bands
  if (/[–—-]/.test(cleaned) || cleaned.includes('BAND')) {
    return 'range';
  }

  const singleMatch = cleaned.match(/\b(A1|A2|B1|B2|C1|C2)\b/);
  if (!singleMatch) return 'range';

  const code = singleMatch[1];
  if (code === 'A1' || code === 'A2') return 'basic';
  if (code === 'B1' || code === 'B2') return 'intermediate';
  return 'advanced';
}

const SURFACE_STYLES: Record<CefrTone, string> = {
  basic:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25',
  intermediate:
    'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/25',
  advanced:
    'bg-slate-100 text-slate-700 border-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  range:
    'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
};

const OVERLAY_STYLES: Record<CefrTone, string> = {
  basic:
    'bg-emerald-50/95 text-emerald-800 border-emerald-200/90 dark:bg-zinc-900/85 dark:text-emerald-300 dark:border-emerald-500/35',
  intermediate:
    'bg-blue-50/95 text-blue-800 border-blue-200/90 dark:bg-zinc-900/85 dark:text-blue-300 dark:border-blue-500/35',
  advanced:
    'bg-slate-100/95 text-slate-800 border-slate-300/90 dark:bg-zinc-900/85 dark:text-slate-200 dark:border-slate-600/60',
  range:
    'bg-white/95 text-slate-700 border-slate-200/90 dark:bg-zinc-900/85 dark:text-slate-200 dark:border-slate-700',
};

export function getCefrBadgeClass(
  label: string,
  variant: 'surface' | 'overlay' = 'surface'
): string {
  const tone = resolveCefrTone(label);
  const palette = variant === 'overlay' ? OVERLAY_STYLES[tone] : SURFACE_STYLES[tone];
  return `inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide leading-tight ${palette}`;
}

interface CefrBadgeProps {
  label: string;
  variant?: 'surface' | 'overlay';
  className?: string;
}

export const CefrBadge: React.FC<CefrBadgeProps> = ({
  label,
  variant = 'surface',
  className = '',
}) => {
  return (
    <span data-cefr-badge="true" className={`${getCefrBadgeClass(label, variant)} ${className}`}>
      {label}
    </span>
  );
};
