export type DiamondSource =
  | 'question_correct'
  | 'vocab_mastered'
  | 'full_test'
  | 'battle_win'
  | 'battle_play'
  | 'streak_daily'
  | 'streak_milestone'
  | 'quest_claim'
  | 'leaderboard_reward'
  | 'shop_purchase';

export interface DiamondTransaction {
  id: string;
  source: DiamondSource;
  amount: number; // positive = earn, negative = spend
  description: string;
  created_at: string;
}

export type InventoryItemId =
  | 'streak_freeze'
  | 'xp_boost_2x'
  | 'rain_shield'
  | 'battle_hint';

export interface InventoryItemDef {
  id: InventoryItemId;
  name: string;
  shortName: string;
  description: string;
  priceDiamonds: number;
  consumableMode: 'auto' | 'activate' | 'in_battle';
  accentClass: string;
}

export const INVENTORY_CATALOG: Record<InventoryItemId, InventoryItemDef> = {
  streak_freeze: {
    id: 'streak_freeze',
    name: 'Thẻ Đóng Băng Chuỗi',
    shortName: 'Đóng Băng Chuỗi',
    description: 'Tự động bảo vệ chuỗi Streak nếu bạn lỡ bận nghỉ 1 ngày mà không bị về 0.',
    priceDiamonds: 80,
    consumableMode: 'auto',
    accentClass: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60',
  },
  xp_boost_2x: {
    id: 'xp_boost_2x',
    name: 'Thẻ Nhân Đôi XP (30p)',
    shortName: 'Nhân Đôi XP',
    description: 'Kích hoạt ngay 30 phút nhân đôi toàn bộ XP nhận được từ học từ, luyện đề & đấu 1vs1.',
    priceDiamonds: 65,
    consumableMode: 'activate',
    accentClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60',
  },
  rain_shield: {
    id: 'rain_shield',
    name: 'Thẻ Khiên Mưa Từ',
    shortName: 'Khiên Mưa Từ',
    description: 'Tự động chặn 1 lần từ rơi chạm đáy trong chế độ Cơn mưa từ vựng 1vs1 mà không mất tim.',
    priceDiamonds: 45,
    consumableMode: 'in_battle',
    accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60',
  },
  battle_hint: {
    id: 'battle_hint',
    name: 'Thẻ Gợi Ý Siêu Tốc',
    shortName: 'Gợi Ý Siêu Tốc',
    description: 'Mở thêm 2 ký tự trong Gõ từ 1vs1 hoặc loại 2 đáp án sai trong Trắc nghiệm 1vs1.',
    priceDiamonds: 35,
    consumableMode: 'in_battle',
    accentClass: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60',
  },
};

export const INVENTORY_ORDER: InventoryItemId[] = [
  'streak_freeze',
  'xp_boost_2x',
  'rain_shield',
  'battle_hint',
];

export type QuestPeriod = 'daily' | 'weekly' | 'monthly';

export type QuestMetricKey =
  | 'vocab_studied'
  | 'questions_correct'
  | 'full_tests'
  | 'battles_played'
  | 'battles_won'
  | 'streak_active';

export interface QuestDef {
  id: string;
  period: QuestPeriod;
  title: string;
  description: string;
  metric: QuestMetricKey;
  target: number;
  rewardDiamonds: number;
  rewardXp: number;
  rewardItem?: { id: InventoryItemId; qty: number };
}

