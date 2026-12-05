import { SearchIndexEntry } from '../types';
import { supabase } from '../lib/supabase';
import { hashRoomPasswordSha256 } from './communityPhase2Service';

export type BattleDeckFilter = 'all' | 'oxford-a1-b1' | 'oxford-b2-c1' | 'toeic';

export type BattleMode = 'multiple_choice' | 'typing' | 'word_rain';

export interface BattleModeOption {
  id: BattleMode;
  label: string;
  shortLabel: string;
  desc: string;
}

export const BATTLE_MODE_OPTIONS: BattleModeOption[] = [
  {
    id: 'multiple_choice',
    label: 'Trắc nghiệm phản xạ',
    shortLabel: 'Trắc nghiệm',
    desc: 'Chọn nhanh nghĩa / từ đúng trong 4 phương án, tính điểm tốc độ.',
  },
  {
    id: 'typing',
    label: 'Gõ từ chủ động 1vs1',
    shortLabel: 'Gõ từ 1vs1',
    desc: 'Xem nghĩa Việt, IPA & ô chữ cái — đua tốc độ gõ + Combo x1.2 / x1.5.',
  },
  {
    id: 'word_rain',
    label: 'Cơn mưa từ vựng 1vs1',
    shortLabel: 'Mưa từ vựng',
    desc: 'Gõ bắn hạ từ đang rơi đồng bộ 60fps — bảo vệ 5 tim trước đối thủ.',
  },
];

export interface VocabBattleQuestion {
  id: string;
  wordId: string;
  deckId: string;
  word: string;
  pos: string;
  ipa: string;
  ipaUK?: string;
  meaningVi: string;
  direction: 'en_to_vi' | 'vi_to_en';
  prompt: string;
  options: string[];
  correctIndex: number;
  rainSpawnMs?: number;
  rainLanePct?: number;
}

export interface VocabBattleRoom {
  id: string;
  room_code: string;
  host_id: string;
  host_name: string;
  guest_id: string | null;
  guest_name: string | null;
  battle_mode: BattleMode;
  deck_filter: BattleDeckFilter;
  question_count: 10 | 15 | 20;
  seconds_per_question: 10 | 15;
  is_private: boolean;
  status: 'waiting' | 'playing' | 'finished';
  questions: VocabBattleQuestion[];
  winner_id: string | null;
  created_at: string;
  is_bot_match?: boolean;
}

export const BATTLE_DECK_OPTIONS: { id: BattleDeckFilter; label: string; desc: string }[] = [
  { id: 'all', label: 'Tất cả', desc: 'Tổng hợp toàn bộ kho từ' },
  { id: 'oxford-a1-b1', label: 'Oxford A1–B1', desc: 'Nền tảng & thông dụng' },
  { id: 'oxford-b2-c1', label: 'Oxford B2–C1', desc: 'Học thuật & nâng cao' },
  { id: 'toeic', label: 'TOEIC', desc: 'Từ vựng trọng tâm TOEIC' },
];

