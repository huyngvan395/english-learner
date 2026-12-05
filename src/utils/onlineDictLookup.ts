import { SearchIndexEntry, VocabWord, WordPOS } from '../types';
import {
  callGeminiJsonWithCascade,
  LIGHT_AI_MODEL_CASCADE,
} from './geminiWritingService';
import { buildLemmaCandidates } from './lemmatizer';
import { RelationDetailEntry } from './vocabLoader';

export interface OnlineSenseItem {
  definitionEn: string;
  definitionVi?: string;
  exampleEn?: string;
  exampleVi?: string;
  synonyms: string[];
}

export interface OnlinePosMeaningGroup {
  rawPos: string; // e.g. 'verb', 'noun', 'adjective', 'adverb'
  pos: WordPOS;
  senses: OnlineSenseItem[];
}

export interface OnlineDictDetails {
  word: string;
  pos: WordPOS;
  ipaUS: string;
  ipaUK: string;
  meaningVi: string;
  definitionEn: string;
  definitionVi: string;
  exampleEn: string;
  exampleVi: string;
  audioUrlUS?: string;
  audioUrlUK?: string;
  meaningGroups?: OnlinePosMeaningGroup[];
}

export interface AggregatedPosGroup {
  posKey: string; // 'v' | 'n' | 'adj' | 'adv' | 'phrase' | raw POS string
  pos: WordPOS;
  labelVi: string;
  internalMeaningsVi: string[];
  matchedEntries: SearchIndexEntry[];
  onlineSenses: OnlineSenseItem[];
}

const VALID_POS = new Set<string>(['n', 'v', 'adj', 'adv', 'phrase']);
const LOCAL_CACHE_KEY = 'tmh_dict_api_cache_v3';
const MAX_LOCAL_CACHE_ITEMS = 220;

const SESSION_TRANSLATE_CACHE_KEY = 'tmh_quick_translate_session_v1';
const MAX_SESSION_TRANSLATE_ITEMS = 120;
export const MAX_QUICK_TRANSLATE_CHARS = 1500;

// Session-level RAM caches so repeated lookups never re-hit external APIs
const detailsCache = new Map<string, OnlineDictDetails>();
const inFlightRequests = new Map<string, Promise<OnlineDictDetails>>();

const passageTranslateCache = new Map<string, string>();
const inFlightPassageTranslations = new Map<string, Promise<string>>();
let sessionTranslateHydrated = false;

function normalizeTranslateCacheKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function hydrateSessionTranslateCacheOnce(): void {
  if (sessionTranslateHydrated || typeof window === 'undefined') return;
  sessionTranslateHydrated = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_TRANSLATE_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.trim()) {
          passageTranslateCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupted sessionStorage
  }
}

function persistSessionTranslateCache(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(SESSION_TRANSLATE_CACHE_KEY);
    const store: Record<string, string> = raw ? JSON.parse(raw) : {};
    delete store[key];
    store[key] = value;
    const keys = Object.keys(store);
    if (keys.length > MAX_SESSION_TRANSLATE_ITEMS) {
      for (const oldKey of keys.slice(0, keys.length - MAX_SESSION_TRANSLATE_ITEMS)) {
        delete store[oldKey];
      }
    }
    window.sessionStorage.setItem(SESSION_TRANSLATE_CACHE_KEY, JSON.stringify(store));
  } catch {
    // Fail-silent on quota / private mode
  }
}

let localCacheHydrated = false;

function hydrateLocalCacheOnce(): void {
  if (localCacheHydrated || typeof window === 'undefined') return;
  localCacheHydrated = true;
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, OnlineDictDetails>;
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v.word === 'string') {
          detailsCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupted storage
  }
}

function persistLocalCache(key: string, value: OnlineDictDetails): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
    const store: Record<string, OnlineDictDetails> = raw ? JSON.parse(raw) : {};
    // Move/insert as most recent
    delete store[key];
    store[key] = value;
    const keys = Object.keys(store);
    if (keys.length > MAX_LOCAL_CACHE_ITEMS) {
      for (const oldKey of keys.slice(0, keys.length - MAX_LOCAL_CACHE_ITEMS)) {
        delete store[oldKey];
      }
    }
    window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(store));
  } catch {
    // Fail-silent on quota / private mode
  }
}

