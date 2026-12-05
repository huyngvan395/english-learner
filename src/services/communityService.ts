import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { isPhase2SchemaReady } from './communityPhase2Service';
import {
  CommunityCategory,
  CommunityComment,
  CommunityFilterTab,
  CommunityNotification,
  CommunityPost,
  CommunitySortMode,
  CommunityUserProfile,
  PostAttachmentType,
  QuestionDiscussion,
} from '../types/community';

type SchemaState = 'unknown' | 'ready' | 'missing';

let cachedSchemaState: SchemaState = isSupabaseConfigured && supabase ? 'unknown' : 'missing';
let probePromise: Promise<boolean> | null = null;

export async function isCommunitySchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    cachedSchemaState = 'missing';
    return false;
  }
  if (cachedSchemaState === 'ready') return true;
  if (cachedSchemaState === 'missing') return false;

  if (!probePromise) {
    probePromise = (async () => {
      try {
        const { error, status } = await supabase
          .from('community_posts')
          .select('id')
          .limit(1);
        if (error || (typeof status === 'number' && status >= 400)) {
          cachedSchemaState = 'missing';
          return false;
        }
        // Also verify user_profiles exists
        const profileProbe = await supabase
          .from('user_profiles')
          .select('id')
          .limit(1);
        if (
          profileProbe.error ||
          (typeof profileProbe.status === 'number' && profileProbe.status >= 400)
        ) {
          cachedSchemaState = 'missing';
          return false;
        }
        cachedSchemaState = 'ready';
        return true;
      } catch {
        cachedSchemaState = 'missing';
        return false;
      } finally {
        probePromise = null;
      }
    })();
  }
  return probePromise;
}

export function getCachedCommunitySchemaMode(): 'live' | 'preview' {
  return cachedSchemaState === 'ready' ? 'live' : 'preview';
}

// ============================================================================
// SAMPLE PREVIEW DATASET (chỉ dùng khi Supabase chưa cấu hình hoặc chưa chạy SQL)
// ============================================================================
const nowMs = Date.now();
const hoursAgo = (h: number) => new Date(nowMs - h * 3600_000).toISOString();

const PREVIEW_PROFILES: CommunityUserProfile[] = [
  {
    id: 'preview-minh-anh',
    display_name: 'Nguyễn Minh Anh',
    avatar_url: null,
    bio: 'Đang ôn ETS 2024 mục tiêu 850+ trước kỳ thi tháng tới. Mạnh Part 5–6, đang cải thiện tốc độ Part 7.',
    target_goal: 'TOEIC 850+',
    streak_days: 24,
    xp: 4820,
    tests_completed: 18,
    is_public: true,
    created_at: hoursAgo(720),
    followers_count: 42,
    following_count: 19,
  },
  {
    id: 'preview-hoang-nam',
    display_name: 'Trần Hoàng Nam',
    avatar_url: null,
    bio: 'Sinh viên năm cuối Bách Khoa, cày đề mỗi sáng 6h30 để đạt chuẩn đầu ra 750+.',
    target_goal: 'TOEIC 750+',
    streak_days: 17,
    xp: 3690,
    tests_completed: 14,
    is_public: true,
    created_at: hoursAgo(620),
    followers_count: 28,
    following_count: 23,
  },
  {
    id: 'preview-thao-vy',
    display_name: 'Lê Thảo Vy',
    avatar_url: null,
    bio: 'Mục tiêu 900+ TOEIC và IELTS 7.0. Hay chia sẻ sổ tay paraphrase Part 3–4 và cụm từ thương mại.',
    target_goal: 'TOEIC 900+',
    streak_days: 31,
    xp: 6150,
    tests_completed: 26,
    is_public: true,
    created_at: hoursAgo(900),
    followers_count: 64,
    following_count: 15,
  },
  {
    id: 'preview-quoc-bao',
    display_name: 'Phạm Quốc Bảo',
    avatar_url: null,
    bio: 'Đi làm full-time nên mỗi tối luyện 1 Part + ôn 30 từ vựng SRS.',
    target_goal: 'TOEIC 750+',
    streak_days: 12,
    xp: 2840,
    tests_completed: 11,
    is_public: true,
    created_at: hoursAgo(500),
    followers_count: 19,
    following_count: 21,
  },
  {
    id: 'preview-khanh-linh',
    display_name: 'Đỗ Khánh Linh',
    avatar_url: null,
    bio: 'Đang tìm bạn học nhóm 20h–21h30 các ngày 2-4-6 để cùng chữa đề ETS 2023 & 2024.',
    target_goal: 'TOEIC 650+',
    streak_days: 9,
    xp: 2190,
    tests_completed: 8,
    is_public: true,
    created_at: hoursAgo(400),
    followers_count: 15,
    following_count: 17,
  },
];

