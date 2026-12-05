import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  CommunityUserProfile,
  DirectConversation,
  DirectMessage,
  GroupCoverColor,
  StudyGroup,
  StudyGroupMember,
  StudyRoom,
  StudyRoomMessage,
  StudyRoomType,
} from '../types/community';

type SchemaState = 'unknown' | 'ready' | 'missing';

let phase2State: SchemaState = isSupabaseConfigured && supabase ? 'unknown' : 'missing';
let phase2Probe: Promise<boolean> | null = null;

export async function isPhase2SchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    phase2State = 'missing';
    return false;
  }
  if (phase2State === 'ready') return true;
  if (phase2State === 'missing') return false;

  if (!phase2Probe) {
    phase2Probe = (async () => {
      try {
        const { error, status } = await supabase.from('study_groups').select('id').limit(1);
        if (error || (typeof status === 'number' && status >= 400)) {
          phase2State = 'missing';
          return false;
        }
        phase2State = 'ready';
        return true;
      } catch {
        phase2State = 'missing';
        return false;
      } finally {
        phase2Probe = null;
      }
    })();
  }
  return phase2Probe;
}

// ============================================================================
// PREVIEW FALLBACK DATA (when Phase 2 SQL hasn't been executed on Supabase yet)
// ============================================================================
const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

const PREVIEW_USERS: Record<string, CommunityUserProfile> = {
  'preview-minh-anh': {
    id: 'preview-minh-anh',
    display_name: 'Nguyễn Minh Anh',
    avatar_url: null,
    bio: 'Đang ôn ETS 2024 mục tiêu 850+ trước kỳ thi tháng tới.',
    target_goal: 'TOEIC 850+',
    streak_days: 24,
    xp: 4820,
    tests_completed: 18,
    is_public: true,
    created_at: minsAgo(60_000),
  },
  'preview-hoang-nam': {
    id: 'preview-hoang-nam',
    display_name: 'Trần Hoàng Nam',
    avatar_url: null,
    bio: 'Cày đề mỗi sáng 6h30 để đạt chuẩn đầu ra 750+.',
    target_goal: 'TOEIC 750+',
    streak_days: 17,
    xp: 3690,
    tests_completed: 14,
    is_public: true,
    created_at: minsAgo(55_000),
  },
  'preview-thao-vy': {
    id: 'preview-thao-vy',
    display_name: 'Lê Thảo Vy',
    avatar_url: null,
    bio: 'Mục tiêu 900+ TOEIC và IELTS 7.0.',
    target_goal: 'TOEIC 900+',
    streak_days: 31,
    xp: 6150,
    tests_completed: 26,
    is_public: true,
    created_at: minsAgo(70_000),
  },
  'preview-quoc-bao': {
    id: 'preview-quoc-bao',
    display_name: 'Phạm Quốc Bảo',
    avatar_url: null,
    bio: 'Mỗi tối luyện 1 Part + ôn 30 từ vựng SRS.',
    target_goal: 'TOEIC 750+',
    streak_days: 12,
    xp: 2840,
    tests_completed: 11,
    is_public: true,
    created_at: minsAgo(48_000),
  },
};

