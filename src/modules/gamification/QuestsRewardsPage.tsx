import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  History,
  Shield,
  Snowflake,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useGamification } from '../../context/GamificationContext';
import {
  DAILY_DIAMOND_CAPS,
  INVENTORY_CATALOG,
  INVENTORY_ORDER,
  InventoryItemId,
  QuestPeriod,
} from '../../types/gamification';
import {
  DiamondIcon,
  getStreakTierLabel,
  StreakFlameIcon,
} from '../../components/GamificationStatusWidgets';

function getNextResetCountdown(period: QuestPeriod, nowMs: number): string {
  const now = new Date(nowMs);
  let target: Date;

  if (period === 'daily') {
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  } else if (period === 'weekly') {
    const day = now.getDay();
    const daysUntilMon = day === 0 ? 1 : 8 - day;
    target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilMon, 0, 0, 0);
  } else {
    target = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
  }

  const diffSec = Math.max(0, Math.floor((target.getTime() - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (days > 0) return `${days} ngày ${hours}g ${mins}p`;
  return `${hours}g ${mins}p`;
}

function formatBoostTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderItemIcon(id: InventoryItemId, className = 'h-5 w-5') {
  if (id === 'streak_freeze') return <Snowflake className={className} />;
  if (id === 'xp_boost_2x') return <Zap className={className} />;
  if (id === 'rain_shield') return <Shield className={className} />;
  return <Sparkles className={className} />;
}

export const QuestsRewardsPage: React.FC = () => {
  const { pathname } = useLocation();
  const { profile } = useApp();
  const {
    diamonds,
    levelInfo,
    inventory,
    xpBoostRemainingSec,
    transactions,
    dailyCaps,
    claimableQuestsCount,
    getQuestsForPeriod,
    claimQuest,
    buyInventoryItem,
    activateXpBoost,
  } = useGamification();

  const [mainTab, setMainTab] = useState<'quests' | 'inventory' | 'history'>(() =>
    pathname.startsWith('/inventory') ? 'inventory' : 'quests'
  );
  const [questPeriod, setQuestPeriod] = useState<QuestPeriod>('daily');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (pathname.startsWith('/inventory')) {
      setMainTab('inventory');
    }
  }, [pathname]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const showFeedback = (ok: boolean, text: string) => {
    setFeedback({ ok, text });
    window.setTimeout(() => {
      setFeedback((cur) => (cur?.text === text ? null : cur));
    }, 3200);
  };

  const quests = useMemo(() => getQuestsForPeriod(questPeriod), [getQuestsForPeriod, questPeriod]);
  const resetText = useMemo(() => getNextResetCountdown(questPeriod, nowMs), [questPeriod, nowMs]);

  const periodTabs: { id: QuestPeriod; label: string; resetLabel: string }[] = [
    { id: 'daily', label: 'Hằng ngày', resetLabel: 'Đặt lại lúc 00:00' },
    { id: 'weekly', label: 'Hằng tuần', resetLabel: 'Đặt lại Thứ 2' },
    { id: 'monthly', label: 'Hằng tháng', resetLabel: 'Đặt lại mùng 1' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--ink)]">
            Nhiệm vụ, Kim cương &amp; Túi vật phẩm
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Hoàn thành mục tiêu học tập hằng ngày, tích lũy Kim cương công bằng và trang bị thẻ hỗ trợ.
          </p>
        </div>

        {xpBoostRemainingSec > 0 && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 tabular-nums shrink-0">
            <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Nhân đôi XP đang chạy · {formatBoostTime(xpBoostRemainingSec)}</span>
          </div>
        )}
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>Số dư Kim cương</span>
            <DiamondIcon className="h-4 w-4" />
          </div>
          <p
            data-quests-diamond-balance="true"
            className="text-2xl font-bold tracking-tight text-[var(--ink)] tabular-nums"
          >
            {diamonds.toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">Dùng để đổi thẻ vật phẩm hỗ trợ</p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>Cấp độ hiện tại</span>
            <span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              Lv.{levelInfo.level}
            </span>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[var(--ink)] tabular-nums">
            {profile.xp.toLocaleString('vi-VN')} <span className="text-xs font-semibold text-[var(--ink-muted)]">XP</span>
          </p>
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-[var(--g-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <p className="text-[10px] text-[var(--ink-muted)] tabular-nums">
              {levelInfo.xpIntoLevel}/{levelInfo.xpForNextLevel} XP tới Lv.{levelInfo.level + 1}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>Chuỗi học tập</span>
            <StreakFlameIcon streak={profile.streak} className="h-4 w-4" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-[var(--ink)] tabular-nums">
            {profile.streak} <span className="text-xs font-semibold text-[var(--ink-muted)]">ngày</span>
          </p>
          <p className="text-[11px] text-[var(--ink-muted)] truncate">
            {getStreakTierLabel(profile.streak)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>Quà chờ nhận</span>
            <Gift className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold tracking-tight text-[var(--ink)] tabular-nums">
            {claimableQuestsCount}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)]">
            {claimableQuestsCount > 0
              ? 'Có nhiệm vụ đã hoàn thành!'
              : 'Học thêm để mở khóa phần thưởng'}
          </p>
        </div>
      </section>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--border)] overflow-x-auto no-scrollbar">
        <button
          type="button"
          data-quests-main-tab="quests"
          onClick={() => setMainTab('quests')}
          className={`shrink-0 inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition ${
            mainTab === 'quests'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Target className="h-4 w-4" />
          <span>Nhiệm vụ</span>
          {claimableQuestsCount > 0 && (
            <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {claimableQuestsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          data-quests-main-tab="inventory"
          onClick={() => setMainTab('inventory')}
          className={`shrink-0 inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition ${
            mainTab === 'inventory'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Backpack className="h-4 w-4" />
          <span>Túi đồ &amp; Cửa hàng thẻ</span>
        </button>

        <button
          type="button"
          data-quests-main-tab="history"
          onClick={() => setMainTab('history')}
          className={`shrink-0 inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition ${
            mainTab === 'history'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Lịch sử &amp; Hạn mức Kim cương</span>
        </button>
      </div>

      {/* Inline Feedback Notice */}
      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            feedback.ok
              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* ==================== TAB 1: QUESTS ==================== */}
      {mainTab === 'quests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-1 gap-1">
              {periodTabs.map((t) => {
                const count = getQuestsForPeriod(t.id).filter(
                  (q) => q.completed && !q.claimed
                ).length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-quest-period-tab={t.id}
                    onClick={() => setQuestPeriod(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      questPeriod === t.id
                        ? 'bg-blue-600 text-white dark:text-white'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>{t.label}</span>
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          questPeriod === t.id
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)] tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              <span>Làm mới sau:</span>
              <strong className="text-[var(--ink)]">{resetText}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quests.map(({ def, progress, completed, claimed }) => {
              const pct = Math.min(100, Math.round((progress / def.target) * 100));
              return (
                <div
                  key={def.id}
                  data-quest-card={def.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-sm font-bold text-[var(--ink)]">{def.title}</h3>
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                          {def.description}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[var(--ink-2)]">
                        {progress}/{def.target}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[var(--g-alt)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          claimed
                            ? 'bg-emerald-500'
                            : completed
                            ? 'bg-blue-600'
                            : 'bg-blue-600/80'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--g-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)] tabular-nums">
                        <DiamondIcon className="h-3.5 w-3.5" />+{def.rewardDiamonds}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--g-alt)] px-2 py-0.5 text-[11px] font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                        +{def.rewardXp} XP
                      </span>
                      {def.rewardItem && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          +{def.rewardItem.qty} {INVENTORY_CATALOG[def.rewardItem.id].shortName}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      data-quest-claim-btn={def.id}
                      disabled={!completed || claimed}
                      onClick={() => {
                        const res = claimQuest(def.id);
                        showFeedback(res.ok, res.message);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        claimed
                          ? 'border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : completed
                          ? 'bg-blue-600 hover:bg-blue-700 text-white dark:text-white'
                          : 'border border-[var(--border)] bg-[var(--g-alt)] text-[var(--ink-muted)] cursor-not-allowed'
                      }`}
                    >
                      {claimed ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Đã nhận</span>
                        </>
                      ) : completed ? (
                        <>
                          <Gift className="h-3.5 w-3.5" />
                          <span>Nhận thưởng</span>
                        </>
                      ) : (
                        <span>Chưa xong</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: INVENTORY & SHOP ==================== */}
      {mainTab === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-inventory-grid="true">
          {INVENTORY_ORDER.map((id) => {
            const def = INVENTORY_CATALOG[id];
            const owned = inventory[id] || 0;
            const canAfford = diamonds >= def.priceDiamonds;
            return (
              <div
                key={id}
                data-inventory-card={id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${def.accentClass}`}
                  >
                    {renderItemIcon(id, 'h-5 w-5')}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[var(--ink)]">{def.name}</h3>
                      <span
                        data-inventory-qty={id}
                        className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--g-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)] tabular-nums"
                      >
                        Đang có: {owned}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {def.description}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--ink-2)]">
                      {def.consumableMode === 'auto'
                        ? 'Tự động kích hoạt khi bạn bỏ lỡ 1 ngày học.'
                        : def.consumableMode === 'activate'
                        ? 'Kích hoạt thủ công ngay tại đây trước khi luyện tập.'
                        : 'Sử dụng trực tiếp trong Đấu trường Từ vựng 1vs1.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    data-buy-item-btn={id}
                    disabled={!canAfford}
                    onClick={() => {
                      const res = buyInventoryItem(id);
                      showFeedback(res.ok, res.message);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--g-main)] hover:border-blue-500 disabled:opacity-45 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition tabular-nums"
                  >
                    <span>Đổi ngay ·</span>
                    <DiamondIcon className="h-3.5 w-3.5" />
                    <span>{def.priceDiamonds}</span>
                  </button>

                  {id === 'xp_boost_2x' && (
                    <button
                      type="button"
                      data-activate-xp-boost-btn="true"
                      disabled={owned <= 0}
                      onClick={() => {
                        const res = activateXpBoost();
                        showFeedback(res.ok, res.message);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 px-3.5 py-2 text-xs font-semibold text-white dark:text-white transition"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Kích hoạt 30 phút</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 3: HISTORY & DAILY CAPS ==================== */}
      {mainTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Daily Anti-Farm Caps */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-[var(--ink)]">
                Hạn mức Kim cương hôm nay
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Cơ chế trần ngày giúp cân bằng kinh tế học tập và chống cày điểm lặp lại.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  label: DAILY_DIAMOND_CAPS.question_correct.label,
                  cur: dailyCaps.questionDiamonds,
                  max: DAILY_DIAMOND_CAPS.question_correct.dailyMaxDiamonds,
                  unit: 'Kim cương',
                },
                {
                  label: DAILY_DIAMOND_CAPS.vocab_mastered.label,
                  cur: dailyCaps.vocabDiamonds,
                  max: DAILY_DIAMOND_CAPS.vocab_mastered.dailyMaxDiamonds,
                  unit: 'Kim cương',
                },
                {
                  label: DAILY_DIAMOND_CAPS.full_test.label,
                  cur: dailyCaps.fullTestCount,
                  max: DAILY_DIAMOND_CAPS.full_test.dailyMaxCount,
                  unit: 'đề',
                },
                {
                  label: DAILY_DIAMOND_CAPS.battle.label,
                  cur: dailyCaps.battleCount,
                  max: DAILY_DIAMOND_CAPS.battle.dailyMaxCount,
                  unit: 'trận',
                },
              ].map((row) => {
                const pct = Math.min(100, Math.round((row.cur / row.max) * 100));
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--ink-2)]">{row.label}</span>
                      <span className="font-bold text-[var(--ink)] tabular-nums shrink-0">
                        {row.cur}/{row.max} {row.unit}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--g-alt)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 border-t border-[var(--border)] text-[11px] text-[var(--ink-muted)] leading-relaxed">
                {DAILY_DIAMOND_CAPS.streak_daily.label}.
              </div>
            </div>
          </div>

          {/* Ledger */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--g-surface)] p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-[var(--ink)]">
              Lịch sử thu chi Kim cương gần đây
            </h2>

            {transactions.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
                Chưa có giao dịch Kim cương nào.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {transactions.slice(0, 25).map((tx) => {
                  const isGain = tx.amount >= 0;
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                            isGain
                              ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-600 dark:text-emerald-400'
                              : 'border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isGain ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink)] truncate">
                            {tx.description}
                          </p>
                          <p className="text-[11px] text-[var(--ink-muted)]">
                            {new Date(tx.created_at).toLocaleString('vi-VN', {
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums shrink-0 ${
                          isGain
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isGain ? `+${tx.amount}` : tx.amount}
                        <DiamondIcon className="h-3.5 w-3.5" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