const PREVIEW_POSTS: CommunityPost[] = [
  {
    id: 'preview-post-1',
    author_id: 'preview-minh-anh',
    category: 'score',
    title: 'Lần đầu chạm mốc 835 ở đề ETS 2024 Test 3 sau 3 tuần giữ nhịp Full Test',
    content:
      'Mình vừa hoàn thành trọn vẹn 120 phút không tạm dừng. Điểm Listening kéo lên **455** nhờ luyện đọc trước câu hỏi Part 3–4 trong lúc băng đọc Directions.\n\n- **Part 1–2:** sai 3 câu bẫy phát âm gần giống ở Part 2.\n- **Part 5:** cố gắng chốt trong 11 phút để dư thời gian cho đoạn văn kép Part 7.\n- **Mục tiêu tuần sau:** giảm số câu sai do đọc lướt ở 3 bài cuối Part 7.',
    attachment_type: 'test_result',
    attachment_data: {
      testId: 'ets-2024-test-3',
      testTitle: 'ETS 2024 — Test 3',
      mode: 'full',
      totalScore: 835,
      listeningScore: 455,
      readingScore: 380,
      listeningCorrect: 88,
      listeningTotal: 100,
      readingCorrect: 79,
      readingTotal: 100,
      elapsedSeconds: 6940,
    },
    likes_count: 24,
    comments_count: 2,
    accepted_comment_id: null,
    created_at: hoursAgo(3),
    author: PREVIEW_PROFILES[0],
  },
  {
    id: 'preview-post-2',
    author_id: 'preview-hoang-nam',
    category: 'qa',
    title: 'Phân biệt nhanh "provided that", "even though" và "unless" trong Part 5?',
    content:
      'Mình làm ETS 2023 và 2024 hay gặp câu điền liên từ đầu mệnh đề mà 2 đáp án đều đúng ngữ pháp. Mọi người có mẹo nhận diện nhanh sắc thái điều kiện vs nhượng bộ để không phải dịch toàn bộ câu dài không?',
    attachment_type: 'none',
    attachment_data: {},
    likes_count: 18,
    comments_count: 2,
    accepted_comment_id: 'preview-comment-3',
    created_at: hoursAgo(8),
    author: PREVIEW_PROFILES[1],
  },
  {
    id: 'preview-post-3',
    author_id: 'preview-thao-vy',
    category: 'vocab',
    title: '10 cặp Paraphrase xuất hiện liên tục ở Part 3 & Part 7 ETS 2024',
    content:
      'Tổng hợp từ 6 đề ETS 2024 mình vừa chữa xong, gặp lại cực nhiều:\n\n- `postpone` = `push back` / `reschedule for a later date`\n- `complimentary` = `free of charge` / `at no extra cost`\n- `renovate` = `remodel` / `undergo upgrades`\n- `be in charge of` = `oversee` / `coordinate`\n- `shortage` = `limited supply` / `running low on`\n\nLưu lại bài này trước khi vào phòng thi ôn 5 phút rất hiệu quả.',
    attachment_type: 'none',
    attachment_data: {},
    likes_count: 41,
    comments_count: 1,
    accepted_comment_id: null,
    created_at: hoursAgo(19),
    author: PREVIEW_PROFILES[2],
  },
  {
    id: 'preview-post-4',
    author_id: 'preview-khanh-linh',
    category: 'buddy',
    title: 'Tìm 2 bạn học cùng mục tiêu 650–750+ chữa đề ETS 2023 tối 2-4-6',
    content:
      'Lịch học của mình: 20h00 làm Part 5–6 trong 25 phút rồi so đáp án và giải thích câu sai. Bạn nào đang ở nền 500–600 muốn giữ kỷ luật mỗi tuần 3 buổi thì bình luận hoặc theo dõi mình nhé.',
    attachment_type: 'none',
    attachment_data: {},
    likes_count: 11,
    comments_count: 0,
    accepted_comment_id: null,
    created_at: hoursAgo(30),
    author: PREVIEW_PROFILES[4],
  },
];

const PREVIEW_COMMENTS: Record<string, CommunityComment[]> = {
  'preview-post-1': [
    {
      id: 'preview-comment-1',
      post_id: 'preview-post-1',
      author_id: 'preview-thao-vy',
      parent_id: null,
      content: 'Chúc mừng bạn! 88/100 Listening ở ETS 2024 là rất chắc tay rồi. Part 7 bạn thử làm ngược từ câu 176–200 trước khi mệt xem tốc độ có tăng thêm không.',
      likes_count: 5,
      created_at: hoursAgo(2),
      author: PREVIEW_PROFILES[2],
      replies: [
        {
          id: 'preview-comment-2',
          post_id: 'preview-post-1',
          author_id: 'preview-minh-anh',
          parent_id: 'preview-comment-1',
          content: 'Cảm ơn Vy nhiều, để Test 4 mình thử chiến thuật làm đoạn kép trước xem sao.',
          likes_count: 2,
          created_at: hoursAgo(1),
          author: PREVIEW_PROFILES[0],
        },
      ],
    },
  ],
  'preview-post-2': [
    {
      id: 'preview-comment-3',
      post_id: 'preview-post-2',
      author_id: 'preview-thao-vy',
      parent_id: null,
      content:
        'Mẹo nhanh của mình là nhìn **động từ chính của 2 vế**:\n- Nếu vế chính có `will / can / may / must` mang tính điều kiện thực hiện → ưu tiên `provided that` (= if) hoặc `unless` (= if not).\n- Nếu 2 vế mang nghĩa trái ngược nhau rõ rệt (ví dụ: mưa nhưng vẫn tổ chức, giá tăng nhưng doanh số vẫn cao) → chọn ngay `even though / although`.',
      likes_count: 12,
      created_at: hoursAgo(6),
      author: PREVIEW_PROFILES[2],
      replies: [
        {
          id: 'preview-comment-4',
          post_id: 'preview-post-2',
          author_id: 'preview-hoang-nam',
          parent_id: 'preview-comment-3',
          content: 'Quá dễ hiểu, cảm ơn bạn nhiều!',
          likes_count: 3,
          created_at: hoursAgo(5),
          author: PREVIEW_PROFILES[1],
        },
      ],
    },
  ],
  'preview-post-3': [
    {
      id: 'preview-comment-5',
      post_id: 'preview-post-3',
      author_id: 'preview-quoc-bao',
      parent_id: null,
      content: 'Đã lưu lại! Mình vừa gặp cặp complimentary = free of charge trong Part 7 sáng nay luôn.',
      likes_count: 4,
      created_at: hoursAgo(12),
      author: PREVIEW_PROFILES[3],
      replies: [],
    },
  ],
};