export const PREVIEW_GROUPS: StudyGroup[] = [
  {
    id: 'preview-group-toeic-750',
    slug: 'chinh-phuc-toeic-750',
    name: 'Chinh phục TOEIC 750+',
    description:
      'Trao đổi lộ trình ôn tập từ mốc 550 lên 750+, chia sẻ chiến thuật quản lý thời gian và chữa câu khó Part 5–7.',
    goal_tag: 'TOEIC 750+',
    cover_color: 'blue',
    creator_id: 'preview-minh-anh',
    members_count: 128,
    created_at: minsAgo(40_000),
    is_member: true,
    member_role: 'member',
  },
  {
    id: 'preview-group-ets',
    slug: 'luyen-de-ets-2016-2026',
    name: 'Luyện đề ETS 2016–2026',
    description:
      'Cập nhật phân tích độ khó các bộ đề ETS qua từng năm, tổng hợp bẫy nghe Part 2–4 và paraphrase hay gặp.',
    goal_tag: 'ETS Thực chiến',
    cover_color: 'slate',
    creator_id: 'preview-thao-vy',
    members_count: 214,
    created_at: minsAgo(36_000),
    is_member: false,
  },
  {
    id: 'preview-group-ielts',
    slug: 'ielts-academic-7-0',
    name: 'IELTS Academic 7.0+',
    description:
      'Chia sẻ dàn ý Writing Task 1–2, chiến lược xử lý Reading T/F/NG và từ vựng học thuật theo chủ đề.',
    goal_tag: 'IELTS 7.0+',
    cover_color: 'zinc',
    creator_id: 'preview-thao-vy',
    members_count: 93,
    created_at: minsAgo(32_000),
    is_member: false,
  },
  {
    id: 'preview-group-vocab',
    slug: 'goc-tu-vung-ngu-phap',
    name: 'Góc Từ Vựng & Ngữ Pháp',
    description:
      'Tổng hợp collocations thương mại, bảng so sánh ngữ pháp dễ nhầm và mẹo ôn tập lặp lại ngắt quãng (SRS).',
    goal_tag: 'Từ vựng',
    cover_color: 'emerald',
    creator_id: 'preview-hoang-nam',
    members_count: 165,
    created_at: minsAgo(28_000),
    is_member: false,
  },
];

export const PREVIEW_ROOMS: StudyRoom[] = [
  {
    id: 'preview-room-25-5',
    name: 'Phòng im lặng 25/5',
    topic: 'Tập trung sâu — 25 phút học nghiêm túc, 5 phút thư giãn',
    room_type: 'study',
    is_private: false,
    max_participants: 50,
    pomodoro_minutes: 25,
    break_minutes: 5,
    is_active: true,
    creator_id: 'preview-minh-anh',
    created_at: minsAgo(15_000),
    online_count: 3,
  },
  {
    id: 'preview-room-speaking-1',
    name: 'Luyện nói IELTS & Giao tiếp',
    topic: 'Thực hành nói tiếng Anh trực tiếp qua Mic/Camera — tối đa 5 người mỗi phòng',
    room_type: 'speaking',
    is_private: false,
    max_participants: 5,
    pomodoro_minutes: 25,
    break_minutes: 5,
    is_active: true,
    creator_id: 'preview-thao-vy',
    created_at: minsAgo(14_500),
    online_count: 2,
  },
  {
    id: 'preview-room-50-10',
    name: 'Cày đề TOEIC 50/10',
    topic: 'Phiên dài 50 phút phù hợp làm Reading hoặc chữa 1 đề ETS hoàn chỉnh',
    room_type: 'study',
    is_private: false,
    max_participants: 50,
    pomodoro_minutes: 50,
    break_minutes: 10,
    is_active: true,
    creator_id: 'preview-thao-vy',
    created_at: minsAgo(14_000),
    online_count: 2,
  },
  {
    id: 'preview-room-speaking-private',
    name: 'Nhóm Speaking TOEIC 750+ (Riêng tư)',
    topic: 'Phòng luyện nói nhóm nhỏ có mật khẩu (mật khẩu thử: 1234)',
    room_type: 'speaking',
    is_private: true,
    max_participants: 5,
    pomodoro_minutes: 25,
    break_minutes: 5,
    is_active: true,
    creator_id: 'preview-hoang-nam',
    created_at: minsAgo(12_000),
    online_count: 1,
  },
];

const PREVIEW_ROOM_MESSAGES: StudyRoomMessage[] = [
  {
    id: 'preview-rm-1',
    room_id: 'preview-room-25-5',
    author_id: 'preview-minh-anh',
    content: 'Phiên này mình làm 30 câu Part 5 ETS 2024 Test 4 nhé, chúc cả phòng tập trung!',
    created_at: minsAgo(18),
    author: PREVIEW_USERS['preview-minh-anh'],
  },
  {
    id: 'preview-rm-2',
    room_id: 'preview-room-25-5',
    author_id: 'preview-hoang-nam',
    content: 'Mình ôn 40 từ SRS + nghe lại đoạn sai Part 3 hôm qua.',
    created_at: minsAgo(11),
    author: PREVIEW_USERS['preview-hoang-nam'],
  },
];