const FALLBACK_BATTLE_WORDS: SearchIndexEntry[] = [
  { id: 'fb-1', word: 'negotiate', meaningVi: 'đàm phán, thương lượng', ipaUS: '/nɪˈɡoʊʃieɪt/', partOfSpeech: 'v', deckId: 'toeic-600' },
  { id: 'fb-2', word: 'invoice', meaningVi: 'hóa đơn thanh toán', ipaUS: '/ˈɪnvɔɪs/', partOfSpeech: 'n', deckId: 'toeic-600' },
  { id: 'fb-3', word: 'reliable', meaningVi: 'đáng tin cậy', ipaUS: '/rɪˈlaɪəbl/', partOfSpeech: 'adj', deckId: 'oxford-3000' },
  { id: 'fb-4', word: 'implement', meaningVi: 'triển khai, thực hiện', ipaUS: '/ˈɪmplɪment/', partOfSpeech: 'v', deckId: 'oxford-5000' },
  { id: 'fb-5', word: 'schedule', meaningVi: 'lịch trình, kế hoạch', ipaUS: '/ˈskedʒuːl/', partOfSpeech: 'n', deckId: 'toeic-600' },
  { id: 'fb-6', word: 'collaborate', meaningVi: 'hợp tác, cộng tác', ipaUS: '/kəˈlæbəreɪt/', partOfSpeech: 'v', deckId: 'oxford-5000' },
  { id: 'fb-7', word: 'deadline', meaningVi: 'hạn chót hoàn thành', ipaUS: '/ˈdedlaɪn/', partOfSpeech: 'n', deckId: 'toeic-600' },
  { id: 'fb-8', word: 'efficient', meaningVi: 'hiệu quả, năng suất', ipaUS: '/ɪˈfɪʃnt/', partOfSpeech: 'adj', deckId: 'oxford-3000' },
  { id: 'fb-9', word: 'evaluate', meaningVi: 'đánh giá, thẩm định', ipaUS: '/ɪˈvæljueɪt/', partOfSpeech: 'v', deckId: 'oxford-5000' },
  { id: 'fb-10', word: 'revenue', meaningVi: 'doanh thu, thu nhập', ipaUS: '/ˈrevənuː/', partOfSpeech: 'n', deckId: 'toeic-ets' },
  { id: 'fb-11', word: 'warranty', meaningVi: 'giấy bảo hành', ipaUS: '/ˈwɔːrənti/', partOfSpeech: 'n', deckId: 'toeic-600' },
  { id: 'fb-12', word: 'comprehensive', meaningVi: 'toàn diện, bao quát', ipaUS: '/ˌkɑːmprɪˈhensɪv/', partOfSpeech: 'adj', deckId: 'oxford-5000' },
  { id: 'fb-13', word: 'strategy', meaningVi: 'chiến lược', ipaUS: '/ˈstrætədʒi/', partOfSpeech: 'n', deckId: 'oxford-3000' },
  { id: 'fb-14', word: 'postpone', meaningVi: 'trì hoãn, hoãn lại', ipaUS: '/poʊˈspoʊn/', partOfSpeech: 'v', deckId: 'toeic-600' },
  { id: 'fb-15', word: 'applicant', meaningVi: 'ứng viên nộp đơn', ipaUS: '/ˈæplɪkənt/', partOfSpeech: 'n', deckId: 'toeic-ets' },
  { id: 'fb-16', word: 'flexible', meaningVi: 'linh hoạt, mềm dẻo', ipaUS: '/ˈfleksəbl/', partOfSpeech: 'adj', deckId: 'oxford-3000' },
  { id: 'fb-17', word: 'authorize', meaningVi: 'ủy quyền, cho phép', ipaUS: '/ˈɔːθəraɪz/', partOfSpeech: 'v', deckId: 'toeic-ets' },
  { id: 'fb-18', word: 'substantial', meaningVi: 'đáng kể, lớn lao', ipaUS: '/səbˈstænʃl/', partOfSpeech: 'adj', deckId: 'oxford-5000' },
  { id: 'fb-19', word: 'reimburse', meaningVi: 'hoàn trả chi phí', ipaUS: '/ˌriːɪmˈbɜːrs/', partOfSpeech: 'v', deckId: 'toeic-600' },
  { id: 'fb-20', word: 'inventory', meaningVi: 'hàng tồn kho, kiểm kê', ipaUS: '/ˈɪnvəntɔːri/', partOfSpeech: 'n', deckId: 'toeic-600' },
];