export const POS_DISPLAY_VI: Record<string, string> = {
  v: 'Động từ (v)',
  verb: 'Động từ (v)',
  n: 'Danh từ (n)',
  noun: 'Danh từ (n)',
  adj: 'Tính từ (adj)',
  adjective: 'Tính từ (adj)',
  adv: 'Trạng từ (adv)',
  adverb: 'Trạng từ (adv)',
  phrase: 'Cụm từ',
  preposition: 'Giới từ (prep)',
  conjunction: 'Liên từ (conj)',
  pronoun: 'Đại từ (pron)',
  interjection: 'Thán từ (interj)',
  exclamation: 'Thán từ',
  determiner: 'Từ hạn định',
};

export function getPosLabelVi(rawPos: string): string {
  const key = (rawPos || '').toLowerCase().trim();
  return POS_DISPLAY_VI[key] || POS_DISPLAY_VI[normalizeWordPos(key)] || rawPos;
}

/**
 * Split semicolon/slash separated Vietnamese glosses into clean deduplicated items
 * (e.g. "vận hành, điều hành; chạy" -> ["vận hành, điều hành", "chạy"]).
 */
export function splitMeaningGlosses(raw?: string): string[] {
  if (!raw) return [];
  const cleaned = raw.replace(/^\[[^\]]+\]\s*/, '').trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/\s*[;/]\s*/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const k = p.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(p);
    }
  }
  return out;
}

const CUSTOM_DECK_IDS = new Set(['listening-saved', 'writing-saved', 'reading-saved', 'vocab-saved']);

/**
 * Aggregate ALL matching entries & POS groups for a word from our ~11,000-word internal
 * dictionary (`searchIndex`), `customWords`, `relationDetail`, and optional async `onlineDetails`.
 */
export function aggregateMultiMeaningGroups(params: {
  word: string;
  searchIndex: SearchIndexEntry[];
  customWords?: VocabWord[];
  relationDetail?: RelationDetailEntry | null;
  onlineDetails?: OnlineDictDetails | null;
  preferredPos?: string;
}): {
  matchedEntries: SearchIndexEntry[];
  groups: AggregatedPosGroup[];
  allVietnameseGlosses: string[];
} {
  const { word, searchIndex, customWords = [], relationDetail, onlineDetails, preferredPos } = params;
  const clean = word.trim().toLowerCase();
  if (!clean) return { matchedEntries: [], groups: [], allVietnameseGlosses: [] };

  const candidates = buildLemmaCandidates(clean);
  const standardRows = searchIndex.filter((r) => !CUSTOM_DECK_IDS.has(r.deckId));

  // Collect ALL entries matching the best candidate (exact first, then lemma)
  let matchedEntries: SearchIndexEntry[] = [];
  for (const cand of candidates) {
    const hits = standardRows.filter((r) => r.word.toLowerCase() === cand);
    if (hits.length > 0) {
      matchedEntries = hits;
      break;
    }
  }

  // Fallback to customWords / full searchIndex if not in standard decks
  if (matchedEntries.length === 0) {
    for (const cand of candidates) {
      const hits = searchIndex.filter((r) => r.word.toLowerCase() === cand);
      if (hits.length > 0) {
        matchedEntries = hits;
        break;
      }
    }
  }

  const groupMap = new Map<string, AggregatedPosGroup>();

  const ensureGroup = (posKey: string, pos: WordPOS): AggregatedPosGroup => {
    const existing = groupMap.get(posKey);
    if (existing) return existing;
    const g: AggregatedPosGroup = {
      posKey,
      pos,
      labelVi: getPosLabelVi(posKey),
      internalMeaningsVi: [],
      matchedEntries: [],
      onlineSenses: [],
    };
    groupMap.set(posKey, g);
    return g;
  };

  const pushGloss = (group: AggregatedPosGroup, rawMeaning?: string) => {
    const glosses = splitMeaningGlosses(rawMeaning);
    for (const gl of glosses) {
      if (!group.internalMeaningsVi.some((x) => x.toLowerCase() === gl.toLowerCase())) {
        group.internalMeaningsVi.push(gl);
      }
    }
  };

  // 1) Internal dictionary entries (all POS & all decks)
  for (const row of matchedEntries) {
    const p = normalizeWordPos(row.partOfSpeech);
    const g = ensureGroup(p, p);
    g.matchedEntries.push(row);
    pushGloss(g, row.meaningVi);
  }

  // 2) Custom words (user saved)
  for (const cw of customWords) {
    if (candidates.includes(cw.word.toLowerCase())) {
      const p = normalizeWordPos(cw.pos);
      const g = ensureGroup(p, p);
      pushGloss(g, cw.meaning);
    }
  }

  // 3) Relation detail entry
  if (relationDetail?.meaningVi) {
    const p = normalizeWordPos(relationDetail.pos);
    const g = ensureGroup(p, p);
    pushGloss(g, relationDetail.meaningVi);
  }

  // 4) Async dictionaryapi.dev meaningGroups enrichment
  if (onlineDetails?.meaningGroups && onlineDetails.meaningGroups.length > 0) {
    for (const og of onlineDetails.meaningGroups) {
      const key = VALID_POS.has(og.pos) && ['noun', 'verb', 'adjective', 'adverb'].includes(og.rawPos)
        ? og.pos
        : og.rawPos || og.pos;
      const g = ensureGroup(key, og.pos);
      for (const sense of og.senses) {
        if (
          sense.definitionEn &&
          !g.onlineSenses.some((s) => s.definitionEn.toLowerCase() === sense.definitionEn.toLowerCase())
        ) {
          g.onlineSenses.push(sense);
        }
      }
    }
  } else if (onlineDetails?.meaningVi && groupMap.size === 0) {
    const p = normalizeWordPos(onlineDetails.pos);
    const g = ensureGroup(p, p);
    pushGloss(g, onlineDetails.meaningVi);
  }

  const pref = preferredPos ? normalizeWordPos(preferredPos) : null;
  const posPriority: Record<string, number> = { v: 1, n: 2, adj: 3, adv: 4, phrase: 5 };
  const groups = Array.from(groupMap.values()).sort((a, b) => {
    if (pref) {
      if (a.pos === pref && b.pos !== pref) return -1;
      if (b.pos === pref && a.pos !== pref) return 1;
    }
    const pa = posPriority[a.posKey] ?? 10;
    const pb = posPriority[b.posKey] ?? 10;
    return pa - pb;
  });

  const allVietnameseGlosses: string[] = [];
  const seenVi = new Set<string>();
  for (const g of groups) {
    for (const vi of g.internalMeaningsVi) {
      const k = vi.toLowerCase();
      if (!seenVi.has(k)) {
        seenVi.add(k);
        allVietnameseGlosses.push(vi);
      }
    }
  }

  return { matchedEntries, groups, allVietnameseGlosses };
}

