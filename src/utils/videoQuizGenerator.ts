import { SearchIndexEntry, VideoQuizItem, VideoSentence } from '../types';
import { buildLemmaCandidates } from './lemmatizer';

const FUNCTION_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'so', 'as', 'at', 'by', 'for', 'in', 'of', 'on',
  'to', 'up', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did',
  'has', 'have', 'had', 'it', 'its', 'he', 'him', 'his', 'she', 'her', 'hers', 'we', 'us', 'our',
  'they', 'them', 'their', 'you', 'your', 'yours', 'i', 'me', 'my', 'mine', 'this', 'that',
  'these', 'those', 'who', 'whom', 'whose', 'which', 'what', 'when', 'where', 'why', 'how',
  'not', 'no', 'yes', 'oh', 'uh', 'um', 'ah', 'hey', 'hi', 'ok', 'okay', 'well', 'just',
  'very', 'too', 'also', 'then', 'than', 'now', 'here', 'there', 'from', 'with', 'into', 'out',
  'off', 'over', 'can', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall',
  'all', 'any', 'some', 'one', 'two', 'more', 'most', 'much', 'many', 'such', 'only', 'own',
  'same', 'both', 'each', 'few', 'other', 'about', 'after', 'before', 'because', 'while',
  'don', 'doesn', 'didn', 'won', 'wouldn', 'couldn', 'shouldn', 'isn', 'aren', 'wasn', 'weren',
  'haven', 'hasn', 'hadn', 'll', 've', 're', 'm', 's', 't', 'd', 'gonna', 'wanna', 'gotta',
]);

const FALLBACK_DISTRACTOR_BANK: Record<string, string[]> = {
  v: [
    'improve', 'develop', 'consider', 'practice', 'explain', 'remember', 'discover', 'create',
    'support', 'achieve', 'manage', 'prepare', 'decide', 'provide', 'express', 'continue',
    'compare', 'connect', 'describe', 'require', 'explore', 'maintain', 'recognize', 'respond',
  ],
  n: [
    'strategy', 'solution', 'schedule', 'language', 'business', 'progress', 'example', 'opinion',
    'decision', 'approach', 'audience', 'question', 'resource', 'feedback', 'headline', 'journey',
    'pattern', 'challenge', 'context', 'benefit', 'routine', 'purpose', 'balance', 'insight',
  ],
  adj: [
    'effective', 'practical', 'important', 'confident', 'different', 'essential', 'accurate',
    'natural', 'complex', 'creative', 'positive', 'reliable', 'flexible', 'familiar', 'specific',
    'valuable', 'relevant', 'consistent', 'obvious', 'helpful', 'typical', 'efficient',
  ],
  adv: [
    'quickly', 'clearly', 'actually', 'usually', 'recently', 'carefully', 'naturally', 'directly',
    'smoothly', 'regularly', 'properly', 'gradually', 'especially', 'honestly', 'finally', 'simply',
  ],
  phrase: [
    'find out', 'give up', 'carry on', 'point out', 'figure out', 'look forward', 'set up',
    'take over', 'come across', 'break down', 'turn out', 'make sure', 'pick up', 'work out',
  ],
};

interface DictMeta {
  entry: SearchIndexEntry;
  cefr: string;
  priority: number; // Higher = better target keyword (B2/C1 > B1 > A2 > A1)
  pos: string;
}

interface IndexedDictionary {
  byWord: Map<string, DictMeta>;
  phrases: { phrase: string; regex: RegExp; meta: DictMeta }[];
  byPos: Map<string, DictMeta[]>;
  allWords: DictMeta[];
}

const dictCache = new WeakMap<SearchIndexEntry[], IndexedDictionary>();

function deckIdToCefrAndPriority(deckId: string): { cefr: string; priority: number } {
  switch (deckId) {
    case 'oxford-5000-b2':
    case 'oxford-3000-b2':
    case 'topic-business':
    case 'toeic-ets':
      return { cefr: 'B2', priority: 100 };
    case 'toeic-idioms':
      return { cefr: 'B2', priority: 105 };
    case 'oxford-5000-c1':
    case 'ielts-core':
    case 'toefl-essential':
    case 'sat-core':
      return { cefr: 'C1', priority: 95 };
    case 'oxford-3000-b1':
    case 'toeic-600':
    case 'thpt-qg':
      return { cefr: 'B1', priority: 80 };
    case 'oxford-3000-a2':
    case 'communication-daily':
      return { cefr: 'A2', priority: 60 };
    case 'oxford-3000-a1':
    case 'common-1000':
      return { cefr: 'A1', priority: 40 };
    default:
      return { cefr: 'B1', priority: 55 };
  }
}

