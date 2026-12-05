import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useApp } from './AppContext';
import { playComplete, playSave } from '../lib/soundEffects';
import {
  getActiveXpBoostUntil,
  setActiveXpBoostUntilStorage,
  setHasStreakFreezeHint,
  subscribeGamificationEvents,
} from '../lib/gamificationEvents';
import {
  calculateLevelInfo,
  DAILY_DIAMOND_CAPS,
  DiamondSource,
  DiamondTransaction,
  INVENTORY_CATALOG,
  InventoryItemId,
  LEADERBOARD_REWARD_TIERS,
  LevelInfo,
  QUEST_DEFINITIONS,
  QuestDef,
  QuestMetricKey,
  QuestPeriod,
  RewardToastItem,
} from '../types/gamification';
import {
  CrateOpenResult,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_OWNED_COSMETIC_IDS,
  getCosmeticById,
  MYSTERY_CRATES,
  MysteryCrateId,
  SHOP_COSMETIC_ITEMS,
  UserAvatarConfig,
} from '../types/avatar3d';
import {
  fetchOwnedCosmeticsFromCloud,
  fetchUserAvatarConfig,
  getLocalAvatarConfig,
  getLocalOwnedCosmetics,
  persistAvatarConfig,
  rollMysteryCrateItem,
  setLocalOwnedCosmetics,
  syncCloudOpenCrate,
  syncCloudPurchaseCosmetic,
} from '../services/shop3dService';

const STORAGE_KEY = 'tmh_gamification_state_v1';

interface PeriodBucket {
  periodKey: string;
  metrics: Record<QuestMetricKey, number>;
  claimedIds: string[];
}

interface DailyCapState {
  dateKey: string;
  questionDiamonds: number;
  vocabDiamonds: number;
  fullTestCount: number;
  battleCount: number;
  streakDailyClaimed: boolean;
  milestone7Claimed: boolean;
  milestone30Claimed: boolean;
  rewardedQuestionKeys: string[];
  rewardedWordIds: string[];
}

interface StoredGamificationState {
  diamonds: number;
  inventory: Record<InventoryItemId, number>;
  crateInventory: Record<MysteryCrateId, number>;
  activeXpBoostUntil: number | null;
  transactions: DiamondTransaction[];
  dailyCaps: DailyCapState;
  quests: Record<QuestPeriod, PeriodBucket>;
  claimedLeaderboardPeriods: string[];
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey(): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMon);
  return `W-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getMonthKey(): string {
  const d = new Date();
  return `M-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function createEmptyMetrics(streakDays = 1): Record<QuestMetricKey, number> {
  return {
    vocab_studied: 0,
    questions_correct: 0,
    full_tests: 0,
    battles_played: 0,
    battles_won: 0,
    streak_active: streakDays > 0 ? 1 : 0,
  };
}

function createFreshDailyCaps(dateKey: string): DailyCapState {
  return {
    dateKey,
    questionDiamonds: 0,
    vocabDiamonds: 0,
    fullTestCount: 0,
    battleCount: 0,
    streakDailyClaimed: false,
    milestone7Claimed: false,
    milestone30Claimed: false,
    rewardedQuestionKeys: [],
    rewardedWordIds: [],
  };
}

function createInitialState(streakDays = 1): StoredGamificationState {
  const today = getTodayKey();
  return {
    diamonds: 220,
    inventory: {
      streak_freeze: 1,
      xp_boost_2x: 1,
      rain_shield: 1,
      battle_hint: 2,
    },
    crateInventory: {
      crate_scholar: 1,
      crate_epic: 0,
      crate_legendary: 0,
    },
    activeXpBoostUntil: getActiveXpBoostUntil(),
    transactions: [
      {
        id: 'tx-welcome',
        source: 'streak_daily',
        amount: 220,
        description: 'Quà khởi đầu học viên & duy trì chuỗi học tập',
        created_at: new Date().toISOString(),
      },
    ],
    dailyCaps: createFreshDailyCaps(today),
    quests: {
      daily: { periodKey: today, metrics: createEmptyMetrics(streakDays), claimedIds: [] },
      weekly: { periodKey: getWeekKey(), metrics: createEmptyMetrics(streakDays), claimedIds: [] },
      monthly: { periodKey: getMonthKey(), metrics: createEmptyMetrics(streakDays), claimedIds: [] },
    },
    claimedLeaderboardPeriods: [],
  };
}

function normalizeStateForNow(raw: StoredGamificationState, streakDays: number): StoredGamificationState {
  const today = getTodayKey();
  const week = getWeekKey();
  const month = getMonthKey();

  const dailyCaps =
    raw.dailyCaps?.dateKey === today ? raw.dailyCaps : createFreshDailyCaps(today);

  const normalizeBucket = (bucket: PeriodBucket | undefined, key: string): PeriodBucket => {
    if (bucket && bucket.periodKey === key) {
      return {
        ...bucket,
        metrics: {
          ...createEmptyMetrics(streakDays),
          ...bucket.metrics,
          streak_active: Math.max(bucket.metrics?.streak_active || 0, streakDays > 0 ? 1 : 0),
        },
      };
    }
    return { periodKey: key, metrics: createEmptyMetrics(streakDays), claimedIds: [] };
  };

  const activeBoost =
    raw.activeXpBoostUntil && raw.activeXpBoostUntil > Date.now()
      ? raw.activeXpBoostUntil
      : null;

  return {
    diamonds: Number.isFinite(raw.diamonds) ? Math.max(0, Math.floor(raw.diamonds)) : 220,
    inventory: {
      streak_freeze: Math.max(0, Number(raw.inventory?.streak_freeze ?? 1)),
      xp_boost_2x: Math.max(0, Number(raw.inventory?.xp_boost_2x ?? 1)),
      rain_shield: Math.max(0, Number(raw.inventory?.rain_shield ?? 1)),
      battle_hint: Math.max(0, Number(raw.inventory?.battle_hint ?? 2)),
    },
    crateInventory: {
      crate_scholar: Math.max(0, Number(raw.crateInventory?.crate_scholar ?? 1)),
      crate_epic: Math.max(0, Number(raw.crateInventory?.crate_epic ?? 0)),
      crate_legendary: Math.max(0, Number(raw.crateInventory?.crate_legendary ?? 0)),
    },
    activeXpBoostUntil: activeBoost,
    transactions: Array.isArray(raw.transactions) ? raw.transactions.slice(0, 80) : [],
    dailyCaps,
    quests: {
      daily: normalizeBucket(raw.quests?.daily, today),
      weekly: normalizeBucket(raw.quests?.weekly, week),
      monthly: normalizeBucket(raw.quests?.monthly, month),
    },
    claimedLeaderboardPeriods: Array.isArray(raw.claimedLeaderboardPeriods)
      ? raw.claimedLeaderboardPeriods
      : [],
  };
}

