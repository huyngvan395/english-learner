import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Lightbulb,
  Loader2,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { SearchIndexEntry, VocabExample, VocabWord } from '../types';
import { useApp } from '../context/AppContext';
import { useSettings } from '../context/SettingsContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  getCachedRelationDetail,
  loadFullWord,
  lookupRelationDetail,
  RelationDetailEntry,
} from '../utils/vocabLoader';
import { playWordAudio, speakText } from '../utils/speech';
import {
  aggregateMultiMeaningGroups,
  fetchOnlineDictDetails,
  generateAiBilingualExample,
  getCachedOnlineDictDetails,
  getPosLabelVi,
  normalizeWordPos,
  OnlineDictDetails,
} from '../utils/onlineDictLookup';
import {
  findExactPhraseEntry,
  findRelatedPhrases,
  MatchedPhrase,
  PhraseEntry,
} from '../utils/phraseMatcher';

export interface QuickWordTarget {
  word: string;
  relationType?: 'synonym' | 'antonym' | 'word-family';
  pos?: string;
  fallbackMeaning?: string;
  /** Exact phrase entry when opening a phrase chip or switching to a phrase */
  phraseEntry?: PhraseEntry;
  /** Contextual phrase alert when clicking a single word that belongs to a phrase in the sentence */
  contextPhrase?: MatchedPhrase | null;
  /** Source sentence from Video / Reading to attach when saving to SRS */
  contextSentence?: { en: string; vi?: string } | null;
}

interface VocabQuickDetailModalProps {
  target: QuickWordTarget | null;
  onClose: () => void;
  onSelectAnotherWord?: (next: QuickWordTarget) => void;
}

const POS_GROUP_BADGE: Record<string, string> = {
  v: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200',
  n: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200',
  adj: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200',
  adv: 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/35 dark:bg-violet-500/20 dark:text-violet-200',
  phrase: 'border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-500/20 dark:text-cyan-200',
};

const PHRASE_KIND_LABEL: Record<PhraseEntry['kind'], { label: string; cls: string }> = {
  'phrasal-verb': {
    label: 'Phrasal Verb',
    cls: 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-400/40 dark:bg-cyan-500/20 dark:text-cyan-200',
  },
  idiom: {
    label: 'Idiom · Thành ngữ',
    cls: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200',
  },
  collocation: {
    label: 'Collocation',
    cls: 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200',
  },
};

const RELATION_BADGE: Record<
  NonNullable<QuickWordTarget['relationType']>,
  { label: string; cls: string }