const PREVIEW_DISCUSSIONS: QuestionDiscussion[] = [
  {
    id: 'preview-disc-1',
    test_id: '__demo__',
    question_number: 1,
    author_id: 'preview-thao-vy',
    content: 'Câu này dễ nhầm nếu chỉ nghe động từ chính, để ý thêm giới từ chỉ vị trí ở nửa sau câu là chốt được ngay.',
    likes_count: 4,
    created_at: hoursAgo(14),
    author: PREVIEW_PROFILES[2],
  },
];

// ============================================================================
// INTERNAL HELPERS
// ============================================================================
function normalizeProfile(raw: unknown): CommunityUserProfile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = Array.isArray(raw) ? raw[0] : raw;
  if (!r || typeof r !== 'object') return undefined;
  const obj = r as Record<string, unknown>;
  return {
    id: String(obj.id || ''),
    display_name: String(obj.display_name || 'Học viên TOEIC'),
    avatar_url: typeof obj.avatar_url === 'string' ? obj.avatar_url : null,
    bio: typeof obj.bio === 'string' ? obj.bio : '',
    bio_html: typeof obj.bio_html === 'string' ? obj.bio_html : null,
    target_goal: typeof obj.target_goal === 'string' ? obj.target_goal : 'TOEIC 750+',
    streak_days: Number(obj.streak_days || 0),
    xp: Number(obj.xp || 0),
    diamonds: typeof obj.diamonds === 'number' ? obj.diamonds : undefined,
    level: typeof obj.level === 'number' ? obj.level : undefined,
    weekly_xp: typeof obj.weekly_xp === 'number' ? obj.weekly_xp : undefined,
    monthly_xp: typeof obj.monthly_xp === 'number' ? obj.monthly_xp : undefined,
    rank_badge: typeof obj.rank_badge === 'string' ? obj.rank_badge : null,
    tests_completed: Number(obj.tests_completed || 0),
    is_public: obj.is_public !== false,
    created_at: String(obj.created_at || new Date().toISOString()),
    updated_at: typeof obj.updated_at === 'string' ? obj.updated_at : undefined,
  };
}

function normalizePost(raw: Record<string, unknown>): CommunityPost {
  return {
    id: String(raw.id),
    author_id: String(raw.author_id),
    category: (raw.category as CommunityCategory) || 'qa',
    title: String(raw.title || ''),
    content: String(raw.content || ''),
    content_format: raw.content_format === 'html' ? 'html' : 'markdown',
    group_id: typeof raw.group_id === 'string' ? raw.group_id : null,
    attachment_type: (raw.attachment_type as PostAttachmentType) || 'none',
    attachment_data:
      raw.attachment_data && typeof raw.attachment_data === 'object'
        ? (raw.attachment_data as Record<string, unknown>)
        : {},
    likes_count: Number(raw.likes_count || 0),
    comments_count: Number(raw.comments_count || 0),
    accepted_comment_id: typeof raw.accepted_comment_id === 'string' ? raw.accepted_comment_id : null,
    created_at: String(raw.created_at || new Date().toISOString()),
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : undefined,
    author: normalizeProfile(raw.author),
  };
}

// ============================================================================
// PROFILE SYNC & QUERIES
// ============================================================================
export async function syncCurrentUserCommunityProfile(params: {
  userId: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  targetScore?: number | null;
  streakDays: number;
  xp: number;
  testsCompleted: number;
}): Promise<void> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return;

  try {
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('id, display_name, avatar_url, target_goal')
      .eq('id', params.userId)
      .maybeSingle();

    if (!existing) {
      await supabase.from('user_profiles').insert({
        id: params.userId,
        display_name: (params.displayName || 'Học viên TOEIC').trim(),
        avatar_url: params.avatarUrl || null,
        target_goal: params.targetScore ? `TOEIC ${params.targetScore}+` : 'TOEIC 750+',
        streak_days: Math.max(0, Math.round(params.streakDays)),
        xp: Math.max(0, Math.round(params.xp)),
        tests_completed: Math.max(0, Math.round(params.testsCompleted)),
        is_public: true,
      });
    } else {
      await supabase
        .from('user_profiles')
        .update({
          streak_days: Math.max(0, Math.round(params.streakDays)),
          xp: Math.max(0, Math.round(params.xp)),
          tests_completed: Math.max(0, Math.round(params.testsCompleted)),
        })
        .eq('id', params.userId);
    }
  } catch {
    // Non-blocking background sync
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(value));
}

