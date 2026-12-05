import React from 'react';
import { Award, Crown, Medal } from 'lucide-react';

export type RankTierCode = 'top1' | 'top2' | 'top3' | 'top5' | 'top10';

export function rankPositionToTier(rank?: number | null): RankTierCode | null {
  if (!rank || rank < 1 || rank > 10) return null;
  if (rank === 1) return 'top1';
  if (rank === 2) return 'top2';
  if (rank === 3) return 'top3';
  if (rank <= 5) return 'top5';
  return 'top10';
}

export function badgeCodeToRankTier(code?: string | null): RankTierCode | null {
  if (!code) return null;
  if (code === 'top1') return 'top1';
  if (code === 'top2' || code === 'top2_3') return 'top2';
  if (code === 'top3') return 'top3';
  if (code === 'top4_5' || code === 'top5') return 'top5';
  if (code === 'top6_10' || code === 'top10') return 'top10';
  return null;
}

interface RankBadgeProps {
  rank?: number | null;
  badgeCode?: string | null;
  compact?: boolean;
}

export const RankBadge: React.FC<RankBadgeProps> = ({ rank, badgeCode, compact = false }) => {
  const tier = rankPositionToTier(rank) || badgeCodeToRankTier(badgeCode);
  if (!tier) return null;

  const config: Record<
    RankTierCode,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    top1: {
      label: 'Top 1',
      cls: 'border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200',
      icon: <Crown className="h-3 w-3 text-amber-600 dark:text-amber-400" />,
    },
    top2: {
      label: 'Top 2',
      cls: 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200',
      icon: <Medal className="h-3 w-3 text-slate-500 dark:text-slate-300" />,
    },
    top3: {
      label: 'Top 3',
      cls: 'border-orange-300 dark:border-orange-800/80 bg-orange-50 dark:bg-orange-950/45 text-orange-800 dark:text-orange-200',
      icon: <Medal className="h-3 w-3 text-orange-600 dark:text-orange-400" />,
    },
    top5: {
      label: 'Top 5',
      cls: 'border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300',
      icon: <Award className="h-3 w-3 text-blue-600 dark:text-blue-400" />,
    },
    top10: {
      label: 'Top 10',
      cls: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
      icon: <Award className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />,
    },
  };

  const meta = config[tier];
  return (
    <span
      data-rank-badge={tier}
      title={`Huy hiệu Bảng xếp hạng: ${meta.label}`}
      className={`inline-flex items-center gap-1 rounded-md border font-semibold tracking-tight shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${meta.cls}`}
    >
      {meta.icon}
      <span>{meta.label}</span>
    </span>
  );
};