function normalizePos(raw?: string): string {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'v' || s.startsWith('verb')) return 'v';
  if (s === 'n' || s.startsWith('noun')) return 'n';
  if (s === 'adj' || s.startsWith('adj')) return 'adj';
  if (s === 'adv' || s.startsWith('adv')) return 'adv';
  if (s === 'phrase' || s.includes('idiom') || s.includes('phrasal')) return 'phrase';
  return 'n';
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildIndexedDictionary(searchIndex: SearchIndexEntry[]): IndexedDictionary {
  const cached = dictCache.get(searchIndex);
  if (cached) return cached;

  const byWord = new Map<string, DictMeta>();
  const phrases: { phrase: string; regex: RegExp; meta: DictMeta }[] = [];
  const byPos = new Map<string, DictMeta[]>();
  const allWords: DictMeta[] = [];

  for (const entry of searchIndex) {
    const rawWord = (entry.word || '').trim();
    if (!rawWord) continue;
    const low = rawWord.toLowerCase();
    const { cefr, priority } = deckIdToCefrAndPriority(entry.deckId || '');
    const pos = rawWord.includes(' ') ? 'phrase' : normalizePos(entry.partOfSpeech);
    const meta: DictMeta = { entry, cefr, priority, pos };

    const existing = byWord.get(low);
    if (!existing || priority > existing.priority) {
      byWord.set(low, meta);
    }
  }

  for (const [low, meta] of byWord.entries()) {
    if (low.includes(' ')) {
      // Only include clean 2-3 word phrasal verbs / expressions
      const wc = low.split(/\s+/).length;
      if (wc >= 2 && wc <= 3 && /^[a-z\s-]+$/.test(low)) {
        phrases.push({
          phrase: low,
          regex: new RegExp(`\\b${escapeRegExp(low)}\\b`, 'i'),
          meta,
        });
      }
    } else if (/^[a-z]{3,}$/.test(low) && !FUNCTION_STOPWORDS.has(low)) {
      allWords.push(meta);
      const bucket = byPos.get(meta.pos) || [];
      bucket.push(meta);
      byPos.set(meta.pos, bucket);
    }
  }

  const built: IndexedDictionary = { byWord, phrases, byPos, allWords };
  dictCache.set(searchIndex, built);
  return built;
}

/** Deterministic 32-bit FNV-1a hash */
function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function matchCasing(candidate: string, template: string): string {
  if (!candidate || !template) return candidate;
  const first = template[0];
  const rest = template.slice(1);
  if (template.length > 1 && template === template.toUpperCase() && /[A-Z]/.test(template)) {
    return candidate.toUpperCase();
  }
  if (first >= 'A' && first <= 'Z' && rest === rest.toLowerCase()) {
    return candidate[0].toUpperCase() + candidate.slice(1).toLowerCase();
  }
  return candidate.toLowerCase();
}

function lookupWordInDict(token: string, dict: IndexedDictionary): DictMeta | null {
  const low = token.toLowerCase();
  const direct = dict.byWord.get(low);
  if (direct) return direct;

  const lemmas = buildLemmaCandidates(low);
  for (const lem of lemmas) {
    if (lem === low) continue;
    const hit = dict.byWord.get(lem);
    if (hit) return hit;
  }
  return null;
}

function replaceFirstExactWord(sentence: string, target: string): string {
  const re = new RegExp(`\\b${escapeRegExp(target)}\\b`, 'i');
  if (re.test(sentence)) {
    return sentence.replace(re, '____');
  }
  const idx = sentence.toLowerCase().indexOf(target.toLowerCase());
  if (idx >= 0) {
    return `${sentence.slice(0, idx)}____${sentence.slice(idx + target.length)}`;
  }
  return sentence;
}

function sanitizeCuratedItem(
  item: VideoQuizItem,
  sent: VideoSentence,
  rng: () => number
): VideoQuizItem | null {
  const ans = (item.answer || '').trim();
  if (!ans || !item.prompt || !item.prompt.includes('____')) return null;

  const seen = new Set<string>([ans.toLowerCase()]);
  const uniqueOpts: string[] = [ans];
  for (const rawOpt of item.options || []) {
    const clean = (rawOpt || '').trim();
    const low = clean.toLowerCase();
    if (!clean || seen.has(low)) continue;
    seen.add(low);
    uniqueOpts.push(clean);
    if (uniqueOpts.length === 4) break;
  }

  if (uniqueOpts.length < 4) return null;

  return {
    ...item,
    id: `vq-${sent.index + 1}`,
    sentenceIndex: sent.index,
    start: sent.start,
    end: sent.end,
    sentenceVi: item.sentenceVi || sent.textVi,
    options: deterministicShuffle(uniqueOpts, rng),
  };
}