export const QUEST_DEFINITIONS: QuestDef[] = [
  // Daily (reset 00:00)
  {
    id: 'daily_streak',
    period: 'daily',
    title: 'Điểm danh giữ lửa hôm nay',
    description: 'Duy trì chuỗi học tập hằng ngày để không đứt mạch ghi nhớ.',
    metric: 'streak_active',
    target: 1,
    rewardDiamonds: 10,
    rewardXp: 30,
  },
  {
    id: 'daily_vocab_10',
    period: 'daily',
    title: 'Thuộc 10 từ vựng mới / SRS',
    description: 'Hoàn thành ôn tập hoặc đánh dấu thuộc 10 từ vựng trong ngày.',
    metric: 'vocab_studied',
    target: 10,
    rewardDiamonds: 15,
    rewardXp: 40,
  },
  {
    id: 'daily_questions_15',
    period: 'daily',
    title: 'Làm đúng 15 câu bài tập',
    description: 'Trả lời đúng 15 câu Reading, Listening, Ngữ pháp hoặc đề thi.',
    metric: 'questions_correct',
    target: 15,
    rewardDiamonds: 20,
    rewardXp: 50,
  },
  {
    id: 'daily_battle_1',
    period: 'daily',
    title: 'Tham gia 1 trận Đấu 1vs1',
    description: 'Hoàn thành trọn vẹn 1 trận đấu từ vựng 1vs1 ở bất kỳ chế độ nào.',
    metric: 'battles_played',
    target: 1,
    rewardDiamonds: 15,
    rewardXp: 40,
    rewardItem: { id: 'battle_hint', qty: 1 },
  },

  // Weekly (reset Monday 00:00)
  {
    id: 'weekly_vocab_60',
    period: 'weekly',
    title: 'Tích lũy 60 từ vựng trong tuần',
    description: 'Ôn tập đều đặn để mở rộng vốn từ mục tiêu suốt tuần.',
    metric: 'vocab_studied',
    target: 60,
    rewardDiamonds: 60,
    rewardXp: 150,
    rewardItem: { id: 'streak_freeze', qty: 1 },
  },
  {
    id: 'weekly_questions_80',
    period: 'weekly',
    title: 'Trả lời đúng 80 câu luyện tập',
    description: 'Củng cố phản xạ làm đề qua các phần Nghe, Đọc và Ngữ pháp.',
    metric: 'questions_correct',
    target: 80,
    rewardDiamonds: 75,
    rewardXp: 200,
  },
  {
    id: 'weekly_battle_win_3',
    period: 'weekly',
    title: 'Thắng 3 trận Đấu trường 1vs1',
    description: 'Giành chiến thắng trước đối thủ ở Trắc nghiệm, Gõ từ hoặc Cơn mưa từ.',
    metric: 'battles_won',
    target: 3,
    rewardDiamonds: 60,
    rewardXp: 160,
    rewardItem: { id: 'rain_shield', qty: 1 },
  },
  {
    id: 'weekly_full_test_1',
    period: 'weekly',
    title: 'Hoàn thành 1 đề Full Test',
    description: 'Nộp bài hoàn chỉnh ít nhất 1 đề thi tiêu chuẩn trong tuần.',
    metric: 'full_tests',
    target: 1,
    rewardDiamonds: 80,
    rewardXp: 250,
    rewardItem: { id: 'xp_boost_2x', qty: 1 },
  },

  // Monthly (reset 1st 00:00)
  {
    id: 'monthly_vocab_250',
    period: 'monthly',
    title: 'Chinh phục 250 từ vựng trong tháng',
    description: 'Cột mốc bền bỉ giúp nâng rõ rệt tốc độ đọc hiểu và nghe.',
    metric: 'vocab_studied',
    target: 250,
    rewardDiamonds: 200,
    rewardXp: 500,
    rewardItem: { id: 'xp_boost_2x', qty: 2 },
  },
  {
    id: 'monthly_full_test_4',
    period: 'monthly',
    title: 'Hoàn thành 4 đề Full Test trong tháng',
    description: 'Duy trì nhịp thi thử 1 đề/tuần để ổn định phong độ phòng thi.',
    metric: 'full_tests',
    target: 4,
    rewardDiamonds: 250,
    rewardXp: 600,
    rewardItem: { id: 'streak_freeze', qty: 2 },
  },
  {
    id: 'monthly_battle_win_12',
    period: 'monthly',
    title: 'Giành 12 chiến thắng Đấu 1vs1',
    description: 'Khẳng định phản xạ từ vựng thuộc nhóm dẫn đầu Đấu trường.',
    metric: 'battles_won',
    target: 12,
    rewardDiamonds: 220,
    rewardXp: 550,
    rewardItem: { id: 'rain_shield', qty: 2 },
  },
];