export function normalizeWordPos(raw?: string, fallback: WordPOS = 'n'): WordPOS {
  const s = (raw || '').toLowerCase().trim();
  if (VALID_POS.has(s)) return s as WordPOS;
  if (s.includes('verb') && !s.includes('adverb')) return 'v';
  if (s.includes('adverb') || s === 'adv') return 'adv';
  if (s.includes('adj')) return 'adj';
  if (s.includes('phrase') || s.includes('idiom')) return 'phrase';
  return fallback;
}

function normCmp(s?: string): string {
  return (s || '').trim().replace(/\s+/g, ' ').replace(/\.+$/, '').toLowerCase();
}

export async function translateEnToViFast(text: string): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return '';

  // Primary: fast Google Translate gtx endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(
      cleaned
    )}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const joined = data[0]
          .map((seg: unknown[]) => (typeof seg?.[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined && normCmp(joined) !== normCmp(cleaned)) {
          return joined;
        }
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  // Fallback: MyMemory free translation API
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleaned)}&langpair=en|vi`
    );
    if (res.ok) {
      const data = await res.json();
      const tr = data?.responseData?.translatedText;
      if (typeof tr === 'string' && tr.trim() && normCmp(tr) !== normCmp(cleaned)) {
        return tr.trim();
      }
    }
  } catch {
    // Graceful offline fallback
  }

  return '';
}

/**
 * Batch-translate multiple short English definitions/examples into Vietnamese in 1-2 parallel HTTP calls.
 * Preserves 1:1 order; automatically falls back to individual fast translation if a separator drifts.
 */
export async function batchTranslateEnToVi(texts: string[]): Promise<string[]> {
  if (texts.length === 0) return [];

  const uniqueMap = new Map<string, number>();
  const uniqueList: string[] = [];
  const indexMap = texts.map((raw) => {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean) return -1;
    const existing = uniqueMap.get(clean);
    if (existing !== undefined) return existing;
    const idx = uniqueList.length;
    uniqueMap.set(clean, idx);
    uniqueList.push(clean);
    return idx;
  });

  if (uniqueList.length === 0) return texts.map(() => '');

  // Pack unique strings into chunks <= 680 chars separated by newline
  const chunks: { startIdx: number; items: string[] }[] = [];
  let cur: string[] = [];
  let curLen = 0;
  let startIdx = 0;

  for (let i = 0; i < uniqueList.length; i += 1) {
    const item = uniqueList[i];
    if (cur.length > 0 && curLen + item.length + 2 > 680) {
      chunks.push({ startIdx, items: cur });
      startIdx = i;
      cur = [item];
      curLen = item.length;
    } else {
      cur.push(item);
      curLen += item.length + 2;
    }
  }
  if (cur.length > 0) chunks.push({ startIdx, items: cur });

  const translatedUnique = new Array<string>(uniqueList.length).fill('');

  await Promise.all(
    chunks.map(async (chunk) => {
      if (chunk.items.length === 1) {
        const tr = await translateEnToViFast(chunk.items[0]);
        translatedUnique[chunk.startIdx] = tr;
        return;
      }

      const joinedInput = chunk.items.join('\n');
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(
          joinedInput
        )}`;
        const res = await fetchWithTimeout(url, 10000);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.[0])) {
            const fullVi = data[0]
              .map((seg: unknown[]) => (typeof seg?.[0] === 'string' ? seg[0] : ''))
              .join('');
            const lines = fullVi
              .split(/\r?\n/)
              .map((l: string) => l.trim())
              .filter((l: string) => l.length > 0);
            if (lines.length === chunk.items.length) {
              for (let j = 0; j < chunk.items.length; j += 1) {
                const candidate = lines[j];
                translatedUnique[chunk.startIdx + j] =
                  normCmp(candidate) !== normCmp(chunk.items[j]) ? candidate : '';
              }
              return;
            }
          }
        }
      } catch {
        // Fall through to per-item fallback
      }

      // Safe per-item fallback (bounded parallelism)
      const results = await Promise.all(chunk.items.map((item) => translateEnToViFast(item)));
      for (let j = 0; j < chunk.items.length; j += 1) {
        translatedUnique[chunk.startIdx + j] = results[j] || '';
      }
    })
  );

  return indexMap.map((idx) => (idx >= 0 ? translatedUnique[idx] || '' : ''));
}