/**
 * Generates a full-length, 100%-sentence-coverage Quiz for ANY video (library or custom).
 * - Guarantees 1 quiz question per subtitle sentence in exact chronological order.
 * - Prioritizes phrasal verbs & dictionary keywords (B2/C1 -> B1 -> A2 -> A1) with real CEFR/IPA/meaning.
 * - Falls back smoothly to the longest meaningful alphabetic word on short sentences (never drops a sentence).
 * - Uses deterministic seeding (`videoId + sentenceIndex`) so options & order never jump across re-renders.
 */
export function generateFullVideoQuiz(
  videoId: string,
  sentences: VideoSentence[],
  existingQuizItems: VideoQuizItem[] = [],
  searchIndex: SearchIndexEntry[] = []
): VideoQuizItem[] {
  if (!sentences || sentences.length === 0) return [];

  const dict = buildIndexedDictionary(searchIndex);

  // Map any pre-existing curated quiz items by sentenceIndex for rich reuse
  const curatedBySentenceIdx = new Map<number, VideoQuizItem>();
  for (const q of existingQuizItems) {
    if (typeof q.sentenceIndex === 'number' && !curatedBySentenceIdx.has(q.sentenceIndex)) {
      curatedBySentenceIdx.set(q.sentenceIndex, q);
    }
  }

  // Pre-collect unique alphabetic words from this video as local domain distractors
  const videoWordPool: string[] = [];
  const videoWordSet = new Set<string>();
  for (const s of sentences) {
    const matches = s.textEn.match(/\b[A-Za-z]{3,}\b/g) || [];
    for (const w of matches) {
      const low = w.toLowerCase();
      if (!FUNCTION_STOPWORDS.has(low) && !videoWordSet.has(low)) {
        videoWordSet.add(low);
        videoWordPool.push(low);
      }
    }
  }

  const recentAnswers: string[] = [];
  const quizList: VideoQuizItem[] = [];

  for (let i = 0; i < sentences.length; i += 1) {
    const sent = sentences[i];
    const textEn = (sent.textEn || '').trim();
    if (!textEn) continue;

    const rng = createRng(hashSeed(`${videoId}::${sent.index}::v2`));

    // Reuse curated item if valid & complete (preserving rich author annotations)
    const curated = curatedBySentenceIdx.get(sent.index);
    if (curated) {
      const sanitized = sanitizeCuratedItem(curated, sent, rng);
      if (sanitized) {
        quizList.push(sanitized);
        recentAnswers.push(sanitized.answer.toLowerCase());
        if (recentAnswers.length > 4) recentAnswers.shift();
        continue;
      }
    }

    // Step 1: Select best target word/phrase for this sentence (NEVER skip!)
    let answer = '';
    let matchedMeta: DictMeta | null = null;

    // 1a. Check phrasal verbs / multi-word idioms from dictionary first
    if (dict.phrases.length > 0 && textEn.length >= 10) {
      const lowerSent = textEn.toLowerCase();
      for (const ph of dict.phrases) {
        if (!lowerSent.includes(ph.phrase)) continue;
        const m = textEn.match(ph.regex);
        if (m && m[0] && !recentAnswers.includes(ph.phrase)) {
          answer = m[0];
          matchedMeta = ph.meta;
          break;
        }
      }
    }

    // 1b. Score alphabetic tokens in sentence (B2/C1 -> B1 -> A2 -> A1 -> longest meaningful word)
    if (!answer) {
      const alphaTokens = textEn.match(/\b[A-Za-z]+\b/g) || [];
      let bestScore = -1;
      let bestToken = '';
      let bestMeta: DictMeta | null = null;

      for (const rawTok of alphaTokens) {
        const low = rawTok.toLowerCase();
        const isStop = FUNCTION_STOPWORDS.has(low);
        const dictHit = !isStop && low.length >= 3 ? lookupWordInDict(low, dict) : null;

        let score = 0;
        if (dictHit) {
          score = dictHit.priority + Math.min(12, low.length);
        } else if (!isStop && low.length >= 4) {
          score = 25 + Math.min(18, low.length * 2);
        } else if (!isStop && low.length >= 2) {
          score = 12 + low.length;
        } else {
          // Very short / stopword-only sentence fallback
          score = 1 + low.length * 0.5;
        }

        // Mild penalty for repeating an answer tested in the last 4 sentences
        if (recentAnswers.includes(low)) {
          score -= 35;
        }

        if (score > bestScore) {
          bestScore = score;
          bestToken = rawTok;
          bestMeta = dictHit;
        }
      }

      if (bestToken) {
        answer = bestToken;
        matchedMeta = bestMeta;
      } else {
        // Ultra-rare fallback (sentence with only digits/symbols like "2025!")
        const anyTok = textEn.match(/[A-Za-z0-9']+/)?.[0] || textEn.split(/\s+/)[0] || textEn;
        answer = anyTok;
        matchedMeta = null;
      }
    }

    const prompt = replaceFirstExactWord(textEn, answer);
    const answerLower = answer.toLowerCase();
    const sentLower = textEn.toLowerCase();
    const targetPos = matchedMeta ? matchedMeta.pos : answer.includes(' ') ? 'phrase' : 'n';
    const targetMeaningNorm = (matchedMeta?.entry.meaningVi || '').trim().toLowerCase();

    // Step 2: Generate 3 deterministic, realistic, non-duplicate distractors
    const distractors: string[] = [];
    const usedOptLowers = new Set<string>([answerLower]);

    const tryPushDistractor = (candRaw: string, candMeaning?: string) => {
      if (distractors.length >= 3) return;
      const clean = (candRaw || '').trim();
      const low = clean.toLowerCase();
      if (!clean || usedOptLowers.has(low)) return;
      // Avoid picking another word already visible in this exact sentence
      if (low.length >= 3 && new RegExp(`\\b${escapeRegExp(low)}\\b`, 'i').test(sentLower)) return;
      // Avoid exact same Vietnamese meaning as the correct answer
      if (targetMeaningNorm && candMeaning && candMeaning.trim().toLowerCase() === targetMeaningNorm) {
        return;
      }
      usedOptLowers.add(low);
      distractors.push(matchCasing(clean, answer));
    };

    // Source A: Dictionary entries matching POS & close length
    if (targetPos === 'phrase' && dict.phrases.length > 0) {
      const startOffset = Math.floor(rng() * dict.phrases.length);
      for (let step = 0; step < Math.min(60, dict.phrases.length) && distractors.length < 3; step += 1) {
        const pick = dict.phrases[(startOffset + step * 7) % dict.phrases.length];
        tryPushDistractor(pick.phrase, pick.meta.entry.meaningVi);
      }
    } else {
      const posPool = dict.byPos.get(targetPos) || dict.allWords;
      if (posPool.length > 0) {
        const startOffset = Math.floor(rng() * posPool.length);
        const stride = 13;
        // Pass 1: same POS + similar length (±3 chars)
        for (let step = 0; step < Math.min(80, posPool.length) && distractors.length < 3; step += 1) {
          const pick = posPool[(startOffset + step * stride) % posPool.length];
          const w = pick.entry.word;
          if (Math.abs(w.length - answer.length) <= 3) {
            tryPushDistractor(w, pick.entry.meaningVi);
          }
        }
        // Pass 2: same POS any length
        for (let step = 0; step < Math.min(60, posPool.length) && distractors.length < 3; step += 1) {
          const pick = posPool[(startOffset + step * 11) % posPool.length];
          tryPushDistractor(pick.entry.word, pick.entry.meaningVi);
        }
      }
    }

    // Source B: Other words from the same video
    if (distractors.length < 3 && videoWordPool.length > 0) {
      const startOffset = Math.floor(rng() * videoWordPool.length);
      for (let step = 0; step < videoWordPool.length && distractors.length < 3; step += 1) {
        const w = videoWordPool[(startOffset + step * 5) % videoWordPool.length];
        tryPushDistractor(w);
      }
    }

    // Source C: Guaranteed built-in fallback bank (never leaves < 4 options)
    const fallbackArr = FALLBACK_DISTRACTOR_BANK[targetPos] || FALLBACK_DISTRACTOR_BANK.n;
    const fbOffset = Math.floor(rng() * fallbackArr.length);
    for (let step = 0; step < fallbackArr.length && distractors.length < 3; step += 1) {
      tryPushDistractor(fallbackArr[(fbOffset + step) % fallbackArr.length]);
    }
    if (distractors.length < 3) {
      for (const extra of FALLBACK_DISTRACTOR_BANK.n) {
        tryPushDistractor(extra);
      }
    }

    const options = deterministicShuffle([answer, ...distractors.slice(0, 3)], rng);

    quizList.push({
      id: `vq-${sent.index + 1}`,
      sentenceIndex: sent.index,
      start: sent.start,
      end: sent.end,
      prompt: prompt.includes('____') ? prompt : `${textEn} (____)`,
      sentenceVi: sent.textVi,
      answer,
      options,
      meaningVi:
        matchedMeta?.entry.meaningVi?.trim() ||
        'Từ khóa xuất hiện trong câu nói — bôi đen từ để tra nghĩa chi tiết.',
      cefr: matchedMeta ? matchedMeta.cefr : '',
      ipa: matchedMeta?.entry.ipaUS && matchedMeta.entry.ipaUS !== '/.../' ? matchedMeta.entry.ipaUS : '',
      pos: matchedMeta ? matchedMeta.pos : targetPos,
    });

    recentAnswers.push(answerLower);
    if (recentAnswers.length > 4) recentAnswers.shift();
  }

  return quizList;
}
