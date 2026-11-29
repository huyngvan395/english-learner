import { buildLemmaCandidates } from './lemmatizer';

export interface PhraseMeaning {
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface PhraseEntry {
  id: string;
  phrase: string;
  kind: 'phrasal-verb' | 'idiom' | 'collocation';
  baseVerb: string;
  particles: string[];
  patternTokens?: string[];
  separable: boolean;
  cefr: 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
  category: string;
  meanings: PhraseMeaning[];
  note: string;
}

export interface MatchedPhrase {
  entry: PhraseEntry;
  /** Exact text segment in the original sentence (e.g. "splash out", "try something on") */
  matchedText: string;
  /** 0-based start word index in sentence.trim().split(/\s+/) */
  startIndex: number;
  /** 0-based inclusive end word index in sentence.trim().split(/\s+/) */
  endIndex: number;
  /** Core token indices (e.g. verb + particle indices [4, 6] for "try something on") */
  keyTokenIndices: number[];
  /** All token indices inside [startIndex..endIndex] */
  spanTokenIndices: number[];
}

interface SentenceToken {
  /** Original 0-based whitespace-split word index in the sentence */
  origIndex: number;
  raw: string;
  norm: string;
  lemmas: string[];
  endsClause: boolean;
}

interface CompiledPhraseIndex {
  byBaseVerb: Map<string, PhraseEntry[]>;
  byFirstToken: Map<string, PhraseEntry[]>;
  patternEntries: PhraseEntry[];
}

const CLAUSE_BREAK_RE = /[,.;:!?—–()[\]{}"]$/;

/**
 * Words that should NOT appear in the intervening object slot of a separable phrasal verb
 * (prevents false positives like "try to turn it on" matching "try (sth) on").
 */
const GAP_BLOCKLIST = new Set([
  'to',
  'and',
  'or',
  'but',
  'if',
  'when',
  'while',
  'because',
  'although',
  'though',
  'since',
  'unless',
  'until',
  'that',
  'which',
  'who',
  'whom',
  'whose',
  'where',
  'with',
  'from',
  'into',
  'onto',
  'about',
  'after',
  'before',
  'during',
  'without',
  'for',
  'at',
  'in',
  'on',
  'by',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'have',
  'has',
  'had',
  'do',
  'does',
  'did',
  'will',
  'would',
  'shall',
  'should',
  'can',
  'could',
  'may',
  'might',
  'must',
]);

const POSSESSIVES = new Set(['my', 'your', 'his', 'her', 'its', 'our', 'their']);

let phrasesCache: PhraseEntry[] | null = null;
let phrasesPromise: Promise<PhraseEntry[]> | null = null;
const compiledIndexCache = new WeakMap<PhraseEntry[], CompiledPhraseIndex>();

/**
 * Lazy-load /data/phrases.json once and cache in RAM.
 */
export async function loadPhrases(): Promise<PhraseEntry[]> {
  if (phrasesCache) return phrasesCache;
  if (phrasesPromise) return phrasesPromise;

  phrasesPromise = fetch('/data/phrases.json')
    .then(async (res) => {
      if (!res.ok) return [];
      const data = (await res.json()) as PhraseEntry[];
      phrasesCache = Array.isArray(data) ? data : [];
      return phrasesCache;
    })
    .catch(() => {
      phrasesPromise = null;
      return [];
    });

  return phrasesPromise;
}

export function getLoadedPhrases(): PhraseEntry[] {
  return phrasesCache || [];
}

export function setLoadedPhrases(entries: PhraseEntry[]): void {
  phrasesCache = entries;
}

function getCompiledIndex(phrases: PhraseEntry[]): CompiledPhraseIndex {
  const existing = compiledIndexCache.get(phrases);
  if (existing) return existing;

  const byBaseVerb = new Map<string, PhraseEntry[]>();
  const byFirstToken = new Map<string, PhraseEntry[]>();
  const patternEntries: PhraseEntry[] = [];

  for (const entry of phrases) {
    if (entry.kind === 'phrasal-verb' && entry.baseVerb && entry.particles.length > 0) {
      const list = byBaseVerb.get(entry.baseVerb) || [];
      list.push(entry);
      byBaseVerb.set(entry.baseVerb, list);
    } else if (entry.patternTokens && entry.patternTokens.length >= 2) {
      patternEntries.push(entry);
      const first = entry.patternTokens[0];
      const list = byFirstToken.get(first) || [];
      list.push(entry);
      byFirstToken.set(first, list);
    }
  }

  const compiled: CompiledPhraseIndex = { byBaseVerb, byFirstToken, patternEntries };
  compiledIndexCache.set(phrases, compiled);
  return compiled;
}

function normalizeTokenText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
}

/**
 * Tokenize sentence keeping exact alignment with whitespace-split indices,
 * while also expanding hyphenated words like "state-of-the-art" onto the same origIndex.
 */
function tokenizeForMatching(sentence: string): {
  origWords: string[];
  tokens: SentenceToken[];
} {
  const origWords = sentence.trim().split(/\s+/).filter(Boolean);
  const tokens: SentenceToken[] = [];

  for (let i = 0; i < origWords.length; i += 1) {
    const raw = origWords[i];
    const endsClause = CLAUSE_BREAK_RE.test(raw);
    const cleanedWhole = raw.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9'\-]+$/g, '');

    if (cleanedWhole.includes('-')) {
      const subParts = cleanedWhole.split('-').filter(Boolean);
      subParts.forEach((part, subIdx) => {
        const norm = normalizeTokenText(part);
        if (!norm) return;
        tokens.push({
          origIndex: i,
          raw: part,
          norm,
          lemmas: buildLemmaCandidates(norm),
          endsClause: subIdx === subParts.length - 1 ? endsClause : false,
        });
      });
    } else {
      const norm = normalizeTokenText(raw);
      if (!norm) continue;
      tokens.push({
        origIndex: i,
        raw,
        norm,
        lemmas: buildLemmaCandidates(norm),
        endsClause,
      });
    }
  }

  return { origWords, tokens };
}

function isPossessiveToken(norm: string): boolean {
  return POSSESSIVES.has(norm) || /^[a-z]+['’]s$/.test(norm);
}

/**
 * Match all phrasal verbs, idioms, and TOEIC collocations in a sentence.
 * - Handles verb inflections ("splashed out", "splashing out", "tried something on", "made a splash")
 * - Supports separable phrasal verbs with 1-3 intervening words ("try something on", "set you back")
 * - Respects clause punctuation boundaries (never jumps across commas/periods)
 * - Resolves overlaps in favor of more specific multi-particle phrases ("splash out on" > "splash out")
 */
export function matchPhrasesInSentence(
  sentence: string,
  phrasesOverride?: PhraseEntry[]
): MatchedPhrase[] {
  const phrases = phrasesOverride || phrasesCache;
  if (!sentence || !sentence.trim() || !phrases || phrases.length === 0) return [];

  const { origWords, tokens } = tokenizeForMatching(sentence);
  if (tokens.length < 2) return [];

  const index = getCompiledIndex(phrases);
  interface Candidate extends MatchedPhrase {
    specificity: number;
    spanWidth: number;
  }
  const candidates: Candidate[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];

    // 1) Phrasal Verbs keyed by baseVerb (checks all lemmatized forms of tok)
    const checkedVerbEntries = new Set<string>();
    for (const lemma of tok.lemmas) {
      const pvList = index.byBaseVerb.get(lemma);
      if (!pvList) continue;

      for (const entry of pvList) {
        if (checkedVerbEntries.has(entry.id)) continue;
        checkedVerbEntries.add(entry.id);

        const particles = entry.particles;
        const maxGap = entry.separable ? 3 : 0;

        for (let gap = 0; gap <= maxGap; gap += 1) {
          const p0Idx = i + 1 + gap;
          if (p0Idx + particles.length - 1 >= tokens.length) break;

          // Ensure no clause boundary inside [i .. p0Idx + particles.length - 2]
          let clauseBroken = false;
          if (tok.endsClause) {
            clauseBroken = true;
          } else {
            for (let g = 1; g <= gap; g += 1) {
              const gapTok = tokens[i + g];
              if (gapTok.endsClause || GAP_BLOCKLIST.has(gapTok.norm)) {
                clauseBroken = true;
                break;
              }
            }
          }
          if (clauseBroken) break;

          // Verify all particles match contiguously starting at p0Idx
          let allParticlesMatch = true;
          for (let p = 0; p < particles.length; p += 1) {
            const pTok = tokens[p0Idx + p];
            if (pTok.norm !== particles[p]) {
              allParticlesMatch = false;
              break;
            }
            if (p < particles.length - 1 && pTok.endsClause) {
              allParticlesMatch = false;
              break;
            }
          }

          if (allParticlesMatch) {
            const endTokIdx = p0Idx + particles.length - 1;
            const startOrig = tokens[i].origIndex;
            const endOrig = tokens[endTokIdx].origIndex;
            const keySet = new Set<number>([startOrig]);
            for (let p = 0; p < particles.length; p += 1) {
              keySet.add(tokens[p0Idx + p].origIndex);
            }
            const spanIndices: number[] = [];
            for (let k = startOrig; k <= endOrig; k += 1) spanIndices.push(k);

            const matchedText = origWords
              .slice(startOrig, endOrig + 1)
              .join(' ')
              .replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '');

            candidates.push({
              entry,
              matchedText,
              startIndex: startOrig,
              endIndex: endOrig,
              keyTokenIndices: Array.from(keySet).sort((a, b) => a - b),
              spanTokenIndices: spanIndices,
              specificity: (1 + particles.length) * 10 - gap,
              spanWidth: endOrig - startOrig,
            });
            break; // Take closest valid match for this entry starting at i
          }
        }
      }
    }

    // 2) Idioms & Collocations keyed by patternTokens[0] (supports verb inflection on head token!)
    const checkedPatternEntries = new Set<string>();
    for (const lemma of tok.lemmas) {
      const patList = index.byFirstToken.get(lemma);
      if (!patList) continue;

      for (const entry of patList) {
        if (checkedPatternEntries.has(entry.id)) continue;
        checkedPatternEntries.add(entry.id);

        const pat = entry.patternTokens;
        if (!pat || pat.length < 2) continue;
        // If head is NOT a verb, require exact norm match (don't lemmatize fixed non-verb nouns/preps falsely)
        if (entry.baseVerb !== pat[0] && tok.norm !== pat[0]) continue;
        if (i + pat.length > tokens.length) continue;

        let ok = true;
        let tCursor = i;
        const matchedOrigIndices = new Set<number>();

        for (let p = 0; p < pat.length; p += 1) {
          if (tCursor >= tokens.length) {
            ok = false;
            break;
          }
          const curTok = tokens[tCursor];
          const expected = pat[p];

          if (p > 0 && tokens[tCursor - 1].endsClause) {
            ok = false;
            break;
          }

          if (expected === "one's" || expected === "someone's") {
            if (!isPossessiveToken(curTok.norm)) {
              ok = false;
              break;
            }
          } else if (expected === 'someone' || expected === '(sb)' || expected === '(sth)') {
            if (GAP_BLOCKLIST.has(curTok.norm)) {
              ok = false;
              break;
            }
          } else if (p === 0 && entry.baseVerb === expected) {
            if (!curTok.lemmas.includes(expected)) {
              ok = false;
              break;
            }
          } else if (curTok.norm !== expected) {
            ok = false;
            break;
          }

          matchedOrigIndices.add(curTok.origIndex);
          tCursor += 1;
        }

        if (ok) {
          const endTokIdx = tCursor - 1;
          const startOrig = tokens[i].origIndex;
          const endOrig = tokens[endTokIdx].origIndex;
          const spanIndices: number[] = [];
          for (let k = startOrig; k <= endOrig; k += 1) spanIndices.push(k);

          const matchedText = origWords
            .slice(startOrig, endOrig + 1)
            .join(' ')
            .replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '');

          candidates.push({
            entry,
            matchedText,
            startIndex: startOrig,
            endIndex: endOrig,
            keyTokenIndices: Array.from(matchedOrigIndices).sort((a, b) => a - b),
            spanTokenIndices: spanIndices,
            specificity: pat.length * 10 + 2,
            spanWidth: endOrig - startOrig,
          });
        }
      }
    }
  }

  if (candidates.length === 0) return [];

  // Sort by highest specificity first (e.g. "splash out on" > "splash out"), then tighter span, then left-to-right
  candidates.sort((a, b) => {
    if (b.specificity !== a.specificity) return b.specificity - a.specificity;
    if (a.spanWidth !== b.spanWidth) return a.spanWidth - b.spanWidth;
    return a.startIndex - b.startIndex;
  });

  // Greedily accept non-conflicting matches (don't duplicate same entry or reuse same key tokens)
  const accepted: MatchedPhrase[] = [];
  const usedEntryIds = new Set<string>();
  const usedKeyTokens = new Set<number>();

  for (const cand of candidates) {
    if (usedEntryIds.has(cand.entry.id)) continue;
    const conflictsKey = cand.keyTokenIndices.some((idx) => usedKeyTokens.has(idx));
    if (conflictsKey) continue;

    usedEntryIds.add(cand.entry.id);
    cand.keyTokenIndices.forEach((idx) => usedKeyTokens.add(idx));
    accepted.push({
      entry: cand.entry,
      matchedText: cand.matchedText,
      startIndex: cand.startIndex,
      endIndex: cand.endIndex,
      keyTokenIndices: cand.keyTokenIndices,
      spanTokenIndices: cand.spanTokenIndices,
    });
  }

  accepted.sort((a, b) => a.startIndex - b.startIndex);
  return accepted;
}

