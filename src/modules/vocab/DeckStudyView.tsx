import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Keyboard,
  Layers,
  List,
  Minus,
  Puzzle,
  Star,
  Volume2,
} from 'lucide-react';
import { VocabDeck } from '../../types';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../context/SettingsContext';
import { playWordAudio } from '../../utils/speech';
import { TopicIllustration } from '../../components/TopicIllustration';
import { ActiveRecallMode } from './ActiveRecallMode';
import { FlashcardMode } from './FlashcardMode';
import { QuizModeType, VocabQuizModes } from './VocabQuizModes';

interface DeckStudyViewProps {
  deck: VocabDeck;
  initialTopicId?: string;
  onBack: () => void;
}

type StudyTab = 'active-recall' | 'flashcard' | QuizModeType | 'list';
const VALID_TABS: StudyTab[] = ['active-recall', 'flashcard', 'meaning', 'listening', 'cloze', 'matching', 'list'];

export const DeckStudyView: React.FC<DeckStudyViewProps> = ({ deck, initialTopicId, onBack }) => {
  const { vocabProgress, vocabDeckResume, recordDeckResume, toggleSaveWord, isWordSaved } = useApp();
  const { prefs } = useSettings();
  const preferUk = prefs.englishAccent === 'en-GB';
  const { deckId: routeDeckId } = useParams<{ deckId?: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Ensure topics array always exists cleanly
  const topics = useMemo(() => {
    if (deck.topics && deck.topics.length > 0) return deck.topics;
    return [{ id: `${deck.id}-all`, name: deck.title, icon: 'education', words: deck.words }];
  }, [deck]);

  const savedDeckResume = vocabDeckResume[deck.id];

  // Smart resume priority when opening deck without an explicit topicId:
  // 1. lastStudiedTopicId if it still exists and is NOT 100% mastered
  // 2. Otherwise the first topic in the deck that is NOT 100% mastered
  // 3. Only if ALL topics are 100% mastered -> reopen lastStudiedTopicId (or topic 1) with completion state
  const { smartResumeTopicId, allTopicsMastered } = useMemo(() => {
    const isTopicDone = (t: (typeof topics)[number]) =>
      t.words.length > 0 && t.words.every((w) => vocabProgress[w.id]?.status === 'mastered');

    const lastId = savedDeckResume?.lastStudiedTopicId;
    const lastTopic = lastId ? topics.find((t) => t.id === lastId) : undefined;

    if (lastTopic && !isTopicDone(lastTopic)) {
      return { smartResumeTopicId: lastTopic.id, allTopicsMastered: false };
    }

    const firstIncomplete = topics.find((t) => !isTopicDone(t));
    if (firstIncomplete) {
      return { smartResumeTopicId: firstIncomplete.id, allTopicsMastered: false };
    }

    return {
      smartResumeTopicId: lastTopic ? lastTopic.id : topics[0].id,
      allTopicsMastered: topics.length > 0 && topics.every(isTopicDone),
    };
  }, [topics, vocabProgress, savedDeckResume?.lastStudiedTopicId]);

  const hasExplicitValidTopic = Boolean(
    initialTopicId && topics.some((t) => t.id === initialTopicId)
  );

  const resolvedTopicId = hasExplicitValidTopic ? initialTopicId! : smartResumeTopicId;

  const rawTab = searchParams.get('tab') as StudyTab | null;
  const savedTab =
    savedDeckResume?.lastTab && VALID_TABS.includes(savedDeckResume.lastTab as StudyTab)
      ? (savedDeckResume.lastTab as StudyTab)
      : null;
  const activeTab: StudyTab =
    rawTab && VALID_TABS.includes(rawTab)
      ? rawTab
      : !hasExplicitValidTopic && savedTab
      ? savedTab
      : 'active-recall';
  const [mobileTopicsOpen, setMobileTopicsOpen] = useState(false);

  // Normalize /vocabulary/:deckId -> /vocabulary/:deckId/:smartResumeTopicId ONLY when still inside this deck route
  useEffect(() => {
    if (routeDeckId !== deck.id) return;
    if (!hasExplicitValidTopic) {
      const nextParams = new URLSearchParams(searchParams);
      if (!nextParams.get('tab') && savedTab && savedTab !== 'active-recall') {
        nextParams.set('tab', savedTab);
      }
      const qs = nextParams.toString();
      navigate(
        `/vocabulary/${encodeURIComponent(deck.id)}/${encodeURIComponent(smartResumeTopicId)}${qs ? `?${qs}` : ''}`,
        { replace: true }
      );
    }
  }, [
    routeDeckId,
    deck.id,
    hasExplicitValidTopic,
    smartResumeTopicId,
    savedTab,
    navigate,
    searchParams,
  ]);

  const activeTopicIndex = Math.max(
    0,
    topics.findIndex((t) => t.id === resolvedTopicId)
  );
  const activeTopic = topics[activeTopicIndex] || topics[0];

  // Persist lastStudiedTopicId & active study mode for smart resume across sessions
  useEffect(() => {
    if (routeDeckId !== deck.id) return;
    if (!hasExplicitValidTopic) return;
    recordDeckResume(deck.id, activeTopic.id, activeTab);
  }, [routeDeckId, deck.id, hasExplicitValidTopic, activeTopic.id, activeTab, recordDeckResume]);

  const handleSelectTopic = (nextTopicId: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('card');
    const qs = nextParams.toString();
    navigate(
      `/vocabulary/${encodeURIComponent(deck.id)}/${encodeURIComponent(nextTopicId)}${qs ? `?${qs}` : ''}`
    );
  };

  const handleSelectTab = (tab: StudyTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (tab === 'active-recall') next.delete('tab');
        else next.set('tab', tab);
        next.delete('card');
        return next;
      },
      { replace: true }
    );
  };

  const deckMastered = deck.words.filter((w) => vocabProgress[w.id]?.status === 'mastered').length;
  const deckPct = Math.round((deckMastered / Math.max(1, deck.words.length)) * 100);
  const activeTopicMastered = activeTopic.words.filter(
    (w) => vocabProgress[w.id]?.status === 'mastered'
  ).length;
  const activeTopicTotal = activeTopic.words.length;

  const modePills: { id: StudyTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'active-recall', label: 'Gõ từ chủ động', icon: Keyboard },
    { id: 'flashcard', label: 'Flashcard 3D', icon: Layers },
    { id: 'meaning', label: 'Trắc nghiệm', icon: BookOpenCheck },
    { id: 'listening', label: 'Nghe chọn từ', icon: Headphones },
    { id: 'matching', label: 'Ghép cặp', icon: Puzzle },
    { id: 'list', label: 'Danh sách', icon: List },
  ];

  const handleGoNextTopic = () => {
    if (activeTopicIndex + 1 < topics.length) {
      handleSelectTopic(topics[activeTopicIndex + 1].id);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-5 items-start pt-1">
      {/* ================= LEFT COLUMN: DANH SÁCH CHỦ ĐỀ (Collapsible Accordion on Mobile, Sticky Sidebar on Desktop) ================= */}
      <aside className="w-full lg:w-[290px] xl:w-[310px] shrink-0 lg:sticky lg:top-[84px] rounded-2xl lg:rounded-3xl border border-slate-800 bg-[#111827] shadow-card flex flex-col lg:max-h-[calc(100dvh-104px)] overflow-hidden">
        {/* Sidebar Top Header */}
        <div className="p-3 sm:p-4 border-b border-slate-800/90 space-y-2.5 lg:space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-1.5 py-1 text-xs font-bold text-sky-400 hover:text-sky-300 active:scale-95 transition shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="sm:hidden">Kho thẻ</span>
              <span className="hidden sm:inline">Quay lại kho bộ thẻ</span>
            </button>

            {/* Mobile Accordion Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileTopicsOpen((v) => !v)}
              className="lg:hidden min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-bold text-indigo-200 transition active:scale-95 truncate max-w-[68%]"
            >
              <span className="truncate">
                Nhóm học {activeTopicIndex + 1}/{topics.length} ({activeTopicMastered}/{activeTopicTotal})
              </span>
              {mobileTopicsOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>
          </div>

          <div
            className={`${
              mobileTopicsOpen ? 'block space-y-2.5 pt-2 border-t border-slate-800/80' : 'hidden'
            } lg:block lg:space-y-3 lg:pt-0 lg:border-t-0`}
          >
            <div>
              <p className="hidden lg:block text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                DANH SÁCH CHỦ ĐỀ
              </p>
              <h2 className="mt-0.5 lg:mt-1 text-sm font-extrabold text-white leading-snug line-clamp-2">
                {deck.title}
              </h2>
            </div>

            {/* Overall Deck Progress */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-400">
                  Tổng tiến độ ({deckMastered}/{deck.words.length} thẻ)
                </span>
                <span className="text-emerald-400 font-bold">{deckPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${deckPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Vertical Topic Cards (collapsed by default on < lg) */}
        <div
          className={`${
            mobileTopicsOpen ? 'block' : 'hidden'
          } lg:block p-3 space-y-2 overflow-y-auto flex-1 max-h-[55dvh] lg:max-h-none`}
        >
          {topics.map((topic) => {
            const mastered = topic.words.filter(
              (w) => vocabProgress[w.id]?.status === 'mastered'
            ).length;
            const total = topic.words.length;
            const pct = Math.round((mastered / Math.max(1, total)) * 100);
            const isActive = topic.id === activeTopic.id;
            const isCompleted = total > 0 && mastered === total;
            const isNotStarted = mastered === 0;

            let cardCls =
              'border-slate-800 bg-[#182235] text-slate-200 hover:border-slate-700 hover:bg-[#1E293B]';
            if (isActive && !isCompleted) {
              cardCls =
                'border-blue-400/70 bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 text-white shadow-glow';
            } else if (isCompleted) {
              cardCls = isActive
                ? 'border-emerald-400 bg-emerald-950/55 text-emerald-200 ring-2 ring-emerald-400/35'
                : 'border-emerald-500/60 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/45';
            }

            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  handleSelectTopic(topic.id);
                  setMobileTopicsOpen(false);
                }}
                className={`w-full rounded-2xl border p-3 text-left transition-all flex items-center gap-3 ${cardCls}`}
              >
                <TopicIllustration iconKey={topic.icon} size="sm" />

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-xs sm:text-[13px] font-bold ${
                      isCompleted ? 'text-emerald-300' : isActive ? 'text-white' : 'text-slate-100'
                    }`}
                  >
                    {topic.name}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] font-medium ${
                      isCompleted
                        ? 'text-emerald-400/90'
                        : isActive
                        ? 'text-blue-100'
                        : 'text-slate-400'
                    }`}
                  >
                    {mastered}/{total} thẻ
                  </p>
                </div>

                {/* Right Status Badge */}
                <div className="shrink-0">
                  {isCompleted ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow-sm">
                      <Check className="h-4 w-4 stroke-[3]" />
                    </span>
                  ) : isActive || !isNotStarted ? (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        isActive
                          ? 'bg-white/20 text-white backdrop-blur-sm'
                          : 'bg-blue-500/20 text-sky-300 border border-blue-400/30'
                      }`}
                    >
                      {pct}%
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 border border-slate-700 text-slate-500">
                      <Minus className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* ================= RIGHT COLUMN: ACTIVE RECALL CARD + MODE TABS ================= */}
      <div className="flex-1 min-w-0 w-full space-y-4">
        {/* Compact Top Topic Bar + Mode Switcher Pills */}
        {allTopicsMastered && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Bạn đã hoàn thành 100% tất cả {topics.length} chủ đề trong bộ thẻ này. Bạn có thể chọn bất kỳ chủ đề nào để ôn tập lại.
            </span>
          </div>
        )}
        <div className="scroll-mt-24 rounded-2xl border border-slate-800 bg-[#111827]/95 px-3.5 sm:px-4 py-3 flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2.5 sm:gap-3 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <span className="rounded-lg bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 text-[11px] font-extrabold text-sky-300 shrink-0">
              Chủ đề {activeTopicIndex + 1}/{topics.length}
            </span>
            <h3 className="truncate text-sm sm:text-base font-extrabold text-white">
              {activeTopic.name}
            </h3>
          </div>

          <div className="flex flex-nowrap overflow-x-auto no-scrollbar lg:flex-wrap items-center gap-1.5 -mx-1 px-1 lg:mx-0 lg:px-0 max-w-full">
            {modePills.map((m) => {
              const Icon = m.icon;
              const active = activeTab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectTab(m.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                      : 'bg-slate-800/90 text-slate-400 hover:text-white border border-slate-700/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* DEFAULT MAIN VIEW: Active Recall Typing Card */}
        {activeTab === 'active-recall' && (
          <ActiveRecallMode
            key={activeTopic.id}
            topic={activeTopic}
            topicIndex={activeTopicIndex}
            totalTopics={topics.length}
            totalDeckWords={deck.words.length}
            deckTitle={deck.title}
            hasNextTopic={activeTopicIndex + 1 < topics.length}
            onGoNextTopic={handleGoNextTopic}
            onBackToDecks={onBack}
          />
        )}

        {/* Secondary Modes (scoped cleanly to active topic!) */}
        {activeTab === 'flashcard' && (
          <FlashcardMode
            key={`fc-${activeTopic.id}`}
            words={activeTopic.words}
            deckTitle={`${deck.title} — ${activeTopic.name}`}
          />
        )}

        {(activeTab === 'meaning' ||
          activeTab === 'listening' ||
          activeTab === 'cloze' ||
          activeTab === 'matching') && (
          <VocabQuizModes
            key={`qz-${activeTopic.id}-${activeTab}`}
            words={activeTopic.words}
            mode={activeTab}
            deckTitle={`${deck.title} — ${activeTopic.name}`}
          />
        )}

        {activeTab === 'list' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {activeTopic.words.map((w) => {
              const st = vocabProgress[w.id]?.status || 'new';
              const saved = isWordSaved(w.id);
              return (
                <div
                  key={w.id}
                  className="rounded-2xl border border-slate-700/70 bg-[#1E293B] p-4 hover:border-indigo-500/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-base font-extrabold text-white">{w.word}</h4>
                        <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                          {w.pos}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          {preferUk ? w.ipaUK || w.ipaUS : w.ipaUS || w.ipaUK}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-sky-300">{w.meaning}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          playWordAudio(w.word, {
                            accent: prefs.englishAccent,
                            audioUrl: preferUk ? w.audioUrlUK || w.audioUrlUS : w.audioUrlUS || w.audioUrlUK,
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-cyan-400 hover:bg-indigo-600 hover:text-white transition"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSaveWord(w.id)}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                          saved
                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                            : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-amber-300'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${saved ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{w.definitionEn}</p>
                  {w.examples[0] && (
                    <p className="mt-2 text-xs text-slate-300 italic border-l-2 border-indigo-500/50 pl-2.5">
                      &ldquo;{w.examples[0].en}&rdquo;
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {w.synonyms.length > 0 ? `SYN: ${w.synonyms.slice(0, 3).join(', ')}` : 'Từ vựng trọng tâm'}
                    </span>
                    <span
                      className={`font-bold ${
                        st === 'mastered'
                          ? 'text-emerald-400'
                          : st === 'vague'
                          ? 'text-amber-400'
                          : st === 'forgotten'
                          ? 'text-rose-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {st === 'mastered'
                        ? 'Đã thuộc'
                        : st === 'vague'
                        ? 'Mơ hồ'
                        : st === 'forgotten'
                        ? 'Chưa nhớ'
                        : 'Chưa học'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