export async function fetchUserProfile(
  userId: string,
  viewerId?: string | null
): Promise<{ profile: CommunityUserProfile | null; isPreviewMode: boolean }> {
  const ready = await isCommunitySchemaReady();
  const isLocalMe = userId === 'me' || userId === 'guest';
  if (!ready || !supabase || !isUuid(userId)) {
    const localBioHtml = (() => {
      try {
        return localStorage.getItem(`tmh_profile_bio_html_v1_${viewerId || 'guest'}`) || null;
      } catch {
        return null;
      }
    })();
    const found =
      (!isLocalMe ? PREVIEW_PROFILES.find((p) => p.id === userId) : null) ||
      (isLocalMe || (viewerId && userId === viewerId)
        ? {
            id: viewerId || 'me',
            display_name: 'Học viên English Mastery',
            avatar_url: null,
            bio: 'Đang ôn luyện mỗi ngày để bứt phá mục tiêu tiếng Anh.',
            bio_html: localBioHtml,
            target_goal: 'TOEIC 750+',
            streak_days: 7,
            xp: 1250,
            tests_completed: 3,
            is_public: true,
            created_at: new Date().toISOString(),
            followers_count: 12,
            following_count: 8,
            is_following: false,
          }
        : PREVIEW_PROFILES[0]);
    return { profile: found || null, isPreviewMode: true };
  }

  const [{ data: row, error }, followersRes, followingRes, viewerFollowRes] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('user_follows')
      .select('id', { count: 'exact', head: true })
      .eq('following_id', userId),
    supabase
      .from('user_follows')
      .select('id', { count: 'exact', head: true })
      .eq('follower_id', userId),
    viewerId && viewerId !== userId
      ? supabase
          .from('user_follows')
          .select('id')
          .eq('follower_id', viewerId)
          .eq('following_id', userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  if (error || !row) {
    return { profile: null, isPreviewMode: false };
  }

  const profile = normalizeProfile(row);
  if (!profile) return { profile: null, isPreviewMode: false };

  profile.followers_count = followersRes.count ?? 0;
  profile.following_count = followingRes.count ?? 0;
  profile.is_following = Boolean(viewerFollowRes.data);

  return { profile, isPreviewMode: false };
}

export async function updateUserProfile(
  userId: string,
  patch: {
    display_name: string;
    bio: string;
    bio_html?: string;
    target_goal: string;
    is_public: boolean;
  }
): Promise<{ profile: CommunityUserProfile | null; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      profile: null,
      error: 'Cần chạy supabase/schema.sql trên Supabase để lưu hồ sơ trực tuyến.',
    };
  }

  const updatePayload: Record<string, unknown> = {
    display_name: patch.display_name.trim() || 'Học viên TOEIC',
    bio: patch.bio.trim(),
    target_goal: patch.target_goal.trim() || 'TOEIC 750+',
    is_public: patch.is_public,
  };
  if (typeof patch.bio_html === 'string') {
    updatePayload.bio_html = patch.bio_html;
  }

  let { data, error } = await supabase
    .from('user_profiles')
    .update(updatePayload)
    .eq('id', userId)
    .select('*')
    .single();

  if (error && error.message.includes('bio_html')) {
    delete updatePayload.bio_html;
    const retry = await supabase
      .from('user_profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return { profile: null, error: error.message };
  }

  return { profile: normalizeProfile(data) || null };
}

