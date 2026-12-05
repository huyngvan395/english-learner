export type CommunityCategory = 'qa' | 'score' | 'tips' | 'vocab' | 'buddy';

export type CommunityFilterTab = 'all' | 'following' | CommunityCategory;

export type CommunitySortMode = 'newest' | 'popular';

export type PostAttachmentType = 'none' | 'test_result' | 'question_ref';

export interface TestResultAttachment {
  testId: string;
  testTitle: string;
  mode: 'full' | 'mini' | 'custom';
  totalScore: number | null;
  listeningScore: number | null;
  readingScore: number | null;
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
  elapsedSeconds?: number;
}

export interface QuestionRefAttachment {
  testId: string;
  testTitle?: string;
  questionNumber: number;
  part: number;
  excerpt?: string;
}

export type PostAttachmentData =
  | Record<string, never>
  | TestResultAttachment
  | QuestionRefAttachment;

export interface CommunityUserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  bio_html?: string | null;
  target_goal: string;
  streak_days: number;
  xp: number;
  diamonds?: number;
  level?: number;
  weekly_xp?: number;
  monthly_xp?: number;
  rank_badge?: string | null;
  tests_completed: number;
  is_public: boolean;
  created_at: string;
  updated_at?: string;
  followers_count?: number;
  following_count?: number;
  is_following?: boolean;
}

export interface CommunityPost {
  id: string;
  author_id: string;
  category: CommunityCategory;
  title: string;
  content: string;
  content_format?: 'html' | 'markdown';
  group_id?: string | null;
  attachment_type: PostAttachmentType;
  attachment_data: Record<string, unknown>;
  likes_count: number;
  comments_count: number;
  accepted_comment_id: string | null;
  created_at: string;
  updated_at?: string;
  author?: CommunityUserProfile;
  viewer_has_liked?: boolean;
  viewer_has_bookmarked?: boolean;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  likes_count: number;
  created_at: string;
  author?: CommunityUserProfile;
  viewer_has_liked?: boolean;
  replies?: CommunityComment[];
}

export interface QuestionDiscussion {
  id: string;
  test_id: string;
  question_number: number;
  author_id: string;
  content: string;
  likes_count: number;
  created_at: string;
  author?: CommunityUserProfile;
  viewer_has_liked?: boolean;
}

export type CommunityNotificationType = 'reply' | 'like' | 'follow' | 'accepted';

export interface CommunityNotification {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: CommunityNotificationType;
  entity_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
  actor?: Pick<CommunityUserProfile, 'id' | 'display_name' | 'avatar_url'>;
}

export interface CategoryMeta {
  id: CommunityCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const COMMUNITY_CATEGORIES: CategoryMeta[] = [
  {
    id: 'qa',
    label: 'Hỏi bài khó',
    shortLabel: 'Hỏi đáp',
    description: 'Thắc mắc ngữ pháp, từ vựng hoặc câu hỏi khó trong đề ETS',
  },
  {
    id: 'score',
    label: 'Khoe điểm',
    shortLabel: 'Khoe điểm',
    description: 'Chia sẻ kết quả luyện đề và cột mốc điểm số mới đạt được',
  },
  {
    id: 'tips',
    label: 'Kinh nghiệm',
    shortLabel: 'Kinh nghiệm',
    description: 'Chiến thuật phân bổ thời gian, mẹo nghe và đọc hiểu thực chiến',
  },
  {
    id: 'vocab',
    label: 'Từ vựng',
    shortLabel: 'Từ vựng',
    description: 'Tổng hợp cụm từ hay gặp, paraphrase và bẫy ngữ nghĩa',
  },
  {
    id: 'buddy',
    label: 'Tìm bạn học',
    shortLabel: 'Tìm bạn học',
    description: 'Kết nối bạn đồng hành cùng mục tiêu điểm và lịch ôn tập',
  },
];

export const TARGET_GOAL_PRESETS = [
  'TOEIC 550+',
  'TOEIC 650+',
  'TOEIC 750+',
  'TOEIC 850+',
  'TOEIC 900+',
  'IELTS 6.5+',
  'IELTS 7.5+',
];

export function getCategoryMeta(category: CommunityCategory): CategoryMeta {
  return (
    COMMUNITY_CATEGORIES.find((c) => c.id === category) || {
      id: 'qa',
      label: 'Hỏi bài khó',
      shortLabel: 'Hỏi đáp',
      description: '',
    }
  );
}

export function formatRelativeTimeVi(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return 'Vừa xong';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  const date = new Date(ts);
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}/${date.getFullYear()}`;
}

export function getInitials(name?: string | null): string {
  const cleaned = (name || 'HV').trim();
  if (!cleaned) return 'HV';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}


// ============================================================================
// PHASE 2 TYPES — STUDY GROUPS, POMODORO ROOMS & DIRECT MESSAGES
// ============================================================================
export type GroupCoverColor = 'blue' | 'slate' | 'zinc' | 'emerald';

export interface StudyGroup {
  id: string;
  slug: string;
  name: string;
  description: string;
  goal_tag: string;
  cover_color: GroupCoverColor;
  creator_id: string | null;
  members_count: number;
  created_at: string;
  is_member?: boolean;
  member_role?: 'admin' | 'member';
}

export interface StudyGroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: string;
  profile?: CommunityUserProfile;
}

export type StudyRoomType = 'study' | 'speaking';

export interface StudyRoom {
  id: string;
  name: string;
  topic: string;
  room_type: StudyRoomType;
  is_private: boolean;
  max_participants: number;
  pomodoro_minutes: 25 | 50;
  break_minutes: 5 | 10;
  is_active: boolean;
  creator_id: string | null;
  created_at: string;
  online_count?: number;
}

export interface StudyRoomMessage {
  id: string;
  room_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: Pick<CommunityUserProfile, 'id' | 'display_name' | 'avatar_url' | 'target_goal'>;
}

export interface RoomPresenceParticipant {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  target_goal: string;
  session_goal: string;
  joined_at: string;
}

export interface PomodoroSyncState {
  phase: 'focus' | 'break';
  isRunning: boolean;
  remainingSeconds: number;
  updatedAt: number; // Date.now() ms when state was emitted
  updatedBy?: string;
}

export interface DirectConversation {
  id: string;
  user_a_id: string;
  user_b_id: string;
  last_message_text: string;
  last_message_at: string;
  created_at: string;
  other_user?: CommunityUserProfile;
  unread_count?: number;
}

export interface DirectMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}
