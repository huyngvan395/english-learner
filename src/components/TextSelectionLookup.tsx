import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Languages,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { SearchIndexEntry, VocabWord, WordPOS } from '../types';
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
import { getEffectiveGeminiKey } from '../utils/geminiWritingService';
import {
  findContainingPhrase,
  findExactPhraseEntry,
  MatchedPhrase,
  PhraseEntry,
} from '../utils/phraseMatcher';
import { QuickWordTarget, VocabQuickDetailModal } from './VocabQuickDetailModal';

const CUSTOM_DECK_IDS = new Set(['listening-saved', 'writing-saved', 'reading-saved', 'vocab-saved']);

const WORD_MODE_MAX_WORDS = 4;
const WORD_MODE_MAX_CHARS = 40;

interface AnchorRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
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
// Characters unique to Vietnamese (not appearing in English/French loanwords like "Les Misérables" or "café")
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

function classifySelectedEnglish(raw: string): SelectionClassification | null {
  const rawTrimmed = raw.trim();
  if (!rawTrimmed) return null;

  const hasNewline = /[\r\n]/.test(rawTrimmed);
  const normalized = rawTrimmed.replace(/\s+/g, ' ').trim();
  if (normalized.length < 2) return null;

  // Ignore Vietnamese UI/explanation text
  if (isLikelyVietnamese(normalized)) return null;

  // Must contain at least 2 English letters
  if (!/[a-zA-Z]{2,}/.test(normalized)) return null;

  const words = normalized.split(' ').filter(Boolean);
  const wordCount = words.length;
  if (wordCount === 0) return null;

  // Sentence-ending punctuation (., ?, !) appearing in the middle of the selection
  const hasMidSentencePunct = /[.?!](?=\s*\S)/.test(normalized);

  // Mode 1: Word / Short Phrase lookup (<= 4 words AND <= 40 chars AND no mid-sentence punct/newline)
  if (
    wordCount <= WORD_MODE_MAX_WORDS &&
    normalized.length <= WORD_MODE_MAX_CHARS &&
    !hasNewline &&
    !hasMidSentencePunct
  ) {
    const trimmed = normalized
      .replace(/^[\s.,?!;:"'()\[\]{}“”‘’«»—–\-/*•]+/, '')
      .replace(/[\s.,?!;:"'()\[\]{}“”‘’«»—–\-/*•]+$/, '')
      .trim();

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

    // Ignore single non-word tokens (e.g. URLs, symbols, numbers)
    if (wordCount <= 1) return null;
  }

  // Mode 2: Sentence / Paragraph Translation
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
  if (
    el.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-selection-lookup="true"], [data-selection-ignore="true"], [role="dialog"]'
    )
  ) {
    return true;
  }
  return false;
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
  const { searchIndex, customWords, phrases, saveRelatedVocab, isVocabTextSaved } = useApp();
  const [lookup, setLookup] = useState<LookupState | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [fullModalTarget, setFullModalTarget] = useState<QuickWordTarget | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);
  const copiedTimerRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);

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

  // Track responsive mobile viewport (< md = 768px) for fixed Bottom Sheet vs floating Desktop popover
  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Cleanup timers & speech on unmount
  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      if (isSpeakingRef.current) stopSpeaking();
    };
  }, []);

  const closeLookup = useCallback(() => {
    requestIdRef.current += 1;
    clearCopiedState();
    stopTranslationSpeech();
    setLookup(null);
  }, [clearCopiedState, stopTranslationSpeech]);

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
          prev && prev.mode === 'translate'
            ? { ...prev, loading: false, error: msg }
            : prev
        );
      });
  }, []);

  // Close on Escape or outside pointerdown
  useEffect(() => {
    if (!lookup) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLookup();
      }
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (popoverRef.current && target && popoverRef.current.contains(target)) {
        return;
      }
      closeLookup();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [lookup, closeLookup]);

  // Listen globally to mouseup / touchend to detect highlighted English text (Word/Phrase OR Sentence/Paragraph)
  useEffect(() => {
    let settleTimer: number | null = null;

    const inspectSelection = (ev: MouseEvent | TouchEvent) => {
      const evTarget = ev.target as Node | null;
      if (isEditableOrIgnoredTarget(evTarget)) return;

      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
        if (isEditableOrIgnoredTarget(sel.anchorNode) || isEditableOrIgnoredTarget(sel.focusNode)) {
          return;
        }

        const classified = classifySelectedEnglish(sel.toString());
        if (!classified) return;

        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;

        clearCopiedState();
        stopTranslationSpeech();

        const reqId = ++requestIdRef.current;
        const anchorRect: AnchorRect = {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
          width: rect.width,
        };

        // ============================================================
        // MODE 2: SENTENCE / PARAGRAPH TRANSLATION (skip internal dict)
        // ============================================================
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

        // ============================================================
        // MODE 1: WORD / PHRASE LOOKUP (existing 4-tier pipeline)
        // ============================================================
        const cleaned = classified.text;

        // Extract surrounding sentence/line text for contextual phrase detection
        const containerEl =
          range.startContainer.nodeType === Node.ELEMENT_NODE
            ? (range.startContainer as HTMLElement)
            : range.startContainer.parentElement;
        const blockText = (
          containerEl?.closest('p, li, blockquote, h1, h2, h3, h4, td, div')?.textContent || ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 260);

        // TIER 0: Direct Phrase match (e.g. user highlighted "splash out" or "try something on")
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

        // Check if highlighted single word belongs to a phrase in its surrounding sentence
        const contextPhrase =
          !cleaned.includes(' ') && blockText
            ? findContainingPhrase(blockText, cleaned, undefined, phrases)
            : null;

        // TIER 1: Instant internal 16-deck bank lookup + basic lemmatization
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
          const cachedOnline = getCachedOnlineDictDetails(matchedEntry.word, matchedEntry.partOfSpeech);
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
                const online = await fetchOnlineDictDetails(matchedEntry!.word, matchedEntry!.partOfSpeech);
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

        // TIER 2: Lazy-loaded relation-details.json -> TIER 3: Online fallback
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
          // Try Layer 2 relation-details.json first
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

          // Layer 3: Online dictionaryapi.dev + Vietnamese translation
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
      }, 110);
    };

    document.addEventListener('mouseup', inspectSelection);
    document.addEventListener('touchend', inspectSelection, { passive: true });
    return () => {
      if (settleTimer) window.clearTimeout(settleTimer);
      document.removeEventListener('mouseup', inspectSelection);
      document.removeEventListener('touchend', inspectSelection);
    };
  }, [searchIndex, customWords, phrases, clearCopiedState, stopTranslationSpeech, executePassageTranslation]);

  if (!lookup && !fullModalTarget) return null;

  // Compute viewport-clamped Desktop popover position (smart flip above/below or vertical center, always >= 16px from edges)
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
    const clampedLeft = Math.max(MARGIN, Math.min(vw - POPOVER_W - MARGIN, centerX - POPOVER_W / 2));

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

    // Fallback: vertically center within viewport with guaranteed 16px top/bottom margin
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

    return (
      <div
        ref={popoverRef}
        data-selection-lookup="true"
        style={isMobileViewport ? undefined : computeDesktopStyle()}
        className={
          isMobileViewport
            ? 'fixed inset-x-2 bottom-2 z-[65] max-h-[80dvh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden animate-fade-up pb-safe'
            : 'z-[65] w-[380px] sm:w-[440px] max-w-[92vw] max-h-[min(480px,calc(100dvh-32px))] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden animate-fade-up'
        }
      >
        {/* Mobile Bottom Sheet Drag Handle */}
        {isMobileViewport && (
          <div className="shrink-0 flex justify-center pt-2 pb-1 bg-slate-50/90 dark:bg-[#0F172A]/90">
            <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
        )}

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/90 px-4 py-2.5">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-md border border-violet-300 dark:border-violet-400/40 bg-violet-50 dark:bg-violet-500/20 px-2 py-0.5 text-[11px] font-extrabold text-violet-700 dark:text-violet-200">
              <Languages className="h-3 w-3" />
              Dịch thuật nhanh
            </span>
            <span className="rounded-md bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
              {tLookup.wordCount} từ
            </span>
          </div>

          <button
            type="button"
            onClick={closeLookup}
            aria-label="Đóng dịch thuật nhanh"
            className="flex h-8 w-8 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-xl md:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="h-4 w-4 md:h-3.5 md:w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5">
          {/* English Original Block */}
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bản gốc (EN)
              </span>
              <button
                type="button"
                onClick={handleToggleSpeak}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition active:scale-95 ${
                  isSpeaking
                    ? 'bg-cyan-600 text-white'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300'
                }`}
                title={isSpeaking ? 'Dừng đọc tiếng Anh' : 'Nghe đọc đoạn tiếng Anh'}
              >
                {isSpeaking ? (
                  <Square className="h-2.5 w-2.5 fill-current" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>{isSpeaking ? 'Dừng' : 'Nghe'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-h-24 overflow-y-auto pr-1 whitespace-pre-wrap break-words">
              {tLookup.selectedRaw}
            </p>

            {tLookup.truncated && (
              <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300/90 pt-0.5">
                Đoạn bôi đen khá dài ({tLookup.originalCharCount.toLocaleString('vi-VN')} ký tự) — đã tự động rút gọn còn {MAX_QUICK_TRANSLATE_CHARS.toLocaleString('vi-VN')} ký tự đầu để dịch nhanh.
              </p>
            )}
          </div>

          {/* Vietnamese Translation Block */}
          <div className="rounded-xl border border-violet-200/80 dark:border-violet-500/30 bg-violet-50/60 dark:bg-[#1E293B]/80 px-3.5 py-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Bản dịch tiếng Việt
              </span>
              {tLookup.fromCache && !tLookup.loading && !tLookup.error && (
                <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                  Tức thì
                </span>
              )}
            </div>

            {tLookup.loading ? (
              <div className="space-y-2 py-1" aria-live="polite">
                <div className="flex items-center gap-1.5 text-xs font-medium text-violet-700 dark:text-violet-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Đang dịch sang tiếng Việt...</span>
                </div>
                <div className="space-y-1.5 animate-pulse">
                  <div className="h-3 w-11/12 rounded bg-violet-200/70 dark:bg-slate-700/80" />
                  <div className="h-3 w-4/5 rounded bg-violet-200/60 dark:bg-slate-700/70" />
                  <div className="h-3 w-3/5 rounded bg-violet-200/50 dark:bg-slate-700/60" />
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-200 transition active:scale-95"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Thử lại</span>
                </button>
              </div>
            ) : (
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed max-h-60 overflow-y-auto pr-1 whitespace-pre-wrap break-words">
                {tLookup.translatedVi}
              </p>
            )}
          </div>
        </div>

        {/* Clean Footer Actions (Copy Translation + Speak English ONLY) */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/90 px-3.5 py-2.5">
          <button
            type="button"
            onClick={handleCopyTranslation}
            disabled={tLookup.loading || !tLookup.translatedVi}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
              copied
                ? 'border border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white shadow-sm'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[3]" />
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
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition shrink-0 active:scale-[0.98] ${
              isSpeaking
                ? 'border-cyan-400 dark:border-cyan-500/60 bg-cyan-50 dark:bg-cyan-500/20 text-cyan-800 dark:text-cyan-200'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
            title={isSpeaking ? 'Dừng đọc tiếng Anh' : 'Nghe phát âm đoạn tiếng Anh'}
          >
            {isSpeaking ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                <span>Dừng đọc</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Đọc tiếng Anh</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  // =========================================================================
  // RENDER: WORD / PHRASE MODE POPUP (existing UI preserved)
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

    const normCmp = (s?: string) => (s || '').trim().replace(/\s+/g, ' ').replace(/\.+$/, '').toLowerCase();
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

    const hasGeminiKey = Boolean(getEffectiveGeminiKey().key);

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

    return (
      <div
        ref={popoverRef}
        data-selection-lookup="true"
        style={isMobileViewport ? undefined : computeDesktopStyle()}
        className={
          isMobileViewport
            ? 'fixed inset-x-2 bottom-2 z-[65] max-h-[75dvh] flex flex-col rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden animate-fade-up pb-safe'
            : 'z-[65] max-h-[min(380px,calc(100dvh-32px))] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#131C31] shadow-2xl overflow-hidden animate-fade-up'
        }
      >
        {/* Mobile Bottom Sheet Drag Handle */}
        {isMobileViewport && (
          <div className="shrink-0 flex justify-center pt-2 pb-1 bg-slate-50/90 dark:bg-[#0F172A]/90">
            <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>
        )}

        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/90 px-4 py-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="rounded-md border border-indigo-200 dark:border-indigo-400/35 bg-indigo-50 dark:bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-200">
                {POS_VI_BADGE[displayPos] || displayPos}
              </span>
              {wLookup.source === 'phrase' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                  <Sparkles className="h-2.5 w-2.5" />
                  Cụm từ · {wLookup.phraseEntry?.cefr}
                </span>
              ) : wLookup.source === 'internal' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <BookOpen className="h-2.5 w-2.5" />
                  Kho từ chính
                </span>
              ) : wLookup.source === 'relation' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                  <BookOpen className="h-2.5 w-2.5" />
                  Kho từ mở rộng
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-200 dark:border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                  <Globe className="h-2.5 w-2.5" />
                  Tra cứu nhanh
                </span>
              )}
              {isLemmatizedMatch && (
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  ({wLookup.selectedRaw} → {displayWord})
                </span>
              )}
            </div>

            <h4 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white break-words leading-tight">
              {displayWord}
            </h4>

            {/* Audio Buttons US / UK */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  playWordAudio(displayWord, { accent: 'en-US', audioUrl: audioUrlUS })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 dark:border-cyan-500/35 bg-cyan-50 dark:bg-slate-800/90 hover:bg-cyan-100 dark:hover:bg-cyan-500/20 px-2 py-1 text-[11px] font-bold text-cyan-800 dark:text-cyan-200 transition active:scale-95"
                title="Nghe phát âm giọng Mỹ (US)"
              >
                <Volume2 className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>US</span>
                {displayIpaUS && (
                  <span className="font-mono font-normal text-slate-600 dark:text-slate-300">
                    {displayIpaUS}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  playWordAudio(displayWord, { accent: 'en-GB', audioUrl: audioUrlUK })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-slate-800/90 hover:bg-amber-100 dark:hover:bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 transition active:scale-95"
                title="Nghe phát âm giọng Anh (UK)"
              >
                <Volume2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>UK</span>
                {displayIpaUK && displayIpaUK !== displayIpaUS && (
                  <span className="font-mono font-normal text-slate-600 dark:text-slate-300">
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
            className="flex h-9 w-9 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-xl md:rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="h-4 w-4 md:h-3.5 md:w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5 text-xs">
          {wLookup.contextPhrase && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3 py-2 space-y-1.5">
              <div className="flex items-start gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200 leading-snug">
                    Trong câu nằm trong cụm: <span className="underline">&ldquo;{wLookup.contextPhrase.entry.phrase}&rdquo;</span>
                  </p>
                  <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 mt-0.5 leading-snug">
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
                className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[10px] font-extrabold text-white transition"
              >
                <span>Xem &amp; lưu cụm từ</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
          {wLookup.loading && !displayMeaning ? (
            <div className="flex items-center gap-2 py-3 text-slate-600 dark:text-slate-300 font-medium">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500 dark:text-indigo-400" />
              <span>Đang tra nghĩa &amp; phiên âm...</span>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-indigo-200/80 dark:border-slate-700/80 bg-indigo-50/70 dark:bg-[#1E293B]/75 px-3 py-2.5 space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Nghĩa tiếng Việt
                </p>
                <p className="text-sm font-extrabold text-slate-900 dark:text-sky-200 leading-snug">
                  {displayMeaning || 'Đang cập nhật nghĩa...'}
                </p>
                {displayDefEn && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-0.5">
                    {displayDefEn}
                  </p>
                )}
                {displayDefVi && (
                  <p className="text-[11px] italic text-slate-600 dark:text-slate-400 leading-relaxed">
                    {displayDefVi}
                  </p>
                )}
              </div>

              {displayExampleEn ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 space-y-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                      &ldquo;{displayExampleEn}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => speakText(displayExampleEn, { accent: 'en-US', rate: 0.96 })}
                      className="shrink-0 rounded p-1 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-cyan-300"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {displayExampleVi && (
                    <p className="text-[11px] italic text-slate-600 dark:text-slate-400 leading-relaxed">
                      {displayExampleVi}
                    </p>
                  )}
                </div>
              ) : !wLookup.loading && hasGeminiKey ? (
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleGenerateAiExample}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/35 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 px-3 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-200 transition disabled:opacity-50"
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

        {/* Footer Actions */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#0F172A]/90 px-3.5 py-2.5">
          <button
            type="button"
            onClick={handleSave}
            disabled={saved}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition active:scale-[0.98] ${
              saved
                ? 'border border-emerald-300 dark:border-emerald-500/45 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-110 text-white shadow-sm'
            }`}
          >
            {saved ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[3]" />
                <span>Đã lưu</span>
              </>
            ) : (
              <>
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                <span>Lưu vào Từ vựng của tôi</span>
              </>
            )}
          </button>

          {hasFullDetails && (
            <button
              type="button"
              onClick={handleOpenFullModal}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition shrink-0"
              title="Mở chi tiết đầy đủ (Word Family, Đồng nghĩa, Trái nghĩa)"
            >
              <span>Xem đầy đủ</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  const popupNode = lookup
    ? lookup.mode === 'translate'
      ? renderTranslationPopup(lookup)
      : renderWordPopup(lookup)
    : null;

  return (
    <>
      {popupNode && createPortal(popupNode, document.body)}
      <VocabQuickDetailModal
        target={fullModalTarget}
        onClose={() => setFullModalTarget(null)}
        onSelectAnotherWord={(next) => setFullModalTarget(next)}
      />
    </>
  );
};