// ============================================================================
// FEED & POSTS
// ============================================================================
export async function fetchFeedPosts(params: {
  filter: CommunityFilterTab;
  sort: CommunitySortMode;
  search?: string;
  viewerId?: string | null;
  groupId?: string | null;
  limit?: number;
}): Promise<{ posts: CommunityPost[]; isPreviewMode: boolean }> {
  const ready = await isCommunitySchemaReady();
  const phase2Ready = params.groupId ? await isPhase2SchemaReady() : true;
  const searchNorm = (params.search || '').trim().toLowerCase();

  if (!ready || !supabase || (params.groupId && (!phase2Ready || !isUuid(params.groupId)))) {
    let list = [...PREVIEW_POSTS];
    if (params.groupId) {
      list = list.filter((p) => p.group_id === params.groupId || !p.group_id);
      if (params.groupId === 'preview-group-toeic-750') {
        list = PREVIEW_POSTS.slice(0, 2);
      } else if (params.groupId === 'preview-group-ets') {
        list = [PREVIEW_POSTS[0], PREVIEW_POSTS[2]];
      } else if (params.groupId === 'preview-group-vocab') {
        list = [PREVIEW_POSTS[1], PREVIEW_POSTS[2]];
      } else {
        list = PREVIEW_POSTS.slice(0, 2);
      }
    }
    if (params.filter !== 'all' && params.filter !== 'following') {
      list = list.filter((p) => p.category === params.filter);
    }
    if (searchNorm) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(searchNorm) ||
          p.content.toLowerCase().includes(searchNorm) ||
          (p.author?.display_name || '').toLowerCase().includes(searchNorm)
      );
    }
    if (params.sort === 'popular') {
      list.sort((a, b) => b.likes_count + b.comments_count * 2 - (a.likes_count + a.comments_count * 2));
    } else {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return { posts: list, isPreviewMode: true };
  }

  let followingIds: string[] | null = null;
  if (params.filter === 'following') {
    if (!params.viewerId) return { posts: [], isPreviewMode: false };
    const { data: followRows } = await supabase
      .from('user_follows')
      .select('following_id')
      .eq('follower_id', params.viewerId);
    followingIds = (followRows || []).map((r) => String(r.following_id));
    if (followingIds.length === 0) return { posts: [], isPreviewMode: false };
  }

  let query = supabase
    .from('community_posts')
    .select(
      `
      *,
      author:user_profiles!community_posts_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .limit(params.limit || 40);

  if (params.filter !== 'all' && params.filter !== 'following') {
    query = query.eq('category', params.filter);
  }
  if (params.groupId) {
    query = query.eq('group_id', params.groupId);
  }
  if (followingIds) {
    query = query.in('author_id', followingIds);
  }
  if (searchNorm) {
    const escaped = searchNorm.replace(/[,%()]/g, ' ').trim();
    if (escaped) {
      query = query.or(`title.ilike.%${escaped}%,content.ilike.%${escaped}%`);
    }
  }

  if (params.sort === 'popular') {
    query = query
      .order('likes_count', { ascending: false })
      .order('comments_count', { ascending: false })
      .order('created_at', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query;
  if (error || !data) {
    return { posts: [], isPreviewMode: false };
  }

  const posts = (data as Record<string, unknown>[]).map(normalizePost);

  if (params.viewerId && posts.length > 0) {
    const postIds = posts.map((p) => p.id);
    const [likesRes, bookmarksRes] = await Promise.all([
      supabase
        .from('community_likes')
        .select('target_id')
        .eq('user_id', params.viewerId)
        .eq('target_type', 'post')
        .in('target_id', postIds),
      supabase
        .from('community_bookmarks')
        .select('post_id')
        .eq('user_id', params.viewerId)
        .in('post_id', postIds),
    ]);
    const likedSet = new Set((likesRes.data || []).map((r) => String(r.target_id)));
    const bookmarkedSet = new Set((bookmarksRes.data || []).map((r) => String(r.post_id)));
    for (const p of posts) {
      p.viewer_has_liked = likedSet.has(p.id);
      p.viewer_has_bookmarked = bookmarkedSet.has(p.id);
    }
  }

  return { posts, isPreviewMode: false };
}

export async function fetchUserPosts(
  authorId: string,
  viewerId?: string | null
): Promise<CommunityPost[]> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase || !isUuid(authorId)) {
    return PREVIEW_POSTS.filter((p) => p.author_id === authorId);
  }

  const { data, error } = await supabase
    .from('community_posts')
    .select(
      `
      *,
      author:user_profiles!community_posts_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .eq('author_id', authorId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error || !data) return [];
  const posts = (data as Record<string, unknown>[]).map(normalizePost);

  if (viewerId && posts.length > 0) {
    const ids = posts.map((p) => p.id);
    const [likesRes, bookmarksRes] = await Promise.all([
      supabase
        .from('community_likes')
        .select('target_id')
        .eq('user_id', viewerId)
        .eq('target_type', 'post')
        .in('target_id', ids),
      supabase
        .from('community_bookmarks')
        .select('post_id')
        .eq('user_id', viewerId)
        .in('post_id', ids),
    ]);
    const likedSet = new Set((likesRes.data || []).map((r) => String(r.target_id)));
    const bookmarkedSet = new Set((bookmarksRes.data || []).map((r) => String(r.post_id)));
    for (const p of posts) {
      p.viewer_has_liked = likedSet.has(p.id);
      p.viewer_has_bookmarked = bookmarkedSet.has(p.id);
    }
  }

  return posts;
}

export async function fetchBookmarkedPosts(userId: string): Promise<CommunityPost[]> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return PREVIEW_POSTS.slice(0, 1).map((p) => ({ ...p, viewer_has_bookmarked: true }));
  }

  const { data, error } = await supabase
    .from('community_bookmarks')
    .select(
      `
      post_id,
      post:community_posts!community_bookmarks_post_id_fkey (
        *,
        author:user_profiles!community_posts_author_id_fkey (
          id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
        )
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error || !data) return [];

  const posts: CommunityPost[] = [];
  for (const row of data as unknown as Array<{ post?: Record<string, unknown> | null }>) {
    if (row.post) {
      const normalized = normalizePost(row.post);
      normalized.viewer_has_bookmarked = true;
      posts.push(normalized);
    }
  }
  return posts;
}

export async function createCommunityPost(params: {
  authorId: string;
  category: CommunityCategory;
  title: string;
  content: string;
  contentFormat?: 'html' | 'markdown';
  groupId?: string | null;
  attachmentType?: PostAttachmentType;
  attachmentData?: Record<string, unknown>;
}): Promise<{ post: CommunityPost | null; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      post: null,
      error: 'Cần chạy file supabase/schema.sql trên Supabase SQL Editor để đăng bài trực tuyến.',
    };
  }

  const payload: Record<string, unknown> = {
    author_id: params.authorId,
    category: params.category,
    title: params.title.trim(),
    content: params.content.trim(),
    content_format: params.contentFormat || 'html',
    attachment_type: params.attachmentType || 'none',
    attachment_data: params.attachmentData || {},
  };
  if (params.groupId) {
    payload.group_id = params.groupId;
  }

  let { data, error } = await supabase
    .from('community_posts')
    .insert(payload)
    .select(
      `
      *,
      author:user_profiles!community_posts_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .single();

  // Graceful fallback if Phase 1 schema is applied but Phase 2 columns aren't yet migrated
  if (error && (error.message.includes('content_format') || error.message.includes('group_id'))) {
    delete payload.content_format;
    delete payload.group_id;
    const retry = await supabase
      .from('community_posts')
      .insert(payload)
      .select(
        `
        *,
        author:user_profiles!community_posts_author_id_fkey (
          id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
        )
      `
      )
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { post: null, error: error?.message || 'Không thể đăng bài viết.' };
  }

  return { post: normalizePost(data as Record<string, unknown>) };
}