const PREVIEW_WAITING_ROOMS: VocabBattleRoom[] = [
  {
    id: 'preview-battle-1',
    room_code: 'TOEIC1',
    host_id: 'preview-minh-anh',
    host_name: 'Nguyễn Minh Anh',
    guest_id: null,
    guest_name: null,
    battle_mode: 'multiple_choice',
    deck_filter: 'toeic',
    question_count: 10,
    seconds_per_question: 10,
    is_private: false,
    status: 'waiting',
    questions: [],
    winner_id: null,
    created_at: new Date(Date.now() - 180_000).toISOString(),
    is_bot_match: true,
  },
  {
    id: 'preview-battle-2',
    room_code: 'TYPE85',
    host_id: 'preview-thao-vy',
    host_name: 'Lê Thảo Vy',
    guest_id: null,
    guest_name: null,
    battle_mode: 'typing',
    deck_filter: 'oxford-b2-c1',
    question_count: 15,
    seconds_per_question: 15,
    is_private: true,
    status: 'waiting',
    questions: [],
    winner_id: null,
    created_at: new Date(Date.now() - 320_000).toISOString(),
    is_bot_match: true,
  },
  {
    id: 'preview-battle-3',
    room_code: 'RAIN99',
    host_id: 'preview-hoang-nam',
    host_name: 'Trần Hoàng Nam',
    guest_id: null,
    guest_name: null,
    battle_mode: 'word_rain',
    deck_filter: 'oxford-a1-b1',
    question_count: 15,
    seconds_per_question: 10,
    is_private: false,
    status: 'waiting',
    questions: [],
    winner_id: null,
    created_at: new Date(Date.now() - 120_000).toISOString(),
    is_bot_match: true,
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function filterWordsByDeck(entries: SearchIndexEntry[], filter: BattleDeckFilter): SearchIndexEntry[] {
  const valid = entries.filter(
    (e) =>
      e.word &&
      e.word.trim().length >= 2 &&
      e.meaningVi &&
      e.meaningVi.trim().length >= 2 &&
      !e.deckId.endsWith('-saved')
  );

  if (filter === 'all') return valid;

  const matched = valid.filter((e) => {
    const d = e.deckId.toLowerCase();
    if (filter === 'toeic') return d.includes('toeic') || d.includes('business');
    if (filter === 'oxford-a1-b1') return d.includes('oxford-3000') || d.includes('common') || d.includes('communication');
    if (filter === 'oxford-b2-c1') return d.includes('oxford-5000') || d.includes('ielts') || d.includes('toefl') || d.includes('sat');
    return true;
  });

  return matched.length >= 20 ? matched : valid;
}

export function generateBattleQuestions(
  searchIndex: SearchIndexEntry[],
  deckFilter: BattleDeckFilter,
  count: 10 | 15 | 20,
  battleMode: BattleMode = 'multiple_choice'
): VocabBattleQuestion[] {
  const rawPool = filterWordsByDeck(
    searchIndex.length >= 20 ? searchIndex : FALLBACK_BATTLE_WORDS,
    deckFilter
  );
  // For typing / word_rain, prefer clean single English words (3-12 chars) for crisp gameplay
  const typingSafe =
    battleMode === 'multiple_choice'
      ? rawPool
      : rawPool.filter((e) => /^[a-zA-Z]{3,12}$/.test(e.word.trim()));

  const safePool = typingSafe.length >= 16 ? typingSafe : FALLBACK_BATTLE_WORDS;
  const targetCount = battleMode === 'word_rain' ? 32 : count;

  // Deduplicate by lowercase word
  const uniqueMap = new Map<string, SearchIndexEntry>();
  for (const row of shuffleArray(safePool)) {
    const k = row.word.trim().toLowerCase();
    if (!uniqueMap.has(k)) {
      uniqueMap.set(k, row);
    }
    if (uniqueMap.size >= Math.max(targetCount * 3, 90)) break;
  }

  const candidates = Array.from(uniqueMap.values());
  const selected = candidates.slice(0, Math.min(targetCount, candidates.length));

  // Synchronized Word Rain schedule (both players receive identical spawn timings & lanes)
  const lanes = [14, 32, 50, 68, 84];
  let rainCursorMs = 350;

  return selected.map((target, idx) => {
    const direction: 'en_to_vi' | 'vi_to_en' =
      battleMode === 'multiple_choice' ? (idx % 2 === 0 ? 'en_to_vi' : 'vi_to_en') : 'vi_to_en';
    const cleanMeaning = target.meaningVi
      .replace(/^\[[^\]]+\]\s*/, '')
      .split(/[;,]/)
      .slice(0, 2)
      .join(', ')
      .trim();

    const distractors = shuffleArray(
      candidates.filter((c) => c.word.toLowerCase() !== target.word.toLowerCase())
    )
      .slice(0, 3)
      .map((d) =>
        direction === 'en_to_vi'
          ? d.meaningVi.replace(/^\[[^\]]+\]\s*/, '').trim()
          : d.word.trim()
      );

    const correctValue = direction === 'en_to_vi' ? cleanMeaning : target.word.trim();
    const rawOptions = shuffleArray([correctValue, ...distractors]);
    const correctIndex = rawOptions.indexOf(correctValue);

    const spawnMs = rainCursorMs;
    // Accelerating wave cadence from 2500ms down to 1350ms
    rainCursorMs += Math.max(1350, 2500 - idx * 45);
    const lanePct = lanes[(idx * 2 + (idx % 3)) % lanes.length];

    return {
      id: `bq-${idx + 1}-${target.id}`,
      wordId: target.id,
      deckId: target.deckId,
      word: target.word.trim(),
      pos: target.partOfSpeech || 'n',
      ipa: target.ipaUS && target.ipaUS !== '/.../' ? target.ipaUS : '',
      ipaUK: target.ipaUS && target.ipaUS !== '/.../' ? target.ipaUS : '',
      meaningVi: cleanMeaning || target.meaningVi.trim(),
      direction,
      prompt: direction === 'en_to_vi' ? target.word.trim() : cleanMeaning || target.meaningVi.trim(),
      options: rawOptions,
      correctIndex: Math.max(0, correctIndex),
      rainSpawnMs: battleMode === 'word_rain' ? spawnMs : undefined,
      rainLanePct: battleMode === 'word_rain' ? lanePct : undefined,
    };
  });
}