function hasAllSenseViTranslations(groups?: OnlinePosMeaningGroup[]): boolean {
  if (!groups || groups.length === 0) return false;
  for (const g of groups) {
    for (const s of g.senses) {
      if (s.definitionEn && !s.definitionVi) return false;
    }
  }
  return true;
}

export async function enrichMeaningGroupsWithVi(
  groups: OnlinePosMeaningGroup[]
): Promise<OnlinePosMeaningGroup[]> {
  if (!groups.length) return groups;

  const jobs: { groupIdx: number; senseIdx: number; field: 'definitionVi' | 'exampleVi'; text: string }[] = [];
  groups.forEach((g, gIdx) => {
    g.senses.forEach((s, sIdx) => {
      if (s.definitionEn && !s.definitionVi) {
        jobs.push({ groupIdx: gIdx, senseIdx: sIdx, field: 'definitionVi', text: s.definitionEn });
      }
      if (s.exampleEn && !s.exampleVi) {
        jobs.push({ groupIdx: gIdx, senseIdx: sIdx, field: 'exampleVi', text: s.exampleEn });
      }
    });
  });

  if (jobs.length === 0) return groups;

  const translated = await batchTranslateEnToVi(jobs.map((j) => j.text));
  const nextGroups: OnlinePosMeaningGroup[] = groups.map((g) => ({
    ...g,
    senses: g.senses.map((s) => ({ ...s })),
  }));

  jobs.forEach((job, idx) => {
    const vi = translated[idx]?.trim();
    if (vi && normCmp(vi) !== normCmp(job.text)) {
      nextGroups[job.groupIdx].senses[job.senseIdx][job.field] = vi;
    }
  });

  return nextGroups;
}