export async function updateCommunityPost(params: {
  postId: string;
  authorId: string;
  category: CommunityCategory;
  title: string;
  content: string;
  contentFormat?: 'html' | 'markdown';
  attachmentType?: PostAttachmentType;
  attachmentData?: Record<string, unknown>;
}): Promise<{ post: CommunityPost | null; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      post: null,
      error: 'Cần chạy file supabase/schema.sql trên Supabase để chỉnh sửa bài viết trực tuyến.',
    };
  }

  const patch: Record<string, unknown> = {
    category: params.category,
    title: params.title.trim(),
    content: params.content.trim(),
    content_format: params.contentFormat || 'html',
    attachment_type: params.attachmentType || 'none',
    attachment_data: params.attachmentData || {},
  };

  let { data, error } = await supabase
    .from('community_posts')
    .update(patch)
    .eq('id', params.postId)
    .eq('author_id', params.authorId)
    .select(
      `
      *,
      author:user_profiles!community_posts_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .single();

  if (error && error.message.includes('content_format')) {
    delete patch.content_format;
    const retry = await supabase
      .from('community_posts')
      .update(patch)
      .eq('id', params.postId)
      .eq('author_id', params.authorId)
      .select(
        `
        *,
        author:user_profiles!community_posts_author_id_fkey (
          id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
        )
      `
      )
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { post: null, error: error?.message || 'Không thể cập nhật bài viết.' };
  }

  return { post: normalizePost(data as Record<string, unknown>) };
}

export async function deleteCommunityPost(
  postId: string,
  authorId: string
): Promise<{ ok: boolean; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false, error: 'Chế độ xem trước.' };

  const { error } = await supabase
    .from('community_posts')
    .delete()
    .eq('id', postId)
    .eq('author_id', authorId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function setAcceptedComment(
  postId: string,
  commentId: string | null,
  authorId: string
): Promise<{ ok: boolean; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false, error: 'Chế độ xem trước.' };

  const { error } = await supabase
    .from('community_posts')
    .update({ accepted_comment_id: commentId })
    .eq('id', postId)
    .eq('author_id', authorId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ============================================================================
// COMMENTS (1-level nested)
// ============================================================================
export async function fetchPostComments(
  postId: string,
  viewerId?: string | null
): Promise<CommunityComment[]> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return PREVIEW_COMMENTS[postId] || [];
  }

  const { data, error } = await supabase
    .from('community_comments')
    .select(
      `
      *,
      author:user_profiles!community_comments_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .eq('post_id', postId)
    .order('created_at', { ascending: true });

  if (error || !data) return [];

  const flat: CommunityComment[] = (data as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    post_id: String(r.post_id),
    author_id: String(r.author_id),
    parent_id: typeof r.parent_id === 'string' ? r.parent_id : null,
    content: String(r.content || ''),
    likes_count: Number(r.likes_count || 0),
    created_at: String(r.created_at || new Date().toISOString()),
    author: normalizeProfile(r.author),
    replies: [],
  }));

  if (viewerId && flat.length > 0) {
    const ids = flat.map((c) => c.id);
    const { data: likes } = await supabase
      .from('community_likes')
      .select('target_id')
      .eq('user_id', viewerId)
      .eq('target_type', 'comment')
      .in('target_id', ids);
    const likedSet = new Set((likes || []).map((l) => String(l.target_id)));
    for (const c of flat) {
      c.viewer_has_liked = likedSet.has(c.id);
    }
  }

  const byId = new Map<string, CommunityComment>();
  const roots: CommunityComment[] = [];
  for (const c of flat) {
    byId.set(c.id, c);
  }
  for (const c of flat) {
    if (c.parent_id && byId.has(c.parent_id)) {
      byId.get(c.parent_id)!.replies!.push(c);
    } else {
      roots.push(c);
    }
  }
  return roots;
}