function loadLocalGamification(streakDays: number): StoredGamificationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState(streakDays);
    return normalizeStateForNow(JSON.parse(raw) as StoredGamificationState, streakDays);
  } catch {
    return createInitialState(streakDays);
  }
}

export interface QuestViewItem {
  def: QuestDef;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

interface GamificationContextValue {
  diamonds: number;
  levelInfo: LevelInfo;
  inventory: Record<InventoryItemId, number>;
  crateInventory: Record<MysteryCrateId, number>;
  ownedCosmetics: string[];
  avatarConfig: UserAvatarConfig;
  activeXpBoostUntil: number | null;
  xpBoostRemainingSec: number;
  transactions: DiamondTransaction[];
  dailyCaps: DailyCapState;
  toasts: RewardToastItem[];
  claimableQuestsCount: number;
  getQuestsForPeriod: (period: QuestPeriod) => QuestViewItem[];
  claimQuest: (questId: string) => { ok: boolean; message: string };
  buyInventoryItem: (itemId: InventoryItemId) => { ok: boolean; message: string };
  purchaseCosmetic: (itemId: string) => { ok: boolean; message: string };
  openMysteryCrate: (
    crateId: MysteryCrateId,
    useOwnedCrate?: boolean
  ) => { ok: boolean; message: string; result?: CrateOpenResult };
  saveUserAvatarConfig: (
    nextConfig: UserAvatarConfig
  ) => Promise<{ ok: boolean; syncedCloud: boolean; message: string }>;
  activateXpBoost: () => { ok: boolean; message: string };
  consumeBattleItem: (itemId: 'rain_shield' | 'battle_hint') => boolean;
  recordBattleCompletion: (params: { won: boolean; modeLabel?: string }) => {
    diamondsEarned: number;
    capped: boolean;
  };
  claimLeaderboardReward: (params: {
    period: 'weekly' | 'monthly';
    periodKey: string;
    rank: number;
  }) => { ok: boolean; message: string; diamondsEarned: number };
  isLeaderboardPeriodClaimed: (periodKey: string) => boolean;
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<RewardToastItem, 'id'>) => void;
}

const GamificationContext = createContext<GamificationContextValue | null>(null);

let gamificationCloudReady: boolean | null = null;

async function isGamificationSchemaReady(): Promise<boolean> {
  if (!supabase) return false;
  if (gamificationCloudReady !== null) return gamificationCloudReady;
  try {
    const { error } = await supabase.from('diamond_transactions').select('id').limit(1);
    gamificationCloudReady = !error;
    return gamificationCloudReady;
  } catch {
    gamificationCloudReady = false;
    return false;
  }
}