function splitTextForTranslation(text: string, maxChunkLen: number): string[] {
  if (text.length <= maxChunkLen) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > maxChunkLen) {
    const slice = remaining.slice(0, maxChunkLen);
    // Prefer splitting at sentence end, then clause/space boundary
    const sentenceCut = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
    let cutIdx = sentenceCut > maxChunkLen * 0.45 ? sentenceCut + 1 : slice.lastIndexOf(' ');
    if (cutIdx < maxChunkLen * 0.3) cutIdx = maxChunkLen;
    chunks.push(remaining.slice(0, cutIdx).trim());
    remaining = remaining.slice(cutIdx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function translateSingleChunkEnToVi(chunk: string): Promise<string> {
  // Primary: fast Google Translate gtx endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(
      chunk
    )}`;
    const res = await fetchWithTimeout(url, 10000);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        const joined = data[0]
          .map((seg: unknown[]) => (typeof seg?.[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined) {
          return joined;
        }
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  // Fallback: MyMemory free translation API (keep chunk <= 450 chars for MyMemory limits)
  const subChunks = splitTextForTranslation(chunk, 450);
  const translatedSubs: string[] = [];
  for (const sub of subChunks) {
    const res = await fetchWithTimeout(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(sub)}&langpair=en|vi`,
      10000
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const tr = data?.responseData?.translatedText;
    if (typeof tr === 'string' && tr.trim()) {
      translatedSubs.push(tr.trim());
    } else {
      throw new Error('Empty translation response');
    }
  }
  return translatedSubs.join(' ').trim();
}

export function getCachedPassageTranslation(text: string): string | null {
  hydrateSessionTranslateCacheOnce();
  const key = normalizeTranslateCacheKey(text);
  if (!key) return null;
  return passageTranslateCache.get(key) || null;
}

/**
 * Translate an English sentence or paragraph directly to Vietnamese with:
 * - Session-level RAM Map + sessionStorage caching
 * - In-flight request deduplication
 * - Safe length chunking (up to MAX_QUICK_TRANSLATE_CHARS)
 * - Throws a friendly error when offline or API fails so UI can display Retry.
 */
export async function translatePassageEnToVi(text: string): Promise<string> {
  hydrateSessionTranslateCacheOnce();
  const normalized = text.trim().replace(/\s+/g, ' ').slice(0, MAX_QUICK_TRANSLATE_CHARS).trim();
  if (!normalized) return '';

  const cacheKey = normalizeTranslateCacheKey(normalized);
  const cached = passageTranslateCache.get(cacheKey);
  if (cached) return cached;

  const existing = inFlightPassageTranslations.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<string> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Bạn đang ngoại tuyến. Vui lòng kiểm tra kết nối mạng và thử lại.');
    }

    const chunks = splitTextForTranslation(normalized, 700);
    const translatedChunks = await Promise.all(chunks.map((c) => translateSingleChunkEnToVi(c)));
    const result = translatedChunks.join(' ').replace(/\s+/g, ' ').trim();

    if (!result) {
      throw new Error('Không nhận được bản dịch từ máy chủ. Vui lòng thử lại.');
    }

    passageTranslateCache.set(cacheKey, result);
    persistSessionTranslateCache(cacheKey, result);
    return result;
  })();

  inFlightPassageTranslations.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightPassageTranslations.delete(cacheKey);
  }
}

export function getCachedOnlineDictDetails(word: string, preferredPos?: string): OnlineDictDetails | null {
  hydrateLocalCacheOnce();
  const key = `${word.trim().toLowerCase()}|${preferredPos ? normalizeWordPos(preferredPos) : ''}`;
  return detailsCache.get(key) || detailsCache.get(`${word.trim().toLowerCase()}|`) || null;
}

/**
 * Fetch IPA (US/UK), ALL POS meaning groups with numbered definitions, examples & synonyms from
 * `dictionaryapi.dev` + fast Vietnamese translations.
 * Results are cached in BOTH RAM and `localStorage` (`tmh_dict_api_cache_v2`) with in-flight deduplication.
 * Completely fail-silent when offline or word is not found.
 */