const PREVIEW_CONVERSATIONS: DirectConversation[] = [
  {
    id: 'preview-conv-1',
    user_a_id: 'preview-minh-anh',
    user_b_id: 'preview-viewer',
    last_message_text: 'Tối mai 20h cùng chữa tiếp Part 7 đề ETS 2024 Test 3 nha!',
    last_message_at: minsAgo(25),
    created_at: minsAgo(2000),
    other_user: PREVIEW_USERS['preview-minh-anh'],
    unread_count: 1,
  },
  {
    id: 'preview-conv-2',
    user_a_id: 'preview-thao-vy',
    user_b_id: 'preview-viewer',
    last_message_text: 'Mình vừa gửi bảng paraphrase mới ở nhóm Từ Vựng đó bạn.',
    last_message_at: minsAgo(180),
    created_at: minsAgo(4000),
    other_user: PREVIEW_USERS['preview-thao-vy'],
    unread_count: 0,
  },
];

const PREVIEW_DIRECT_MESSAGES: Record<string, DirectMessage[]> = {
  'preview-conv-1': [
    {
      id: 'preview-dm-1',
      conversation_id: 'preview-conv-1',
      sender_id: 'preview-minh-anh',
      content: 'Chào bạn, thấy bạn cũng đặt mục tiêu TOEIC 750–850+ đúng không?',
      is_read: true,
      created_at: minsAgo(45),
    },
    {
      id: 'preview-dm-2',
      conversation_id: 'preview-conv-1',
      sender_id: 'preview-viewer',
      content: 'Đúng rồi bạn, mình đang cày bộ ETS 2023 và 2024 để tăng tốc Part 7.',
      is_read: true,
      created_at: minsAgo(36),
    },
    {
      id: 'preview-dm-3',
      conversation_id: 'preview-conv-1',
      sender_id: 'preview-minh-anh',
      content: 'Tối mai 20h cùng chữa tiếp Part 7 đề ETS 2024 Test 3 nha!',
      is_read: false,
      created_at: minsAgo(25),
    },
  ],
  'preview-conv-2': [
    {
      id: 'preview-dm-4',
      conversation_id: 'preview-conv-2',
      sender_id: 'preview-thao-vy',
      content: 'Mình vừa gửi bảng paraphrase mới ở nhóm Từ Vựng đó bạn.',
      is_read: true,
      created_at: minsAgo(180),
    },
  ],
};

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
    target_goal: typeof obj.target_goal === 'string' ? obj.target_goal : 'TOEIC 750+',
    streak_days: Number(obj.streak_days || 0),
    xp: Number(obj.xp || 0),
    tests_completed: Number(obj.tests_completed || 0),
    is_public: obj.is_public !== false,
    created_at: String(obj.created_at || new Date().toISOString()),
  };
}

