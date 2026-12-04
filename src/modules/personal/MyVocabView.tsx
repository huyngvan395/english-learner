import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Keyboard,
  Layers,
  Loader2,
  Star,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SearchIndexEntry, VocabTopic, VocabWord } from '../../types';
import { loadVocabDeck } from '../../utils/vocabLoader';
import { speakText } from '../../utils/speech';
import { FlashcardMode } from '../vocab/FlashcardMode';
import { ActiveRecallMode } from '../vocab/ActiveRecallMode';

type FilterKey = 'all' | 'srs-due' | 'starred' | 'mastered';
type StudySessionMode = 'flashcard' | 'active-recall';

const CUSTOM_DECK_IDS = new Set(['listening-saved', 'writing-saved', 'reading-saved', 'vocab-saved']);

const FILTER_LABELS: Record<FilterKey, string> = {
  all: 'Tất cả từ đã học',
  'srs-due': 'Cần ôn SRS',
  starred: 'Từ đã gắn sao',
  mastered: 'Từ đã thuộc',
};

function parseFilterParam(raw: string | null): FilterKey {
  if (raw === 'srs' || raw === 'srs-due') return 'srs-due';
  if (raw === 'starred') return 'starred';
  if (raw === 'mastered') return 'mastered';
  return 'all';
}

function serializeFilterParam(key: FilterKey): string {
  return key === 'srs-due' ? 'srs' : key;
}

function parseModeParam(raw: string | null): StudySessionMode | null {
  if (raw === 'typing' || raw === 'active-recall') return 'active-recall';
  if (raw === 'flashcard') return 'flashcard';
  return null;
}