export async function fetchOnlineDictDetails(
  term: string,
  preferredPos?: string
): Promise<OnlineDictDetails> {
  hydrateLocalCacheOnce();
  const cleanTerm = term.trim();
  const normalizedPos = preferredPos ? normalizeWordPos(preferredPos) : '';
  const cacheKey = `${cleanTerm.toLowerCase()}|${normalizedPos}`;
  const baseKey = `${cleanTerm.toLowerCase()}|`;

  const cached =
    detailsCache.get(cacheKey) ||
    (detailsCache.get(baseKey)?.meaningGroups ? detailsCache.get(baseKey) : undefined);
  if (cached && cached.meaningGroups && hasAllSenseViTranslations(cached.meaningGroups)) {
    return cached;
  }

  const existing = inFlightRequests.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<OnlineDictDetails> => {
    const isSingleWord = !cleanTerm.includes(' ');
    const dictPromise = isSingleWord
      ? fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanTerm.toLowerCase())}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);

    const meaningQuery = normalizedPos === 'v' && isSingleWord ? `to ${cleanTerm}` : cleanTerm;
    const [dictJson, rawMeaningVi] = await Promise.all([
      dictPromise,
      translateEnToViFast(meaningQuery),
    ]);

    let ipaUS = '';
    let ipaUK = '';
    let audioUrlUS: string | undefined;
    let audioUrlUK: string | undefined;
    let pos: WordPOS = normalizedPos
      ? (normalizedPos as WordPOS)
      : isSingleWord
      ? 'n'
      : 'phrase';
    let definitionEn = '';
    let exampleEn = '';
    const meaningGroupsMap = new Map<string, OnlinePosMeaningGroup>();

    if (Array.isArray(dictJson) && dictJson[0]) {
      // Collect phonetics across all returned dictionary entries
      for (const entry of dictJson) {
        if (Array.isArray(entry?.phonetics)) {
          for (const ph of entry.phonetics) {
            const audio = typeof ph?.audio === 'string' ? ph.audio.trim() : '';
            const text = typeof ph?.text === 'string' ? ph.text.trim() : '';
            if (audio.includes('-us.') || audio.includes('/us/')) {
              if (!audioUrlUS) audioUrlUS = audio;
              if (text && !ipaUS) ipaUS = text;
            } else if (audio.includes('-uk.') || audio.includes('/uk/')) {
              if (!audioUrlUK) audioUrlUK = audio;
              if (text && !ipaUK) ipaUK = text;
            } else {
              if (audio && !audioUrlUS) audioUrlUS = audio;
              if (text && !ipaUS) ipaUS = text;
            }
          }
        }
        if (!ipaUS && typeof entry?.phonetic === 'string' && entry.phonetic.trim()) {
          ipaUS = entry.phonetic.trim();
        }
      }
      if (!ipaUK) ipaUK = ipaUS;
      if (!ipaUS) ipaUS = ipaUK;

      // Collect ALL POS meanings across all entries returned by dictionaryapi.dev
      const allMeanings: Array<{
        partOfSpeech?: string;
        synonyms?: string[];
        definitions?: Array<{ definition?: string; example?: string; synonyms?: string[] }>;
      }> = [];
      for (const entry of dictJson) {
        if (Array.isArray(entry?.meanings)) {
          allMeanings.push(...entry.meanings);
        }
      }

      for (const m of allMeanings) {
        const rawPos = (m.partOfSpeech || '').toLowerCase().trim();
        if (!rawPos) continue;
        const normP = normalizeWordPos(rawPos, pos);
        let group = meaningGroupsMap.get(rawPos);
        if (!group) {
          group = { rawPos, pos: normP, senses: [] };
          meaningGroupsMap.set(rawPos, group);
        }
        const groupSyns = Array.isArray(m.synonyms)
          ? m.synonyms.filter((s) => typeof s === 'string' && s.trim()).slice(0, 5)
          : [];
        const defs = Array.isArray(m.definitions) ? m.definitions : [];
        for (const d of defs) {
          const defText = typeof d?.definition === 'string' ? d.definition.trim() : '';
          if (!defText) continue;
          if (group.senses.some((s) => s.definitionEn.toLowerCase() === defText.toLowerCase())) {
            continue;
          }
          const defSyns = Array.isArray(d?.synonyms)
            ? d.synonyms.filter((s) => typeof s === 'string' && s.trim()).slice(0, 4)
            : [];
          const mergedSyns = Array.from(new Set([...defSyns, ...(group.senses.length === 0 ? groupSyns : [])])).slice(0, 5);
          group.senses.push({
            definitionEn: defText,
            exampleEn: typeof d?.example === 'string' && d.example.trim() ? d.example.trim() : undefined,
            synonyms: mergedSyns,
          });
          if (group.senses.length >= 6) break;
        }
      }

      const preferredMeaning =
        (normalizedPos
          ? allMeanings.find((m) => normalizeWordPos(m.partOfSpeech) === normalizedPos)
          : undefined) || allMeanings[0];

      if (preferredMeaning) {
        pos = normalizeWordPos(preferredMeaning.partOfSpeech, pos);
        const defs = Array.isArray(preferredMeaning.definitions) ? preferredMeaning.definitions : [];
        if (defs[0]?.definition) {
          definitionEn = defs[0].definition.trim();
        }
        const withExample = defs.find((d) => typeof d?.example === 'string' && d.example.trim());
        if (withExample?.example) {
          exampleEn = withExample.example.trim();
        }
      }

      if (!exampleEn) {
        for (const m of allMeanings) {
          const defs = Array.isArray(m.definitions) ? m.definitions : [];
          const hit = defs.find((d) => typeof d?.example === 'string' && d.example.trim());
          if (hit?.example) {
            exampleEn = hit.example.trim();
            break;
          }
        }
      }
    }

    const rawMeaningGroups = Array.from(meaningGroupsMap.values()).filter((g) => g.senses.length > 0);

    // Batch-translate ALL numbered senses + examples & primary definition/example in parallel
    const [meaningGroups, definitionVi, exampleVi] = await Promise.all([
      enrichMeaningGroupsWithVi(rawMeaningGroups),
      definitionEn ? translateEnToViFast(definitionEn) : Promise.resolve(''),
      exampleEn ? translateEnToViFast(exampleEn) : Promise.resolve(''),
    ]);

    // Reuse first matching sense translation if primary definitionVi was empty
    const firstSense = meaningGroups[0]?.senses?.[0];
    const resolvedDefVi =
      (normCmp(definitionVi) !== normCmp(definitionEn) ? definitionVi : '') ||
      firstSense?.definitionVi ||
      '';
    const resolvedExVi =
      (normCmp(exampleVi) !== normCmp(exampleEn) ? exampleVi : '') ||
      firstSense?.exampleVi ||
      '';

    const result: OnlineDictDetails = {
      word: cleanTerm,
      pos,
      ipaUS,
      ipaUK,
      meaningVi: rawMeaningVi || '',
      definitionEn,
      definitionVi: resolvedDefVi,
      exampleEn,
      exampleVi: resolvedExVi,
      audioUrlUS,
      audioUrlUK,
      meaningGroups,
    };

    detailsCache.set(cacheKey, result);
    detailsCache.set(baseKey, result);
    if (meaningGroups.length > 0 || result.meaningVi || result.ipaUS) {
      persistLocalCache(baseKey, result);
    }
    return result;
  })();

  inFlightRequests.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