export async function createPostComment(params: {
  postId: string;
  authorId: string;
  parentId?: string | null;
  content: string;
}): Promise<{ comment: CommunityComment | null; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      comment: null,
      error: 'Cần chạy supabase/schema.sql để gửi bình luận trực tuyến.',
    };
  }

  const { data, error } = await supabase
    .from('community_comments')
    .insert({
      post_id: params.postId,
      author_id: params.authorId,
      parent_id: params.parentId || null,
      content: params.content.trim(),
    })
    .select(
      `
      *,
      author:user_profiles!community_comments_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .single();

  if (error || !data) {
    return { comment: null, error: error?.message || 'Không thể gửi bình luận.' };
  }

  const r = data as Record<string, unknown>;
  return {
    comment: {
      id: String(r.id),
      post_id: String(r.post_id),
      author_id: String(r.author_id),
      parent_id: typeof r.parent_id === 'string' ? r.parent_id : null,
      content: String(r.content || ''),
      likes_count: Number(r.likes_count || 0),
      created_at: String(r.created_at || new Date().toISOString()),
      author: normalizeProfile(r.author),
      replies: [],
    },
  };
}

export async function deletePostComment(
  commentId: string,
  authorId: string
): Promise<{ ok: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false };

  const { error } = await supabase
    .from('community_comments')
    .delete()
    .eq('id', commentId)
    .eq('author_id', authorId);

  return { ok: !error };
}

// ============================================================================
// LIKES, BOOKMARKS, FOLLOWS
// ============================================================================
export async function toggleCommunityLike(params: {
  userId: string;
  targetType: 'post' | 'comment' | 'discussion';
  targetId: string;
  currentlyLiked: boolean;
}): Promise<{ ok: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false };

  if (params.currentlyLiked) {
    const { error } = await supabase
      .from('community_likes')
      .delete()
      .eq('user_id', params.userId)
      .eq('target_type', params.targetType)
      .eq('target_id', params.targetId);
    return { ok: !error };
  } else {
    const { error } = await supabase.from('community_likes').insert({
      user_id: params.userId,
      target_type: params.targetType,
      target_id: params.targetId,
    });
    return { ok: !error };
  }
}

export async function toggleCommunityBookmark(params: {
  userId: string;
  postId: string;
  currentlyBookmarked: boolean;
}): Promise<{ ok: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false };

  if (params.currentlyBookmarked) {
    const { error } = await supabase
      .from('community_bookmarks')
      .delete()
      .eq('user_id', params.userId)
      .eq('post_id', params.postId);
    return { ok: !error };
  } else {
    const { error } = await supabase.from('community_bookmarks').insert({
      user_id: params.userId,
      post_id: params.postId,
    });
    return { ok: !error };
  }
}

export async function toggleFollowUser(params: {
  followerId: string;
  followingId: string;
  currentlyFollowing: boolean;
}): Promise<{ ok: boolean }> {
  if (params.followerId === params.followingId) return { ok: false };
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false };

  if (params.currentlyFollowing) {
    const { error } = await supabase
      .from('user_follows')
      .delete()
      .eq('follower_id', params.followerId)
      .eq('following_id', params.followingId);
    return { ok: !error };
  } else {
    const { error } = await supabase.from('user_follows').insert({
      follower_id: params.followerId,
      following_id: params.followingId,
    });
    return { ok: !error };
  }
}

// ============================================================================
// LEADERBOARD & STUDY BUDDIES
// ============================================================================
export async function fetchWeeklyLeaderboard(limit = 7): Promise<CommunityUserProfile[]> {
  return fetchLeaderboardByPeriod('weekly', limit);
}

export async function fetchLeaderboardByPeriod(
  period: 'weekly' | 'monthly',
  limit = 10
): Promise<CommunityUserProfile[]> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return [...PREVIEW_PROFILES]
      .map((p, idx) => ({
        ...p,
        weekly_xp: p.xp,
        monthly_xp: Math.round(p.xp * (1.28 + (idx % 3) * 0.14)),
        rank_badge: idx === 0 ? 'top1' : idx <= 2 ? 'top2_3' : idx <= 4 ? 'top4_5' : 'top6_10',
      }))
      .sort((a, b) =>
        period === 'monthly'
          ? (b.monthly_xp || 0) - (a.monthly_xp || 0)
          : (b.weekly_xp || 0) - (a.weekly_xp || 0)
      )
      .slice(0, limit);
  }

  const orderCol = period === 'monthly' ? 'monthly_xp' : 'weekly_xp';
  const primary = await supabase
    .from('user_profiles')
    .select('*')
    .eq('is_public', true)
    .order(orderCol, { ascending: false })
    .order('xp', { ascending: false })
    .limit(limit + 10);

  if (!primary.error && primary.data) {
    return primary.data
      .filter((r) => !(r as { hide_from_leaderboard?: boolean }).hide_from_leaderboard)
      .map((r) => normalizeProfile(r))
      .filter((p): p is CommunityUserProfile => Boolean(p))
      .slice(0, limit);
  }

  const fallback = await supabase
    .from('user_profiles')
    .select('*')
    .eq('is_public', true)
    .order('xp', { ascending: false })
    .order('tests_completed', { ascending: false })
    .limit(limit + 10);

  if (fallback.error || !fallback.data) return [];
  return fallback.data
    .filter((r) => !(r as { hide_from_leaderboard?: boolean }).hide_from_leaderboard)
    .map((r) => normalizeProfile(r))
    .filter((p): p is CommunityUserProfile => Boolean(p))
    .slice(0, limit);
}

export async function fetchStudyBuddies(params: {
  viewerId?: string | null;
  targetGoal?: string | null;
  limit?: number;
}): Promise<CommunityUserProfile[]> {
  const ready = await isCommunitySchemaReady();
  const limit = params.limit || 5;

  if (!ready || !supabase) {
    return PREVIEW_PROFILES.slice(0, limit).map((p) => ({ ...p, is_following: false }));
  }

  let query = supabase
    .from('user_profiles')
    .select('*')
    .eq('is_public', true)
    .order('streak_days', { ascending: false })
    .order('xp', { ascending: false })
    .limit(20);

  if (params.viewerId) {
    query = query.neq('id', params.viewerId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  let profiles = data
    .map((r) => normalizeProfile(r))
    .filter((p): p is CommunityUserProfile => Boolean(p));

  if (params.targetGoal) {
    const goalNorm = params.targetGoal.trim().toLowerCase();
    profiles.sort((a, b) => {
      const aMatch = a.target_goal.trim().toLowerCase() === goalNorm ? 1 : 0;
      const bMatch = b.target_goal.trim().toLowerCase() === goalNorm ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return b.streak_days - a.streak_days;
    });
  }

  profiles = profiles.slice(0, limit);

  if (params.viewerId && profiles.length > 0) {
    const { data: follows } = await supabase
      .from('user_follows')
      .select('following_id')
      .eq('follower_id', params.viewerId)
      .in(
        'following_id',
        profiles.map((p) => p.id)
      );
    const followedSet = new Set((follows || []).map((f) => String(f.following_id)));
    for (const p of profiles) {
      p.is_following = followedSet.has(p.id);
    }
  }

  return profiles;
}

// ============================================================================
// CONTEXTUAL QUESTION DISCUSSIONS (in ToeicExplanationModal)
// ============================================================================
export async function fetchQuestionDiscussions(
  testId: string,
  questionNumber: number,
  viewerId?: string | null
): Promise<{ items: QuestionDiscussion[]; isPreviewMode: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      items: questionNumber === 1 ? PREVIEW_DISCUSSIONS : [],
      isPreviewMode: true,
    };
  }

  const { data, error } = await supabase
    .from('question_discussions')
    .select(
      `
      *,
      author:user_profiles!question_discussions_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .eq('test_id', testId)
    .eq('question_number', questionNumber)
    .order('likes_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    return { items: [], isPreviewMode: false };
  }

  const items: QuestionDiscussion[] = (data as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    test_id: String(r.test_id),
    question_number: Number(r.question_number),
    author_id: String(r.author_id),
    content: String(r.content || ''),
    likes_count: Number(r.likes_count || 0),
    created_at: String(r.created_at || new Date().toISOString()),
    author: normalizeProfile(r.author),
  }));

  if (viewerId && items.length > 0) {
    const { data: likes } = await supabase
      .from('community_likes')
      .select('target_id')
      .eq('user_id', viewerId)
      .eq('target_type', 'discussion')
      .in(
        'target_id',
        items.map((i) => i.id)
      );
    const likedSet = new Set((likes || []).map((l) => String(l.target_id)));
    for (const item of items) {
      item.viewer_has_liked = likedSet.has(item.id);
    }
  }

  return { items, isPreviewMode: false };
}

