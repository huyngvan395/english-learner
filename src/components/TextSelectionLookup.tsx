import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Languages,
  Lightbulb,
  Loader2,
  NotebookPen,
  RefreshCw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { NoteTargetType, SearchIndexEntry, VocabWord, WordPOS } from '../types';
import { useApp } from '../context/AppContext';
import {
  getCachedRelationDetail,
  loadFullWord,
  lookupRelationDetail,
  RelationDetailEntry,
} from '../utils/vocabLoader';
import { buildLemmaCandidates } from '../utils/lemmatizer';
import { playWordAudio, speakText, stopSpeaking } from '../utils/speech';
import {
  aggregateMultiMeaningGroups,
  fetchOnlineDictDetails,
  generateAiBilingualExample,
  getCachedOnlineDictDetails,
  getCachedPassageTranslation,
  MAX_QUICK_TRANSLATE_CHARS,
  OnlineDictDetails,
  translatePassageEnToVi,
} from '../utils/onlineDictLookup';
import {
  findContainingPhrase,
  findExactPhraseEntry,
  MatchedPhrase,
  PhraseEntry,
} from '../utils/phraseMatcher';
import { QuickWordTarget, VocabQuickDetailModal } from './VocabQuickDetailModal';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const CUSTOM_DECK_IDS = new Set(['listening-saved', 'writing-saved', 'reading-saved', 'vocab-saved']);

const WORD_MODE_MAX_WORDS = 4;
const WORD_MODE_MAX_CHARS = 40;
const QUICK_SAVE_MAX_WORDS = 3;

interface AnchorRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
}

interface PendingSelection {
  rawText: string;
  normalizedText: string;
  anchorRect: AnchorRect;
  contextSentenceText: string;
  isEnglish: boolean;
  englishClassification: SelectionClassification | null;
  canSaveWord: boolean;
  saveWordCandidate: string;
}

interface WordLookupState {
  mode: 'word';
  selectedRaw: string;
  anchorRect: AnchorRect;
  source: 'phrase' | 'internal' | 'relation' | 'online';
  loading: boolean;
  phraseEntry: PhraseEntry | null;
  contextPhrase: MatchedPhrase | null;
  contextSentenceText: string;
  matchedEntry: SearchIndexEntry | null;
  fullWord: VocabWord | null;
  relationDetail: RelationDetailEntry | null;
  onlineData: OnlineDictDetails | null;
  aiExample: { en: string; vi: string } | null;
}

interface TranslationLookupState {
  mode: 'translate';
  selectedRaw: string;
  wordCount: number;
  truncated: boolean;
  originalCharCount: number;
  anchorRect: AnchorRect;
  loading: boolean;
  translatedVi: string;
  error: string | null;
  fromCache: boolean;
}

type LookupState = WordLookupState | TranslationLookupState;

interface QuickNoteDraft {
  selectedText: string;
  title: string;
  subtitle: string;
  targetType: NoteTargetType;
  content: string;
}

type SelectionClassification =
  | { mode: 'word'; text: string; wordCount: number }
  | {
      mode: 'translate';
      text: string;
      wordCount: number;
      truncated: boolean;
      originalCharCount: number;
    };

const VI_CHAR_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const VI_CHAR_GLOBAL_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi;
const UNIQUE_VI_CHAR_RE =
  /[ăâđơưạảãầấậẩẫằắặẳẵẹẻẽềếệểễỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳỵỷỹ]/i;

const POS_VI_BADGE: Record<string, string> = {
  n: 'n · Danh từ',
  v: 'v · Động từ',
  adj: 'adj · Tính từ',
  adv: 'adv · Trạng từ',
  phrase: 'Cụm từ',
};

function isLikelyVietnamese(text: string): boolean {
  if (UNIQUE_VI_CHAR_RE.test(text)) return true;
  const viMatches = text.match(VI_CHAR_GLOBAL_RE);
  if (!viMatches || viMatches.length === 0) return false;
  const latinLetters = (text.match(/[a-zA-Z]/g) || []).length;
  return viMatches.length / Math.max(1, latinLetters + viMatches.length) > 0.08;
}