export const DAILY_DIAMOND_CAPS = {
  question_correct: { perAction: 1, dailyMaxDiamonds: 60, label: 'Đúng câu bài tập mới (+1/câu)' },
  vocab_mastered: { perAction: 2, dailyMaxDiamonds: 40, label: 'Thuộc từ vựng / ôn SRS (+2/từ)' },
  full_test: { perAction: 25, dailyMaxCount: 2, label: 'Hoàn thành Full Test >= 50% (+25/đề, tối đa 2 đề/ngày)' },
  battle: { winAmount: 15, playAmount: 5, dailyMaxCount: 5, label: 'Đấu 1vs1 (Thắng +15, Chơi +5, tối đa 5 trận/ngày)' },
  streak_daily: { perAction: 10, milestone7: 30, milestone30: 100, label: 'Giữ chuỗi Streak (+10/ngày, mốc 7d +30, 30d +100)' },
} as const;

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
}

export function calculateLevelInfo(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let level = 1;
  let remaining = safeXp;

  // Clean progressive curve: Lv1->2 = 150 XP, Lv2->3 = 200 XP, +50 XP per level
  while (level < 99) {
    const needed = 150 + (level - 1) * 50;
    if (remaining < needed) {
      const progressPct = Math.min(100, Math.round((remaining / needed) * 100));
      return {
        level,
        title: getLevelTitle(level),
        totalXp: safeXp,
        xpIntoLevel: remaining,
        xpForNextLevel: needed,
        progressPct,
      };
    }
    remaining -= needed;
    level += 1;
  }

  return {
    level: 99,
    title: 'Huyền thoại Ngôn ngữ',
    totalXp: safeXp,
    xpIntoLevel: remaining,
    xpForNextLevel: 5000,
    progressPct: 100,
  };
}

export function getLevelTitle(level: number): string {
  if (level >= 30) return 'Bậc thầy Ngôn ngữ';
  if (level >= 20) return 'Chiến binh Chinh phục';
  if (level >= 12) return 'Chuyên gia Luyện đề';
  if (level >= 6) return 'Học viên Kỷ luật';
  return 'Người khởi hành';
}

export interface LeaderboardRewardTier {
  id: 'top1' | 'top2_3' | 'top4_5' | 'top6_10';
  rankRange: string;
  badgeLabel: string;
  weeklyDiamonds: number;
  monthlyDiamonds: number;
  extras: string[];
  items: { id: InventoryItemId; qty: number }[];
}

export const LEADERBOARD_REWARD_TIERS: LeaderboardRewardTier[] = [
  {
    id: 'top1',
    rankRange: 'Top 1',
    badgeLabel: 'Vương miện Độc quyền',
    weeklyDiamonds: 300,
    monthlyDiamonds: 1000,
    extras: ['Huy hiệu Vương miện Top 1', '2x Thẻ Nhân Đôi XP', '1 Rương Huyền Thoại'],
    items: [
      { id: 'xp_boost_2x', qty: 2 },
      { id: 'streak_freeze', qty: 1 },
      { id: 'rain_shield', qty: 1 },
    ],
  },
  {
    id: 'top2_3',
    rankRange: 'Top 2–3',
    badgeLabel: 'Hào quang Bạc / Đồng',
    weeklyDiamonds: 180,
    monthlyDiamonds: 600,
    extras: ['Huy hiệu Hào quang Bạc/Đồng', '1 Rương Sử Thi', '1 Thẻ Đóng Băng Chuỗi'],
    items: [
      { id: 'streak_freeze', qty: 1 },
      { id: 'xp_boost_2x', qty: 1 },
    ],
  },
  {
    id: 'top4_5',
    rankRange: 'Top 4–5',
    badgeLabel: 'Huy hiệu Top 5',
    weeklyDiamonds: 100,
    monthlyDiamonds: 350,
    extras: ['Huy hiệu Top 5 nổi bật', '1 Thẻ Đóng Băng Chuỗi'],
    items: [{ id: 'streak_freeze', qty: 1 }],
  },
  {
    id: 'top6_10',
    rankRange: 'Top 6–10',
    badgeLabel: 'Huy hiệu Top 10',
    weeklyDiamonds: 50,
    monthlyDiamonds: 150,
    extras: ['Huy hiệu Top 10', '1 Thẻ Gợi Ý Siêu Tốc'],
    items: [{ id: 'battle_hint', qty: 1 }],
  },
];

export interface RewardToastItem {
  id: string;
  xp?: number;
  diamonds?: number;
  itemLabel?: string;
  message?: string;
}
