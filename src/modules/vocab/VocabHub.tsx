import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Search,
  Swords,
} from 'lucide-react';
import {
  DECK_CATEGORY_META,
  TOTAL_VOCAB_COUNT,
  VOCAB_DECKS_META,
  VOCAB_TAGS,
} from '../../data/vocabDecksMeta';
import { VocabDeck, VocabDeckMeta, VocabTag } from '../../types';
import { useApp } from '../../context/AppContext';
import { loadVocabDeck } from '../../utils/vocabLoader';
import { DeckCoverArt } from '../../components/DeckCoverArt';
import { DeckStudyView } from './DeckStudyView';

export const VocabHub: React.FC = () => {
  const { vocabProgress, getDeckStats } = useApp();
  const { deckId, topicId } = useParams<{ deckId?: string; topicId?: string }>();
  const navigate = useNavigate();

  const [selectedTag, setSelectedTag] = useState<'all' | VocabTag>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeDeck, setActiveDeck] = useState<VocabDeck | null>(null);
  const [loadingDeckId, setLoadingDeckId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!deckId) {
      setActiveDeck(null);
      setLoadingDeckId(null);
      setLoadError(null);
      return;
    }

    if (activeDeck?.id === deckId) return;

    let cancelled = false;
    setLoadError(null);
    setLoadingDeckId(deckId);
    loadVocabDeck(deckId)
      .then((fullDeck) => {
        if (!cancelled) {
          setActiveDeck(fullDeck);
          setLoadingDeckId(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setActiveDeck(null);
          setLoadError(err instanceof Error ? err.message : 'Không tìm thấy bộ thẻ từ vựng này.');
          setLoadingDeckId(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [deckId, activeDeck?.id]);

  const filteredDecks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return VOCAB_DECKS_META.filter((deck) => {
      const matchTag = selectedTag === 'all' || deck.tags.includes(selectedTag);
      const matchSearch =
        !q ||
        deck.title.toLowerCase().includes(q) ||
        deck.subtitle.toLowerCase().includes(q) ||
        deck.levelLabel.toLowerCase().includes(q) ||
        deck.tags.some((t) => t.includes(q));
      return matchTag && matchSearch;
    });
  }, [selectedTag, searchTerm]);

  const handleOpenDeck = (meta: VocabDeckMeta) => {
    setLoadError(null);
    navigate(`/vocabulary/${encodeURIComponent(meta.id)}`);
  };

  if (deckId && (!activeDeck || activeDeck.id !== deckId)) {
    if (loadError) {
      return (
        <div className="mx-auto max-w-xl rounded-xl border border-rose-200 dark:border-rose-800 bg-[var(--g-surface)] p-8 text-center space-y-4">
          <AlertTriangle className="mx-auto h-9 w-9 text-rose-600 dark:text-rose-400" />
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{loadError}</p>
          <button
            type="button"
            onClick={() => navigate('/vocabulary', { replace: true })}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại kho từ vựng
          </button>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-xl rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-12 flex flex-col items-center justify-center gap-3 text-zinc-500 dark:text-zinc-400">
        <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
        <p className="text-sm font-medium">Đang tải bộ thẻ từ vựng...</p>
      </div>
    );
  }

  if (deckId && activeDeck && activeDeck.id === deckId) {
    return (
      <DeckStudyView
        deck={activeDeck}
        initialTopicId={topicId}
        onBack={() => {
          setActiveDeck(null);
          setLoadError(null);
          navigate('/vocabulary');
        }}
      />
    );
  }

  const totalMastered = Object.values(vocabProgress).filter((p) => p.status === 'mastered').length;

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Kho từ vựng
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {VOCAB_DECKS_META.length} bộ thẻ Oxford A1–C1, TOEIC và IELTS học theo Flashcard, gõ từ chủ động và ôn tập SRS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          <div>
            <span className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              {TOTAL_VOCAB_COUNT.toLocaleString('vi-VN')}
            </span>{' '}
            từ vựng
          </div>
          <span className="h-4 w-px bg-[var(--border)]" />
          <div>
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
              {totalMastered}
            </span>{' '}
            đã thuộc ({Math.round((totalMastered / Math.max(1, TOTAL_VOCAB_COUNT)) * 100)}%)
          </div>
          <span className="h-4 w-px bg-[var(--border)] hidden sm:inline-block" />
          <button
            type="button"
            onClick={() => navigate('/community/battle')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 hover:bg-blue-100 dark:hover:bg-blue-950/60 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 transition"
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Đấu từ vựng 1vs1</span>
          </button>
        </div>
      </header>

      {loadError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Search & Tag Filter Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTag('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
              selectedTag === 'all'
                ? 'bg-blue-600 text-white dark:text-white'
                : 'border border-[var(--border)] bg-[var(--g-surface)] text-zinc-700 dark:text-zinc-300 hover:border-[var(--border-strong)]'
            }`}
          >
            Tất cả ({VOCAB_DECKS_META.length})
          </button>
          {VOCAB_TAGS.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white dark:text-white'
                    : 'border border-[var(--border)] bg-[var(--g-surface)] text-zinc-600 dark:text-zinc-400 hover:border-[var(--border-strong)] hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm bộ thẻ..."
            className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] pl-9 pr-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Deck Sections */}
      {filteredDecks.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-10 text-center space-y-2">
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Không tìm thấy bộ thẻ phù hợp
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Hãy thử đặt lại bộ lọc hoặc đổi từ khóa tìm kiếm.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedTag('all');
              setSearchTerm('');
            }}
            className="mt-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {DECK_CATEGORY_META.map((cat) => {
            const catDecks = filteredDecks.filter((d) => d.category === cat.key);
            if (catDecks.length === 0) return null;

            return (
              <section key={cat.key} className="space-y-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      {cat.title}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{cat.description}</p>
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{cat.badge}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {catDecks.map((deck) => {
                    const { studiedCount, masteredCount } = getDeckStats(deck.id);
                    const pct = Math.round((masteredCount / Math.max(1, deck.wordCount)) * 100);
                    const isInProgress = studiedCount > 0;
                    const isLoading = loadingDeckId === deck.id;

                    return (
                      <article
                        key={deck.id}
                        data-vocab-deck-card="true"
                        onClick={() => !loadingDeckId && handleOpenDeck(deck)}
                        className="group cursor-pointer relative isolate flex flex-col rounded-xl bg-[var(--g-surface)] ring-1 ring-inset ring-zinc-200 dark:ring-zinc-800 hover:ring-blue-500/70 overflow-hidden transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5"
                      >
                        <DeckCoverArt
                          theme={deck.coverTheme}
                          gradient={deck.accentGradient}
                          badgeText={deck.badgeText}
                          levelLabel={deck.levelLabel}
                        />

                        <div className="flex flex-1 flex-col p-4 space-y-3">
                          <div className="space-y-1">
                            <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                              {deck.title}
                            </h3>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                              {deck.subtitle}
                            </p>
                          </div>

                          <div className="mt-auto space-y-2.5 pt-2">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                              <div
                                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                              <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                                {deck.topicCount} chủ đề · {deck.wordCount.toLocaleString('vi-VN')} từ
                                {isInProgress ? ` · ${pct}%` : ''}
                              </span>
                              <button
                                type="button"
                                disabled={loadingDeckId !== null}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenDeck(deck);
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 shrink-0"
                              >
                                {isLoading ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>Đang tải</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{isInProgress ? 'Tiếp tục' : 'Học ngay'}</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
