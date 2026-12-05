export type GamificationActivityEvent =
  | { type: 'vocab_studied'; wordId: string; isNewOrMastered: boolean }
  | { type: 'question_correct'; questionKey: string; count?: number }
  | { type: 'full_test_completed'; testId: string; completionRatio: number }
  | { type: 'xp_gained'; amount: number; boosted: boolean };

type Listener = (event: GamificationActivityEvent) => void;

const listeners = new Set<Listener>();

export function emitGamificationEvent(event: GamificationActivityEvent): void {
  for (const fn of listeners) {
    try {
      fn(event);
    } catch {
      // Never break caller flow
    }
  }
}

export function subscribeGamificationEvents(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const XP_BOOST_UNTIL_STORAGE_KEY = 'tmh_active_xp_boost_until_v1';

export function getActiveXpBoostUntil(): number | null {
  try {
    const raw = localStorage.getItem(XP_BOOST_UNTIL_STORAGE_KEY);
    if (!raw) return null;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= Date.now()) return null;
    return ts;
  } catch {
    return null;
  }
}

export function setActiveXpBoostUntilStorage(untilTs: number | null): void {
  try {
    if (!untilTs || untilTs <= Date.now()) {
      localStorage.removeItem(XP_BOOST_UNTIL_STORAGE_KEY);
    } else {
      localStorage.setItem(XP_BOOST_UNTIL_STORAGE_KEY, String(untilTs));
    }
  } catch {
    // Ignore storage error
  }
}

export function isXpBoost2xActiveNow(): boolean {
  const ts = getActiveXpBoostUntil();
  return Boolean(ts && ts > Date.now());
}

const STREAK_FREEZE_FLAG_KEY = 'tmh_has_streak_freeze_v1';

export function setHasStreakFreezeHint(count: number): void {
  try {
    localStorage.setItem(STREAK_FREEZE_FLAG_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // Ignore
  }
}

export function consumeStreakFreezeHintIfAvailable(): boolean {
  try {
    const cur = Number(localStorage.getItem(STREAK_FREEZE_FLAG_KEY) || '0');
    if (cur > 0) {
      localStorage.setItem(STREAK_FREEZE_FLAG_KEY, String(cur - 1));
      localStorage.setItem('tmh_streak_freeze_consumed_pending_v1', '1');
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
}