/**
 * Given a clicked word (and optional 0-based word index in the sentence),
 * determine whether it belongs to a recognized phrase in that sentence.
 */
export function findContainingPhrase(
  sentence: string,
  clickedWord: string,
  clickedTokenIndex?: number,
  phrasesOverride?: PhraseEntry[]
): MatchedPhrase | null {
  if (!sentence || !clickedWord) return null;
  const matches = matchPhrasesInSentence(sentence, phrasesOverride);
  if (matches.length === 0) return null;

  if (typeof clickedTokenIndex === 'number' && clickedTokenIndex >= 0) {
    const exactKey = matches.find((m) => m.keyTokenIndices.includes(clickedTokenIndex));
    if (exactKey) return exactKey;
    const inSpan = matches.find((m) => m.spanTokenIndices.includes(clickedTokenIndex));
    if (inSpan) return inSpan;
  }

  const normClicked = normalizeTokenText(clickedWord);
  if (!normClicked) return null;
  const clickedLemmas = new Set(buildLemmaCandidates(normClicked));

  for (const m of matches) {
    if (m.entry.baseVerb && clickedLemmas.has(m.entry.baseVerb)) return m;
    const segTokens = m.matchedText
      .split(/\s+/)
      .map((t) => normalizeTokenText(t))
      .filter(Boolean);
    if (segTokens.some((t) => t === normClicked || buildLemmaCandidates(t).some((l) => clickedLemmas.has(l)))) {
      return m;
    }
  }
  return null;
}