function cleanEnglishCandidate(raw: string): string {
  return raw
    .replace(/^[\s.,?!;:"'()\[\]{}“”‘’«»—–\-/*•]+/, '')
    .replace(/[\s.,?!;:"'()\[\]{}“”‘’«»—–\-/*•]+$/, '')
    .trim();
}

function classifySelectedEnglish(raw: string): SelectionClassification | null {
  const rawTrimmed = raw.trim();
  if (!rawTrimmed) return null;

  const hasNewline = /[\r\n]/.test(rawTrimmed);
  const normalized = rawTrimmed.replace(/\s+/g, ' ').trim();
  if (normalized.length < 2) return null;

  if (isLikelyVietnamese(normalized)) return null;
  if (!/[a-zA-Z]{2,}/.test(normalized)) return null;

  const words = normalized.split(' ').filter(Boolean);
  const wordCount = words.length;
  if (wordCount === 0) return null;

  const hasMidSentencePunct = /[.?!](?=\s*\S)/.test(normalized);

  if (
    wordCount <= WORD_MODE_MAX_WORDS &&
    normalized.length <= WORD_MODE_MAX_CHARS &&
    !hasNewline &&
    !hasMidSentencePunct
  ) {
    const trimmed = cleanEnglishCandidate(normalized);
    if (
      trimmed.length >= 2 &&
      trimmed.length <= WORD_MODE_MAX_CHARS &&
      !VI_CHAR_RE.test(trimmed) &&
      /[a-zA-Z]{2,}/.test(trimmed) &&
      /^[a-zA-Z0-9\s'’\-]+$/.test(trimmed)
    ) {
      const trimmedWords = trimmed.split(' ').filter(Boolean);
      if (trimmedWords.length >= 1 && trimmedWords.length <= WORD_MODE_MAX_WORDS) {
        return {
          mode: 'word',
          text: trimmed,
          wordCount: trimmedWords.length,
        };
      }
    }

    if (wordCount <= 1) return null;
  }

  const originalCharCount = normalized.length;
  let textToTranslate = normalized;
  let truncated = false;
  if (originalCharCount > MAX_QUICK_TRANSLATE_CHARS) {
    const slice = normalized.slice(0, MAX_QUICK_TRANSLATE_CHARS);
    const lastSpace = slice.lastIndexOf(' ');
    textToTranslate = (
      lastSpace > MAX_QUICK_TRANSLATE_CHARS * 0.7 ? slice.slice(0, lastSpace) : slice
    ).trim();
    truncated = true;
  }

  const effectiveWordCount = textToTranslate.split(' ').filter(Boolean).length;
  return {
    mode: 'translate',
    text: textToTranslate,
    wordCount: effectiveWordCount,
    truncated,
    originalCharCount,
  };
}

function isEditableOrIgnoredTarget(node: Node | null): boolean {
  if (!node) return false;
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  if (!el) return false;
  return Boolean(
    el.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-selection-lookup="true"], [data-selection-ignore="true"]'
    )
  );
}

function inferDefaultNoteTargetType(): NoteTargetType {
  if (typeof window === 'undefined') return 'vocab';
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/listening') || path.includes('/videos')) return 'listening';
  if (path.includes('/reading') || path.includes('/tests') || path.includes('/ielts') || path.includes('/grammar')) {
    return 'reading';
  }
  return 'vocab';
}

function inferPageSubtitle(): string {
  if (typeof window === 'undefined') return 'Trích dẫn từ bài học';
  const path = window.location.pathname.toLowerCase();
  if (path.includes('/tests')) return 'Trích dẫn từ Đề thi TOEIC';
  if (path.includes('/reading')) return 'Trích dẫn từ TOEIC Reading';
  if (path.includes('/listening')) return 'Trích dẫn từ TOEIC Listening';
  if (path.includes('/ielts')) return 'Trích dẫn từ IELTS';
  if (path.includes('/videos')) return 'Trích dẫn từ Video luyện tập';
  if (path.includes('/grammar')) return 'Trích dẫn từ Ngữ pháp';
  if (path.includes('/vocabulary')) return 'Trích dẫn từ Kho từ vựng';
  if (path.includes('/community')) return 'Trích dẫn từ Cộng đồng';
  return 'Trích dẫn từ bài học';
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const TextSelectionLookup: React.FC = () => {
  const { searchIndex, customWords, phrases, saveRelatedVocab, isVocabTextSaved, upsertNote } =
    useApp();

  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [lookup, setLookup] = useState<LookupState | null>(null);
  const [noteDraft, setNoteDraft] = useState<QuickNoteDraft | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [savingWordQuick, setSavingWordQuick] = useState(false);

  const [aiGenerating, setAiGenerating] = useState(false);
  const [fullModalTarget, setFullModalTarget] = useState<QuickWordTarget | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const actionBarRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const noteModalRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);
  const copiedTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);

  // Lock background scroll whenever Quick Note modal or Mobile Lookup Bottom Sheet is open
  useBodyScrollLock(Boolean(noteDraft) || (isMobileViewport && Boolean(lookup)));

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  const clearCopiedState = useCallback(() => {
    if (copiedTimerRef.current) {
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
    setCopied(false);
  }, []);

  const stopTranslationSpeech = useCallback(() => {
    if (isSpeakingRef.current) {
      isSpeakingRef.current = false;
      setIsSpeaking(false);
      stopSpeaking();
    }
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (isSpeakingRef.current) stopSpeaking();
    };
  }, []);

  const closeLookup = useCallback(() => {
    requestIdRef.current += 1;
    clearCopiedState();
    stopTranslationSpeech();
    setLookup(null);
  }, [clearCopiedState, stopTranslationSpeech]);

  const closeActionBar = useCallback(() => {
    stopTranslationSpeech();
    setPendingSelection(null);
  }, [stopTranslationSpeech]);

  const clearBrowserSelection = useCallback(() => {
    try {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) {
        sel.removeAllRanges();
      }
    } catch {
      // Ignore
    }
  }, []);

  const executePassageTranslation = useCallback((text: string, reqId: number) => {
    translatePassageEnToVi(text)
      .then((translatedVi) => {
        if (requestIdRef.current !== reqId) return;
        setLookup((prev) =>
          prev && prev.mode === 'translate'
            ? { ...prev, translatedVi, loading: false, error: null, fromCache: false }
            : prev
        );
      })
      .catch((err: unknown) => {
        if (requestIdRef.current !== reqId) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Không thể dịch lúc này. Vui lòng kiểm tra kết nối mạng và thử lại.';
        setLookup((prev) =>
          prev && prev.mode === 'translate' ? { ...prev, loading: false, error: msg } : prev
        );
      });
  }, []);

  // Trigger dictionary/translation ONLY when user explicitly taps "Dịch" on the Selection Action Bar
  const triggerTranslateFromSelection = useCallback(
    (selData: PendingSelection) => {
      const classified = selData.englishClassification;
      if (!classified) return;

      clearCopiedState();
      stopTranslationSpeech();
      setPendingSelection(null);

      const reqId = ++requestIdRef.current;
      const anchorRect = selData.anchorRect;

      if (classified.mode === 'translate') {
        const cachedTranslation = getCachedPassageTranslation(classified.text);
        if (cachedTranslation) {
          setLookup({
            mode: 'translate',
            selectedRaw: classified.text,
            wordCount: classified.wordCount,
            truncated: classified.truncated,
            originalCharCount: classified.originalCharCount,
            anchorRect,
            loading: false,
            translatedVi: cachedTranslation,
            error: null,
            fromCache: true,
          });
          return;
        }

        setLookup({
          mode: 'translate',
          selectedRaw: classified.text,
          wordCount: classified.wordCount,
          truncated: classified.truncated,
          originalCharCount: classified.originalCharCount,
          anchorRect,
          loading: true,
          translatedVi: '',
          error: null,
          fromCache: false,
        });
        executePassageTranslation(classified.text, reqId);
        return;
      }

      // Word / Short Phrase lookup (4-tier pipeline)
      const cleaned = classified.text;
      const blockText = selData.contextSentenceText;

      const directPhrase = cleaned.includes(' ')
        ? findExactPhraseEntry(cleaned, phrases)
        : null;
      if (directPhrase) {
        setLookup({
          mode: 'word',
          selectedRaw: cleaned,
          anchorRect,
          source: 'phrase',
          loading: false,
          phraseEntry: directPhrase,
          contextPhrase: null,
          contextSentenceText: blockText,
          matchedEntry: null,
          fullWord: null,
          relationDetail: null,
          onlineData: null,
          aiExample: null,
        });
        return;
      }

      const contextPhrase =
        !cleaned.includes(' ') && blockText
          ? findContainingPhrase(blockText, cleaned, undefined, phrases)
          : null;

      const candidates = buildLemmaCandidates(cleaned);
      const standardRows = searchIndex.filter((r) => !CUSTOM_DECK_IDS.has(r.deckId));
      let matchedEntry: SearchIndexEntry | null = null;
      for (const cand of candidates) {
        const hit = standardRows.find((r) => r.word.toLowerCase() === cand);
        if (hit) {
          matchedEntry = hit;
          break;
        }
      }

      const needsHydration = (fw: VocabWord | null): boolean => {
        if (!fw) return true;
        const hasIpa = Boolean(fw.ipaUS && fw.ipaUS.trim() && fw.ipaUS.trim() !== '/.../');
        const hasDef = Boolean(fw.definitionEn && fw.definitionEn.trim());
        const hasEx = Boolean(fw.examples?.[0]?.en?.trim());
        return !hasIpa || !hasDef || !hasEx;
      };

      if (matchedEntry) {
        const cachedOnline = getCachedOnlineDictDetails(
          matchedEntry.word,
          matchedEntry.partOfSpeech
        );
        setLookup({
          mode: 'word',
          selectedRaw: cleaned,
          anchorRect,
          source: 'internal',
          loading: true,
          phraseEntry: null,
          contextPhrase,
          contextSentenceText: blockText,
          matchedEntry,
          fullWord: null,
          relationDetail: null,
          onlineData: cachedOnline,
          aiExample: null,
        });

        loadFullWord(matchedEntry.deckId, matchedEntry.id)
          .then(async (fw) => {
            if (requestIdRef.current !== reqId) return;
            if (needsHydration(fw)) {
              const online = await fetchOnlineDictDetails(
                matchedEntry!.word,
                matchedEntry!.partOfSpeech
              );
              if (requestIdRef.current !== reqId) return;
              setLookup((prev) =>
                prev && prev.mode === 'word'
                  ? { ...prev, fullWord: fw, onlineData: online, loading: false }
                  : prev
              );
            } else {
              setLookup((prev) =>
                prev && prev.mode === 'word' ? { ...prev, fullWord: fw, loading: false } : prev
              );
            }
          })
          .catch(() => {
            if (requestIdRef.current !== reqId) return;
            setLookup((prev) =>
              prev && prev.mode === 'word' ? { ...prev, loading: false } : prev
            );
          });
        return;
      }

      const customMatch =
        customWords.find((w) => candidates.includes(w.word.toLowerCase())) || null;

      let cachedRel: RelationDetailEntry | null = null;
      for (const cand of candidates) {
        const hit = getCachedRelationDetail(cand);
        if (hit) {
          cachedRel = hit;
          break;
        }
      }

      if (cachedRel) {
        setLookup({
          mode: 'word',
          selectedRaw: cleaned,
          anchorRect,
          source: 'relation',
          loading: false,
          phraseEntry: null,
          contextPhrase,
          contextSentenceText: blockText,
          matchedEntry: null,
          fullWord: customMatch,
          relationDetail: cachedRel,
          onlineData: null,
          aiExample: null,
        });
        return;
      }

      const cachedOnline = getCachedOnlineDictDetails(cleaned);
      setLookup({
        mode: 'word',
        selectedRaw: cleaned,
        anchorRect,
        source: 'online',
        loading: true,
        phraseEntry: null,
        contextPhrase,
        contextSentenceText: blockText,
        matchedEntry: null,
        fullWord: customMatch,
        relationDetail: null,
        onlineData: cachedOnline,
        aiExample: null,
      });

      (async () => {
        for (const cand of candidates) {
          const relHit = await lookupRelationDetail(cand);
          if (requestIdRef.current !== reqId) return;
          if (relHit) {
            setLookup((prev) =>
              prev && prev.mode === 'word'
                ? { ...prev, source: 'relation', relationDetail: relHit, loading: false }
                : prev
            );
            return;
          }
        }

        if (cachedOnline) {
          setLookup((prev) =>
            prev && prev.mode === 'word'
              ? { ...prev, onlineData: cachedOnline, loading: false }
              : prev
          );
          return;
        }
        const data = await fetchOnlineDictDetails(cleaned, customMatch?.pos);
        if (requestIdRef.current !== reqId) return;
        setLookup((prev) =>
          prev && prev.mode === 'word' ? { ...prev, onlineData: data, loading: false } : prev
        );
      })();
    },
    [
      searchIndex,
      customWords,
      phrases,
      clearCopiedState,
      stopTranslationSpeech,
      executePassageTranslation,
    ]
  );

  // Quick Save Word directly from Selection Action Bar (for 1-3 English words)
  const handleQuickSaveWord = useCallback(
    async (selData: PendingSelection) => {
      const candidate = selData.saveWordCandidate;
      if (!candidate || savingWordQuick) return;
      if (isVocabTextSaved(candidate)) {
        showToast(`"${candidate}" đã có trong Từ vựng của tôi`);
        return;
      }

      setSavingWordQuick(true);
      try {
        const directPhrase = candidate.includes(' ')
          ? findExactPhraseEntry(candidate, phrases)
          : null;
        if (directPhrase) {
          saveRelatedVocab({
            word: directPhrase.phrase,
            pos: 'phrase',
            meaning:
              directPhrase.meanings
                .map((m) => m.meaningVi)
                .slice(0, 2)
                .join('; ') || directPhrase.phrase,
            examples: directPhrase.meanings[0]?.exampleEn
              ? [
                  {
                    en: directPhrase.meanings[0].exampleEn,
                    vi: directPhrase.meanings[0].exampleVi || '',
                  },
                ]
              : [],
          });
          showToast(`Đã lưu "${directPhrase.phrase}" vào Từ vựng của tôi`);
          setPendingSelection(null);
          clearBrowserSelection();
          return;
        }

        const candidates = buildLemmaCandidates(candidate);
        const standardRows = searchIndex.filter((r) => !CUSTOM_DECK_IDS.has(r.deckId));
        let hit: SearchIndexEntry | null = null;
        for (const cand of candidates) {
          const found = standardRows.find((r) => r.word.toLowerCase() === cand);
          if (found) {
            hit = found;
            break;
          }
        }

        if (hit) {
          const fw = await loadFullWord(hit.deckId, hit.id).catch(() => null);
          saveRelatedVocab({
            id: fw?.id || hit.id,
            deckId: fw?.deckId || hit.deckId,
            word: fw?.word || hit.word,
            pos: fw?.pos || hit.partOfSpeech,
            ipaUS: fw?.ipaUS || hit.ipaUS,
            ipaUK: fw?.ipaUK || fw?.ipaUS || hit.ipaUS,
            meaning: fw?.meaning || hit.meaningVi || hit.word,
            definitionEn: fw?.definitionEn,
            definitionVi: fw?.definitionVi,
            examples: fw?.examples?.slice(0, 2),
          });
          showToast(`Đã lưu "${fw?.word || hit.word}" vào Từ vựng của tôi`);
          setPendingSelection(null);
          clearBrowserSelection();
          return;
        }

        const online =
          getCachedOnlineDictDetails(candidate) ||
          (await fetchOnlineDictDetails(candidate).catch(() => null));
        saveRelatedVocab({
          word: online?.word || candidate,
          pos: online?.pos || (candidate.includes(' ') ? 'phrase' : 'n'),
          ipaUS: online?.ipaUS || '',
          ipaUK: online?.ipaUK || online?.ipaUS || '',
          meaning: online?.meaningVi || candidate,
          definitionEn: online?.definitionEn,
          definitionVi: online?.definitionVi,
          examples: selData.contextSentenceText
            ? [{ en: selData.contextSentenceText.slice(0, 180), vi: online?.meaningVi || '' }]
            : online?.exampleEn
            ? [{ en: online.exampleEn, vi: online.exampleVi || '' }]
            : [],
        });
        showToast(`Đã lưu "${online?.word || candidate}" vào Từ vựng của tôi`);
        setPendingSelection(null);
        clearBrowserSelection();
      } finally {
        setSavingWordQuick(false);
      }
    },
    [
      savingWordQuick,
      isVocabTextSaved,
      phrases,
      searchIndex,
      saveRelatedVocab,
      showToast,
      clearBrowserSelection,
    ]
  );

  // Close overlays on Escape or outside pointerdown
  useEffect(() => {
    if (!pendingSelection && !lookup && !noteDraft) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (noteDraft) {
          setNoteDraft(null);
        } else if (lookup) {
          closeLookup();
        } else if (pendingSelection) {
          closeActionBar();
        }
      }
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        (actionBarRef.current && target && actionBarRef.current.contains(target)) ||
        (popoverRef.current && target && popoverRef.current.contains(target)) ||
        (noteModalRef.current && target && noteModalRef.current.contains(target))
      ) {
        return;
      }
      if (lookup) closeLookup();
      if (pendingSelection) closeActionBar();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [pendingSelection, lookup, noteDraft, closeLookup, closeActionBar]);

  // Listen to selectionchange (debounced ~200ms) + mouseup + touchend to show ONLY the Selection Action Bar
  useEffect(() => {
    let settleTimer: number | null = null;

    const readCurrentSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setPendingSelection(null);
        return;
      }

      if (isEditableOrIgnoredTarget(sel.anchorNode) || isEditableOrIgnoredTarget(sel.focusNode)) {
        return;
      }

      const rawText = sel.toString();
      const normalizedText = rawText.replace(/\s+/g, ' ').trim();
      if (normalizedText.length < 2) {
        setPendingSelection(null);
        return;
      }

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const containerEl =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as HTMLElement)
          : range.startContainer.parentElement;
      const contextSentenceText = (
        containerEl?.closest('p, li, blockquote, h1, h2, h3, h4, td, div')?.textContent || ''
      )
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 260);

      const englishClassification = classifySelectedEnglish(rawText);
      const isEnglish = Boolean(englishClassification);
      const cleanCandidate = cleanEnglishCandidate(normalizedText);
      const candidateWords = cleanCandidate.split(' ').filter(Boolean);
      const canSaveWord =
        isEnglish &&
        englishClassification?.mode === 'word' &&
        candidateWords.length >= 1 &&
        candidateWords.length <= QUICK_SAVE_MAX_WORDS &&
        cleanCandidate.length >= 2 &&
        cleanCandidate.length <= WORD_MODE_MAX_CHARS;

      setPendingSelection({
        rawText: rawText.trim(),
        normalizedText,
        anchorRect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
          width: rect.width,
        },
        contextSentenceText,
        isEnglish,
        englishClassification,
        canSaveWord,
        saveWordCandidate: canSaveWord ? cleanCandidate : '',
      });
    };

    const scheduleInspect = (delayMs: number, eventTarget?: Node | null) => {
      if (eventTarget && isEditableOrIgnoredTarget(eventTarget)) return;
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(readCurrentSelection, delayMs);
    };

    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        if (settleTimer) window.clearTimeout(settleTimer);
        setPendingSelection(null);
        return;
      }
      scheduleInspect(200);
    };

    const onMouseUp = (ev: MouseEvent) => {
      scheduleInspect(80, ev.target as Node | null);
    };

    const onTouchEnd = (ev: TouchEvent) => {
      scheduleInspect(210, ev.target as Node | null);
    };

    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      if (settleTimer) window.clearTimeout(settleTimer);
      document.removeEventListener('selectionchange', onSelectionChange);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  // Compute Desktop floating action bar position (above selection, flips below if near top)
  const computeDesktopActionBarStyle = (sel: PendingSelection): React.CSSProperties => {
    const MARGIN = 14;
    const GAP = 10;
    const BAR_H = 44;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const estW = Math.min(440, vw - MARGIN * 2);

    const centerX = sel.anchorRect.left + sel.anchorRect.width / 2;
    const left = Math.max(MARGIN, Math.min(vw - estW - MARGIN, centerX - estW / 2));

    const canPlaceAbove = sel.anchorRect.top - BAR_H - GAP >= MARGIN;
    const top = canPlaceAbove
      ? sel.anchorRect.top - BAR_H - GAP
      : Math.min(vh - BAR_H - MARGIN, sel.anchorRect.bottom + GAP);

    return {
      position: 'fixed',
      left: `${Math.round(left)}px`,
      top: `${Math.max(MARGIN, Math.round(top))}px`,
      maxWidth: `calc(100vw - ${MARGIN * 2}px)`,
    };
  };

  // Compute viewport-clamped Desktop popover position
  const computeDesktopStyle = (): React.CSSProperties => {
    if (!lookup) return {};
    const isTranslateMode = lookup.mode === 'translate';
    const MARGIN = 16;
    const GAP = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const targetW = isTranslateMode ? (vw >= 640 ? 440 : 380) : 368;
    const POPOVER_W = Math.min(targetW, Math.floor(vw * 0.92), vw - MARGIN * 2);
    const MAX_ALLOWED_H = Math.min(isTranslateMode ? 480 : 380, Math.max(240, vh - MARGIN * 2));
    const ESTIMATED_H = Math.min(isTranslateMode ? 360 : 340, MAX_ALLOWED_H);

    const centerX = lookup.anchorRect.left + lookup.anchorRect.width / 2;
    const clampedLeft = Math.max(
      MARGIN,
      Math.min(vw - POPOVER_W - MARGIN, centerX - POPOVER_W / 2)
    );

    const spaceBelow = vh - lookup.anchorRect.bottom - GAP - MARGIN;
    const spaceAbove = lookup.anchorRect.top - GAP - MARGIN;

    if (spaceBelow >= ESTIMATED_H) {
      const top = Math.max(MARGIN, lookup.anchorRect.bottom + GAP);
      const maxHeight = Math.min(MAX_ALLOWED_H, Math.max(220, vh - top - MARGIN));
      return {
        position: 'fixed',
        left: `${clampedLeft}px`,
        top: `${top}px`,
        width: `${POPOVER_W}px`,
        maxHeight: `${maxHeight}px`,
      };
    }

    if (spaceAbove >= ESTIMATED_H || (spaceAbove >= 240 && spaceAbove >= spaceBelow)) {
      const bottom = Math.max(MARGIN, vh - lookup.anchorRect.top + GAP);
      const maxHeight = Math.min(MAX_ALLOWED_H, Math.max(220, vh - bottom - MARGIN));
      return {
        position: 'fixed',
        left: `${clampedLeft}px`,
        bottom: `${bottom}px`,
        width: `${POPOVER_W}px`,
        maxHeight: `${maxHeight}px`,
      };
    }

    const centeredTop = Math.max(MARGIN, Math.round((vh - MAX_ALLOWED_H) / 2));
    return {
      position: 'fixed',
      left: `${clampedLeft}px`,
      top: `${centeredTop}px`,
      width: `${POPOVER_W}px`,
      maxHeight: `${MAX_ALLOWED_H}px`,
    };
  };

  // =========================================================================
  // RENDER: SELECTION ACTION BAR (Mobile bottom dock / Desktop floating pill)
  // =========================================================================
  const renderActionBar = (sel: PendingSelection) => {
    const wordAlreadySaved = sel.canSaveWord ? isVocabTextSaved(sel.saveWordCandidate) : false;

    const handleCopySelected = async () => {
      const ok = await copyTextToClipboard(sel.normalizedText);
      if (ok) {
        showToast('Đã sao chép văn bản');
      }
      setPendingSelection(null);
      clearBrowserSelection();
    };

    const handleOpenQuickNote = () => {
      const previewTitle =
        sel.normalizedText.length > 52
          ? `${sel.normalizedText.slice(0, 52).trim()}...`
          : sel.normalizedText;
      setNoteDraft({
        selectedText: sel.normalizedText,
        title: previewTitle,
        subtitle: inferPageSubtitle(),
        targetType: inferDefaultNoteTargetType(),
        content: sel.normalizedText,
      });
      setPendingSelection(null);
      clearBrowserSelection();
    };

    const handleSpeakSelected = () => {
      if (isSpeakingRef.current) {
        stopTranslationSpeech();
        return;
      }
      const textToSpeak = sel.englishClassification?.text || sel.normalizedText;
      if (sel.englishClassification?.mode === 'word' && !textToSpeak.includes(' ')) {
        playWordAudio(textToSpeak, { accent: 'en-US' });
        return;
      }
      isSpeakingRef.current = true;
      setIsSpeaking(true);
      speakText(textToSpeak, {
        accent: 'en-US',
        rate: 0.96,
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
        },
        onEnd: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
        },
        onError: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
        },
      });
    };

    const barBtnBase =
      'inline-flex shrink-0 items-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold transition active:scale-[0.98] whitespace-nowrap';

    return (
      <div
        ref={actionBarRef}
        data-selection-lookup="true"
        data-selection-action-bar="true"
        role="toolbar"
        aria-label="Hành động với văn bản vừa chọn"
        style={isMobileViewport ? undefined : computeDesktopActionBarStyle(sel)}
        onMouseDown={(e) => e.preventDefault()}
        className={
          isMobileViewport
            ? 'fixed inset-x-3 bottom-3 z-[85] pb-safe flex items-center justify-center pointer-events-none'
            : 'z-[85] pointer-events-auto'
        }
      >
        <div
          className={`pointer-events-auto flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-zinc-200 dark:border-zinc-700/90 bg-white/95 dark:bg-[#141923]/95 backdrop-blur-md p-1.5 shadow-xl ${
            isMobileViewport ? 'max-w-full' : ''
          }`}
        >
          {sel.isEnglish && (
            <button
              type="button"
              data-selection-action="translate"
              onClick={() => triggerTranslateFromSelection(sel)}
              className={`${barBtnBase} bg-blue-600 hover:bg-blue-700 text-white dark:text-white`}
            >
              <Languages className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>Dịch</span>
            </button>
          )}

          <button
            type="button"
            data-selection-action="copy"
            onClick={handleCopySelected}
            className={`${barBtnBase} text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800`}
          >
            <Copy className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>Sao chép</span>
          </button>

          <button
            type="button"
            data-selection-action="note"
            onClick={handleOpenQuickNote}
            className={`${barBtnBase} text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800`}
          >
            <NotebookPen className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>Ghi chú</span>
          </button>

          {sel.canSaveWord && (
            <button
              type="button"
              data-selection-action="save-word"
              disabled={savingWordQuick}
              onClick={() => handleQuickSaveWord(sel)}
              className={`${barBtnBase} ${
                wordAlreadySaved
                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/35'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {savingWordQuick ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : wordAlreadySaved ? (
                <BookmarkCheck className="h-3.5 w-3.5 stroke-[1.75]" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5 stroke-[1.75]" />
              )}
              <span>{wordAlreadySaved ? 'Đã lưu' : 'Lưu từ'}</span>
            </button>
          )}

          {sel.isEnglish && (
            <button
              type="button"
              data-selection-action="speak"
              onClick={handleSpeakSelected}
              className={`${barBtnBase} ${
                isSpeaking
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              title={isSpeaking ? 'Dừng đọc' : 'Nghe phát âm'}
            >
              {isSpeaking ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 stroke-[1.75]" />
              )}
              <span>{isSpeaking ? 'Dừng' : 'Nghe'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              closeActionBar();
              clearBrowserSelection();
            }}
            aria-label="Đóng thanh công cụ chọn văn bản"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  // =========================================================================
  // RENDER: QUICK NOTE MODAL (Save selection to "Ghi chú của tôi")
  // =========================================================================
  const renderQuickNoteModal = (draft: QuickNoteDraft) => {
    const handleSaveNote = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = draft.content.trim();
      if (!trimmed) return;
      upsertNote({
        targetType: draft.targetType,
        targetId: `selection-${Date.now()}`,
        title: draft.title.trim() || 'Ghi chú nhanh',
        subtitle: draft.subtitle,
        content: trimmed,
      });
      setNoteDraft(null);
      showToast('Đã lưu vào Ghi chú của tôi');
    };

    return (
      <div
        data-selection-lookup="true"
        data-selection-note-backdrop="true"
        onClick={() => setNoteDraft(null)}
        className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-zinc-950/55 backdrop-blur-[2px] p-0 sm:p-4 overscroll-none"
      >
        <div
          ref={noteModalRef}
          role="dialog"
          aria-modal="true"
          aria-label="Thêm ghi chú nhanh"
          data-selection-note-modal="true"
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg max-h-[86dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden"
        >
          <div className="shrink-0 flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 px-5 py-3.5">
            <div className="flex items-center gap-2 min-w-0">
              <NotebookPen className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                Lưu vào Ghi chú của tôi
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setNoteDraft(null)}
              aria-label="Đóng khung ghi chú"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveNote} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Danh mục ghi chú
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'vocab', label: 'Từ vựng' },
                    { id: 'reading', label: 'Reading' },
                    { id: 'listening', label: 'Listening' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNoteDraft((d) => (d ? { ...d, targetType: cat.id } : d))}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      draft.targetType === cat.id
                        ? 'bg-blue-600 text-white dark:text-white'
                        : 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="quick-note-title"
                className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400"
              >
                Tiêu đề ngắn
              </label>
              <input
                id="quick-note-title"
                type="text"
                value={draft.title}
                onChange={(e) => setNoteDraft((d) => (d ? { ...d, title: e.target.value } : d))}
                placeholder="Nhập tiêu đề ghi chú..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0D1117] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="quick-note-content"
                className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400"
              >
                Nội dung ghi chú
              </label>
              <textarea
                id="quick-note-content"
                rows={4}
                value={draft.content}
                onChange={(e) => setNoteDraft((d) => (d ? { ...d, content: e.target.value } : d))}
                placeholder="Bổ sung nghĩa, công thức hoặc cách dùng..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0D1117] px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed focus:border-blue-600 focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setNoteDraft(null)}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={!draft.content.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Lưu ghi chú</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // =========================================================================
  // RENDER: TRANSLATION MODE POPUP (Sentence / Paragraph)
  // =========================================================================
  const renderTranslationPopup = (tLookup: TranslationLookupState) => {
    const handleToggleSpeak = () => {
      if (isSpeakingRef.current) {
        stopTranslationSpeech();
        return;
      }
      isSpeakingRef.current = true;
      setIsSpeaking(true);
      speakText(tLookup.selectedRaw, {
        accent: 'en-US',
        rate: 0.96,
        onStart: () => {
          isSpeakingRef.current = true;
          setIsSpeaking(true);
        },
        onEnd: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
        },
        onError: () => {
          isSpeakingRef.current = false;
          setIsSpeaking(false);
        },
      });
    };

    const handleCopyTranslation = async () => {
      if (!tLookup.translatedVi) return;
      const ok = await copyTextToClipboard(tLookup.translatedVi);
      if (ok) {
        clearCopiedState();
        setCopied(true);
        copiedTimerRef.current = window.setTimeout(() => {
          setCopied(false);
          copiedTimerRef.current = null;
        }, 1500);
      }
    };

    const handleRetry = () => {
      const reqId = ++requestIdRef.current;
      setLookup((prev) =>
        prev && prev.mode === 'translate' ? { ...prev, loading: true, error: null } : prev
      );
      executePassageTranslation(tLookup.selectedRaw, reqId);
    };

    const content = (
      <div
        ref={popoverRef}
        data-selection-lookup="true"
        data-selection-lookup-popup="true"
        style={isMobileViewport ? undefined : computeDesktopStyle()}
        className={
          isMobileViewport
            ? 'fixed inset-x-2 bottom-2 z-[86] max-h-[80dvh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden animate-fade-up pb-safe'
            : 'z-[86] w-[380px] sm:w-[440px] max-w-[92vw] max-h-[min(480px,calc(100dvh-32px))] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden animate-fade-up'
        }
      >
        {isMobileViewport && (
          <div className="shrink-0 flex justify-center pt-2 pb-1 bg-zinc-50 dark:bg-[#0F141D]">
            <div className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          </div>
        )}

        <div className="shrink-0 flex items-center justify-between gap-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0F141D] px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300">
              <Languages className="h-3 w-3" />
              Dịch ngữ cảnh
            </span>
            <span className="rounded-md bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-600 dark:text-zinc-300">
              {tLookup.wordCount} từ
            </span>
          </div>

          <button
            type="button"
            onClick={closeLookup}
            aria-label="Đóng dịch thuật nhanh"
            className="flex h-8 w-8 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white transition"
          >
            <X className="h-4 w-4 md:h-3.5 md:w-3.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-2.5">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#0D1117] px-3 py-2 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Bản gốc (EN)
              </span>
              <button
                type="button"
                onClick={handleToggleSpeak}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold transition active:scale-95 ${
                  isSpeaking
                    ? 'bg-blue-600 text-white dark:text-white'
                    : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400'
                }`}
              >
                {isSpeaking ? (
                  <Square className="h-2.5 w-2.5 fill-current" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>{isSpeaking ? 'Dừng' : 'Nghe'}</span>
              </button>
            </div>

            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed max-h-24 overflow-y-auto pr-1 whitespace-pre-wrap break-words">
              {tLookup.selectedRaw}
            </p>

            {tLookup.truncated && (
              <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300/90 pt-0.5">
                Đoạn bôi đen khá dài ({tLookup.originalCharCount.toLocaleString('vi-VN')} ký tự) — đã tự động rút gọn còn {MAX_QUICK_TRANSLATE_CHARS.toLocaleString('vi-VN')} ký tự đầu để dịch nhanh.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-blue-200/80 dark:border-blue-800/50 bg-blue-50/50 dark:bg-blue-950/20 px-3.5 py-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Bản dịch tiếng Việt
              </span>
              {tLookup.fromCache && !tLookup.loading && !tLookup.error && (
                <span className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
                  Tức thì
                </span>
              )}
            </div>

            {tLookup.loading ? (
              <div className="space-y-2 py-1" aria-live="polite">
                <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Đang dịch sang tiếng Việt...</span>
                </div>
                <div className="space-y-1.5 animate-pulse">
                  <div className="h-3 w-11/12 rounded bg-blue-200/60 dark:bg-zinc-700/80" />
                  <div className="h-3 w-4/5 rounded bg-blue-200/50 dark:bg-zinc-700/70" />
                </div>
              </div>
            ) : tLookup.error ? (
              <div className="space-y-2 py-1">
                <div className="flex items-start gap-2 text-xs font-medium text-rose-700 dark:text-rose-300 leading-relaxed">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{tLookup.error}</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-zinc-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-200 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Thử lại</span>
                </button>
              </div>
            ) : (
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed max-h-60 overflow-y-auto pr-1 whitespace-pre-wrap break-words">
                {tLookup.translatedVi}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0F141D] px-3.5 py-2.5">
          <button
            type="button"
            onClick={handleCopyTranslation}
            disabled={tLookup.loading || !tLookup.translatedVi}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
              copied
                ? 'border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                : 'bg-blue-600 hover:bg-blue-700 text-white dark:text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Đã chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Sao chép bản dịch</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleSpeak}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition shrink-0 ${
              isSpeaking
                ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-200'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                <span>Dừng đọc</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>Đọc tiếng Anh</span>
              </>
            )}
          </button>
        </div>
      </div>
    );

    if (isMobileViewport) {
      return (
        <div
          data-selection-lookup="true"
          className="fixed inset-0 z-[85] bg-zinc-950/45 backdrop-blur-[1px] overscroll-none"
          onClick={closeLookup}
        >
          <div onClick={(e) => e.stopPropagation()}>{content}</div>
        </div>
      );
    }

    return content;
  };

  // =========================================================================
  // RENDER: WORD / PHRASE MODE POPUP
  // =========================================================================
  const renderWordPopup = (wLookup: WordLookupState) => {
    const displayWord =
      wLookup.phraseEntry?.phrase ||
      wLookup.fullWord?.word ||
      wLookup.matchedEntry?.word ||
      wLookup.onlineData?.word ||
      wLookup.selectedRaw ||
      '';

    const aggregatedLocal = !wLookup.phraseEntry
      ? aggregateMultiMeaningGroups({
          word: displayWord,
          searchIndex,
          customWords,
          relationDetail: wLookup.relationDetail,
          onlineDetails: wLookup.onlineData,
        })
      : null;

    const isLemmatizedMatch =
      displayWord.toLowerCase() !== wLookup.selectedRaw.toLowerCase();

    const displayPos: WordPOS = wLookup.phraseEntry
      ? 'phrase'
      : wLookup.fullWord?.pos ||
        wLookup.matchedEntry?.partOfSpeech ||
        wLookup.relationDetail?.pos ||
        wLookup.onlineData?.pos ||
        (displayWord.includes(' ') ? 'phrase' : 'n');

    const displayIpaUS =
      (wLookup.fullWord?.ipaUS && wLookup.fullWord.ipaUS !== '/.../' ? wLookup.fullWord.ipaUS : '') ||
      (wLookup.matchedEntry?.ipaUS && wLookup.matchedEntry.ipaUS !== '/.../'
        ? wLookup.matchedEntry.ipaUS
        : '') ||
      wLookup.relationDetail?.ipaUs ||
      wLookup.onlineData?.ipaUS ||
      '';

    const displayIpaUK =
      (wLookup.fullWord?.ipaUK && wLookup.fullWord.ipaUK !== '/.../' ? wLookup.fullWord.ipaUK : '') ||
      wLookup.relationDetail?.ipaUk ||
      wLookup.onlineData?.ipaUK ||
      '';

    const rawMeaning = wLookup.phraseEntry
      ? wLookup.phraseEntry.meanings.map((m) => m.meaningVi).slice(0, 2).join('; ')
      : aggregatedLocal && aggregatedLocal.allVietnameseGlosses.length > 0
      ? aggregatedLocal.allVietnameseGlosses.slice(0, 3).join('; ')
      : wLookup.fullWord?.meaning ||
        wLookup.matchedEntry?.meaningVi ||
        wLookup.relationDetail?.meaningVi ||
        wLookup.onlineData?.meaningVi ||
        '';
    const displayMeaning = rawMeaning.replace(/^\[[^\]]+\]\s*/, '').trim();

    const normCmp = (s?: string) =>
      (s || '').trim().replace(/\s+/g, ' ').replace(/\.+$/, '').toLowerCase();
    const displayDefEn =
      wLookup.fullWord?.definitionEn?.trim() ||
      wLookup.relationDetail?.definitionEn?.trim() ||
      wLookup.onlineData?.definitionEn ||
      '';
    const rawDefVi =
      wLookup.phraseEntry?.note ||
      wLookup.fullWord?.definitionVi?.trim() ||
      wLookup.relationDetail?.definitionVi?.trim() ||
      wLookup.onlineData?.definitionVi ||
      '';
    const displayDefVi = rawDefVi && normCmp(rawDefVi) !== normCmp(displayDefEn) ? rawDefVi : '';

    const displayExampleEn =
      wLookup.phraseEntry?.meanings?.[0]?.exampleEn ||
      wLookup.fullWord?.examples?.[0]?.en?.trim() ||
      wLookup.relationDetail?.exampleEn?.trim() ||
      wLookup.onlineData?.exampleEn ||
      wLookup.aiExample?.en ||
      '';
    const rawExampleVi =
      wLookup.phraseEntry?.meanings?.[0]?.exampleVi ||
      wLookup.fullWord?.examples?.[0]?.vi?.trim() ||
      wLookup.relationDetail?.exampleVi?.trim() ||
      wLookup.onlineData?.exampleVi ||
      wLookup.aiExample?.vi ||
      '';
    const displayExampleVi =
      rawExampleVi && normCmp(rawExampleVi) !== normCmp(displayExampleEn) ? rawExampleVi : '';

    const handleGenerateAiExample = async () => {
      if (aiGenerating) return;
      setAiGenerating(true);
      try {
        const res = await generateAiBilingualExample({
          word: displayWord,
          pos: displayPos,
          meaningVi: displayMeaning,
          definitionEn: displayDefEn,
        });
        if (res) {
          setLookup((prev) => (prev && prev.mode === 'word' ? { ...prev, aiExample: res } : prev));
        }
      } catch {
        // Ignore error gracefully
      } finally {
        setAiGenerating(false);
      }
    };

    const audioUrlUS = wLookup.fullWord?.audioUrlUS || wLookup.onlineData?.audioUrlUS;
    const audioUrlUK =
      wLookup.fullWord?.audioUrlUK || wLookup.onlineData?.audioUrlUK || audioUrlUS;

    const hasFullDetails = Boolean(displayWord);
    const saved = displayWord ? isVocabTextSaved(displayWord) : false;

    const handleSave = () => {
      if (!displayWord) return;
      const examples = [];
      if (wLookup.contextSentenceText && wLookup.contextSentenceText.length <= 180) {
        examples.push({ en: wLookup.contextSentenceText, vi: displayMeaning || '' });
      }
      if (displayExampleEn && !examples.some((e) => normCmp(e.en) === normCmp(displayExampleEn))) {
        examples.push({ en: displayExampleEn, vi: displayExampleVi || displayMeaning });
      }
      saveRelatedVocab({
        id: wLookup.fullWord?.id || wLookup.matchedEntry?.id,
        deckId: wLookup.fullWord?.deckId || wLookup.matchedEntry?.deckId,
        word: displayWord,
        pos: displayPos,
        ipaUS: displayIpaUS,
        ipaUK: displayIpaUK || displayIpaUS,
        meaning: displayMeaning || displayWord,
        definitionEn: displayDefEn,
        definitionVi: displayDefVi,
        examples: examples.slice(0, 2),
      });
      showToast(`Đã lưu "${displayWord}" vào Từ vựng của tôi`);
    };

    const handleOpenFullModal = () => {
      if (!displayWord) return;
      setFullModalTarget({
        word: displayWord,
        pos: displayPos,
        fallbackMeaning: displayMeaning,
        phraseEntry: wLookup.phraseEntry || undefined,
        contextPhrase: wLookup.contextPhrase,
        contextSentence: wLookup.contextSentenceText
          ? { en: wLookup.contextSentenceText }
          : null,
      });
      closeLookup();
    };

    const content = (
      <div
        ref={popoverRef}
        data-selection-lookup="true"
        data-selection-lookup-popup="true"
        style={isMobileViewport ? undefined : computeDesktopStyle()}
        className={
          isMobileViewport
            ? 'fixed inset-x-2 bottom-2 z-[86] max-h-[76dvh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden animate-fade-up pb-safe'
            : 'z-[86] max-h-[min(390px,calc(100dvh-32px))] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden animate-fade-up'
        }
      >
        {isMobileViewport && (
          <div className="shrink-0 flex justify-center pt-2 pb-1 bg-zinc-50 dark:bg-[#0F141D]">
            <div className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          </div>
        )}

        <div className="shrink-0 flex items-start justify-between gap-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0F141D] px-4 py-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                {POS_VI_BADGE[displayPos] || displayPos}
              </span>
              {wLookup.source === 'phrase' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                  <BookOpen className="h-2.5 w-2.5" />
                  Cụm từ · {wLookup.phraseEntry?.cefr}
                </span>
              ) : wLookup.source === 'internal' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <BookOpen className="h-2.5 w-2.5" />
                  Kho từ chính
                </span>
              ) : wLookup.source === 'relation' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <BookOpen className="h-2.5 w-2.5" />
                  Kho từ mở rộng
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <Globe className="h-2.5 w-2.5" />
                  Tra cứu nhanh
                </span>
              )}
              {isLemmatizedMatch && (
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  ({wLookup.selectedRaw} → {displayWord})
                </span>
              )}
            </div>

            <h4 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 break-words leading-tight">
              {displayWord}
            </h4>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  playWordAudio(displayWord, { accent: 'en-US', audioUrl: audioUrlUS })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-400 px-2 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 transition"
                title="Nghe phát âm giọng Mỹ (US)"
              >
                <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>US</span>
                {displayIpaUS && (
                  <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                    {displayIpaUS}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  playWordAudio(displayWord, { accent: 'en-GB', audioUrl: audioUrlUK })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-400 px-2 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 transition"
                title="Nghe phát âm giọng Anh (UK)"
              >
                <Volume2 className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>UK</span>
                {displayIpaUK && displayIpaUK !== displayIpaUS && (
                  <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                    {displayIpaUK}
                  </span>
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={closeLookup}
            aria-label="Đóng tra từ nhanh"
            className="flex h-8 w-8 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white transition"
          >
            <X className="h-4 w-4 md:h-3.5 md:w-3.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-2.5 text-xs">
          {wLookup.contextPhrase && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 px-3 py-2 space-y-1.5">
              <div className="flex items-start gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200 leading-snug">
                    Trong câu nằm trong cụm:{' '}
                    <span className="underline">&ldquo;{wLookup.contextPhrase.entry.phrase}&rdquo;</span>
                  </p>
                  <p className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 mt-0.5 leading-snug">
                    → {wLookup.contextPhrase.entry.meanings[0]?.meaningVi}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFullModalTarget({
                    word: wLookup.contextPhrase!.entry.phrase,
                    phraseEntry: wLookup.contextPhrase!.entry,
                    contextSentence: wLookup.contextSentenceText
                      ? { en: wLookup.contextSentenceText }
                      : null,
                  });
                  closeLookup();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[10px] font-semibold text-white dark:text-white transition"
              >
                <span>Xem &amp; lưu cụm từ</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}

          {wLookup.loading && !displayMeaning ? (
            <div className="flex items-center gap-2 py-3 text-zinc-600 dark:text-zinc-300 font-medium">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
              <span>Đang tra nghĩa &amp; phiên âm...</span>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#0D1117] px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Nghĩa tiếng Việt
                </p>
                <p className="text-sm font-bold text-zinc-950 dark:text-zinc-50 leading-snug">
                  {displayMeaning || 'Đang cập nhật nghĩa...'}
                </p>
                {displayDefEn && (
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed pt-0.5">
                    {displayDefEn}
                  </p>
                )}
                {displayDefVi && (
                  <p className="text-[11px] italic text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {displayDefVi}
                  </p>
                )}
              </div>

              {displayExampleEn ? (
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0D1117] px-3 py-2 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-zinc-800 dark:text-zinc-100 leading-relaxed">
                      &ldquo;{displayExampleEn}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => speakText(displayExampleEn, { accent: 'en-US', rate: 0.96 })}
                      className="shrink-0 rounded p-1 text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {displayExampleVi && (
                    <p className="text-[11px] italic text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      {displayExampleVi}
                    </p>
                  )}
                </div>
              ) : !wLookup.loading ? (
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleGenerateAiExample}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-100/70 dark:hover:bg-blue-950/50 px-3 py-1.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 transition disabled:opacity-50"
                >
                  {aiGenerating ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Đang tạo ví dụ AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3" />
                      Tạo ví dụ nhanh bằng AI
                    </>
                  )}
                </button>
              ) : null}
            </>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#0F141D] px-3.5 py-2.5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saved}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
              saved
                ? 'border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 cursor-default'
                : 'bg-blue-600 hover:bg-blue-700 text-white dark:text-white'
            }`}
          >
            {saved ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>Đã lưu</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5" />
                <span>Lưu vào Từ vựng của tôi</span>
              </>
            )}
          </button>

          {hasFullDetails && (
            <button
              type="button"
              onClick={handleOpenFullModal}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition shrink-0"
              title="Mở chi tiết đầy đủ (Word Family, Đồng nghĩa, Trái nghĩa)"
            >
              <span>Chi tiết</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    );

    if (isMobileViewport) {
      return (
        <div
          data-selection-lookup="true"
          className="fixed inset-0 z-[85] bg-zinc-950/45 backdrop-blur-[1px] overscroll-none"
          onClick={closeLookup}
        >
          <div onClick={(e) => e.stopPropagation()}>{content}</div>
        </div>
      );
    }

    return content;
  };

  const actionBarNode =
    pendingSelection && !lookup && !noteDraft ? renderActionBar(pendingSelection) : null;

  const popupNode = lookup
    ? lookup.mode === 'translate'
      ? renderTranslationPopup(lookup)
      : renderWordPopup(lookup)
    : null;

  const noteModalNode = noteDraft ? renderQuickNoteModal(noteDraft) : null;

  const toastNode = toastMsg ? (
    <div
      data-selection-toast="true"
      role="status"
      aria-live="polite"
      className="fixed left-1/2 bottom-20 sm:bottom-6 z-[95] -translate-x-1/2 inline-flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-zinc-900 shadow-lg animate-fade-up whitespace-nowrap"
    >
      <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600 shrink-0" />
      <span>{toastMsg}</span>
    </div>
  ) : null;

  return (
    <>
      {actionBarNode && createPortal(actionBarNode, document.body)}
      {popupNode && createPortal(popupNode, document.body)}
      {noteModalNode && createPortal(noteModalNode, document.body)}
      {toastNode && createPortal(toastNode, document.body)}
      <VocabQuickDetailModal
        target={fullModalTarget}
        onClose={() => setFullModalTarget(null)}
        onSelectAnotherWord={(next) => setFullModalTarget(next)}
      />
    </>
  );
};