function slugifyGroupName(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'nhom-hoc'}-${suffix}`;
}

// ============================================================================
// 1. STUDY GROUPS
// ============================================================================
export async function fetchStudyGroups(
  viewerId?: string | null
): Promise<{ groups: StudyGroup[]; isPreviewMode: boolean }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return { groups: PREVIEW_GROUPS, isPreviewMode: true };
  }

  const { data, error } = await supabase
    .from('study_groups')
    .select('*')
    .order('members_count', { ascending: false })
    .order('created_at', { ascending: true });

  if (error || !data) {
    return { groups: [], isPreviewMode: false };
  }

  const groups: StudyGroup[] = (data as Record<string, unknown>[]).map((g) => ({
    id: String(g.id),
    slug: String(g.slug),
    name: String(g.name),
    description: String(g.description || ''),
    goal_tag: String(g.goal_tag || 'TOEIC 750+'),
    cover_color: (g.cover_color as GroupCoverColor) || 'slate',
    creator_id: typeof g.creator_id === 'string' ? g.creator_id : null,
    members_count: Number(g.members_count || 0),
    created_at: String(g.created_at || new Date().toISOString()),
  }));

  if (viewerId && groups.length > 0) {
    const { data: memberships } = await supabase
      .from('study_group_members')
      .select('group_id, role')
      .eq('user_id', viewerId)
      .in(
        'group_id',
        groups.map((g) => g.id)
      );
    const map = new Map<string, 'admin' | 'member'>();
    for (const m of memberships || []) {
      map.set(String(m.group_id), m.role === 'admin' ? 'admin' : 'member');
    }
    for (const g of groups) {
      if (map.has(g.id)) {
        g.is_member = true;
        g.member_role = map.get(g.id);
      }
    }
  }

  return { groups, isPreviewMode: false };
}

export async function fetchStudyGroupBySlug(
  slug: string,
  viewerId?: string | null
): Promise<{ group: StudyGroup | null; isPreviewMode: boolean }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    const found = PREVIEW_GROUPS.find((g) => g.slug === slug) || PREVIEW_GROUPS[0];
    return { group: found || null, isPreviewMode: true };
  }

  const { data, error } = await supabase
    .from('study_groups')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) {
    return { group: null, isPreviewMode: false };
  }

  const g = data as Record<string, unknown>;
  const group: StudyGroup = {
    id: String(g.id),
    slug: String(g.slug),
    name: String(g.name),
    description: String(g.description || ''),
    goal_tag: String(g.goal_tag || 'TOEIC 750+'),
    cover_color: (g.cover_color as GroupCoverColor) || 'slate',
    creator_id: typeof g.creator_id === 'string' ? g.creator_id : null,
    members_count: Number(g.members_count || 0),
    created_at: String(g.created_at || new Date().toISOString()),
  };

  if (viewerId) {
    const { data: mem } = await supabase
      .from('study_group_members')
      .select('role')
      .eq('group_id', group.id)
      .eq('user_id', viewerId)
      .maybeSingle();
    if (mem) {
      group.is_member = true;
      group.member_role = mem.role === 'admin' ? 'admin' : 'member';
    }
  }

  return { group, isPreviewMode: false };
}

export async function fetchStudyGroupMembers(groupId: string): Promise<StudyGroupMember[]> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return Object.values(PREVIEW_USERS).map((u, idx) => ({
      id: `preview-gm-${idx}`,
      group_id: groupId,
      user_id: u.id,
      role: idx === 0 ? 'admin' : 'member',
      joined_at: minsAgo(1000 * (idx + 1)),
      profile: u,
    }));
  }

  const { data, error } = await supabase
    .from('study_group_members')
    .select(
      `
      id, group_id, user_id, role, joined_at,
      profile:user_profiles!study_group_members_user_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .eq('group_id', groupId)
    .order('joined_at', { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    group_id: String(r.group_id),
    user_id: String(r.user_id),
    role: r.role === 'admin' ? 'admin' : 'member',
    joined_at: String(r.joined_at || new Date().toISOString()),
    profile: normalizeProfile(r.profile),
  }));
}

export async function createStudyGroup(params: {
  name: string;
  description: string;
  goalTag: string;
  coverColor: GroupCoverColor;
  creatorId: string;
}): Promise<{ group: StudyGroup | null; error?: string }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return {
      group: null,
      error: 'Cần chạy file supabase/schema.sql (Giai đoạn 2) để tạo nhóm học trực tuyến.',
    };
  }

  const slug = slugifyGroupName(params.name);
  const { data, error } = await supabase
    .from('study_groups')
    .insert({
      slug,
      name: params.name.trim(),
      description: params.description.trim(),
      goal_tag: params.goalTag.trim() || 'TOEIC 750+',
      cover_color: params.coverColor,
      creator_id: params.creatorId,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { group: null, error: error?.message || 'Không thể tạo nhóm học.' };
  }

  // Auto join creator as admin
  await supabase.from('study_group_members').insert({
    group_id: data.id,
    user_id: params.creatorId,
    role: 'admin',
  });

  const g = data as Record<string, unknown>;
  return {
    group: {
      id: String(g.id),
      slug: String(g.slug),
      name: String(g.name),
      description: String(g.description || ''),
      goal_tag: String(g.goal_tag || 'TOEIC 750+'),
      cover_color: (g.cover_color as GroupCoverColor) || 'slate',
      creator_id: params.creatorId,
      members_count: 1,
      created_at: String(g.created_at || new Date().toISOString()),
      is_member: true,
      member_role: 'admin',
    },
  };
}

