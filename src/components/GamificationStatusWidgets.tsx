import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamification } from '../context/GamificationContext';

export type StreakTier = 'off' | 'warm' | 'blazing' | 'platinum';

export function getStreakTier(streak: number): StreakTier {
  if (streak <= 0) return 'off';
  if (streak >= 30) return 'platinum';
  if (streak >= 7) return 'blazing';
  return 'warm';
}

export function getStreakTierLabel(streak: number): string {
  if (streak <= 0) return 'Chưa có chuỗi';
  if (streak >= 30) return 'Lửa Bạch Kim (30+ ngày)';
  if (streak >= 7) return 'Lửa Rực Cháy (7–29 ngày)';
  return 'Lửa Ấm Áp (1–6 ngày)';
}

interface StreakFlameIconProps {
  streak: number;
  className?: string;
}

export const StreakFlameIcon: React.FC<StreakFlameIconProps> = ({
  streak,
  className = 'h-4 w-4',
}) => {
  const tier = getStreakTier(streak);

  const palette =
    tier === 'platinum'
      ? {
          outer: '#2563EB',
          mid: '#38BDF8',
          core: '#E0F2FE',
          glow: 'rgba(56, 189, 248, 0.45)',
        }
      : tier === 'blazing'
      ? {
          outer: '#DC2626',
          mid: '#F97316',
          core: '#FEF08A',
          glow: 'rgba(249, 115, 22, 0.42)',
        }
      : tier === 'warm'
      ? {
          outer: '#EA580C',
          mid: '#F59E0B',
          core: '#FEF3C7',
          glow: 'rgba(245, 158, 11, 0.36)',
        }
      : {
          outer: '#94A3B8',
          mid: '#CBD5E1',
          core: '#F1F5F9',
          glow: 'none',
        };

  return (
    <span
      data-streak-flame={tier}
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={
        tier !== 'off'
          ? { filter: `drop-shadow(0 0 4px ${palette.glow})` }
          : undefined
      }
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`h-full w-full overflow-visible ${tier !== 'off' ? 'animate-flame-outer' : ''}`}
        aria-hidden="true"
      >
        {/* Outer layer */}
        <path
          d="M12.3 2.2C12.3 2.2 16.9 5.9 17.5 10.6C17.8 12.6 17.2 14.3 17.2 14.3C18.3 13.4 18.8 11.8 18.8 11.8C19.8 13.2 20.1 15.1 19.6 17C18.7 20.1 15.7 22 12.1 22C8 22 4.7 19.2 4.4 15.1C4.1 11.4 6.5 8.2 8.7 6.1C10.5 4.4 11.8 3.2 12.3 2.2Z"
          fill={palette.outer}
        />
        {/* Middle tongue */}
        <path
          className={tier !== 'off' ? 'animate-flame-mid' : ''}
          d="M12.2 7.2C12.2 7.2 15.2 9.8 15.5 13.2C15.8 16.4 14.2 19.3 12 19.6C9.5 19.9 7.6 17.7 7.6 14.9C7.6 12.1 9.8 9.6 12.2 7.2Z"
          fill={palette.mid}
        />
        {/* Inner bright core */}
        <path
          className={tier !== 'off' ? 'animate-flame-core' : ''}
          d="M12 12.2C12 12.2 13.7 13.9 13.8 15.9C13.9 17.6 13 18.9 11.9 19C10.7 19.1 9.8 17.9 9.9 16.3C10 14.6 11 13.3 12 12.2Z"
          fill={palette.core}
        />
      </svg>
    </span>
  );
};

interface DiamondIconProps {
  className?: string;
}

export const DiamondIcon: React.FC<DiamondIconProps> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <polygon points="6.2,3.5 17.8,3.5 22,9.2 12,21 2,9.2" fill="#2563EB" />
    <polygon points="6.2,3.5 17.8,3.5 15.4,9.2 8.6,9.2" fill="#67E8F9" />
    <polygon points="6.2,3.5 8.6,9.2 2,9.2" fill="#38BDF8" />
    <polygon points="17.8,3.5 22,9.2 15.4,9.2" fill="#0EA5E9" />
    <polygon points="8.6,9.2 15.4,9.2 12,21" fill="#3B82F6" />
    <polygon points="8.6,9.2 12,3.5 15.4,9.2" fill="#E0F2FE" fillOpacity="0.6" />
  </svg>
);

function formatBoostCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TopbarGamificationCluster: React.FC = () => {
  const { profile } = useApp();
  const {
    diamonds,
    levelInfo,
    inventory,
    xpBoostRemainingSec,
    claimableQuestsCount,
  } = useGamification();

  const [openPopover, setOpenPopover] = useState<'streak' | 'xp' | null>(null);
  const clusterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openPopover) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (clusterRef.current && clusterRef.current.contains(e.target as Node)) return;
      setOpenPopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPopover]);

  const tier = getStreakTier(profile.streak);
  const streakNumberColor =
    tier === 'platinum'
      ? 'text-blue-600 dark:text-sky-400'
      : tier === 'blazing'
      ? 'text-rose-600 dark:text-orange-400'
      : tier === 'warm'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-zinc-500 dark:text-zinc-400';

  return (
    <div
      ref={clusterRef}
      data-topbar-gamification="true"
      className="flex items-center gap-1.5 sm:gap-2 pr-1.5 sm:pr-2 border-r border-[var(--border)]"
    >
      {/* 1. Animated Streak Flame Pill */}
      <div className="relative">
        <button
          type="button"
          data-topbar-streak="true"
          onClick={() => setOpenPopover((p) => (p === 'streak' ? null : 'streak'))}
          title={getStreakTierLabel(profile.streak)}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:bg-[var(--g-hover)] px-2 text-xs font-bold tabular-nums transition"
        >
          <StreakFlameIcon streak={profile.streak} className="h-4 w-4" />
          <span className={streakNumberColor}>{profile.streak}</span>
          <span className="hidden xl:inline text-[11px] font-medium text-[var(--ink-muted)]">
            ngày
          </span>
        </button>

        {openPopover === 'streak' && (
          <div className="fixed right-3 top-[60px] md:absolute md:right-0 md:top-10 z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-3.5 shadow-lg space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--g-alt)]">
                <StreakFlameIcon streak={profile.streak} className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--ink)] tabular-nums">
                  Chuỗi {profile.streak} ngày liên tiếp
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] truncate">
                  {getStreakTierLabel(profile.streak)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--g-alt)] px-2.5 py-2 text-[11px] space-y-1">
              <div className="flex items-center justify-between text-[var(--ink-2)]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  Thẻ Đóng Băng Chuỗi
                </span>
                <span className="font-bold tabular-nums text-[var(--ink)]">
                  {inventory.streak_freeze} thẻ
                </span>
              </div>
              <p className="text-[10px] text-[var(--ink-muted)]">
                Duy trì mỗi ngày nhận +10 Kim cương (mốc 7 ngày +30, 30 ngày +100).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Level Badge + XP + Progress Popover (Desktop & Tablet) */}
      <div className="relative hidden md:block">
        <button
          type="button"
          data-topbar-xp="true"
          onClick={() => setOpenPopover((p) => (p === 'xp' ? null : 'xp'))}
          title={`Cấp ${levelInfo.level} · ${levelInfo.totalXp.toLocaleString('vi-VN')} XP`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:bg-[var(--g-hover)] px-2 text-xs transition"
        >
          <span className="inline-flex items-center rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-white dark:text-white tabular-nums">
            Lv.{levelInfo.level}
          </span>
          <span className="font-bold tabular-nums text-[var(--ink)]">
            {profile.xp.toLocaleString('vi-VN')}
          </span>
          <span className="text-[11px] font-medium text-[var(--ink-muted)]">XP</span>
          {xpBoostRemainingSec > 0 && (
            <span
              data-topbar-xp-boost="true"
              className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 tabular-nums"
            >
              <Zap className="h-2.5 w-2.5" />
              2x {formatBoostCountdown(xpBoostRemainingSec)}
            </span>
          )}
        </button>

        {openPopover === 'xp' && (
          <div className="absolute right-0 top-10 z-50 w-68 rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-3.5 shadow-lg space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--ink)]">
                  Cấp {levelInfo.level} · {levelInfo.title}
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {levelInfo.xpIntoLevel.toLocaleString('vi-VN')} /{' '}
                  {levelInfo.xpForNextLevel.toLocaleString('vi-VN')} XP tới Lv.{levelInfo.level + 1}
                </p>
              </div>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                {levelInfo.progressPct}%
              </span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--g-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] pt-1 border-t border-[var(--border)] tabular-nums">
              <span>Mục tiêu hôm nay</span>
              <span className="font-semibold text-[var(--ink)]">
                {profile.todayWordsStudied}/{profile.dailyGoal} từ
              </span>
            </div>

            {xpBoostRemainingSec > 0 && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 px-2.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-amber-800 dark:text-amber-200 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5" />
                  Đang nhân đôi XP
                </span>
                <span>{formatBoostCountdown(xpBoostRemainingSec)}</span>
              </div>
            )}

            <Link
              to="/quests"
              onClick={() => setOpenPopover(null)}
              className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--g-alt)] hover:border-blue-500 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] transition"
            >
              <span>Mở trung tâm Nhiệm vụ &amp; Túi đồ</span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </Link>
          </div>
        )}
      </div>

      {/* 3. Diamond Balance Pill (Click -> /quests) */}
      <Link
        to="/quests"
        data-topbar-diamonds="true"
        title="Kim cương — Mở Nhiệm vụ & Cửa hàng vật phẩm"
        className="relative inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:border-blue-500 hover:bg-[var(--g-hover)] px-2 text-xs font-bold tabular-nums text-[var(--ink)] transition"
      >
        <DiamondIcon className="h-4 w-4" />
        <span>{diamonds.toLocaleString('vi-VN')}</span>
        {claimableQuestsCount > 0 && (
          <span
            aria-label={`${claimableQuestsCount} nhiệm vụ chờ nhận thưởng`}
            className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white"
          >
            {claimableQuestsCount}
          </span>
        )}
      </Link>
    </div>
  );
};

export const RewardToastStack: React.FC = () => {
  const { toasts } = useGamification();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[85] flex flex-col items-end gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-reward-toast flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--g-surface)]/95 backdrop-blur-md px-3.5 py-2 shadow-lg text-xs font-semibold text-[var(--ink)]"
        >
          {typeof t.xp === 'number' && t.xp > 0 && (
            <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 tabular-nums">
              <Sparkles className="h-3.5 w-3.5" />+{t.xp} XP
            </span>
          )}
          {typeof t.diamonds === 'number' && t.diamonds > 0 && (
            <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 tabular-nums">
              <DiamondIcon className="h-3.5 w-3.5" />+{t.diamonds}
            </span>
          )}
          {t.itemLabel && (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              {t.itemLabel}
            </span>
          )}
          {t.message && <span className="text-[var(--ink-2)] font-medium">{t.message}</span>}
        </div>
      ))}
    </div>
  );
};