/**
 * Find related phrases containing a single word (e.g. "splash" -> "splash out", "splash out on", "make a splash").
 */
export function findRelatedPhrases(
  word: string,
  limit = 6,
  phrasesOverride?: PhraseEntry[]
): PhraseEntry[] {
  const phrases = phrasesOverride || phrasesCache;
  if (!word || !phrases || phrases.length === 0) return [];

  const clean = normalizeTokenText(word);
  if (!clean || clean.length < 2) return [];
  const lemmas = new Set(buildLemmaCandidates(clean));

  const scored: Array<{ entry: PhraseEntry; score: number }> = [];
  for (const entry of phrases) {
    // Skip if exact same phrase as query
    const plainPhrase = entry.phrase.toLowerCase().replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    if (plainPhrase === clean) continue;

    let score = 0;
    if (entry.baseVerb && lemmas.has(entry.baseVerb)) {
      score = 100 - entry.phrase.length * 0.2;
    } else {
      const words = plainPhrase.split(/[\s-]+/).filter(Boolean);
      if (words.some((w) => w === clean || lemmas.has(w))) {
        // Avoid noisy matches on ultra-common function words like "to", "in", "on", "of", "the", "a"
        if (clean.length <= 2 || GAP_BLOCKLIST.has(clean)) continue;
        score = 50 - entry.phrase.length * 0.2;
      }
    }

    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}

/**
 * Find exact or lemma-matched PhraseEntry when user searches or highlights a multi-word phrase directly.
 */
export function findExactPhraseEntry(
  rawPhrase: string,
  phrasesOverride?: PhraseEntry[]
): PhraseEntry | null {
  const phrases = phrasesOverride || phrasesCache;
  if (!rawPhrase || !phrases || phrases.length === 0) return null;

  const clean = rawPhrase.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return null;

  // Direct match against entry.phrase or stripped form (without "(sth)" / "(sb)")
  for (const entry of phrases) {
    const low = entry.phrase.toLowerCase();
    const stripped = low.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    if (low === clean || stripped === clean) {
      return entry;
    }
  }

  // Fallback: run sentence matcher on rawPhrase itself (catches "splashed out", "tried something on")
  const matched = matchPhrasesInSentence(rawPhrase, phrases);
  if (matched.length > 0) {
    return matched[0].entry;
  }
  return null;
}

/**
 * Search phrases by English phrase text or Vietnamese meaning (for Header Quick Dictionary).
 */
export function searchPhrases(
  query: string,
  limit = 6,
  phrasesOverride?: PhraseEntry[]
): PhraseEntry[] {
  const phrases = phrasesOverride || phrasesCache;
  const q = query.trim().toLowerCase();
  if (!q || !phrases || phrases.length === 0) return [];

  const exactOrPrefix: PhraseEntry[] = [];
  const contains: PhraseEntry[] = [];

  for (const entry of phrases) {
    const low = entry.phrase.toLowerCase();
    const stripped = low.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    if (low.startsWith(q) || stripped.startsWith(q)) {
      exactOrPrefix.push(entry);
    } else if (
      low.includes(q) ||
      stripped.includes(q) ||
      entry.meanings.some((m) => m.meaningVi.toLowerCase().includes(q))
    ) {
      contains.push(entry);
    }
    if (exactOrPrefix.length >= limit && contains.length >= limit) break;
  }

  return [...exactOrPrefix, ...contains].slice(0, limit);
}