let battleSchemaReadyCache: boolean | null = null;

export async function isBattleSchemaReady(): Promise<boolean> {
  if (!supabase) return false;
  if (battleSchemaReadyCache !== null) return battleSchemaReadyCache;
  try {
    const { error } = await supabase.from('vocab_battle_rooms').select('id').limit(1);
    battleSchemaReadyCache = !error;
    return battleSchemaReadyCache;
  } catch {
    battleSchemaReadyCache = false;
    return false;
  }
}

const PUBLIC_BATTLE_COLUMNS =
  'id, room_code, host_id, host_name, guest_id, guest_name, battle_mode, deck_filter, question_count, seconds_per_question, is_private, status, questions, winner_id, created_at';

const LEGACY_BATTLE_COLUMNS =
  'id, room_code, host_id, host_name, guest_id, guest_name, deck_filter, question_count, seconds_per_question, is_private, status, questions, winner_id, created_at';

function mapBattleRoomRow(r: Record<string, unknown>, fallbackMode: BattleMode = 'multiple_choice'): VocabBattleRoom {
  const qCnt = Number(r.question_count);
  const sec = Number(r.seconds_per_question);
  const rawMode = String(r.battle_mode || fallbackMode);
  const battleMode: BattleMode =
    rawMode === 'typing' || rawMode === 'word_rain' ? rawMode : 'multiple_choice';
  return {
    id: String(r.id),
    room_code: String(r.room_code || ''),
    host_id: String(r.host_id || ''),
    host_name: String(r.host_name || 'Đấu thủ 1'),
    guest_id: typeof r.guest_id === 'string' ? r.guest_id : null,
    guest_name: typeof r.guest_name === 'string' ? r.guest_name : null,
    battle_mode: battleMode,
    deck_filter: (['all', 'oxford-a1-b1', 'oxford-b2-c1', 'toeic'].includes(String(r.deck_filter))
      ? String(r.deck_filter)
      : 'all') as BattleDeckFilter,
    question_count: qCnt === 15 ? 15 : qCnt === 20 ? 20 : 10,
    seconds_per_question: sec === 15 ? 15 : 10,
    is_private: Boolean(r.is_private),
    status: (['waiting', 'playing', 'finished'].includes(String(r.status))
      ? String(r.status)
      : 'waiting') as VocabBattleRoom['status'],
    questions: Array.isArray(r.questions) ? (r.questions as VocabBattleQuestion[]) : [],
    winner_id: typeof r.winner_id === 'string' ? r.winner_id : null,
    created_at: String(r.created_at || new Date().toISOString()),
  };
}