export async function toggleJoinStudyGroup(params: {
  groupId: string;
  userId: string;
  currentlyMember: boolean;
}): Promise<{ ok: boolean }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) return { ok: false };

  if (params.currentlyMember) {
    const { error } = await supabase
      .from('study_group_members')
      .delete()
      .eq('group_id', params.groupId)
      .eq('user_id', params.userId);
    return { ok: !error };
  }

  const { error } = await supabase.from('study_group_members').insert({
    group_id: params.groupId,
    user_id: params.userId,
    role: 'member',
  });
  return { ok: !error };
}

// ============================================================================
// 2. STUDY ROOMS (POMODORO REALTIME + SPEAKING AGORA RTC + PRIVATE ROOMS)
// ============================================================================
export async function hashRoomPasswordSha256(plain: string): Promise<string> {
  const clean = plain.trim();
  if (!clean) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(clean);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-secure context
  let h = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

const PUBLIC_ROOM_COLUMNS =
  'id, name, topic, pomodoro_minutes, break_minutes, is_active, creator_id, created_at, room_type, is_private, max_participants';

function mapStudyRoomRow(r: Record<string, unknown>): StudyRoom {
  const roomType: StudyRoomType = r.room_type === 'speaking' ? 'speaking' : 'study';
  const rawMax = Number(r.max_participants);
  const maxParticipants =
    roomType === 'speaking'
      ? Math.max(2, Math.min(5, Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 5))
      : Number.isFinite(rawMax) && rawMax > 0
      ? rawMax
      : 50;

  return {
    id: String(r.id),
    name: String(r.name),
    topic: String(r.topic || ''),
    room_type: roomType,
    is_private: Boolean(r.is_private),
    max_participants: maxParticipants,
    pomodoro_minutes: Number(r.pomodoro_minutes) === 50 ? 50 : 25,
    break_minutes: Number(r.break_minutes) === 10 ? 10 : 5,
    is_active: r.is_active !== false,
    creator_id: typeof r.creator_id === 'string' ? r.creator_id : null,
    created_at: String(r.created_at || new Date().toISOString()),
    online_count: 0,
  };
}

export async function fetchStudyRooms(): Promise<{ rooms: StudyRoom[]; isPreviewMode: boolean }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return { rooms: PREVIEW_ROOMS, isPreviewMode: true };
  }

  const primaryRes = await supabase
    .from('study_rooms')
    .select(PUBLIC_ROOM_COLUMNS)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  let rawRows: Record<string, unknown>[] | null = primaryRes.error
    ? null
    : (primaryRes.data as unknown as Record<string, unknown>[]);

  // Backward compatibility if speaking/private columns haven't been added yet
  if (primaryRes.error) {
    const fallbackRes = await supabase
      .from('study_rooms')
      .select('id, name, topic, pomodoro_minutes, break_minutes, is_active, creator_id, created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    if (!fallbackRes.error && fallbackRes.data) {
      rawRows = fallbackRes.data as unknown as Record<string, unknown>[];
    }
  }

  if (!rawRows) {
    return { rooms: [], isPreviewMode: false };
  }

  const rooms = rawRows.map(mapStudyRoomRow);
  // Ensure at least one default Speaking Room is always discoverable even before Phần 13 seed runs
  if (!rooms.some((r) => r.room_type === 'speaking')) {
    const defaultSpeaking = PREVIEW_ROOMS.find((r) => r.room_type === 'speaking' && !r.is_private);
    if (defaultSpeaking) {
      rooms.push({ ...defaultSpeaking, online_count: 0 });
    }
  }
  return { rooms, isPreviewMode: false };
}