> = {
  synonym: {
    label: 'Từ đồng nghĩa (SYN)',
    cls: 'border-cyan-300 bg-cyan-50 text-cyan-700 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-300',
  },
  antonym: {
    label: 'Từ trái nghĩa (ANT)',
    cls: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-300',
  },
  'word-family': {
    label: 'Từ vựng gia đình (Word Family)',
    cls: 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
};

function speakablePhraseText(phrase: string): string {
  return phrase
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const VocabQuickDetailModal: React.FC<VocabQuickDetailModalProps> = ({
  target,
  onClose,
  onSelectAnotherWord,
}) => {
  const { searchIndex, customWords, phrases, saveRelatedVocab, isVocabTextSaved } = useApp();
  const { prefs } = useSettings();
  const preferUk = prefs.englishAccent === 'en-GB';

  // Internal navigation fallback when parent does not provide onSelectAnotherWord
  const [internalOverride, setInternalOverride] = useState<QuickWordTarget | null>(null);
  const effectiveTarget = internalOverride || target;
  useBodyScrollLock(Boolean(effectiveTarget));

  const [fullWord, setFullWord] = useState<VocabWord | null>(null);
  const [relationDetail, setRelationDetail] = useState<RelationDetailEntry | null>(null);
  const [onlineDetails, setOnlineDetails] = useState<OnlineDictDetails | null>(null);
  const [enrichingOnline, setEnrichingOnline] = useState(false);
  const [aiExample, setAiExample] = useState<{ en: string; vi: string } | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [selectedSaveMeaningIdx, setSelectedSaveMeaningIdx] = useState<number>(0);

  // Reset internal override whenever parent target changes
  useEffect(() => {
    setInternalOverride(null);
    setExpandedGroups({});
    setSelectedSaveMeaningIdx(0);
  }, [target]);

  const navigateTarget = (next: QuickWordTarget) => {
    setExpandedGroups({});
    setSelectedSaveMeaningIdx(0);
    if (onSelectAnotherWord) {
      onSelectAnotherWord(next);
    } else {
      setInternalOverride(next);
    }
  };

  // Detect if current target is a curated PhraseEntry (explicit or matched multi-word phrase)
  const activePhraseEntry: PhraseEntry | null = useMemo(() => {
    if (!effectiveTarget) return null;
    if (effectiveTarget.phraseEntry) return effectiveTarget.phraseEntry;
    if (effectiveTarget.word.trim().includes(' ')) {
      return findExactPhraseEntry(effectiveTarget.word, phrases);
    }
    return null;
  }, [effectiveTarget, phrases]);

  // Aggregate ALL internal dictionary entries across all POS + async online meaningGroups
  const aggregated = useMemo(() => {
    if (!effectiveTarget || activePhraseEntry) {
      return { matchedEntries: [] as SearchIndexEntry[], groups: [], allVietnameseGlosses: [] as string[] };
    }
    return aggregateMultiMeaningGroups({
      word: effectiveTarget.word,
      searchIndex,
      customWords,
      relationDetail,
      onlineDetails,
      preferredPos: effectiveTarget.pos,
    });
  }, [effectiveTarget, activePhraseEntry, searchIndex, customWords, relationDetail, onlineDetails]);

  const primaryMatchedEntry: SearchIndexEntry | null = useMemo(() => {
    if (aggregated.matchedEntries.length === 0) return null;
    if (effectiveTarget?.pos) {
      const pref = normalizeWordPos(effectiveTarget.pos);
      const exact = aggregated.matchedEntries.find((r) => r.partOfSpeech === pref);
      if (exact) return exact;
    }
    return aggregated.matchedEntries[0];
  }, [aggregated.matchedEntries, effectiveTarget?.pos]);

  // Close cleanly on Escape key without disrupting underlying study card
  useEffect(() => {
    if (!effectiveTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [effectiveTarget, onClose]);

  // 0ms Instant Internal Display + Background Async Enrichment (localStorage-cached dictionaryapi.dev)
  useEffect(() => {
    if (!effectiveTarget || activePhraseEntry) {
      setFullWord(null);
      setRelationDetail(null);
      setOnlineDetails(null);
      setAiExample(null);
      setAiError(null);
      setEnrichingOnline(false);
      return;
    }

    const queryWord = primaryMatchedEntry?.word || effectiveTarget.word.trim();
    const key = queryWord.toLowerCase();
    const customMatch = customWords.find((w) => w.word.toLowerCase() === key) || null;
    const cachedRel = getCachedRelationDetail(queryWord);
    const cachedOnline = getCachedOnlineDictDetails(queryWord, effectiveTarget.pos);
    let cancelled = false;

    setAiExample(null);
    setAiError(null);
    setRelationDetail(cachedRel);
    setOnlineDetails(cachedOnline);

    // Layer 1: Lazy-load full card from primary deck (if in 16 main decks)
    if (primaryMatchedEntry) {
      setFullWord(null);
      loadFullWord(primaryMatchedEntry.deckId, primaryMatchedEntry.id)
        .then((word) => {
          if (!cancelled) setFullWord(word || customMatch);
        })
        .catch(() => {
          if (!cancelled) setFullWord(customMatch);
        });
    } else {
      setFullWord(customMatch);
    }

    // Layer 2: Lazy-load relation-details.json if not cached
    if (!cachedRel) {
      lookupRelationDetail(queryWord)
        .then((rel) => {
          if (!cancelled && rel) setRelationDetail(rel);
        })
        .catch(() => {
          // Fail-silent
        });
    }

    // Layer 3: Async enrichment from dictionaryapi.dev (+ localStorage cache) for full multi-POS senses
    if (!cachedOnline?.meaningGroups || cachedOnline.meaningGroups.length === 0) {
      setEnrichingOnline(true);
      fetchOnlineDictDetails(queryWord, effectiveTarget.pos || primaryMatchedEntry?.partOfSpeech)
        .then((fetched) => {
          if (!cancelled) setOnlineDetails(fetched);
        })
        .catch(() => {
          // Fail-silent when offline or word not in dictionaryapi.dev
        })
        .finally(() => {
          if (!cancelled) setEnrichingOnline(false);
        });
    } else {
      setEnrichingOnline(false);
    }

    return () => {
      cancelled = true;
    };
  }, [effectiveTarget, activePhraseEntry, primaryMatchedEntry, customWords]);

  // Related phrases for single words (e.g. "splash" -> "splash out", "splash out on", "make a splash")
  const relatedPhrases = useMemo(() => {
    if (!effectiveTarget || activePhraseEntry) return [];
    const baseWord = fullWord?.word || primaryMatchedEntry?.word || effectiveTarget.word;
    const rel = findRelatedPhrases(baseWord, 6, phrases);
    const ctxId = effectiveTarget.contextPhrase?.entry.id;
    return ctxId ? rel.filter((p) => p.id !== ctxId) : rel;
  }, [effectiveTarget, activePhraseEntry, fullWord?.word, primaryMatchedEntry?.word, phrases]);

  if (!effectiveTarget) return null;

  const normCmp = (s?: string) =>
    (s || '').trim().replace(/\s+/g, ' ').replace(/\.+$/, '').toLowerCase();

  // ================= MODE A: PHRASE DETAIL VIEW =================
  if (activePhraseEntry) {
    const kindMeta = PHRASE_KIND_LABEL[activePhraseEntry.kind];
    const spokenText = speakablePhraseText(activePhraseEntry.phrase);
    const phraseSaved = isVocabTextSaved(activePhraseEntry.phrase);
    const contextSentence = effectiveTarget.contextSentence;

    // Build selectable save meaning choices (summary + each individual meaning)
    const saveChoices: Array<{ label: string; value: string }> =
      activePhraseEntry.meanings.length > 1
        ? [
            {
              label: `Tóm tắt (${activePhraseEntry.meanings.length} nghĩa)`,
              value: activePhraseEntry.meanings.map((m) => m.meaningVi).join('; '),
            },
            ...activePhraseEntry.meanings.map((m, idx) => ({
              label: `Nghĩa ${idx + 1}: ${m.meaningVi.slice(0, 42)}${m.meaningVi.length > 42 ? '…' : ''}`,
              value: m.meaningVi,
            })),
          ]
        : [
            {
              label: activePhraseEntry.meanings[0]?.meaningVi || activePhraseEntry.phrase,
              value: activePhraseEntry.meanings[0]?.meaningVi || activePhraseEntry.phrase,
            },
          ];

    const chosenMeaning =
      saveChoices[selectedSaveMeaningIdx]?.value ||
      activePhraseEntry.meanings[0]?.meaningVi ||
      activePhraseEntry.phrase;

    const handleSavePhrase = () => {
      const examples: VocabExample[] = [];
      if (contextSentence?.en?.trim()) {
        examples.push({
          en: contextSentence.en.trim(),
          vi: contextSentence.vi?.trim() || chosenMeaning,
        });
      }
      for (const m of activePhraseEntry.meanings) {
        if (m.exampleEn && !examples.some((e) => normCmp(e.en) === normCmp(m.exampleEn))) {
          examples.push({ en: m.exampleEn, vi: m.exampleVi });
        }
      }

      saveRelatedVocab({
        word: activePhraseEntry.phrase,
        pos: 'phrase',
        meaning: chosenMeaning,
        definitionVi: activePhraseEntry.note,
        examples: examples.slice(0, 3),
      });
    };

    const phraseModal = (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4 animate-fade-up overscroll-none"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết cụm từ ${activePhraseEntry.phrase}`}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-lg max-h-[86dvh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/85 px-5 py-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${kindMeta.cls}`}>
                  {kindMeta.label}
                </span>
                <span className="rounded-md border border-indigo-200 dark:border-indigo-400/35 bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-200">
                  {activePhraseEntry.cefr}
                </span>
                {activePhraseEntry.separable && (
                  <span className="rounded-md border border-emerald-200 dark:border-emerald-400/35 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Có thể tách rời
                  </span>
                )}
                <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {activePhraseEntry.category}
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white break-words">
                {activePhraseEntry.phrase}
              </h3>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => speakText(spokenText, { accent: 'en-US', rate: 0.94 })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 dark:border-cyan-500/35 bg-cyan-50 dark:bg-slate-800/90 hover:bg-cyan-100 dark:hover:bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-200 transition active:scale-95"
                >
                  <Volume2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Nghe US</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakText(spokenText, { accent: 'en-GB', rate: 0.94 })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-slate-800/90 hover:bg-amber-100 dark:hover:bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-200 transition active:scale-95"
                >
                  <Volume2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Nghe UK</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ chi tiết"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Video Context Sentence (when opened from a Video sentence) */}
            {contextSentence?.en && (
              <div className="rounded-2xl border border-cyan-200 dark:border-cyan-500/35 bg-cyan-50/70 dark:bg-cyan-950/25 p-3.5 space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  Ngữ cảnh câu trong bài học (sẽ lưu kèm SRS)
                </p>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                    &ldquo;{contextSentence.en}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => speakText(contextSentence.en, { accent: 'en-US', rate: 0.95 })}
                    className="shrink-0 rounded-lg p-1 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-500/20"
                    title="Nghe câu ngữ cảnh"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                {contextSentence.vi && (
                  <p className="text-xs italic text-slate-600 dark:text-slate-400 leading-relaxed">
                    {contextSentence.vi}
                  </p>
                )}
              </div>
            )}

            {/* Numbered Meanings + Examples */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Các tầng nghĩa tiếng Việt ({activePhraseEntry.meanings.length})
              </p>
              {activePhraseEntry.meanings.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#1E293B]/65 p-3.5 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-sky-200 leading-snug">
                      {m.meaningVi}
                    </p>
                  </div>
                  {m.exampleEn && (
                    <div className="ml-7 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-2.5 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                          {m.exampleEn}
                        </p>
                        <button
                          type="button"
                          onClick={() => speakText(m.exampleEn, { accent: 'en-US', rate: 0.96 })}
                          className="shrink-0 rounded-lg p-1 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-cyan-300"
                          title="Nghe câu ví dụ"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {m.exampleVi && (
                        <p className="text-[11px] sm:text-xs italic text-slate-600 dark:text-slate-400 leading-relaxed">
                          {m.exampleVi}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Context Note */}
            {activePhraseEntry.note && (
              <div className="rounded-2xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 px-3.5 py-3 flex items-start gap-2.5">
                <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  <b className="font-extrabold">Ghi chú ngữ cảnh:</b> {activePhraseEntry.note}
                </p>
              </div>
            )}

            {/* Save Meaning Choice (if multiple meanings) */}
            {saveChoices.length > 1 && !phraseSaved && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 space-y-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Chọn nghĩa lưu vào thẻ SRS:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {saveChoices.map((ch, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSaveMeaningIdx(idx)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        selectedSaveMeaningIdx === idx
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/85 px-5 py-3.5">
            <button
              type="button"
              onClick={handleSavePhrase}
              disabled={phraseSaved}
              className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold transition active:scale-[0.98] ${
                phraseSaved
                  ? 'border border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                  : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white shadow-sm'
              }`}
            >
              {phraseSaved ? (
                <>
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Đã lưu cụm từ vào SRS</span>
                </>
              ) : (
                <>
                  <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                  <span>+ Lưu cụm từ vào SRS</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 transition"
            >
              <BookmarkCheck className="h-3.5 w-3.5 hidden" />
              Đóng (Esc)
            </button>
          </div>
        </div>
      </div>
    );

    return createPortal(phraseModal, document.body);
  }

  // ================= MODE B: SINGLE WORD MULTI-MEANING VIEW =================
  const displayWord = fullWord?.word || primaryMatchedEntry?.word || effectiveTarget.word;
  const displayPos =
    fullWord?.pos ||
    primaryMatchedEntry?.partOfSpeech ||
    relationDetail?.pos ||
    (effectiveTarget.pos ? normalizeWordPos(effectiveTarget.pos) : undefined) ||
    onlineDetails?.pos ||
    'n';

  const displayIpaUS =
    (fullWord?.ipaUS && fullWord.ipaUS !== '/.../' ? fullWord.ipaUS : '') ||
    (primaryMatchedEntry?.ipaUS && primaryMatchedEntry.ipaUS !== '/.../'
      ? primaryMatchedEntry.ipaUS
      : '') ||
    relationDetail?.ipaUs ||
    onlineDetails?.ipaUS ||
    '';
  const displayIpaUK =
    (fullWord?.ipaUK && fullWord.ipaUK !== '/.../' ? fullWord.ipaUK : '') ||
    relationDetail?.ipaUk ||
    onlineDetails?.ipaUK ||
    '';

  const primarySummaryMeaning =
    aggregated.allVietnameseGlosses.slice(0, 3).join('; ') ||
    fullWord?.meaning?.replace(/^\[[^\]]+\]\s*/, '').trim() ||
    primaryMatchedEntry?.meaningVi?.replace(/^\[[^\]]+\]\s*/, '').trim() ||
    relationDetail?.meaningVi?.replace(/^\[[^\]]+\]\s*/, '').trim() ||
    effectiveTarget.fallbackMeaning ||
    onlineDetails?.meaningVi ||
    'Đang cập nhật nghĩa...';

  const mergedDefEn =
    fullWord?.definitionEn?.trim() ||
    relationDetail?.definitionEn?.trim() ||
    onlineDetails?.definitionEn ||
    '';
  const mergedDefVi =
    fullWord?.definitionVi?.trim() ||
    relationDetail?.definitionVi?.trim() ||
    onlineDetails?.definitionVi ||
    '';
  const hasDistinctDefVi = Boolean(
    mergedDefVi && normCmp(mergedDefVi) !== normCmp(mergedDefEn)
  );

  const mergedExamples: VocabExample[] = (() => {
    const list: VocabExample[] = [];
    if (effectiveTarget.contextSentence?.en?.trim()) {
      list.push({
        en: effectiveTarget.contextSentence.en.trim(),
        vi: effectiveTarget.contextSentence.vi?.trim() || '',
      });
    }
    const baseEx =
      fullWord && fullWord.examples.length > 0 && fullWord.examples[0]?.en?.trim()
        ? fullWord.examples
        : relationDetail?.exampleEn?.trim()
        ? [{ en: relationDetail.exampleEn, vi: relationDetail.exampleVi || '' }]
        : onlineDetails?.exampleEn
        ? [{ en: onlineDetails.exampleEn, vi: onlineDetails.exampleVi || '' }]
        : aiExample
        ? [aiExample]
        : [];
    for (const ex of baseEx) {
      if (ex.en && !list.some((x) => normCmp(x.en) === normCmp(ex.en))) {
        list.push(ex);
      }
    }
    return list;
  })();

  const audioUrlUS = fullWord?.audioUrlUS || onlineDetails?.audioUrlUS;
  const audioUrlUK = fullWord?.audioUrlUK || onlineDetails?.audioUrlUK || audioUrlUS;
  const handleGenerateAiExample = async () => {
    if (aiGenerating) return;
    setAiGenerating(true);
    setAiError(null);
    try {
      const res = await generateAiBilingualExample({
        word: displayWord,
        pos: displayPos,
        meaningVi: primarySummaryMeaning,
        definitionEn: mergedDefEn,
      });
      if (res) {
        setAiExample(res);
      } else {
        setAiError('Không tạo được ví dụ lúc này. Hãy thử lại sau.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi kết nối Gemini AI.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Build selectable meaning choices for SRS save when multiple glosses exist
  const wordSaveChoices: Array<{ label: string; value: string; pos: string }> = (() => {
    const out: Array<{ label: string; value: string; pos: string }> = [];
    if (aggregated.allVietnameseGlosses.length > 1) {
      out.push({
        label: `Tóm tắt (${Math.min(3, aggregated.allVietnameseGlosses.length)} nghĩa chính)`,
        value: aggregated.allVietnameseGlosses.slice(0, 3).join('; '),
        pos: displayPos,
      });
      for (const g of aggregated.groups) {
        for (const vi of g.internalMeaningsVi.slice(0, 2)) {
          if (out.length >= 5) break;
          out.push({
            label: `(${g.pos}) ${vi.slice(0, 34)}${vi.length > 34 ? '…' : ''}`,
            value: vi,
            pos: g.pos,
          });
        }
      }
    }
    return out;
  })();

  const chosenWordSave = wordSaveChoices[selectedSaveMeaningIdx];
  const saved = isVocabTextSaved(displayWord);
  const relBadge = effectiveTarget.relationType ? RELATION_BADGE[effectiveTarget.relationType] : null;
  const contextPhrase = effectiveTarget.contextPhrase;
  const contextPhraseSaved = contextPhrase ? isVocabTextSaved(contextPhrase.entry.phrase) : false;

  const handleSaveWord = () => {
    saveRelatedVocab({
      id: fullWord?.id || primaryMatchedEntry?.id,
      deckId: fullWord?.deckId || primaryMatchedEntry?.deckId,
      word: displayWord,
      pos: normalizeWordPos(chosenWordSave?.pos || displayPos),
      ipaUS: displayIpaUS,
      ipaUK: displayIpaUK || displayIpaUS,
      meaning: chosenWordSave?.value || primarySummaryMeaning,
      definitionEn: mergedDefEn,
      definitionVi: hasDistinctDefVi ? mergedDefVi : '',
      examples: mergedExamples.slice(0, 3),
    });
  };

  const handleQuickSaveContextPhrase = () => {
    if (!contextPhrase) return;
    const pe = contextPhrase.entry;
    const examples: VocabExample[] = [];
    if (effectiveTarget.contextSentence?.en?.trim()) {
      examples.push({
        en: effectiveTarget.contextSentence.en.trim(),
        vi: effectiveTarget.contextSentence.vi?.trim() || pe.meanings[0]?.meaningVi || '',
      });
    }
    if (pe.meanings[0]?.exampleEn) {
      examples.push({
        en: pe.meanings[0].exampleEn,
        vi: pe.meanings[0].exampleVi,
      });
    }
    saveRelatedVocab({
      word: pe.phrase,
      pos: 'phrase',
      meaning: pe.meanings.map((m) => m.meaningVi).slice(0, 2).join('; '),
      definitionVi: pe.note,
      examples: examples.slice(0, 3),
    });
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4 animate-fade-up overscroll-none"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết từ ${displayWord}`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg max-h-[86dvh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/85 px-5 py-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {relBadge && (
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${relBadge.cls}`}>
                  {relBadge.label}
                </span>
              )}
              {aggregated.groups.length > 0 ? (
                aggregated.groups.slice(0, 4).map((g) => (
                  <span
                    key={g.posKey}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                      POS_GROUP_BADGE[g.posKey] ||
                      POS_GROUP_BADGE[g.pos] ||
                      'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {g.labelVi}
                  </span>
                ))
              ) : (
                <span className="rounded-md border border-slate-200 dark:border-indigo-400/30 bg-white dark:bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-indigo-200">
                  {getPosLabelVi(displayPos)}
                </span>
              )}
              {primaryMatchedEntry ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <BookOpen className="h-3 w-3" />
                  Kho từ vựng chính
                </span>
              ) : relationDetail ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                  <BookOpen className="h-3 w-3" />
                  Kho từ mở rộng
                </span>
              ) : null}
            </div>

            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white break-words">
                {displayWord}
              </h3>
              {displayWord.toLowerCase() !== effectiveTarget.word.trim().toLowerCase() && (
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  ({effectiveTarget.word})
                </span>
              )}
            </div>

            {/* Pronunciation Buttons (Ordered by Default Accent Preference) */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {(preferUk ? (['en-GB', 'en-US'] as const) : (['en-US', 'en-GB'] as const)).map((acc) => {
                const isUk = acc === 'en-GB';
                const ipa = isUk ? displayIpaUK : displayIpaUS;
                const url = isUk ? audioUrlUK : audioUrlUS;
                const isPrimary = (isUk && preferUk) || (!isUk && !preferUk);
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() =>
                      playWordAudio(displayWord, {
                        accent: acc,
                        audioUrl: url,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                      isPrimary
                        ? 'border-blue-300 dark:border-blue-500/50 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                    title={isUk ? 'Nghe phát âm giọng Anh (UK)' : 'Nghe phát âm giọng Mỹ (US)'}
                  >
                    <Volume2 className={`h-3.5 w-3.5 ${isPrimary ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span>{isUk ? 'UK' : 'US'}</span>
                    {ipa && (
                      <span className="font-mono font-normal text-slate-600 dark:text-slate-300">
                        {ipa}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ chi tiết"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* CONTEXTUAL PHRASE ALERT BANNER */}
          {contextPhrase && (
            <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-400/55 bg-gradient-to-br from-amber-50 via-orange-50/60 to-yellow-50 dark:from-amber-950/45 dark:via-orange-950/30 dark:to-slate-900 p-3.5 space-y-2 shadow-sm">
              <div className="flex items-start gap-2">
                <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200 leading-snug">
                    Trong câu này từ nằm trong cụm:{' '}
                    <span className="inline-block rounded-md bg-amber-200/80 dark:bg-amber-500/30 px-1.5 py-0.5 font-black text-amber-950 dark:text-amber-100">
                      &ldquo;{contextPhrase.entry.phrase}&rdquo;
                    </span>
                    {contextPhrase.matchedText.toLowerCase() !==
                      contextPhrase.entry.phrase.toLowerCase() && (
                      <span className="ml-1 font-semibold text-amber-700 dark:text-amber-300/90">
                        (trong câu: &ldquo;{contextPhrase.matchedText}&rdquo;)
                      </span>
                    )}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    → {contextPhrase.entry.meanings[0]?.meaningVi}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pl-6">
                <button
                  type="button"
                  onClick={() =>
                    navigateTarget({
                      word: contextPhrase.entry.phrase,
                      phraseEntry: contextPhrase.entry,
                      contextSentence: effectiveTarget.contextSentence,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm transition active:scale-95"
                >
                  <span>Xem chi tiết cụm</span>
                  <ArrowRight className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  disabled={contextPhraseSaved}
                  onClick={handleQuickSaveContextPhrase}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                    contextPhraseSaved
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 cursor-default'
                      : 'border-amber-400/70 bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/20'
                  }`}
                >
                  {contextPhraseSaved ? (
                    <>
                      <Check className="h-3 w-3 stroke-[3]" />
                      <span>Đã lưu cụm</span>
                    </>
                  ) : (
                    <>
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      <span>+ Lưu nhanh cụm từ</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* MULTI-POS MEANING GROUPS (0ms Internal + Async dictionaryapi.dev Enrichment) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                <Layers className="h-3.5 w-3.5" />
                <span>
                  Nghĩa &amp; Từ loại
                  {aggregated.groups.length > 1 ? ` (${aggregated.groups.length} từ loại)` : ''}
                </span>
              </p>
              {enrichingOnline && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin text-indigo-500" />
                  Đang mở rộng tầng nghĩa...
                </span>
              )}
            </div>

            {aggregated.groups.length > 0 ? (
              <div className="space-y-2.5">
                {aggregated.groups.map((group) => {
                  const badgeCls =
                    POS_GROUP_BADGE[group.posKey] ||
                    POS_GROUP_BADGE[group.pos] ||
                    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
                  const isExpanded = Boolean(expandedGroups[group.posKey]);
                  const visibleSenses = isExpanded
                    ? group.onlineSenses
                    : group.onlineSenses.slice(0, 3);
                  const hiddenCount = Math.max(0, group.onlineSenses.length - 3);

                  return (
                    <div
                      key={group.posKey}
                      className="rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#1E293B]/65 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-extrabold ${badgeCls}`}>
                          {group.labelVi}
                        </span>
                        {group.onlineSenses.length > 0 && (
                          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            {group.onlineSenses.length} nghĩa chi tiết
                          </span>
                        )}
                      </div>

                      {/* Internal Vietnamese glosses (instant 0ms) */}
                      {group.internalMeaningsVi.length > 0 && (
                        <ul className="space-y-1">
                          {group.internalMeaningsVi.map((vi, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-sky-200 leading-snug"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 dark:bg-cyan-400" />
                              <span>{vi}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Primary internal EN/VI definition if online senses not yet loaded for this group */}
                      {group.onlineSenses.length === 0 &&
                        group.pos === normalizeWordPos(displayPos) &&
                        mergedDefEn && (
                          <div className="space-y-0.5 pt-0.5">
                            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                              <span className="font-bold text-slate-500 dark:text-slate-400 mr-1">EN:</span>
                              {mergedDefEn}
                            </p>
                            {hasDistinctDefVi && mergedDefVi && (
                              <p className="text-xs italic text-slate-600 dark:text-slate-400 leading-relaxed">
                                {mergedDefVi}
                              </p>
                            )}
                          </div>
                        )}

                      {/* Enriched numbered senses from dictionaryapi.dev with per-sense Vietnamese */}
                      {visibleSenses.length > 0 && (
                        <ol className="space-y-2.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
                          {visibleSenses.map((sense, sIdx) => (
                            <li key={sIdx} className="space-y-1">
                              <div className="flex items-start gap-2">
                                <span className="mt-0.5 flex h-4.5 w-4.5 min-w-[18px] shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                                  {sIdx + 1}
                                </span>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <p className="text-xs sm:text-[13px] font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                                    {sense.definitionEn}
                                  </p>
                                  {sense.definitionVi && (
                                    <p
                                      data-sense-vi="true"
                                      className="text-xs text-blue-700 dark:text-sky-300/95 leading-relaxed"
                                    >
                                      {sense.definitionVi}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {sense.exampleEn && (
                                <div className="ml-6 space-y-0.5 rounded-lg border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 px-2.5 py-1.5">
                                  <div className="flex items-start justify-between gap-2 text-[11px] italic text-slate-700 dark:text-slate-300">
                                    <span>&ldquo;{sense.exampleEn}&rdquo;</span>
                                    <button
                                      type="button"
                                      onClick={() => speakText(sense.exampleEn!, { rate: 0.96 })}
                                      className="shrink-0 text-slate-400 hover:text-blue-600 dark:hover:text-sky-300"
                                      title="Nghe ví dụ"
                                    >
                                      <Volume2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  {sense.exampleVi && (
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                                      {sense.exampleVi}
                                    </p>
                                  )}
                                </div>
                              )}
                              {sense.synonyms.length > 0 && (
                                <div className="ml-6 flex flex-wrap items-center gap-1 pt-0.5">
                                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                                    SYN:
                                  </span>
                                  {sense.synonyms.slice(0, 4).map((syn) => (
                                    <button
                                      key={syn}
                                      type="button"
                                      onClick={() =>
                                        navigateTarget({
                                          word: syn,
                                          relationType: 'synonym',
                                          contextSentence: effectiveTarget.contextSentence,
                                        })
                                      }
                                      className="rounded-md border border-cyan-200 dark:border-cyan-500/30 bg-white dark:bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-cyan-500/20 transition"
                                    >
                                      {syn}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}

                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGroups((prev) => ({
                              ...prev,
                              [group.posKey]: !prev[group.posKey],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-cyan-300 hover:underline pt-0.5"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5" />
                              Thu gọn
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5" />
                              Xem thêm {hiddenCount} nghĩa khác
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Fallback box when word is not in internal bank and still loading online */
              <div className="rounded-2xl border border-indigo-200/80 dark:border-slate-700/80 bg-indigo-50/60 dark:bg-[#1E293B]/70 p-4 space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  Nghĩa tiếng Việt
                </p>
                <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-sky-200 leading-snug">
                  {primarySummaryMeaning}
                </p>
                {mergedDefEn && (
                  <p className="pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    <span className="font-bold text-slate-500 dark:text-slate-400 mr-1">EN:</span>
                    {mergedDefEn}
                  </p>
                )}
                {hasDistinctDefVi && mergedDefVi && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 italic leading-relaxed">
                    {mergedDefVi}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Bilingual Examples */}
          {mergedExamples.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ví dụ song ngữ
              </p>
              {mergedExamples.slice(0, 2).map((ex, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                      {ex.en}
                    </p>
                    <button
                      type="button"
                      onClick={() => speakText(ex.en, { accent: 'en-US', rate: 0.96 })}
                      className="shrink-0 rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-indigo-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-cyan-300 transition"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  {ex.vi && normCmp(ex.vi) !== normCmp(ex.en) && (
                    <p className="text-xs italic text-slate-600 dark:text-slate-400 leading-relaxed">
                      {ex.vi}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : !enrichingOnline ? (
            <div className="rounded-xl border border-dashed border-indigo-300 dark:border-indigo-500/35 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Từ này chưa có câu ví dụ song ngữ.
              </p>
              <button
                type="button"
                disabled={aiGenerating}
                onClick={handleGenerateAiExample}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:brightness-110 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white shadow-sm shrink-0 transition"
              >
                {aiGenerating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Tạo ví dụ nhanh bằng AI
                  </>
                )}
              </button>
              {aiError && <p className="text-[11px] text-rose-600 dark:text-rose-300">{aiError}</p>}
            </div>
          ) : null}

          {/* Related Terms from Full Card (SYN / ANT / Collocations) */}
          {fullWord &&
            (fullWord.synonyms.length > 0 ||
              fullWord.antonyms.length > 0 ||
              fullWord.collocations.length > 0) && (
              <div className="space-y-2.5">
                {fullWord.synonyms.length > 0 && (
                  <div className="rounded-xl border border-cyan-200/80 dark:border-cyan-500/25 bg-cyan-50/50 dark:bg-cyan-950/20 p-3 space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      Đồng nghĩa liên quan ({fullWord.synonyms.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {fullWord.synonyms.slice(0, 6).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            navigateTarget({
                              word: s,
                              relationType: 'synonym',
                              fallbackMeaning: fullWord.relationMeanings?.[s.toLowerCase()],
                            })
                          }
                          className="rounded-lg border border-cyan-300/80 dark:border-cyan-500/35 bg-white dark:bg-cyan-500/15 px-2.5 py-1 text-xs font-semibold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 transition"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {fullWord.antonyms.length > 0 && (
                  <div className="rounded-xl border border-rose-200/80 dark:border-rose-500/25 bg-rose-50/50 dark:bg-rose-950/20 p-3 space-y-1.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      Trái nghĩa liên quan ({fullWord.antonyms.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {fullWord.antonyms.slice(0, 6).map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() =>
                            navigateTarget({
                              word: a,
                              relationType: 'antonym',
                              fallbackMeaning: fullWord.relationMeanings?.[a.toLowerCase()],
                            })
                          }
                          className="rounded-lg border border-rose-300/80 dark:border-rose-500/35 bg-white dark:bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-500/25 transition"
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {fullWord.collocations.length > 0 && (
                  <div className="rounded-xl border border-violet-200/80 dark:border-violet-500/25 bg-violet-50/50 dark:bg-violet-950/20 p-3 space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Collocations TOEIC
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {fullWord.collocations.slice(0, 3).map((c, idx) => (
                        <li key={idx}>
                          <b className="text-violet-800 dark:text-violet-200">{c.phrase}</b>
                          <span className="text-slate-600 dark:text-slate-400"> — {c.meaning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

          {/* RELATED PHRASES SECTION (from curated 955-phrase dataset) */}
          {relatedPhrases.length > 0 && (
            <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Cụm từ liên quan ({relatedPhrases.length})
              </p>
              <div className="space-y-1.5">
                {relatedPhrases.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() =>
                      navigateTarget({
                        word: rp.phrase,
                        phraseEntry: rp,
                        contextSentence: effectiveTarget.contextSentence,
                      })
                    }
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-indigo-200/70 dark:border-indigo-500/25 bg-white dark:bg-slate-900/80 hover:border-indigo-400 dark:hover:border-cyan-400/50 px-3 py-2 text-left transition active:scale-[0.99]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-indigo-800 dark:text-cyan-300">
                          {rp.phrase}
                        </span>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                          {rp.cefr}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {rp.meanings[0]?.meaningVi}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Contextual Meaning Picker before saving to SRS */}
          {wordSaveChoices.length > 1 && !saved && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 space-y-1.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chọn nghĩa lưu vào thẻ SRS:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {wordSaveChoices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSaveMeaningIdx(idx)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                      selectedSaveMeaningIdx === idx
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Action Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/85 px-5 py-3.5">
          <button
            type="button"
            onClick={handleSaveWord}
            disabled={saved}
            className={`inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold transition active:scale-[0.98] ${
              saved
                ? 'border border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white shadow-sm'
            }`}
          >
            {saved ? (
              <>
                <Check className="h-4 w-4 stroke-[3]" />
                <span>Đã lưu vào Từ vựng của tôi</span>
              </>
            ) : (
              <>
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                <span>Lưu vào Từ vựng của tôi</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 transition"
          >
            <BookmarkCheck className="h-3.5 w-3.5 hidden" />
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