export async function fetchOpenBattleRooms(): Promise<{
  rooms: VocabBattleRoom[];
  isPreviewMode: boolean;
}> {
  const ready = await isBattleSchemaReady();
  if (!ready || !supabase) {
    return { rooms: PREVIEW_WAITING_ROOMS, isPreviewMode: true };
  }

  const primary = await supabase
    .from('vocab_battle_rooms')
    .select(PUBLIC_BATTLE_COLUMNS)
    .eq('status', 'waiting')
    .order('created_at', { ascending: false })
    .limit(20);

  if (!primary.error && primary.data) {
    return {
      rooms: (primary.data as unknown as Record<string, unknown>[]).map((r) => mapBattleRoomRow(r)),
      isPreviewMode: false,
    };
  }

  const legacy = await supabase
    .from('vocab_battle_rooms')
    .select(LEGACY_BATTLE_COLUMNS)
    .eq('status', 'waiting')
    .order('created_at', { ascending: false })
    .limit(20);

  if (legacy.error || !legacy.data) {
    return { rooms: [], isPreviewMode: false };
  }
  return {
    rooms: (legacy.data as unknown as Record<string, unknown>[]).map((r) => mapBattleRoomRow(r)),
    isPreviewMode: false,
  };
}

export async function createCustomBattleRoom(params: {
  hostId: string;
  hostName: string;
  battleMode: BattleMode;
  deckFilter: BattleDeckFilter;
  questionCount: 10 | 15 | 20;
  secondsPerQuestion: 10 | 15;
  isPrivate: boolean;
  password?: string;
  questions: VocabBattleQuestion[];
}): Promise<{ room: VocabBattleRoom | null; error?: string }> {
  const ready = await isBattleSchemaReady();
  if (!ready || !supabase) {
    // Graceful local 1v1 simulation room if Supabase battle tables are not migrated yet
    return {
      room: {
        id: `local-duel-${Date.now()}`,
        room_code: generateRoomCode(),
        host_id: params.hostId,
        host_name: params.hostName,
        guest_id: 'bot-opponent',
        guest_name: 'Đối thủ Luyện tập',
        battle_mode: params.battleMode,
        deck_filter: params.deckFilter,
        question_count: params.questionCount,
        seconds_per_question: params.secondsPerQuestion,
        is_private: params.isPrivate,
        status: 'playing',
        questions: params.questions,
        winner_id: null,
        created_at: new Date().toISOString(),
        is_bot_match: true,
      },
    };
  }

  const passwordHash =
    params.isPrivate && params.password?.trim()
      ? await hashRoomPasswordSha256(params.password.trim())
      : null;

  const basePayload = {
    room_code: generateRoomCode(),
    host_id: params.hostId,
    host_name: params.hostName,
    deck_filter: params.deckFilter,
    question_count: params.questionCount,
    seconds_per_question: params.secondsPerQuestion,
    is_private: params.isPrivate,
    password_hash: passwordHash,
    status: 'waiting',
    questions: params.questions,
  };

  const primary = await supabase
    .from('vocab_battle_rooms')
    .insert({ ...basePayload, battle_mode: params.battleMode })
    .select(PUBLIC_BATTLE_COLUMNS)
    .single();

  if (!primary.error && primary.data) {
    return { room: mapBattleRoomRow(primary.data as unknown as Record<string, unknown>, params.battleMode) };
  }

  const fallback = await supabase
    .from('vocab_battle_rooms')
    .insert(basePayload)
    .select(LEGACY_BATTLE_COLUMNS)
    .single();

  if (fallback.error || !fallback.data) {
    return { room: null, error: fallback.error?.message || 'Không thể tạo phòng thi đấu 1vs1.' };
  }

  return {
    room: mapBattleRoomRow(fallback.data as unknown as Record<string, unknown>, params.battleMode),
  };
}