export async function createStudyRoom(params: {
  name: string;
  topic: string;
  roomType: StudyRoomType;
  isPrivate: boolean;
  password?: string;
  maxParticipants?: number;
  pomodoroMinutes: 25 | 50;
  breakMinutes: 5 | 10;
  creatorId: string;
}): Promise<{ room: StudyRoom | null; error?: string }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return {
      room: null,
      error: 'Cần chạy file supabase/schema.sql để tạo phòng trực tuyến.',
    };
  }

  const safeMax =
    params.roomType === 'speaking'
      ? Math.max(2, Math.min(5, params.maxParticipants ?? 5))
      : Math.max(2, Math.min(100, params.maxParticipants ?? 50));

  if (params.isPrivate && !(params.password || '').trim()) {
    return { room: null, error: 'Vui lòng đặt mật khẩu cho phòng riêng tư.' };
  }

  const passwordHash =
    params.isPrivate && params.password?.trim()
      ? await hashRoomPasswordSha256(params.password.trim())
      : null;

  const insertPayload: Record<string, unknown> = {
    name: params.name.trim(),
    topic: params.topic.trim(),
    room_type: params.roomType,
    is_private: params.isPrivate,
    password_hash: passwordHash,
    max_participants: safeMax,
    pomodoro_minutes: params.pomodoroMinutes,
    break_minutes: params.breakMinutes,
    creator_id: params.creatorId,
    is_active: true,
  };

  const primaryInsert = await supabase
    .from('study_rooms')
    .insert(insertPayload)
    .select(PUBLIC_ROOM_COLUMNS)
    .single();

  let insertedRow: Record<string, unknown> | null = primaryInsert.error
    ? null
    : (primaryInsert.data as unknown as Record<string, unknown>);
  let insertErrorMsg = primaryInsert.error?.message;

  // Fallback for legacy study_rooms without speaking/private columns
  if (primaryInsert.error && params.roomType === 'study' && !params.isPrivate) {
    const fallbackInsert = await supabase
      .from('study_rooms')
      .insert({
        name: params.name.trim(),
        topic: params.topic.trim(),
        pomodoro_minutes: params.pomodoroMinutes,
        break_minutes: params.breakMinutes,
        creator_id: params.creatorId,
        is_active: true,
      })
      .select('id, name, topic, pomodoro_minutes, break_minutes, is_active, creator_id, created_at')
      .single();
    if (!fallbackInsert.error && fallbackInsert.data) {
      insertedRow = fallbackInsert.data as unknown as Record<string, unknown>;
      insertErrorMsg = undefined;
    } else {
      insertErrorMsg = fallbackInsert.error?.message || insertErrorMsg;
    }
  }

  if (!insertedRow) {
    return {
      room: null,
      error:
        insertErrorMsg ||
        'Không thể tạo phòng. Nếu là phòng luyện nói hoặc phòng riêng tư, hãy chạy SQL cập nhật mới trên Supabase.',
    };
  }

  const mapped = mapStudyRoomRow(insertedRow);
  return { room: { ...mapped, online_count: 1 } };
}

export async function verifyStudyRoomPassword(
  roomId: string,
  plainPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const clean = plainPassword.trim();
  if (!clean) return { ok: false, error: 'Vui lòng nhập mật khẩu phòng.' };

  if (roomId.startsWith('preview-')) {
    return clean === '1234'
      ? { ok: true }
      : { ok: false, error: 'Mật khẩu không đúng (mật khẩu thử cho phòng mẫu là 1234).' };
  }

  if (!supabase) return { ok: false, error: 'Chưa kết nối Supabase.' };

  const hash = await hashRoomPasswordSha256(clean);
  const { data, error } = await supabase.rpc('verify_study_room_password', {
    p_room_id: roomId,
    p_password_hash: hash,
  });

  if (error) {
    return {
      ok: false,
      error: 'Hàm xác thực mật khẩu phòng chưa được kích hoạt trên Supabase. Vui lòng chạy SQL mới.',
    };
  }

  return data === true
    ? { ok: true }
    : { ok: false, error: 'Mật khẩu phòng không chính xác.' };
}

export async function fetchStudyRoomMessages(roomId: string): Promise<StudyRoomMessage[]> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return PREVIEW_ROOM_MESSAGES.filter((m) => m.room_id === roomId || roomId === 'preview-room-25-5');
  }

  const { data, error } = await supabase
    .from('study_room_messages')
    .select(
      `
      id, room_id, author_id, content, created_at,
      author:user_profiles!study_room_messages_author_id_fkey (
        id, display_name, avatar_url, target_goal
      )
    `
    )
    .eq('room_id', roomId)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error || !data) return [];

  return (data as Record<string, unknown>[])
    .map((r) => {
      const p = normalizeProfile(r.author);
      return {
        id: String(r.id),
        room_id: String(r.room_id),
        author_id: String(r.author_id),
        content: String(r.content || ''),
        created_at: String(r.created_at || new Date().toISOString()),
        author: p
          ? {
              id: p.id,
              display_name: p.display_name,
              avatar_url: p.avatar_url,
              target_goal: p.target_goal,
            }
          : undefined,
      };
    })
    .reverse();
}

