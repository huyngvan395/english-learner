import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDefaultAccent, setDefaultAccent } from '../utils/speech';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

export type ExamTrack = 'toeic' | 'ielts' | 'general';
export type DailyMinutesGoal = 30 | 45 | 60 | 180;
export type FeedVisibility = 'none' | 'anonymous' | 'username';
export type EnglishAccentPref = 'en-US' | 'en-GB';

export interface UserPreferences {
  examTrack: ExamTrack;
  currentLevel: string;
  dailyMinutesGoal: DailyMinutesGoal;
  targetGoalLabel: string;
  englishAccent: EnglishAccentPref;
  allowAiSharing: boolean;
  feedVisibility: FeedVisibility;
  hideFromLeaderboard: boolean;
  hideOnlineStatus: boolean;
}

const SETTINGS_STORAGE_KEY = 'tmh_user_settings_v1';

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  examTrack: 'toeic',
  currentLevel: '550–784',
  dailyMinutesGoal: 30,
  targetGoalLabel: 'TOEIC 750',
  englishAccent: getDefaultAccent(),
  allowAiSharing: true,
  feedVisibility: 'username',
  hideFromLeaderboard: false,
  hideOnlineStatus: false,
};

export function minutesGoalToDailyWords(mins: DailyMinutesGoal): number {
  if (mins >= 180) return 80;
  if (mins >= 60) return 40;
  if (mins >= 45) return 30;
  return 20;
}

function readStoredPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_USER_PREFERENCES,
      ...parsed,
      englishAccent:
        parsed.englishAccent === 'en-GB' || parsed.englishAccent === 'en-US'
          ? parsed.englishAccent
          : getDefaultAccent(),
    };
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

export function isAiSharingAllowed(): boolean {
  return readStoredPreferences().allowAiSharing;
}

interface SettingsContextValue {
  prefs: UserPreferences;
  updatePrefs: (patch: Partial<UserPreferences>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences>(() => readStoredPreferences());

  // Sync accent into global speech engine immediately on mount & change
  useEffect(() => {
    setDefaultAccent(prefs.englishAccent);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage restriction
    }
  }, [prefs]);

  // Hydrate cloud user_settings when signed in
  useEffect(() => {
    const uid = user?.id;
    if (!uid || !supabase) return;
    let active = true;

    void (async () => {
      try {
        const { data } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', uid)
          .maybeSingle();
        if (!active || !data) return;
        setPrefs((prev) => ({
          ...prev,
          examTrack:
            data.exam_track === 'toeic' || data.exam_track === 'ielts' || data.exam_track === 'general'
              ? data.exam_track
              : prev.examTrack,
          currentLevel: typeof data.current_level === 'string' && data.current_level ? data.current_level : prev.currentLevel,
          dailyMinutesGoal:
            [30, 45, 60, 180].includes(Number(data.daily_minutes_goal))
              ? (Number(data.daily_minutes_goal) as DailyMinutesGoal)
              : prev.dailyMinutesGoal,
          targetGoalLabel:
            typeof data.target_goal_label === 'string' && data.target_goal_label
              ? data.target_goal_label
              : prev.targetGoalLabel,
          englishAccent:
            data.english_accent === 'en-GB' || data.english_accent === 'en-US'
              ? data.english_accent
              : prev.englishAccent,
          allowAiSharing:
            typeof data.allow_ai_sharing === 'boolean' ? data.allow_ai_sharing : prev.allowAiSharing,
          feedVisibility:
            data.feed_visibility === 'none' ||
            data.feed_visibility === 'anonymous' ||
            data.feed_visibility === 'username'
              ? data.feed_visibility
              : prev.feedVisibility,
          hideFromLeaderboard:
            typeof data.hide_from_leaderboard === 'boolean'
              ? data.hide_from_leaderboard
              : prev.hideFromLeaderboard,
          hideOnlineStatus:
            typeof data.hide_online_status === 'boolean'
              ? data.hide_online_status
              : prev.hideOnlineStatus,
        }));
      } catch {
        // Table may not be migrated yet — gracefully stay on localStorage
      }
    })();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const updatePrefs = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPrefs((prev) => {
        const next: UserPreferences = { ...prev, ...patch };
        if (patch.englishAccent) {
          setDefaultAccent(patch.englishAccent);
        }
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }

        // Best-effort cloud sync when signed in
        const uid = user?.id;
        if (uid && supabase) {
          void supabase
            .from('user_settings')
            .upsert(
              {
                user_id: uid,
                exam_track: next.examTrack,
                current_level: next.currentLevel,
                daily_minutes_goal: next.dailyMinutesGoal,
                target_goal_label: next.targetGoalLabel,
                english_accent: next.englishAccent,
                allow_ai_sharing: next.allowAiSharing,
                feed_visibility: next.feedVisibility,
                hide_from_leaderboard: next.hideFromLeaderboard,
                hide_online_status: next.hideOnlineStatus,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'user_id' }
            )
            .then(() => undefined, () => undefined);

          // Mirror target_goal & hide_from_leaderboard onto user_profiles
          if (
            patch.targetGoalLabel !== undefined ||
            patch.hideFromLeaderboard !== undefined
          ) {
            const profilePatch: Record<string, unknown> = {};
            if (patch.targetGoalLabel !== undefined) {
              profilePatch.target_goal = next.targetGoalLabel;
            }
            if (patch.hideFromLeaderboard !== undefined) {
              profilePatch.hide_from_leaderboard = next.hideFromLeaderboard;
            }
            void supabase
              .from('user_profiles')
              .update(profilePatch)
              .eq('id', uid)
              .then(() => undefined, () => undefined);
          }
        }
        return next;
      });
    },
    [user?.id]
  );

  return (
    <SettingsContext.Provider value={{ prefs, updatePrefs }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