export async function findOrCreateQuickMatch(params: {
  userId: string;
  displayName: string;
  battleMode: BattleMode;
  deckFilter: BattleDeckFilter;
  questionCount: 10 | 15 | 20;
  secondsPerQuestion: 10 | 15;
  questions: VocabBattleQuestion[];
}): Promise<{
  status: 'matched' | 'waiting' | 'bot_fallback';
  room: VocabBattleRoom;
}> {
  const ready = await isBattleSchemaReady();
  if (!ready || !supabase) {
    return {
      status: 'bot_fallback',
      room: {
        id: `local-quick-${Date.now()}`,
        room_code: generateRoomCode(),
        host_id: params.userId,
        host_name: params.displayName,
        guest_id: 'bot-opponent',
        guest_name: 'Đối thủ ngẫu nhiên',
        battle_mode: params.battleMode,
        deck_filter: params.deckFilter,
        question_count: params.questionCount,
        seconds_per_question: params.secondsPerQuestion,
        is_private: false,
        status: 'playing',
        questions: params.questions,
        winner_id: null,
        created_at: new Date().toISOString(),
        is_bot_match: true,
      },
    };
  }

  // Call atomic RPC (passes p_battle_mode if migrated, gracefully falls back)
  const rpcRes = await supabase.rpc('find_or_create_vocab_match', {
    p_deck_filter: params.deckFilter,
    p_question_count: params.questionCount,
    p_seconds_per_question: params.secondsPerQuestion,
    p_questions: params.questions,
    p_display_name: params.displayName,
    p_battle_mode: params.battleMode,
  });

  if (!rpcRes.error && rpcRes.data) {
    const payload = rpcRes.data as { matched?: boolean; room_id?: string };
    if (payload.room_id) {
      const { data: roomRow } = await supabase
        .from('vocab_battle_rooms')
        .select(PUBLIC_BATTLE_COLUMNS)
        .eq('id', payload.room_id)
        .single();
      if (roomRow) {
        const mapped = mapBattleRoomRow(
          roomRow as unknown as Record<string, unknown>,
          params.battleMode
        );
        return {
          status: payload.matched || mapped.status === 'playing' ? 'matched' : 'waiting',
          room: mapped,
        };
      }
    }
  }

  // Fallback if RPC not upgraded yet: instant practice opponent in the chosen battleMode
  return {
    status: 'bot_fallback',
    room: {
      id: `local-quick-${Date.now()}`,
      room_code: generateRoomCode(),
      host_id: params.userId,
      host_name: params.displayName,
      guest_id: 'bot-opponent',
      guest_name: 'Đối thủ ngẫu nhiên',
      battle_mode: params.battleMode,
      deck_filter: params.deckFilter,
      question_count: params.questionCount,
      seconds_per_question: params.secondsPerQuestion,
      is_private: false,
      status: 'playing',
      questions: params.questions,
      winner_id: null,
      created_at: new Date().toISOString(),
      is_bot_match: true,
    },
  };
}

export async function cancelVocabMatchmaking(userId: string, roomId?: string): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('vocab_battle_queue').delete().eq('user_id', userId);
    if (roomId && !roomId.startsWith('local-')) {
      await supabase
        .from('vocab_battle_rooms')
        .delete()
        .eq('id', roomId)
        .eq('host_id', userId)
        .eq('status', 'waiting');
    }
  } catch {
    // Ignore
  }
}