export async function sendStudyRoomMessage(params: {
  roomId: string;
  authorId: string;
  content: string;
}): Promise<{ message: StudyRoomMessage | null; error?: string }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return {
      message: null,
      error: 'Cần chạy supabase/schema.sql (Giai đoạn 2) để chat trực tuyến trong phòng.',
    };
  }

  const { data, error } = await supabase
    .from('study_room_messages')
    .insert({
      room_id: params.roomId,
      author_id: params.authorId,
      content: params.content.trim(),
    })
    .select(
      `
      id, room_id, author_id, content, created_at,
      author:user_profiles!study_room_messages_author_id_fkey (
        id, display_name, avatar_url, target_goal
      )
    `
    )
    .single();

  if (error || !data) {
    return { message: null, error: error?.message || 'Không thể gửi tin nhắn.' };
  }

  const r = data as Record<string, unknown>;
  const p = normalizeProfile(r.author);
  return {
    message: {
      id: String(r.id),
      room_id: String(r.room_id),
      author_id: String(r.author_id),
      content: String(r.content || ''),
      created_at: String(r.created_at || new Date().toISOString()),
      author: p
        ? {
            id: p.id,
            display_name: p.display_name,
            avatar_url: p.avatar_url,
            target_goal: p.target_goal,
          }
        : undefined,
    },
  };
}

// ============================================================================
// 3. DIRECT MESSAGES 1-1
// ============================================================================
function orderedPair(id1: string, id2: string): [string, string] {
  return id1 < id2 ? [id1, id2] : [id2, id1];
}

export async function fetchDirectConversations(
  userId: string
): Promise<{ conversations: DirectConversation[]; isPreviewMode: boolean }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return { conversations: PREVIEW_CONVERSATIONS, isPreviewMode: true };
  }

  const { data, error } = await supabase
    .from('direct_conversations')
    .select(
      `
      id, user_a_id, user_b_id, last_message_text, last_message_at, created_at,
      user_a:user_profiles!direct_conversations_user_a_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      ),
      user_b:user_profiles!direct_conversations_user_b_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .order('last_message_at', { ascending: false })
    .limit(40);

  if (error || !data) {
    return { conversations: [], isPreviewMode: false };
  }

  const convs: DirectConversation[] = (data as Record<string, unknown>[]).map((r) => {
    const userAId = String(r.user_a_id);
    const otherProfile =
      userAId === userId ? normalizeProfile(r.user_b) : normalizeProfile(r.user_a);
    return {
      id: String(r.id),
      user_a_id: userAId,
      user_b_id: String(r.user_b_id),
      last_message_text: String(r.last_message_text || ''),
      last_message_at: String(r.last_message_at || r.created_at || new Date().toISOString()),
      created_at: String(r.created_at || new Date().toISOString()),
      other_user: otherProfile,
      unread_count: 0,
    };
  });

  if (convs.length > 0) {
    const { data: unreadRows } = await supabase
      .from('direct_messages')
      .select('conversation_id')
      .in(
        'conversation_id',
        convs.map((c) => c.id)
      )
      .neq('sender_id', userId)
      .eq('is_read', false);

    const unreadMap = new Map<string, number>();
    for (const row of unreadRows || []) {
      const cid = String(row.conversation_id);
      unreadMap.set(cid, (unreadMap.get(cid) || 0) + 1);
    }
    for (const c of convs) {
      c.unread_count = unreadMap.get(c.id) || 0;
    }
  }

  return { conversations: convs, isPreviewMode: false };
}

export async function getOrCreateDirectConversation(
  viewerId: string,
  otherUserId: string
): Promise<{ conversation: DirectConversation | null; error?: string; isPreviewMode?: boolean }> {
  if (viewerId === otherUserId) {
    return { conversation: null, error: 'Không thể tự nhắn tin cho chính mình.' };
  }
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return { conversation: PREVIEW_CONVERSATIONS[0], isPreviewMode: true };
  }

  const [userA, userB] = orderedPair(viewerId, otherUserId);

  const { data: existing } = await supabase
    .from('direct_conversations')
    .select(
      `
      id, user_a_id, user_b_id, last_message_text, last_message_at, created_at,
      user_a:user_profiles!direct_conversations_user_a_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      ),
      user_b:user_profiles!direct_conversations_user_b_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .eq('user_a_id', userA)
    .eq('user_b_id', userB)
    .maybeSingle();

  if (existing) {
    const r = existing as Record<string, unknown>;
    return {
      conversation: {
        id: String(r.id),
        user_a_id: String(r.user_a_id),
        user_b_id: String(r.user_b_id),
        last_message_text: String(r.last_message_text || ''),
        last_message_at: String(r.last_message_at || new Date().toISOString()),
        created_at: String(r.created_at || new Date().toISOString()),
        other_user:
          String(r.user_a_id) === viewerId ? normalizeProfile(r.user_b) : normalizeProfile(r.user_a),
        unread_count: 0,
      },
    };
  }

  const { data: created, error } = await supabase
    .from('direct_conversations')
    .insert({
      user_a_id: userA,
      user_b_id: userB,
      last_message_text: '',
    })
    .select(
      `
      id, user_a_id, user_b_id, last_message_text, last_message_at, created_at,
      user_a:user_profiles!direct_conversations_user_a_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      ),
      user_b:user_profiles!direct_conversations_user_b_id_fkey (
        id, display_name, avatar_url, bio, target_goal, streak_days, xp, tests_completed, is_public, created_at
      )
    `
    )
    .single();

  if (error || !created) {
    return { conversation: null, error: error?.message || 'Không thể mở hội thoại.' };
  }

  const r = created as Record<string, unknown>;
  return {
    conversation: {
      id: String(r.id),
      user_a_id: String(r.user_a_id),
      user_b_id: String(r.user_b_id),
      last_message_text: '',
      last_message_at: String(r.last_message_at || new Date().toISOString()),
      created_at: String(r.created_at || new Date().toISOString()),
      other_user:
        String(r.user_a_id) === viewerId ? normalizeProfile(r.user_b) : normalizeProfile(r.user_a),
      unread_count: 0,
    },
  };
}

