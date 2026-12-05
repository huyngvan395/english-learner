import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Gift,
  Loader2,
  Trophy,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { CommunityUserProfile } from '../../types/community';
import { LEADERBOARD_REWARD_TIERS } from '../../types/gamification';
import { fetchLeaderboardByPeriod } from '../../services/communityService';
import { useAuth } from '../../context/AuthContext';
import { useGamification } from '../../context/GamificationContext';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { CommunityAvatar } from './CommunityAvatar';
import { RankBadge } from '../../components/RankBadge';
import { DiamondIcon, StreakFlameIcon } from '../../components/GamificationStatusWidgets';

function getPeriodCountdown(period: 'weekly' | 'monthly', nowMs: number): string {
  const now = new Date(nowMs);
  let cutoff: Date;
  if (period === 'weekly') {
    const day = now.getDay();
    const daysToMon = day === 0 ? 1 : 8 - day;
    cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysToMon, 0, 0, 0);
  } else {
    cutoff = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
  }
  const diffSec = Math.max(0, Math.floor((cutoff.getTime() - nowMs) / 1000));
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  return `${d} ngày ${h}g ${m}p`;
}

function getCurrentPeriodKey(period: 'weekly' | 'monthly'): string {
  const d = new Date();
  if (period === 'monthly') {
    return `LB-M-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = copy.getDay();
  copy.setDate(copy.getDate() + (day === 0 ? -6 : 1 - day));
  return `LB-W-${copy.getFullYear()}-${String(copy.getMonth() + 1).padStart(2, '0')}-${String(copy.getDate()).padStart(2, '0')}`;
}

interface LeaderboardPanelProps {
  onRankMapLoaded?: (rankMap: Map<string, number>) => void;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({ onRankMapLoaded }) => {
  const { user } = useAuth();
  const { claimLeaderboardReward, isLeaderboardPeriodClaimed } = useGamification();

  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [members, setMembers] = useState<CommunityUserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [rewardsModalOpen, setRewardsModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claimNotice, setClaimNotice] = useState<string | null>(null);

  useBodyScrollLock(rewardsModalOpen);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void fetchLeaderboardByPeriod(period, 10).then((list) => {
      if (!active) return;
      setMembers(list);
      setLoading(false);
      if (period === 'weekly' && onRankMapLoaded) {
        const map = new Map<string, number>();
        list.forEach((m, idx) => map.set(m.id, idx + 1));
        onRankMapLoaded(map);
      }
    });
    return () => {
      active = false;
    };
  }, [period, onRankMapLoaded]);

  const countdown = useMemo(() => getPeriodCountdown(period, nowMs), [period, nowMs]);
  const periodKey = useMemo(() => getCurrentPeriodKey(period), [period]);
  const alreadyClaimed = isLeaderboardPeriodClaimed(periodKey);

  const myRank = useMemo(() => {
    if (!user) return null;
    const idx = members.findIndex((m) => m.id === user.id);
    return idx >= 0 ? idx + 1 : null;
  }, [members, user]);

  const getDisplayXp = (m: CommunityUserProfile) => {
    if (period === 'monthly') return m.monthly_xp ?? Math.round(m.xp * 1.35);
    return m.weekly_xp ?? m.xp;
  };

  return (
    <div
      data-leaderboard-panel="true"
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 space-y-3.5"
    >
      {/* Header + Rewards Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Bảng xếp hạng
          </h2>
        </div>

        <button
          type="button"
          data-leaderboard-rewards-btn="true"
          onClick={() => setRewardsModalOpen(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-blue-500 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 transition"
        >
          <Gift className="h-3.5 w-3.5" />
          <span>Cơ cấu thưởng</span>
        </button>
      </div>

      {/* Period Tabs (Weekly / Monthly) */}
      <div className="grid grid-cols-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-1 gap-1">
        <button
          type="button"
          data-leaderboard-tab="weekly"
          onClick={() => setPeriod('weekly')}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            period === 'weekly'
              ? 'bg-blue-600 text-white dark:text-white'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          Tuần này
        </button>
        <button
          type="button"
          data-leaderboard-tab="monthly"
          onClick={() => setPeriod('monthly')}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            period === 'monthly'
              ? 'bg-blue-600 text-white dark:text-white'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          Tháng này
        </button>
      </div>

      {/* Countdown + Top 1 Reward Teaser */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1016] px-3 py-2 text-[11px]">
        <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400 tabular-nums">
          <Clock className="h-3.5 w-3.5" />
          Chốt sau <strong className="text-zinc-800 dark:text-zinc-200">{countdown}</strong>
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-400 tabular-nums">
          Top 1: <DiamondIcon className="h-3.5 w-3.5" />
          {period === 'weekly' ? '300' : '1.000'}
        </span>
      </div>

      {/* Optional Claim Reward Banner if User is in Top 10 */}
      {myRank && myRank <= 10 && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-blue-800 dark:text-blue-200">
              Bạn đang giữ hạng #{myRank} ({period === 'weekly' ? 'Tuần' : 'Tháng'})
            </p>
            <p className="text-[10px] text-blue-700/80 dark:text-blue-300/80">
              Đủ điều kiện nhận thưởng Top 10 kỳ này
            </p>
          </div>
          <button
            type="button"
            disabled={alreadyClaimed}
            onClick={() => {
              const res = claimLeaderboardReward({ period, periodKey, rank: myRank });
              setClaimNotice(res.message);
            }}
            className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
              alreadyClaimed
                ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {alreadyClaimed ? <Check className="h-3 w-3" /> : <Gift className="h-3 w-3" />}
            <span>{alreadyClaimed ? 'Đã nhận' : 'Nhận quà'}</span>
          </button>
        </div>
      )}

      {claimNotice && (
        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
          {claimNotice}
        </p>
      )}

      {/* Ranked List (Top 10) */}
      {loading ? (
        <div className="py-6 flex justify-center">
          <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
        </div>
      ) : members.length === 0 ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Chưa có dữ liệu xếp hạng.</p>
      ) : (
        <ol className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {members.map((member, idx) => {
            const rank = idx + 1;
            const displayXp = getDisplayXp(member);
            return (
              <li key={member.id} className="py-2.5 first:pt-0 last:pb-0">
                <Link
                  to={`/profile/${member.id}`}
                  className="flex items-center gap-2.5 group"
                >
                  <span
                    className={`w-5 text-center text-xs font-bold tabular-nums shrink-0 ${
                      rank === 1
                        ? 'text-amber-600 dark:text-amber-400'
                        : rank <= 3
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {rank}
                  </span>
                  <CommunityAvatar
                    name={member.display_name}
                    avatarUrl={member.avatar_url}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition">
                        {member.display_name}
                      </p>
                      <RankBadge rank={rank} compact />
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums flex items-center gap-1.5 mt-0.5">
                      <span>{member.tests_completed} đề</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <StreakFlameIcon streak={member.streak_days} className="h-3 w-3" />
                        {member.streak_days}d
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                    {displayXp.toLocaleString('vi-VN')} XP
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {/* Rewards Structure Modal */}
      {rewardsModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/60 backdrop-blur-[2px] p-4 overscroll-none"
            onClick={() => setRewardsModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Cơ cấu giải thưởng Bảng xếp hạng"
              data-leaderboard-rewards-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] shadow-2xl overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-[var(--ink)]">
                    Cơ cấu giải thưởng BXH Tuần &amp; Tháng (Top 1–10)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRewardsModalOpen(false)}
                  aria-label="Đóng"
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-3">
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Mỗi kỳ chốt bảng (00:00 Thứ 2 hằng tuần và 00:00 mùng 1 hằng tháng), học viên thuộc{' '}
                  <strong className="text-[var(--ink)]">Top 1–10</strong> sẽ được trao Huy hiệu danh dự,
                  Kim cương và Thẻ vật phẩm trực tiếp vào tài khoản.
                </p>

                <div className="space-y-2.5">
                  {LEADERBOARD_REWARD_TIERS.map((tier, idx) => (
                    <div
                      key={tier.id}
                      data-reward-tier={tier.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--g-main)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <RankBadge rank={idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 4 : 6} />
                          <span className="text-xs font-bold text-[var(--ink)]">
                            {tier.rankRange} · {tier.badgeLabel}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[var(--ink-muted)]">Thưởng Tuần</span>
                          <span className="inline-flex items-center gap-1 font-bold text-[var(--ink)] tabular-nums">
                            <DiamondIcon className="h-3.5 w-3.5" />
                            {tier.weeklyDiamonds.toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--g-surface)] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[var(--ink-muted)]">Thưởng Tháng</span>
                          <span className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                            <DiamondIcon className="h-3.5 w-3.5" />
                            {tier.monthlyDiamonds.toLocaleString('vi-VN')}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {tier.extras.map((ex) => (
                          <span
                            key={ex}
                            className="rounded-md border border-[var(--border)] bg-[var(--g-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-2)]"
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