export const GamificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { profile, addXp } = useApp();

  const [state, setState] = useState<StoredGamificationState>(() =>
    loadLocalGamification(profile.streak)
  );
  const [ownedCosmeticsRaw, setOwnedCosmeticsRaw] = useState<string[]>(() =>
    getLocalOwnedCosmetics()
  );
  const [avatarConfig, setAvatarConfig] = useState<UserAvatarConfig>(() =>
    getLocalAvatarConfig(user?.id)
  );
  const [toasts, setToasts] = useState<RewardToastItem[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const toastTimersRef = useRef<number[]>([]);
  const suppressNextXpToastRef = useRef(false);

  const levelInfo = useMemo(() => calculateLevelInfo(profile.xp), [profile.xp]);

  // Auto-include level-unlocked characters (e.g., Crystal Fox at Lv.5, Astro Bot at Lv.10)
  const ownedCosmetics = useMemo(() => {
    const set = new Set<string>([...DEFAULT_OWNED_COSMETIC_IDS, ...ownedCosmeticsRaw]);
    for (const item of SHOP_COSMETIC_ITEMS) {
      if (item.unlockLevel && levelInfo.level >= item.unlockLevel) {
        set.add(item.id);
      }
    }
    return Array.from(set);
  }, [ownedCosmeticsRaw, levelInfo.level]);

  // Hydrate avatar config & owned cosmetics from cloud on sign-in
  useEffect(() => {
    let active = true;
    const uid = user?.id;
    if (!uid) {
      setAvatarConfig(getLocalAvatarConfig(null));
      return;
    }
    void Promise.all([
      fetchUserAvatarConfig(uid, uid),
      fetchOwnedCosmeticsFromCloud(uid),
    ]).then(([cfg, owned]) => {
      if (!active) return;
      setAvatarConfig(cfg || DEFAULT_AVATAR_CONFIG);
      setOwnedCosmeticsRaw(owned);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const xpBoostRemainingSec = useMemo(() => {
    if (!state.activeXpBoostUntil) return 0;
    return Math.max(0, Math.ceil((state.activeXpBoostUntil - nowMs) / 1000));
  }, [state.activeXpBoostUntil, nowMs]);

  const pushToast = useCallback((toast: Omit<RewardToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
    toastTimersRef.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    return () => {
      for (const t of toastTimersRef.current) window.clearTimeout(t);
    };
  }, []);

  // Tick XP boost countdown every 1s only while active
  useEffect(() => {
    if (!state.activeXpBoostUntil || state.activeXpBoostUntil <= Date.now()) {
      setActiveXpBoostUntilStorage(null);
      return;
    }
    setActiveXpBoostUntilStorage(state.activeXpBoostUntil);
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (state.activeXpBoostUntil && current >= state.activeXpBoostUntil) {
        setActiveXpBoostUntilStorage(null);
        setState((prev) => ({ ...prev, activeXpBoostUntil: null }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.activeXpBoostUntil]);

  // Persist to localStorage & sync streak freeze hint for AppContext
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
    setHasStreakFreezeHint(state.inventory.streak_freeze);
  }, [state]);

  // Check if AppContext consumed a Streak Freeze on startup
  useEffect(() => {
    try {
      if (localStorage.getItem('tmh_streak_freeze_consumed_pending_v1') === '1') {
        localStorage.removeItem('tmh_streak_freeze_consumed_pending_v1');
        setState((prev) => ({
          ...prev,
          inventory: {
            ...prev.inventory,
            streak_freeze: Math.max(0, prev.inventory.streak_freeze - 1),
          },
        }));
        pushToast({
          message: 'Thẻ Đóng Băng Chuỗi đã bảo vệ chuỗi Streak của bạn!',
        });
      }
    } catch {
      // Ignore
    }
  }, [pushToast]);

  // Helper: best-effort cloud sync of diamonds, transaction, inventory
  const syncCloudTransaction = useCallback(
    async (tx: DiamondTransaction, nextDiamonds: number, nextBoostUntil: number | null) => {
      if (!supabase || !user?.id) return;
      const ready = await isGamificationSchemaReady();
      if (!ready) return;
      await Promise.allSettled([
        supabase.from('diamond_transactions').insert({
          user_id: user.id,
          source: tx.source,
          amount: tx.amount,
          description: tx.description,
        }),
        supabase
          .from('user_profiles')
          .update({
            diamonds: nextDiamonds,
            level: levelInfo.level,
            active_xp_boost_until: nextBoostUntil
              ? new Date(nextBoostUntil).toISOString()
              : null,
          })
          .eq('id', user.id),
      ]);
    },
    [user?.id, levelInfo.level]
  );

  const syncCloudInventory = useCallback(
    async (itemId: InventoryItemId, quantity: number) => {
      if (!supabase || !user?.id) return;
      const ready = await isGamificationSchemaReady();
      if (!ready) return;
      await supabase.from('user_inventory').upsert(
        {
          user_id: user.id,
          item_id: itemId,
          quantity: Math.max(0, quantity),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,item_id' }
      );
    },
    [user?.id]
  );

  // Sync initial cloud state once logged in (if Section 14 SQL is migrated)
  useEffect(() => {
    const uid = user?.id;
    if (!uid || !supabase) return;
    let active = true;
    const hydrate = async () => {
      const ready = await isGamificationSchemaReady();
      if (!ready || !active || !supabase) return;
      const [profileRes, invRes, txRes] = await Promise.all([
        supabase
          .from('user_profiles')
          .select('diamonds, active_xp_boost_until')
          .eq('id', uid)
          .maybeSingle(),
        supabase.from('user_inventory').select('item_id, quantity').eq('user_id', uid),
        supabase
          .from('diamond_transactions')
          .select('id, source, amount, description, created_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(40),
      ]);
      if (!active) return;

      setState((prev) => {
        const nextInv = { ...prev.inventory };
        if (Array.isArray(invRes.data) && invRes.data.length > 0) {
          for (const row of invRes.data) {
            const key = row.item_id as InventoryItemId;
            if (key in nextInv) {
              nextInv[key] = Math.max(nextInv[key], Number(row.quantity || 0));
            }
          }
        }
        const cloudDiamonds =
          typeof profileRes.data?.diamonds === 'number'
            ? Math.max(prev.diamonds, profileRes.data.diamonds)
            : prev.diamonds;
        const cloudBoostTs = profileRes.data?.active_xp_boost_until
          ? Date.parse(profileRes.data.active_xp_boost_until)
          : null;
        const nextBoost =
          cloudBoostTs && cloudBoostTs > Date.now()
            ? Math.max(prev.activeXpBoostUntil || 0, cloudBoostTs)
            : prev.activeXpBoostUntil;

        return {
          ...prev,
          diamonds: cloudDiamonds,
          inventory: nextInv,
          activeXpBoostUntil: nextBoost,
          transactions:
            Array.isArray(txRes.data) && txRes.data.length > 0
              ? (txRes.data as DiamondTransaction[])
              : prev.transactions,
        };
      });
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Daily streak reward (+10/day, 7d +30, 30d +100)
  useEffect(() => {
    if (profile.streak <= 0) return;
    const today = getTodayKey();
    setState((prev) => {
      const normalized = normalizeStateForNow(prev, profile.streak);
      const caps = { ...normalized.dailyCaps };
      let added = 0;
      const newTxs: DiamondTransaction[] = [];

      if (!caps.streakDailyClaimed) {
        caps.streakDailyClaimed = true;
        added += DAILY_DIAMOND_CAPS.streak_daily.perAction;
        newTxs.push({
          id: `tx-streak-${today}`,
          source: 'streak_daily',
          amount: DAILY_DIAMOND_CAPS.streak_daily.perAction,
          description: `Duy trì chuỗi Streak ngày ${profile.streak}`,
          created_at: new Date().toISOString(),
        });
      }

      if (profile.streak >= 7 && profile.streak % 7 === 0 && !caps.milestone7Claimed) {
        caps.milestone7Claimed = true;
        added += DAILY_DIAMOND_CAPS.streak_daily.milestone7;
        newTxs.push({
          id: `tx-streak7-${today}`,
          source: 'streak_milestone',
          amount: DAILY_DIAMOND_CAPS.streak_daily.milestone7,
          description: `Thưởng cột mốc chuỗi ${profile.streak} ngày liên tiếp`,
          created_at: new Date().toISOString(),
        });
      }

      if (profile.streak >= 30 && profile.streak % 30 === 0 && !caps.milestone30Claimed) {
        caps.milestone30Claimed = true;
        added += DAILY_DIAMOND_CAPS.streak_daily.milestone30;
        newTxs.push({
          id: `tx-streak30-${today}`,
          source: 'streak_milestone',
          amount: DAILY_DIAMOND_CAPS.streak_daily.milestone30,
          description: `Thưởng cột mốc huyền thoại ${profile.streak} ngày Streak`,
          created_at: new Date().toISOString(),
        });
      }

      if (added === 0) return normalized;

      const nextDiamonds = normalized.diamonds + added;
      for (const tx of newTxs) {
        void syncCloudTransaction(tx, nextDiamonds, normalized.activeXpBoostUntil);
      }

      return {
        ...normalized,
        diamonds: nextDiamonds,
        dailyCaps: caps,
        transactions: [...newTxs, ...normalized.transactions].slice(0, 80),
      };
    });
  }, [profile.streak, syncCloudTransaction]);

  // Subscribe to AppContext learning activity events (anti-farm diamond caps + quest progress + toasts)
  useEffect(() => {
    return subscribeGamificationEvents((event) => {
      if (event.type === 'xp_gained') {
        if (suppressNextXpToastRef.current) {
          suppressNextXpToastRef.current = false;
          return;
        }
        if (event.amount >= 5) {
          pushToast({
            xp: event.amount,
            message: event.boosted ? 'Nhân đôi XP đang kích hoạt' : undefined,
          });
        }
        return;
      }

      if (event.type === 'vocab_studied') {
        let earned = 0;
        setState((prev) => {
          const normalized = normalizeStateForNow(prev, profile.streak);
          const caps = { ...normalized.dailyCaps };
          const nextQuests = {
            daily: {
              ...normalized.quests.daily,
              metrics: {
                ...normalized.quests.daily.metrics,
                vocab_studied: normalized.quests.daily.metrics.vocab_studied + 1,
              },
            },
            weekly: {
              ...normalized.quests.weekly,
              metrics: {
                ...normalized.quests.weekly.metrics,
                vocab_studied: normalized.quests.weekly.metrics.vocab_studied + 1,
              },
            },
            monthly: {
              ...normalized.quests.monthly,
              metrics: {
                ...normalized.quests.monthly.metrics,
                vocab_studied: normalized.quests.monthly.metrics.vocab_studied + 1,
              },
            },
          };

          let nextDiamonds = normalized.diamonds;
          let nextTxs = normalized.transactions;
          const alreadyRewarded = caps.rewardedWordIds.includes(event.wordId);

          if (
            event.isNewOrMastered &&
            !alreadyRewarded &&
            caps.vocabDiamonds < DAILY_DIAMOND_CAPS.vocab_mastered.dailyMaxDiamonds
          ) {
            earned = Math.min(
              DAILY_DIAMOND_CAPS.vocab_mastered.perAction,
              DAILY_DIAMOND_CAPS.vocab_mastered.dailyMaxDiamonds - caps.vocabDiamonds
            );
            caps.vocabDiamonds += earned;
            caps.rewardedWordIds = [...caps.rewardedWordIds, event.wordId].slice(-120);
            nextDiamonds += earned;
            const tx: DiamondTransaction = {
              id: `tx-vocab-${Date.now()}`,
              source: 'vocab_mastered',
              amount: earned,
              description: 'Thuộc từ vựng mới / hoàn thành ôn SRS',
              created_at: new Date().toISOString(),
            };
            nextTxs = [tx, ...nextTxs].slice(0, 80);
            void syncCloudTransaction(tx, nextDiamonds, normalized.activeXpBoostUntil);
          }

          return {
            ...normalized,
            diamonds: nextDiamonds,
            dailyCaps: caps,
            quests: nextQuests,
            transactions: nextTxs,
          };
        });
        if (earned > 0) {
          pushToast({ diamonds: earned });
        }
        return;
      }

      if (event.type === 'question_correct') {
        const count = Math.max(1, event.count || 1);
        let earned = 0;
        setState((prev) => {
          const normalized = normalizeStateForNow(prev, profile.streak);
          const caps = { ...normalized.dailyCaps };
          const nextQuests = {
            daily: {
              ...normalized.quests.daily,
              metrics: {
                ...normalized.quests.daily.metrics,
                questions_correct: normalized.quests.daily.metrics.questions_correct + count,
              },
            },
            weekly: {
              ...normalized.quests.weekly,
              metrics: {
                ...normalized.quests.weekly.metrics,
                questions_correct: normalized.quests.weekly.metrics.questions_correct + count,
              },
            },
            monthly: {
              ...normalized.quests.monthly,
              metrics: {
                ...normalized.quests.monthly.metrics,
                questions_correct: normalized.quests.monthly.metrics.questions_correct + count,
              },
            },
          };

          let nextDiamonds = normalized.diamonds;
          let nextTxs = normalized.transactions;
          const alreadyRewarded = caps.rewardedQuestionKeys.includes(event.questionKey);

          if (
            !alreadyRewarded &&
            caps.questionDiamonds < DAILY_DIAMOND_CAPS.question_correct.dailyMaxDiamonds
          ) {
            earned = Math.min(
              count * DAILY_DIAMOND_CAPS.question_correct.perAction,
              DAILY_DIAMOND_CAPS.question_correct.dailyMaxDiamonds - caps.questionDiamonds
            );
            caps.questionDiamonds += earned;
            caps.rewardedQuestionKeys = [...caps.rewardedQuestionKeys, event.questionKey].slice(-200);
            nextDiamonds += earned;
            const tx: DiamondTransaction = {
              id: `tx-q-${Date.now()}`,
              source: 'question_correct',
              amount: earned,
              description:
                count > 1
                  ? `Trả lời đúng ${count} câu bài tập`
                  : 'Trả lời đúng 1 câu bài tập mới',
              created_at: new Date().toISOString(),
            };
            nextTxs = [tx, ...nextTxs].slice(0, 80);
            void syncCloudTransaction(tx, nextDiamonds, normalized.activeXpBoostUntil);
          }

          return {
            ...normalized,
            diamonds: nextDiamonds,
            dailyCaps: caps,
            quests: nextQuests,
            transactions: nextTxs,
          };
        });
        if (earned > 0) {
          pushToast({ diamonds: earned });
        }
        return;
      }

      if (event.type === 'full_test_completed') {
        let earned = 0;
        setState((prev) => {
          const normalized = normalizeStateForNow(prev, profile.streak);
          const caps = { ...normalized.dailyCaps };
          const nextQuests = {
            daily: {
              ...normalized.quests.daily,
              metrics: {
                ...normalized.quests.daily.metrics,
                full_tests: normalized.quests.daily.metrics.full_tests + 1,
              },
            },
            weekly: {
              ...normalized.quests.weekly,
              metrics: {
                ...normalized.quests.weekly.metrics,
                full_tests: normalized.quests.weekly.metrics.full_tests + 1,
              },
            },
            monthly: {
              ...normalized.quests.monthly,
              metrics: {
                ...normalized.quests.monthly.metrics,
                full_tests: normalized.quests.monthly.metrics.full_tests + 1,
              },
            },
          };

          let nextDiamonds = normalized.diamonds;
          let nextTxs = normalized.transactions;
          if (
            event.completionRatio >= 0.5 &&
            caps.fullTestCount < DAILY_DIAMOND_CAPS.full_test.dailyMaxCount
          ) {
            earned = DAILY_DIAMOND_CAPS.full_test.perAction;
            caps.fullTestCount += 1;
            nextDiamonds += earned;
            const tx: DiamondTransaction = {
              id: `tx-test-${Date.now()}`,
              source: 'full_test',
              amount: earned,
              description: 'Hoàn thành 1 đề Full Test (>= 50% số câu)',
              created_at: new Date().toISOString(),
            };
            nextTxs = [tx, ...nextTxs].slice(0, 80);
            void syncCloudTransaction(tx, nextDiamonds, normalized.activeXpBoostUntil);
          }

          return {
            ...normalized,
            diamonds: nextDiamonds,
            dailyCaps: caps,
            quests: nextQuests,
            transactions: nextTxs,
          };
        });
        if (earned > 0) {
          pushToast({ diamonds: earned, message: 'Thưởng hoàn thành Full Test' });
        }
      }
    });
  }, [profile.streak, pushToast, syncCloudTransaction]);

  const getQuestsForPeriod = useCallback(
    (period: QuestPeriod): QuestViewItem[] => {
      const bucket = state.quests[period];
      return QUEST_DEFINITIONS.filter((q) => q.period === period).map((def) => {
        const progress = Math.min(def.target, bucket.metrics[def.metric] || 0);
        const claimed = bucket.claimedIds.includes(def.id);
        return {
          def,
          progress,
          completed: progress >= def.target,
          claimed,
        };
      });
    },
    [state.quests]
  );

  const claimableQuestsCount = useMemo(() => {
    const periods: QuestPeriod[] = ['daily', 'weekly', 'monthly'];
    let count = 0;
    for (const p of periods) {
      for (const item of getQuestsForPeriod(p)) {
        if (item.completed && !item.claimed) count += 1;
      }
    }
    return count;
  }, [getQuestsForPeriod]);

  const claimQuest = useCallback(
    (questId: string): { ok: boolean; message: string } => {
      const def = QUEST_DEFINITIONS.find((q) => q.id === questId);
      if (!def) return { ok: false, message: 'Không tìm thấy nhiệm vụ.' };

      const bucket = state.quests[def.period];
      const progress = bucket.metrics[def.metric] || 0;
      if (progress < def.target) {
        return { ok: false, message: 'Bạn chưa hoàn thành đủ tiến độ nhiệm vụ này.' };
      }
      if (bucket.claimedIds.includes(def.id)) {
        return { ok: false, message: 'Bạn đã nhận thưởng nhiệm vụ này rồi.' };
      }

      const nextDiamonds = state.diamonds + def.rewardDiamonds;
      const nextInv = { ...state.inventory };
      if (def.rewardItem) {
        nextInv[def.rewardItem.id] = (nextInv[def.rewardItem.id] || 0) + def.rewardItem.qty;
        void syncCloudInventory(def.rewardItem.id, nextInv[def.rewardItem.id]);
      }

      const tx: DiamondTransaction = {
        id: `tx-quest-${def.id}-${Date.now()}`,
        source: 'quest_claim',
        amount: def.rewardDiamonds,
        description: `Nhận thưởng nhiệm vụ: ${def.title}`,
        created_at: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        diamonds: prev.diamonds + def.rewardDiamonds,
        inventory: nextInv,
        transactions: [tx, ...prev.transactions].slice(0, 80),
        quests: {
          ...prev.quests,
          [def.period]: {
            ...prev.quests[def.period],
            claimedIds: [...prev.quests[def.period].claimedIds, def.id],
          },
        },
      }));

      suppressNextXpToastRef.current = true;
      addXp(def.rewardXp);
      playComplete();
      pushToast({
        diamonds: def.rewardDiamonds,
        xp: def.rewardXp,
        itemLabel: def.rewardItem
          ? `+${def.rewardItem.qty} ${INVENTORY_CATALOG[def.rewardItem.id].shortName}`
          : undefined,
      });

      void syncCloudTransaction(tx, nextDiamonds, state.activeXpBoostUntil);
      if (supabase && user?.id) {
        void isGamificationSchemaReady().then((ready) => {
          if (!ready || !supabase) return;
          void supabase.from('user_quests').upsert(
            {
              user_id: user.id,
              quest_id: def.id,
              period: def.period,
              period_key: bucket.periodKey,
              progress: def.target,
              claimed_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,quest_id,period_key' }
          );
        });
      }

      return { ok: true, message: `Đã nhận +${def.rewardDiamonds} Kim cương & +${def.rewardXp} XP!` };
    },
    [state, addXp, pushToast, syncCloudTransaction, syncCloudInventory, user?.id]
  );

  const buyInventoryItem = useCallback(
    (itemId: InventoryItemId): { ok: boolean; message: string } => {
      const item = INVENTORY_CATALOG[itemId];
      if (!item) return { ok: false, message: 'Vật phẩm không tồn tại.' };
      if (state.diamonds < item.priceDiamonds) {
        return {
          ok: false,
          message: `Cần ${item.priceDiamonds} Kim cương để đổi ${item.name}.`,
        };
      }

      const nextDiamonds = state.diamonds - item.priceDiamonds;
      const nextQty = (state.inventory[itemId] || 0) + 1;
      const tx: DiamondTransaction = {
        id: `tx-buy-${itemId}-${Date.now()}`,
        source: 'shop_purchase',
        amount: -item.priceDiamonds,
        description: `Đổi 1 ${item.name}`,
        created_at: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        diamonds: prev.diamonds - item.priceDiamonds,
        inventory: { ...prev.inventory, [itemId]: (prev.inventory[itemId] || 0) + 1 },
        transactions: [tx, ...prev.transactions].slice(0, 80),
      }));

      playSave();
      pushToast({
        itemLabel: `+1 ${item.shortName}`,
        message: `Đã đổi bằng ${item.priceDiamonds} Kim cương`,
      });
      void syncCloudTransaction(tx, nextDiamonds, state.activeXpBoostUntil);
      void syncCloudInventory(itemId, nextQty);
      return { ok: true, message: `Đã thêm 1 ${item.name} vào túi đồ.` };
    },
    [state.diamonds, state.inventory, state.activeXpBoostUntil, pushToast, syncCloudTransaction, syncCloudInventory]
  );

  const purchaseCosmetic = useCallback(
    (itemId: string): { ok: boolean; message: string } => {
      const item = getCosmeticById(itemId);
      if (!item) return { ok: false, message: 'Vật phẩm không tồn tại.' };
      if (ownedCosmetics.includes(item.id)) {
        return { ok: false, message: 'Bạn đã sở hữu vật phẩm này rồi.' };
      }
      if (state.diamonds < item.priceDiamonds) {
        return {
          ok: false,
          message: `Cần ${item.priceDiamonds} Kim cương để sở hữu ${item.name}.`,
        };
      }

      const nextDiamonds = state.diamonds - item.priceDiamonds;
      const tx: DiamondTransaction = {
        id: `tx-cosmetic-${item.id}-${Date.now()}`,
        source: 'shop_purchase',
        amount: -item.priceDiamonds,
        description: `Mua trang bị 3D: ${item.name}`,
        created_at: new Date().toISOString(),
      };

      const nextOwned = Array.from(new Set([...ownedCosmeticsRaw, item.id]));
      setOwnedCosmeticsRaw(nextOwned);
      setLocalOwnedCosmetics(nextOwned);
      setState((prev) => ({
        ...prev,
        diamonds: Math.max(0, prev.diamonds - item.priceDiamonds),
        transactions: [tx, ...prev.transactions].slice(0, 80),
      }));

      playComplete();
      pushToast({
        itemLabel: item.name,
        message: 'Đã mở khóa trong Tủ đồ 3D!',
      });
      void syncCloudTransaction(tx, nextDiamonds, state.activeXpBoostUntil);
      void syncCloudPurchaseCosmetic(user?.id, item.id, item.priceDiamonds);
      return { ok: true, message: `Đã mua thành công "${item.name}"!` };
    },
    [
      ownedCosmetics,
      ownedCosmeticsRaw,
      state.diamonds,
      state.activeXpBoostUntil,
      pushToast,
      syncCloudTransaction,
      user?.id,
    ]
  );

  const openMysteryCrate = useCallback(
    (
      crateId: MysteryCrateId,
      useOwnedCrate = false
    ): { ok: boolean; message: string; result?: CrateOpenResult } => {
      const crate = MYSTERY_CRATES.find((c) => c.id === crateId);
      if (!crate) return { ok: false, message: 'Không tìm thấy rương.' };

      const ownedQty = state.crateInventory[crateId] || 0;
      const shouldConsumeOwned = useOwnedCrate && ownedQty > 0;
      const cost = shouldConsumeOwned ? 0 : crate.priceDiamonds;

      if (cost > 0 && state.diamonds < cost) {
        return {
          ok: false,
          message: `Cần ${crate.priceDiamonds} Kim cương để mở ${crate.name}.`,
        };
      }

      const rolled = rollMysteryCrateItem(crateId);
      const isDuplicate = ownedCosmetics.includes(rolled.id);
      const refundDiamonds = isDuplicate ? Math.round(rolled.priceDiamonds * 0.5) : 0;
      const nextDiamonds = Math.max(0, state.diamonds - cost + refundDiamonds);

      const txs: DiamondTransaction[] = [];
      if (cost > 0) {
        txs.push({
          id: `tx-crate-buy-${crateId}-${Date.now()}`,
          source: 'shop_purchase',
          amount: -cost,
          description: `Mở ${crate.name}`,
          created_at: new Date().toISOString(),
        });
      }
      if (refundDiamonds > 0) {
        txs.push({
          id: `tx-crate-refund-${rolled.id}-${Date.now() + 1}`,
          source: 'quest_claim',
          amount: refundDiamonds,
          description: `Hoàn 50% Kim cương trùng vật phẩm: ${rolled.name}`,
          created_at: new Date().toISOString(),
        });
      }

      if (!isDuplicate) {
        const nextOwned = Array.from(new Set([...ownedCosmeticsRaw, rolled.id]));
        setOwnedCosmeticsRaw(nextOwned);
        setLocalOwnedCosmetics(nextOwned);
      }

      setState((prev) => ({
        ...prev,
        diamonds: Math.max(0, prev.diamonds - cost + refundDiamonds),
        crateInventory: shouldConsumeOwned
          ? { ...prev.crateInventory, [crateId]: Math.max(0, (prev.crateInventory[crateId] || 0) - 1) }
          : prev.crateInventory,
        transactions: [...txs, ...prev.transactions].slice(0, 80),
      }));

      playComplete();
      pushToast({
        diamonds: refundDiamonds > 0 ? refundDiamonds : undefined,
        itemLabel: rolled.name,
        message: isDuplicate ? 'Vật phẩm trùng — Hoàn 50% Kim cương' : `Mở từ ${crate.name}`,
      });

      for (const tx of txs) {
        void syncCloudTransaction(tx, nextDiamonds, state.activeXpBoostUntil);
      }
      void syncCloudOpenCrate({
        userId: user?.id,
        crateId,
        costDiamonds: cost,
        rolledItemId: rolled.id,
        refundDiamonds,
      });

      return {
        ok: true,
        message: isDuplicate
          ? `Quay trúng "${rolled.name}" (đã có) — Hoàn lại +${refundDiamonds} Kim cương!`
          : `Chúc mừng! Bạn mở được "${rolled.name}"!`,
        result: {
          crateId,
          item: rolled,
          isDuplicate,
          refundDiamonds,
        },
      };
    },
    [
      state.crateInventory,
      state.diamonds,
      state.activeXpBoostUntil,
      ownedCosmetics,
      ownedCosmeticsRaw,
      pushToast,
      syncCloudTransaction,
      user?.id,
    ]
  );

  const saveUserAvatarConfig = useCallback(
    async (
      nextConfig: UserAvatarConfig
    ): Promise<{ ok: boolean; syncedCloud: boolean; message: string }> => {
      setAvatarConfig(nextConfig);
      const res = await persistAvatarConfig(user?.id, nextConfig);
      if (res.ok) {
        playSave();
        pushToast({
          itemLabel: 'Đã lưu diện mạo 3D',
          message: res.syncedCloud ? 'Đồng bộ lên Hồ sơ công khai' : 'Lưu cục bộ trên thiết bị',
        });
        return {
          ok: true,
          syncedCloud: res.syncedCloud,
          message: res.syncedCloud
            ? 'Đã lưu và đồng bộ diện mạo nhân vật 3D lên Hồ sơ!'
            : 'Đã lưu diện mạo nhân vật 3D (đăng nhập để đồng bộ lên đám mây).',
        };
      }
      return {
        ok: false,
        syncedCloud: false,
        message: res.error || 'Không thể lưu diện mạo 3D lúc này.',
      };
    },
    [user?.id, pushToast]
  );

  const activateXpBoost = useCallback((): { ok: boolean; message: string } => {
    if ((state.inventory.xp_boost_2x || 0) <= 0) {
      return { ok: false, message: 'Bạn chưa có Thẻ Nhân Đôi XP trong túi đồ.' };
    }
    const base =
      state.activeXpBoostUntil && state.activeXpBoostUntil > Date.now()
        ? state.activeXpBoostUntil
        : Date.now();
    const nextUntil = base + 30 * 60 * 1000;
    const nextQty = Math.max(0, (state.inventory.xp_boost_2x || 0) - 1);

    setActiveXpBoostUntilStorage(nextUntil);
    setNowMs(Date.now());
    setState((prev) => ({
      ...prev,
      activeXpBoostUntil: nextUntil,
      inventory: { ...prev.inventory, xp_boost_2x: nextQty },
    }));

    playComplete();
    pushToast({
      itemLabel: '2x XP (30 phút)',
      message: 'Đã kích hoạt Thẻ Nhân Đôi XP!',
    });

    void syncCloudInventory('xp_boost_2x', nextQty);
    if (supabase && user?.id) {
      void isGamificationSchemaReady().then((ready) => {
        if (!ready || !supabase) return;
        void supabase
          .from('user_profiles')
          .update({ active_xp_boost_until: new Date(nextUntil).toISOString() })
          .eq('id', user.id);
      });
    }
    return { ok: true, message: 'Đã kích hoạt 30 phút Nhân Đôi XP!' };
  }, [state.inventory.xp_boost_2x, state.activeXpBoostUntil, pushToast, syncCloudInventory, user?.id]);

  const consumeBattleItem = useCallback(
    (itemId: 'rain_shield' | 'battle_hint'): boolean => {
      if ((state.inventory[itemId] || 0) <= 0) return false;
      const nextQty = Math.max(0, (state.inventory[itemId] || 0) - 1);
      setState((prev) => ({
        ...prev,
        inventory: { ...prev.inventory, [itemId]: nextQty },
      }));
      void syncCloudInventory(itemId, nextQty);
      return true;
    },
    [state.inventory, syncCloudInventory]
  );

  const recordBattleCompletion = useCallback(
    (params: { won: boolean; modeLabel?: string }): { diamondsEarned: number; capped: boolean } => {
      const normalized = normalizeStateForNow(state, profile.streak);
      const capped = normalized.dailyCaps.battleCount >= DAILY_DIAMOND_CAPS.battle.dailyMaxCount;
      const diamondsEarned = capped
        ? 0
        : params.won
        ? DAILY_DIAMOND_CAPS.battle.winAmount
        : DAILY_DIAMOND_CAPS.battle.playAmount;

      const tx: DiamondTransaction | null =
        diamondsEarned > 0
          ? {
              id: `tx-battle-${Date.now()}`,
              source: (params.won ? 'battle_win' : 'battle_play') as DiamondSource,
              amount: diamondsEarned,
              description: params.won
                ? `Thắng trận Đấu trường 1vs1${params.modeLabel ? ` (${params.modeLabel})` : ''}`
                : `Hoàn thành trận Đấu trường 1vs1${params.modeLabel ? ` (${params.modeLabel})` : ''}`,
              created_at: new Date().toISOString(),
            }
          : null;

      const nextDiamonds = normalized.diamonds + diamondsEarned;

      setState((prev) => {
        const cur = normalizeStateForNow(prev, profile.streak);
        const bump = (bucket: PeriodBucket): PeriodBucket => ({
          ...bucket,
          metrics: {
            ...bucket.metrics,
            battles_played: bucket.metrics.battles_played + 1,
            battles_won: bucket.metrics.battles_won + (params.won ? 1 : 0),
          },
        });
        return {
          ...cur,
          diamonds: cur.diamonds + diamondsEarned,
          dailyCaps: {
            ...cur.dailyCaps,
            battleCount: cur.dailyCaps.battleCount + (diamondsEarned > 0 ? 1 : 0),
          },
          quests: {
            daily: bump(cur.quests.daily),
            weekly: bump(cur.quests.weekly),
            monthly: bump(cur.quests.monthly),
          },
          transactions: tx ? [tx, ...cur.transactions].slice(0, 80) : cur.transactions,
        };
      });

      if (tx) {
        pushToast({ diamonds: diamondsEarned });
        void syncCloudTransaction(tx, nextDiamonds, normalized.activeXpBoostUntil);
      }

      return { diamondsEarned, capped };
    },
    [state, profile.streak, pushToast, syncCloudTransaction]
  );

  const isLeaderboardPeriodClaimed = useCallback(
    (periodKey: string) => state.claimedLeaderboardPeriods.includes(periodKey),
    [state.claimedLeaderboardPeriods]
  );

  const claimLeaderboardReward = useCallback(
    (params: {
      period: 'weekly' | 'monthly';
      periodKey: string;
      rank: number;
    }): { ok: boolean; message: string; diamondsEarned: number } => {
      if (state.claimedLeaderboardPeriods.includes(params.periodKey)) {
        return { ok: false, message: 'Bạn đã nhận thưởng kỳ xếp hạng này rồi.', diamondsEarned: 0 };
      }
      if (params.rank < 1 || params.rank > 10) {
        return { ok: false, message: 'Cần lọt Top 10 để nhận thưởng bảng xếp hạng.', diamondsEarned: 0 };
      }

      const tier =
        params.rank === 1
          ? LEADERBOARD_REWARD_TIERS[0]
          : params.rank <= 3
          ? LEADERBOARD_REWARD_TIERS[1]
          : params.rank <= 5
          ? LEADERBOARD_REWARD_TIERS[2]
          : LEADERBOARD_REWARD_TIERS[3];

      const diamondsEarned =
        params.period === 'weekly' ? tier.weeklyDiamonds : tier.monthlyDiamonds;

      const nextInv = { ...state.inventory };
      for (const it of tier.items) {
        nextInv[it.id] = (nextInv[it.id] || 0) + it.qty;
        void syncCloudInventory(it.id, nextInv[it.id]);
      }

      const tx: DiamondTransaction = {
        id: `tx-lb-${params.periodKey}-${Date.now()}`,
        source: 'leaderboard_reward',
        amount: diamondsEarned,
        description: `Thưởng BXH ${params.period === 'weekly' ? 'Tuần' : 'Tháng'} (${tier.rankRange})`,
        created_at: new Date().toISOString(),
      };

      const nextDiamonds = state.diamonds + diamondsEarned;
      setState((prev) => ({
        ...prev,
        diamonds: prev.diamonds + diamondsEarned,
        inventory: nextInv,
        crateInventory: {
          ...prev.crateInventory,
          crate_legendary:
            prev.crateInventory.crate_legendary + (params.rank === 1 ? 1 : 0),
          crate_epic:
            prev.crateInventory.crate_epic + (params.rank >= 2 && params.rank <= 3 ? 1 : 0),
        },
        transactions: [tx, ...prev.transactions].slice(0, 80),
        claimedLeaderboardPeriods: [...prev.claimedLeaderboardPeriods, params.periodKey],
      }));

      playComplete();
      pushToast({
        diamonds: diamondsEarned,
        itemLabel: tier.badgeLabel,
        message: `Thưởng BXH ${params.period === 'weekly' ? 'Tuần' : 'Tháng'} (${tier.rankRange})`,
      });
      void syncCloudTransaction(tx, nextDiamonds, state.activeXpBoostUntil);

      if (supabase && user?.id) {
        void isGamificationSchemaReady().then((ready) => {
          if (!ready || !supabase) return;
          void supabase.from('leaderboard_rewards').upsert(
            {
              user_id: user.id,
              period: params.period,
              period_key: params.periodKey,
              rank_position: params.rank,
              diamonds_awarded: diamondsEarned,
              badge_code: tier.id,
              claimed_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,period,period_key' }
          );
        });
      }

      return {
        ok: true,
        message: `Đã nhận +${diamondsEarned} Kim cương và vật phẩm ${tier.rankRange}!`,
        diamondsEarned,
      };
    },
    [state, pushToast, syncCloudInventory, syncCloudTransaction, user?.id]
  );

  const value = useMemo<GamificationContextValue>(
    () => ({
      diamonds: state.diamonds,
      levelInfo,
      inventory: state.inventory,
      crateInventory: state.crateInventory,
      ownedCosmetics,
      avatarConfig,
      activeXpBoostUntil: state.activeXpBoostUntil,
      xpBoostRemainingSec,
      transactions: state.transactions,
      dailyCaps: state.dailyCaps,
      toasts,
      claimableQuestsCount,
      getQuestsForPeriod,
      claimQuest,
      buyInventoryItem,
      purchaseCosmetic,
      openMysteryCrate,
      saveUserAvatarConfig,
      activateXpBoost,
      consumeBattleItem,
      recordBattleCompletion,
      claimLeaderboardReward,
      isLeaderboardPeriodClaimed,
      dismissToast,
      pushToast,
    }),
    [
      state.diamonds,
      state.inventory,
      state.crateInventory,
      ownedCosmetics,
      avatarConfig,
      state.activeXpBoostUntil,
      state.transactions,
      state.dailyCaps,
      levelInfo,
      xpBoostRemainingSec,
      toasts,
      claimableQuestsCount,
      getQuestsForPeriod,
      claimQuest,
      buyInventoryItem,
      purchaseCosmetic,
      openMysteryCrate,
      saveUserAvatarConfig,
      activateXpBoost,
      consumeBattleItem,
      recordBattleCompletion,
      claimLeaderboardReward,
      isLeaderboardPeriodClaimed,
      dismissToast,
      pushToast,
    ]
  );

  return <GamificationContext.Provider value={value}>{children}</GamificationContext.Provider>;
};

export function useGamification(): GamificationContextValue {
  const ctx = useContext(GamificationContext);
  if (!ctx) {
    throw new Error('useGamification must be used inside GamificationProvider');
  }
  return ctx;
}