export async function fetchDirectMessages(conversationId: string): Promise<DirectMessage[]> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return PREVIEW_DIRECT_MESSAGES[conversationId] || [];
  }

  const { data, error } = await supabase
    .from('direct_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(100);

  if (error || !data) return [];

  return (data as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    conversation_id: String(r.conversation_id),
    sender_id: String(r.sender_id),
    content: String(r.content || ''),
    is_read: Boolean(r.is_read),
    created_at: String(r.created_at || new Date().toISOString()),
  }));
}

export async function sendDirectMessage(params: {
  conversationId: string;
  senderId: string;
  content: string;
}): Promise<{ message: DirectMessage | null; error?: string }> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) {
    return {
      message: null,
      error: 'Cần chạy supabase/schema.sql (Giai đoạn 2) để nhắn tin trực tuyến.',
    };
  }

  const { data, error } = await supabase
    .from('direct_messages')
    .insert({
      conversation_id: params.conversationId,
      sender_id: params.senderId,
      content: params.content.trim(),
    })
    .select('*')
    .single();

  if (error || !data) {
    return { message: null, error: error?.message || 'Không thể gửi tin nhắn.' };
  }

  const r = data as Record<string, unknown>;
  return {
    message: {
      id: String(r.id),
      conversation_id: String(r.conversation_id),
      sender_id: String(r.sender_id),
      content: String(r.content || ''),
      is_read: Boolean(r.is_read),
      created_at: String(r.created_at || new Date().toISOString()),
    },
  };
}

export async function markDirectConversationRead(
  conversationId: string,
  viewerId: string
): Promise<void> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) return;
  await supabase
    .from('direct_messages')
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', viewerId)
    .eq('is_read', false);
}

export async function fetchTotalUnreadDirectMessages(userId: string): Promise<number> {
  const ready = await isPhase2SchemaReady();
  if (!ready || !supabase) return 0;

  const { count, error } = await supabase
    .from('direct_messages')
    .select('id', { count: 'exact', head: true })
    .neq('sender_id', userId)
    .eq('is_read', false);

  if (error) return 0;
  return count || 0;
}