export async function joinVocabBattleRoom(params: {
  roomIdOrCode: string;
  userId: string;
  displayName: string;
  password?: string;
  fallbackQuestions?: VocabBattleQuestion[];
}): Promise<{ room: VocabBattleRoom | null; error?: string }> {
  const ready = await isBattleSchemaReady();
  if (!ready || !supabase || params.roomIdOrCode.startsWith('preview-')) {
    const preview = PREVIEW_WAITING_ROOMS.find(
      (r) =>
        r.id === params.roomIdOrCode ||
        r.room_code.toUpperCase() === params.roomIdOrCode.trim().toUpperCase()
    );
    if (!preview) {
      return { room: null, error: 'Không tìm thấy phòng đấu với mã này.' };
    }
    if (preview.is_private && (params.password || '').trim() !== '1234') {
      return { room: null, error: 'Mật khẩu không đúng (mật khẩu thử cho phòng mẫu: 1234).' };
    }
    return {
      room: {
        ...preview,
        guest_id: params.userId,
        guest_name: params.displayName,
        status: 'playing',
        questions: params.fallbackQuestions || [],
        is_bot_match: true,
      },
    };
  }

  const key = params.roomIdOrCode.trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
  const { data: found } = await supabase
    .from('vocab_battle_rooms')
    .select(PUBLIC_BATTLE_COLUMNS)
    .eq(isUuid ? 'id' : 'room_code', isUuid ? key : key.toUpperCase())
    .maybeSingle();

  if (!found) {
    return { room: null, error: 'Không tìm thấy phòng đấu này.' };
  }

  const mapped = mapBattleRoomRow(found as unknown as Record<string, unknown>);
  if (mapped.status !== 'waiting' && mapped.host_id !== params.userId && mapped.guest_id !== params.userId) {
    return { room: null, error: 'Phòng đấu này đã đủ 2 người hoặc đã kết thúc.' };
  }

  if (mapped.is_private && mapped.host_id !== params.userId) {
    const hash = await hashRoomPasswordSha256(params.password || '');
    const { data: ok, error: vErr } = await supabase.rpc('verify_battle_room_password', {
      p_room_id: mapped.id,
      p_password_hash: hash,
    });
    if (vErr || ok !== true) {
      return { room: null, error: 'Mật khẩu phòng đấu không chính xác.' };
    }
  }

  if (mapped.host_id === params.userId) {
    return { room: mapped };
  }

  const { data: updated, error: updErr } = await supabase
    .from('vocab_battle_rooms')
    .update({
      guest_id: params.userId,
      guest_name: params.displayName,
      status: 'playing',
    })
    .eq('id', mapped.id)
    .is('guest_id', null)
    .select(PUBLIC_BATTLE_COLUMNS)
    .single();

  if (updErr || !updated) {
    return { room: null, error: 'Phòng đấu vừa có người khác vào trước. Vui lòng chọn phòng khác.' };
  }

  return { room: mapBattleRoomRow(updated as unknown as Record<string, unknown>) };
}

export async function saveBattleParticipantResult(params: {
  roomId: string;
  userId: string;
  displayName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  winnerId?: string | null;
}): Promise<void> {
  if (!supabase || params.roomId.startsWith('local-') || params.roomId.startsWith('preview-')) {
    return;
  }
  try {
    await supabase.from('vocab_battle_participants').upsert(
      {
        room_id: params.roomId,
        user_id: params.userId,
        display_name: params.displayName,
        score: params.score,
        correct_count: params.correctCount,
        total_questions: params.totalQuestions,
        finished_at: new Date().toISOString(),
      },
      { onConflict: 'room_id,user_id' }
    );

    if (params.winnerId !== undefined) {
      await supabase
        .from('vocab_battle_rooms')
        .update({ status: 'finished', winner_id: params.winnerId })
        .eq('id', params.roomId);
    }
  } catch {
    // Best-effort persistence
  }
}
