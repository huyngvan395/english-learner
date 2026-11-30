import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  Layers,
  Loader2,
  PenLine,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { GrammarCatalogItem, GrammarLevel, GrammarTrack } from '../../types';
import { useApp } from '../../context/AppContext';
import { loadGrammarCatalog } from '../../utils/grammarLoader';
import { GrammarTopicView } from './GrammarTopicView';

export const GRAMMAR_LEVEL_STYLES: Record<GrammarLevel, string> = {
  basic:
    'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40',
  intermediate:
    'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/40',
  advanced:
    'bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-400/40',
};

export const GRAMMAR_TRACK_META: Record<
  GrammarTrack,
  {
    shortLabel: string;
    fullLabel: string;
    badgeCls: string;
    importanceCls: string;
  }
> = {
  core: {
    shortLabel: 'Nền tảng',
    fullLabel: 'Ngữ pháp Chung (Nền tảng)',
    badgeCls:
      'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/35',
    importanceCls:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  toeic: {
    shortLabel: 'TOEIC',
    fullLabel: 'Trọng tâm TOEIC',
    badgeCls:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/35',
    importanceCls:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
  ielts: {
    shortLabel: 'IELTS',
    fullLabel: 'Trọng tâm IELTS',
    badgeCls:
      'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-400/35',
    importanceCls:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
};

export function getTopicLevelDisplay(topic: GrammarCatalogItem): string {
  if (topic.track === 'ielts') {
    if (topic.ieltsBandLabel) return topic.ieltsBandLabel;
    if (topic.level === 'basic') return 'Band 5.5–6.0';
    if (topic.level === 'intermediate') return 'Band 6.5–7.0';
    return 'Band 7.5–8.5+';
  }
  if (topic.track === 'core') {
    if (topic.level === 'basic') return 'Cơ bản';
    if (topic.level === 'intermediate') return 'Trung cấp';
    return 'Nâng cao';
  }
  return topic.levelLabel;
}

type TrackFilter = 'all' | GrammarTrack;

const TRACK_TABS: {
  id: TrackFilter;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  activeGradient: string;
}[] = [
  {
    id: 'all',
    label: 'Tất cả',
    desc: 'Toàn bộ lộ trình ngữ pháp',
    icon: Layers,
    activeGradient: 'from-blue-600 to-indigo-600 border-indigo-500',
  },
  {
    id: 'core',
    label: 'Ngữ pháp Chung (Nền tảng)',
    desc: 'Cốt lõi cho mọi người học trước khi luyện đề',
    icon: BookOpen,
    activeGradient: 'from-teal-600 to-emerald-600 border-teal-500',
  },
  {
    id: 'toeic',
    label: 'Trọng tâm TOEIC',
    desc: 'Bẫy Part 5–6–7 & tốc độ nhận diện 3 giây',
    icon: Trophy,
    activeGradient: 'from-amber-500 to-orange-600 border-amber-500',
  },
  {
    id: 'ielts',
    label: 'Trọng tâm IELTS',
    desc: 'Câu phức học thuật, Writing Task 1/2 & Reading Band 7.0+',
    icon: GraduationCap,
    activeGradient: 'from-violet-600 to-indigo-600 border-violet-500',
  },
];

function getLevelFiltersForTrack(track: TrackFilter): {
  id: 'all' | GrammarLevel;
  label: string;
}[] {
  if (track === 'ielts') {
    return [
      { id: 'all', label: 'Tất cả Band' },
      { id: 'basic', label: 'Band 5.5–6.5' },
      { id: 'intermediate', label: 'Band 6.5–7.5' },
      { id: 'advanced', label: 'Band 7.5–8.5+' },
    ];
  }
  if (track === 'toeic') {
    return [
      { id: 'all', label: 'Tất cả trình độ' },
      { id: 'basic', label: 'Cơ bản (450+)' },
      { id: 'intermediate', label: 'Trung cấp (650–750)' },
      { id: 'advanced', label: 'Nâng cao (800–990)' },
    ];
  }
  return [
    { id: 'all', label: 'Tất cả trình độ' },
    { id: 'basic', label: 'Cơ bản' },
    { id: 'intermediate', label: 'Trung cấp' },
    { id: 'advanced', label: 'Nâng cao' },
  ];
}

export const GrammarHub: React.FC = () => {
  const { topicId } = useParams<{ topicId?: string }>();
  const [catalog, setCatalog] = useState<GrammarCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    loadGrammarCatalog()
      .then((items) => {
        if (mounted) setCatalog(items);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Lỗi tải danh mục Ngữ pháp.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (topicId) {
    return <GrammarTopicView topicId={topicId} catalog={catalog} />;
  }

  return <GrammarOverview catalog={catalog} loading={loading} error={error} />;
};

interface GrammarOverviewProps {
  catalog: GrammarCatalogItem[];
  loading: boolean;
  error: string | null;
}

const GrammarOverview: React.FC<GrammarOverviewProps> = ({ catalog, loading, error }) => {
  const { grammarProgress } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTrack = (() => {
    const t = searchParams.get('track');
    if (t === 'core' || t === 'toeic' || t === 'ielts') return t;
    return 'all';
  })();

  const [trackFilter, setTrackFilter] = useState<TrackFilter>(initialTrack);
  const [levelFilter, setLevelFilter] = useState<'all' | GrammarLevel>('all');

  const handleSelectTrack = (nextTrack: TrackFilter) => {
    setTrackFilter(nextTrack);
    setLevelFilter('all');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTrack === 'all') next.delete('track');
        else next.set('track', nextTrack);
        return next;
      },
      { replace: true }
    );
  };

  // Topics scoped to active Track (for dynamic Hero stats & Level filter counts)
  const trackScopedTopics = useMemo(() => {
    if (trackFilter === 'all') return catalog;
    return catalog.filter((t) => (t.track || 'core') === trackFilter);
  }, [catalog, trackFilter]);

  const filteredTopics = useMemo(() => {
    if (levelFilter === 'all') return trackScopedTopics;
    return trackScopedTopics.filter((t) => t.level === levelFilter);
  }, [trackScopedTopics, levelFilter]);

  const stats = useMemo(() => {
    const total = trackScopedTopics.length;
    const completedCount = trackScopedTopics.filter(
      (t) => grammarProgress[t.id]?.status === 'completed'
    ).length;
    const inProgressCount = trackScopedTopics.filter(
      (t) => grammarProgress[t.id]?.status === 'in-progress'
    ).length;
    const attempted = trackScopedTopics
      .map((t) => grammarProgress[t.id])
      .filter((p) => p && p.attemptsCount > 0);
    const avgAccuracy =
      attempted.length > 0
        ? Math.round(
            attempted.reduce((acc, p) => acc + (p.bestAccuracy || 0), 0) / attempted.length
          )
        : 0;
    const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    return { total, completedCount, inProgressCount, avgAccuracy, attemptedCount: attempted.length, pct };
  }, [trackScopedTopics, grammarProgress]);

  const levelFilters = useMemo(() => getLevelFiltersForTrack(trackFilter), [trackFilter]);
  const activeTrackTab = TRACK_TABS.find((t) => t.id === trackFilter) || TRACK_TABS[0];

  const openTopic = (id: string, tab: 'theory' | 'practice' = 'theory') => {
    navigate(`/grammar/${encodeURIComponent(id)}?tab=${tab}`);
  };

  return (
    <div className="space-y-6">
      {/* ================= HERO BANNER + OVERALL PROGRESS ================= */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-gradient-to-br dark:from-[#16203A] dark:via-[#111827] dark:to-[#0F172A] p-4 sm:p-6 shadow-card space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/35 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <BookMarked className="h-3.5 w-3.5" />
              Lộ trình 3 nhánh • Nền tảng • TOEIC • IELTS
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Ngữ Pháp Toàn Diện (Nền tảng • TOEIC • IELTS)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Hệ thống hóa ngữ pháp cốt lõi, bẫy đề TOEIC Part 5–6–7 và cấu trúc học thuật IELTS Writing &amp; Reading Band 7.0+, đi kèm bài tập thực hành và giải thích chi tiết 3 lớp.
            </p>
          </div>

          {/* Dynamic Stats Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 px-3.5 py-2.5">
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Hoàn thành
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {stats.completedCount}/{stats.total}
              </p>
            </div>

            <div className="rounded-2xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/70 dark:bg-sky-950/25 px-3.5 py-2.5">
              <p className="text-[11px] font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1">
                <Target className="h-3.5 w-3.5" />
                Độ chính xác TB
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {stats.attemptedCount > 0 ? `${stats.avgAccuracy}%` : '—'}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/25 px-3.5 py-2.5">
              <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                {trackFilter === 'all' ? 'Tổng chuyên đề' : 'Trong nhánh này'}
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {stats.total} chuyên đề
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-600 dark:text-slate-300">
              {trackFilter === 'all' ? 'Tiến độ tổng thể: ' : `Tiến độ ${activeTrackTab.label}: `}
              <b className="text-slate-900 dark:text-white">
                {stats.completedCount}/{stats.total} chuyên đề đã hoàn thành
              </b>
              {stats.inProgressCount > 0 && (
                <span className="text-amber-600 dark:text-amber-300">
                  {' '}
                  · {stats.inProgressCount} đang học
                </span>
              )}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">{stats.pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(stats.pct, stats.inProgressCount > 0 ? 3 : 0)}%` }}
            />
          </div>
        </div>

        {/* TIER 1 FILTER: 4 Main Track Tabs */}
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {TRACK_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = trackFilter === tab.id;
              const cnt =
                tab.id === 'all'
                  ? catalog.length
                  : catalog.filter((t) => (t.track || 'core') === tab.id).length;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTrack(tab.id)}
                  className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? `bg-gradient-to-r ${tab.activeGradient} text-white shadow-md`
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/75 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500/60'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs sm:text-[13px] font-extrabold">
                        {tab.label}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {cnt}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 line-clamp-1 text-[10.5px] ${
                        active ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tab.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* TIER 2 FILTER: Dynamic Level / Band Pills */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 pt-0.5">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 pr-1">
              {trackFilter === 'ielts' ? 'Mức Band:' : 'Trình độ:'}
            </span>
            {levelFilters.map((lv) => {
              const active = levelFilter === lv.id;
              const cnt =
                lv.id === 'all'
                  ? trackScopedTopics.length
                  : trackScopedTopics.filter((t) => t.level === lv.id).length;

              return (
                <button
                  key={lv.id}
                  type="button"
                  onClick={() => setLevelFilter(lv.id)}
                  className={`shrink-0 min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  <span>{lv.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cnt}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= TOPIC CARDS GRID ================= */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
          Đang tải lộ trình Ngữ pháp Toàn diện...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 p-6 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center space-y-2">
          <Award className="mx-auto h-10 w-10 text-violet-500" />
          <p className="text-base font-extrabold text-slate-900 dark:text-white">
            Chưa có chuyên đề ngữ pháp nào ở mức trình độ này trong nhánh đang chọn
          </p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Bạn có thể xem toàn bộ {trackScopedTopics.length} chuyên đề của nhánh hiện tại hoặc chuyển sang tab &ldquo;Tất cả&rdquo;.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLevelFilter('all')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              Xem tất cả trình độ
            </button>
            {trackFilter !== 'all' && (
              <button
                type="button"
                onClick={() => handleSelectTrack('all')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                Xem toàn bộ ({catalog.length} chuyên đề)
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
          {filteredTopics.map((topic) => {
            const prog = grammarProgress[topic.id];
            const status = prog?.status || 'not-started';
            const track: GrammarTrack = topic.track || 'core';
            const trackMeta = GRAMMAR_TRACK_META[track];
            const importanceText =
              topic.importanceLabel ||
              (topic.etsFrequency ? `ETS: ${topic.etsFrequency}` : 'Trọng tâm');

            const statusMeta =
              status === 'completed'
                ? {
                    label: 'Hoàn thành',
                    cls: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40',
                  }
                : status === 'in-progress'
                ? {
                    label: 'Đang học',
                    cls: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/40',
                  }
                : {
                    label: 'Chưa học',
                    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
                  };

            return (
              <div
                key={topic.id}
                onClick={() => openTopic(topic.id, 'theory')}
                className="group cursor-pointer rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-indigo-400 dark:hover:border-indigo-500/60 p-4 sm:p-5 shadow-card hover:shadow-lg transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-extrabold text-white shadow-sm">
                        {String(topic.order).padStart(2, '0')}
                      </span>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-extrabold ${trackMeta.badgeCls}`}
                      >
                        {trackMeta.shortLabel}
                      </span>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-extrabold ${
                          GRAMMAR_LEVEL_STYLES[topic.level]
                        }`}
                      >
                        {getTopicLevelDisplay(topic)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${trackMeta.importanceCls}`}
                      >
                        <Flame className="h-3 w-3" />
                        {importanceText}
                      </span>
                    </div>

                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.cls}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-sky-300 transition leading-snug">
                      {topic.title}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {topic.subtitle}
                    </p>
                  </div>

                  {/* Meta Row */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <PenLine className="h-3.5 w-3.5 text-indigo-500" />
                      {topic.exerciseCount} bài tập áp dụng
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-cyan-500" />
                      ~{topic.estimatedMinutes} phút
                    </span>
                    {prog && prog.attemptsCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-extrabold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Gần nhất: {prog.lastAccuracy}% (Cao nhất: {prog.bestAccuracy}%)
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/90">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openTopic(topic.id, 'theory');
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-indigo-400 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                    Lý thuyết
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openTopic(topic.id, 'practice');
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:brightness-110 transition active:scale-95"
                  >
                    Làm {topic.exerciseCount} bài tập
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