/**
 * Lightweight AI helper: generates a concise, natural bilingual example on demand.
 * Uses LIGHT_AI_MODEL_CASCADE (Gemma 4 26B 14.4K RPD first -> Gemini 3.5/3.1 Flash Lite)
 * so high-quota Flash Lite capacity is preserved for Writing & Speaking grading.
 */
export async function generateAiBilingualExample(params: {
  word: string;
  pos?: string;
  meaningVi?: string;
  definitionEn?: string;
}): Promise<{ en: string; vi: string } | null> {
  const prompt = [
    `Create ONE concise, natural, practical English sentence (10-18 words, workplace or everyday TOEIC/IELTS style) using the exact word/phrase "${params.word}" (${params.pos || 'n'}).`,
    params.meaningVi ? `Vietnamese meaning context: ${params.meaningVi}.` : '',
    params.definitionEn ? `English definition: ${params.definitionEn}.` : '',
    'Return ONLY valid JSON with exact keys: {"en": "...", "vi": "..."} where "vi" is a natural Vietnamese translation.',
  ]
    .filter(Boolean)
    .join('\n');

  const { data: parsed } = await callGeminiJsonWithCascade<{ en?: string; vi?: string }>({
    cascade: LIGHT_AI_MODEL_CASCADE,
    userPrompt: prompt,
    responseSchema: {
      type: 'OBJECT',
      properties: {
        en: { type: 'STRING' },
        vi: { type: 'STRING' },
      },
      required: ['en', 'vi'],
    },
    temperature: 0.3,
    maxOutputTokens: 512,
  });

  if (parsed?.en?.trim() && parsed?.vi?.trim()) {
    return { en: parsed.en.trim(), vi: parsed.vi.trim() };
  }
  return null;
}