export const MyVocabView: React.FC = () => {
  const { searchIndex, searchIndexLoading, customWords, vocabProgress, toggleSaveWord, markWordStatus } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const filter = parseFilterParam(searchParams.get('tab') ?? searchParams.get('filter'));
  const urlMode = parseModeParam(searchParams.get('mode'));

  const [studyWords, setStudyWords] = useState<VocabWord[] | null>(null);
  const [studyMode, setStudyMode] = useState<StudySessionMode>(urlMode || 'flashcard');
  const [sessionTitle, setSessionTitle] = useState<string>('Từ vựng của tôi');
  const [loadingMode, setLoadingMode] = useState<StudySessionMode | null>(null);
  const autoRestoredKeyRef = useRef<string | null>(null);
  const exitingRef = useRef<boolean>(false);
  const sessionRequestIdRef = useRef<number>(0);

  const setFilter = (nextFilter: FilterKey) => {
    exitingRef.current = true;
    sessionRequestIdRef.current += 1;
    setStudyWords(null);
    autoRestoredKeyRef.current = null;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextFilter === 'all') next.delete('tab');
        else next.set('tab', serializeFilterParam(nextFilter));
        next.delete('filter');
        next.delete('mode');
        next.delete('card');
        return next;
      },
      { replace: true }
    );
  };

  const trackedEntries = useMemo(() => {
    return searchIndex.filter((w) => {
      const p = vocabProgress[w.id];
      if (!p) return false;
      return p.saved || p.status !== 'new';
    });
  }, [searchIndex, vocabProgress]);

  const filteredEntries = useMemo(() => {
    const now = Date.now();
    return trackedEntries.filter((w) => {
      const p = vocabProgress[w.id];
      if (!p) return false;
      if (filter === 'starred') return p.saved;
      if (filter === 'mastered') return p.status === 'mastered';
      if (filter === 'srs-due') {
        if (p.permanentlyMastered) return false;
        return (
          p.status === 'forgotten' ||
          p.status === 'vague' ||
          (p.nextReviewAt > 0 && p.nextReviewAt <= now)
        );
      }
      return true;
    });
  }, [trackedEntries, vocabProgress, filter]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return trackedEntries.filter((w) => {
      const p = vocabProgress[w.id];
      if (!p || p.permanentlyMastered) return false;
      return (
        p.status === 'forgotten' ||
        p.status === 'vague' ||
        (p.nextReviewAt > 0 && p.nextReviewAt <= now)
      );
    }).length;
  }, [trackedEntries, vocabProgress]);

  /**
   * Resolve full VocabWord objects for any filtered subset.
   * For sparse custom words saved from Listening/Reading/Writing, automatically look up
   * matching entries in the main searchIndex decks to enrich IPA, definitions, examples,
   * wordFamily, synonyms, antonyms & collocations while preserving the user's tracked word ID.
   */
  const resolveStudyWords = useCallback(async (entries: SearchIndexEntry[]): Promise<VocabWord[]> => {
    const standardWordByText = new Map<string, SearchIndexEntry>();
    for (const row of searchIndex) {
      if (row.deckId && !CUSTOM_DECK_IDS.has(row.deckId)) {
        const key = row.word.trim().toLowerCase();
        if (!standardWordByText.has(key)) {
          standardWordByText.set(key, row);
        }
      }
    }

    const deckIdsToLoad = new Set<string>();
    for (const e of entries) {
      if (e.deckId && !CUSTOM_DECK_IDS.has(e.deckId)) {
        deckIdsToLoad.add(e.deckId);
      } else {
        const enrichedMatch = standardWordByText.get(e.word.trim().toLowerCase());
        if (enrichedMatch?.deckId) {
          deckIdsToLoad.add(enrichedMatch.deckId);
        }
      }
    }

    const loadedDecks = await Promise.all(
      Array.from(deckIdsToLoad).map((id) => loadVocabDeck(id).catch(() => null))
    );

    const fullWordById = new Map<string, VocabWord>();
    const fullWordByText = new Map<string, VocabWord>();

    for (const deck of loadedDecks) {
      if (!deck) continue;
      for (const w of deck.words) {
        fullWordById.set(w.id, w);
        const key = w.word.trim().toLowerCase();
        if (!fullWordByText.has(key)) fullWordByText.set(key, w);
      }
    }

    const customWordById = new Map<string, VocabWord>();
    for (const cw of customWords) customWordById.set(cw.id, cw);

    const resolved: VocabWord[] = [];
    for (const e of entries) {
      const directDeckWord = fullWordById.get(e.id);
      if (directDeckWord) {
        resolved.push(directDeckWord);
        continue;
      }

      const customWord = customWordById.get(e.id);
      const textEnrich = fullWordByText.get(e.word.trim().toLowerCase());

      if (customWord && textEnrich) {
        resolved.push({
          ...textEnrich,
          id: customWord.id,
          deckId: customWord.deckId,
          word: customWord.word,
          meaning: customWord.meaning || textEnrich.meaning,
          ipaUS: customWord.ipaUS && customWord.ipaUS !== '/.../' ? customWord.ipaUS : textEnrich.ipaUS,
          ipaUK: customWord.ipaUK && customWord.ipaUK !== '/.../' ? customWord.ipaUK : textEnrich.ipaUK,
          examples:
            customWord.examples && customWord.examples.length > 0 && customWord.examples[0]?.en
              ? customWord.examples
              : textEnrich.examples,
        });
        continue;
      }

      if (customWord) {
        const isBoilerplateEn =
          customWord.definitionEn?.startsWith('A high-frequency TOEIC listening expression') ||
          customWord.definitionEn?.startsWith('High-value expression extracted from AI Writing');
        const isBoilerplateVi =
          customWord.definitionVi?.startsWith('Từ/cụm từ nghe trọng tâm TOEIC') ||
          customWord.definitionVi?.startsWith('Từ/cụm từ ăn điểm trích từ bài chấm Writing');
        resolved.push({
          ...customWord,
          definitionEn: isBoilerplateEn ? '' : customWord.definitionEn,
          definitionVi: isBoilerplateVi ? '' : customWord.definitionVi,
        });
        continue;
      }

      if (textEnrich) {
        resolved.push({
          ...textEnrich,
          id: e.id,
          deckId: e.deckId,
        });
        continue;
      }

      resolved.push({
        id: e.id,
        deckId: e.deckId,
        word: e.word,
        pos: e.partOfSpeech || 'n',
        ipaUS: e.ipaUS || '',
        ipaUK: e.ipaUS || '',
        meaning: e.meaningVi,
        definitionEn: '',
        definitionVi: '',
        examples: [],
        wordFamily: [],
        synonyms: [],
        antonyms: [],
        collocations: [],
      });
    }

    return resolved;
  }, [searchIndex, customWords]);

  const handleStartReview = useCallback(
    async (entries: SearchIndexEntry[], mode: StudySessionMode, pushHistory = true) => {
      if (entries.length === 0) return;
      if (pushHistory) {
        exitingRef.current = false;
      }
      const reqId = ++sessionRequestIdRef.current;
      setLoadingMode(mode);
      try {
        const resolved = await resolveStudyWords(entries);
        if (exitingRef.current || reqId !== sessionRequestIdRef.current) return;
        if (resolved.length > 0) {
          setStudyMode(mode);
          setSessionTitle(`Từ vựng của tôi — ${FILTER_LABELS[filter]}`);
          setStudyWords(resolved);
          autoRestoredKeyRef.current = `${filter}:${mode}`;
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.delete('filter');
              if (filter === 'all') next.delete('tab');
              else next.set('tab', serializeFilterParam(filter));
              next.set('mode', mode === 'active-recall' ? 'typing' : 'flashcard');
              return next;
            },
            { replace: !pushHistory }
          );
        }
      } finally {
        if (reqId === sessionRequestIdRef.current) {
          setLoadingMode(null);
        }
      }
    },
    [filter, resolveStudyWords, setSearchParams]
  );

  // Restore ?mode=typing|flashcard automatically on F5 reload after searchIndex finishes loading
  useEffect(() => {
    if (!urlMode) {
      exitingRef.current = false;
      setStudyWords(null);
      autoRestoredKeyRef.current = null;
      return;
    }
    // Never pull user back into review while an exit navigation is committing
    if (exitingRef.current) return;
    if (searchIndexLoading) return;
    if (urlMode && studyWords && studyWords.length > 0) {
      if (studyMode !== urlMode) setStudyMode(urlMode);
      return;
    }
    const restoreKey = `${filter}:${urlMode}`;
    if (autoRestoredKeyRef.current === restoreKey) return;
    if (filteredEntries.length === 0) return;
    autoRestoredKeyRef.current = restoreKey;
    void handleStartReview(filteredEntries, urlMode, false);
  }, [urlMode, searchIndexLoading, filteredEntries, filter, studyWords, studyMode, handleStartReview]);

  const handleSwitchSessionMode = (nextMode: StudySessionMode) => {
    exitingRef.current = false;
    setStudyMode(nextMode);
    autoRestoredKeyRef.current = `${filter}:${nextMode}`;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('filter');
        next.set('mode', nextMode === 'active-recall' ? 'typing' : 'flashcard');
        next.delete('card');
        return next;
      },
      { replace: true }
    );
  };

  const handleExitSession = useCallback(() => {
    exitingRef.current = true;
    sessionRequestIdRef.current += 1;
    autoRestoredKeyRef.current = null;
    setLoadingMode(null);
    setStudyWords(null);
    const targetUrl =
      filter === 'all'
        ? '/my-vocabulary'
        : `/my-vocabulary?tab=${encodeURIComponent(serializeFilterParam(filter))}`;
    navigate(targetUrl, { replace: true });
  }, [filter, navigate]);

  const activeRecallTopic: VocabTopic | null = useMemo(() => {
    if (!studyWords || studyWords.length === 0) return null;
    return {
      id: `my-vocab-${filter}-${studyWords.length}`,
      name: sessionTitle,
      icon: 'education',
      words: studyWords,
    };
  }, [studyWords, filter, sessionTitle]);

  // Smooth restoring spinner when F5 on /my-vocabulary?mode=typing|flashcard
  if (
    !exitingRef.current &&
    urlMode &&
    (!studyWords || studyWords.length === 0) &&
    (searchIndexLoading || loadingMode !== null)
  ) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-12 flex flex-col items-center justify-center gap-3 text-zinc-600 dark:text-zinc-300">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
        <p className="text-sm font-semibold">
          Đang khôi phục phiên ôn {urlMode === 'active-recall' ? 'Gõ từ chủ động' : 'Flashcard'}...
        </p>
      </div>
    );
  }

  if (!exitingRef.current && urlMode && studyWords && studyWords.length > 0) {
    if (studyMode === 'active-recall' && activeRecallTopic) {
      return (
        <div className="space-y-4">
          <ActiveRecallMode
            topic={activeRecallTopic}
            topicIndex={0}
            totalTopics={1}
            totalDeckWords={studyWords.length}
            deckTitle="Từ vựng của tôi (SRS)"
            hasNextTopic={false}
            onGoNextTopic={() => {}}
            sessionMode
            sessionLabel={sessionTitle}
            onSwitchToFlashcard={() => handleSwitchSessionMode('flashcard')}
            onExitSession={handleExitSession}
          />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Ôn tập Flashcard SRS ({studyWords.length} từ)
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleSwitchSessionMode('active-recall')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-500/35 bg-blue-50 dark:bg-blue-500/15 hover:bg-blue-100 dark:hover:bg-blue-500/20 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 transition"
            >
              <Keyboard className="h-3.5 w-3.5" />
              Chuyển sang Gõ từ chủ động
            </button>
            <button
              type="button"
              onClick={handleExitSession}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại danh sách
            </button>
          </div>
        </div>
        <FlashcardMode words={studyWords} deckTitle={sessionTitle} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Từ vựng của tôi
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Quản lý từ đã lưu và ôn tập chủ động theo lịch lặp lại ngắt quãng SRS.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex xl:items-center gap-2 shrink-0 w-full xl:w-auto">
          <button
            type="button"
            disabled={filteredEntries.length === 0 || loadingMode !== null}
            onClick={() => handleStartReview(filteredEntries, 'active-recall')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-white transition-colors"
          >
            {loadingMode === 'active-recall' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                Đang tải...
              </>
            ) : (
              <>
                <Keyboard className="h-4 w-4 shrink-0" />
                <span>Ôn gõ từ ({filteredEntries.length})</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={filteredEntries.length === 0 || loadingMode !== null}
            onClick={() => handleStartReview(filteredEntries, 'flashcard')}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:border-[var(--border-strong)] disabled:opacity-40 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
          >
            {loadingMode === 'flashcard' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                Đang tải...
              </>
            ) : (
              <>
                <Layers className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <span>Ôn Flashcard ({filteredEntries.length})</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-0.5">
        {[
          { id: 'all' as const, label: `Tất cả (${trackedEntries.length})` },
          { id: 'srs-due' as const, label: `Cần ôn SRS (${dueCount})` },
          {
            id: 'starred' as const,
            label: `Đã gắn sao (${trackedEntries.filter((w) => vocabProgress[w.id]?.saved).length})`,
          },
          {
            id: 'mastered' as const,
            label: `Đã thuộc (${trackedEntries.filter((w) => vocabProgress[w.id]?.status === 'mastered').length})`,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition ${
              filter === t.id
                ? 'bg-blue-600 text-white dark:text-white'
                : 'bg-white dark:bg-[#111318] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Word Grid */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-12 text-center space-y-2">
          <BookmarkCheck className="mx-auto h-10 w-10 text-zinc-400" />
          <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">Chưa có từ vựng nào trong mục này</p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Hãy học các bộ thẻ ở mục <b>Từ vựng</b>, gắn sao từ khó hoặc bấm{' '}
            <b>&ldquo;Lưu vào Từ vựng của tôi&rdquo;</b> trong phần giải thích <b>TOEIC Listening / Writing</b>!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((w) => {
            const p = vocabProgress[w.id];
            const status = p?.status || 'new';
            return (
              <div
                key={w.id}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111318] p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">{w.word}</h3>
                      <span className="rounded bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                        {w.partOfSpeech}
                      </span>
                      <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{w.ipaUS}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">{w.meaningVi}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => speakText(w.word, { accent: 'en-US' })}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSaveWord(w.id, w.deckId)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                        p?.saved
                          ? 'border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${p?.saved ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800/80 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <Clock className="h-3.5 w-3.5" />
                    Đã ôn {p?.reviewCount || 0} lần
                    {p?.permanentlyMastered ? (
                      <span className="rounded-md bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Thành thạo
                      </span>
                    ) : p?.nextReviewAt && p.nextReviewAt > Date.now() ? (
                      <span className="rounded-md bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                        Ôn sau{' '}
                        {p.nextReviewAt - Date.now() < 1000 * 60 * 60
                          ? `${Math.max(1, Math.round((p.nextReviewAt - Date.now()) / 60000))} phút`
                          : `${Math.max(1, Math.round((p.nextReviewAt - Date.now()) / (1000 * 60 * 60 * 24)))} ngày`}
                      </span>
                    ) : p && p.status !== 'new' ? (
                      <span className="rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        Đến hạn ôn
                      </span>
                    ) : null}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => markWordStatus(w.id, 'forgotten', w.deckId)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold border transition ${
                        status === 'forgotten'
                          ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 border-rose-300 dark:border-rose-500/50'
                          : 'border-transparent bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-300'
                      }`}
                    >
                      Chưa nhớ
                    </button>
                    <button
                      type="button"
                      onClick={() => markWordStatus(w.id, 'vague', w.deckId)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold border transition ${
                        status === 'vague'
                          ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-200 border-amber-300 dark:border-amber-500/50'
                          : 'border-transparent bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-amber-600 dark:hover:text-amber-300'
                      }`}
                    >
                      Mơ hồ
                    </button>
                    <button
                      type="button"
                      onClick={() => markWordStatus(w.id, 'mastered', w.deckId)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold border transition ${
                        status === 'mastered'
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 border-emerald-300 dark:border-emerald-500/50'
                          : 'border-transparent bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Thuộc
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