export async function createQuestionDiscussion(params: {
  testId: string;
  questionNumber: number;
  authorId: string;
  content: string;
}): Promise<{ item: QuestionDiscussion | null; error?: string }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return {
      item: null,
      error: 'Cần chạy supabase/schema.sql trên Supabase để gửi thảo luận câu hỏi.',
    };
  }

  const { data, error } = await supabase
    .from('question_discussions')
    .insert({
      test_id: params.testId,
      question_number: params.questionNumber,
      author_id: params.authorId,
      content: params.content.trim(),
    })
    .select(
      `
      *,
      author:user_profiles!question_discussions_author_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .single();

  if (error || !data) {
    return { item: null, error: error?.message || 'Không thể gửi thảo luận.' };
  }

  const r = data as Record<string, unknown>;
  return {
    item: {
      id: String(r.id),
      test_id: String(r.test_id),
      question_number: Number(r.question_number),
      author_id: String(r.author_id),
      content: String(r.content || ''),
      likes_count: Number(r.likes_count || 0),
      created_at: String(r.created_at || new Date().toISOString()),
      author: normalizeProfile(r.author),
    },
  };
}

export async function deleteQuestionDiscussion(
  id: string,
  authorId: string
): Promise<{ ok: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return { ok: false };

  const { error } = await supabase
    .from('question_discussions')
    .delete()
    .eq('id', id)
    .eq('author_id', authorId);

  return { ok: !error };
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================
export async function fetchNotifications(
  userId: string,
  limit = 20
): Promise<{ notifications: CommunityNotification[]; isPreviewMode: boolean }> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) {
    return { notifications: [], isPreviewMode: true };
  }

  const { data, error } = await supabase
    .from('notifications')
    .select(
      `
      *,
      actor:user_profiles!notifications_actor_id_fkey (
        id, display_name, avatar_url
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) {
    return { notifications: [], isPreviewMode: false };
  }

  const notifications: CommunityNotification[] = (data as Record<string, unknown>[]).map((r) => {
    const actorRaw = Array.isArray(r.actor) ? r.actor[0] : r.actor;
    return {
      id: String(r.id),
      user_id: String(r.user_id),
      actor_id: typeof r.actor_id === 'string' ? r.actor_id : null,
      type: (r.type as CommunityNotification['type']) || 'reply',
      entity_id: typeof r.entity_id === 'string' ? r.entity_id : null,
      message: String(r.message || ''),
      is_read: Boolean(r.is_read),
      created_at: String(r.created_at || new Date().toISOString()),
      actor:
        actorRaw && typeof actorRaw === 'object'
          ? {
              id: String((actorRaw as Record<string, unknown>).id || ''),
              display_name: String((actorRaw as Record<string, unknown>).display_name || 'Học viên'),
              avatar_url:
                typeof (actorRaw as Record<string, unknown>).avatar_url === 'string'
                  ? String((actorRaw as Record<string, unknown>).avatar_url)
                  : null,
            }
          : undefined,
    };
  });

  return { notifications, isPreviewMode: false };
}

export async function markNotificationRead(notificationId: string, userId: string): Promise<void> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', userId);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const ready = await isCommunitySchemaReady();
  if (!ready || !supabase) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
}
