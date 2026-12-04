import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { GrammarCatalogItem, GrammarLevel, GrammarTrack } from '../../types';
import { useApp } from '../../context/AppContext';
import { loadGrammarCatalog } from '../../utils/grammarLoader';
import { GrammarTopicView } from './GrammarTopicView';

export const GRAMMAR_LEVEL_STYLES: Record<GrammarLevel, string> = {
  basic:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  intermediate:
    'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  advanced:
    'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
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
    fullLabel: 'Ngữ pháp nền tảng',
    badgeCls: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    importanceCls: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  },
  toeic: {
    shortLabel: 'TOEIC',
    fullLabel: 'Trọng tâm TOEIC',
    badgeCls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
    importanceCls: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  },
  ielts: {
    shortLabel: 'IELTS',
    fullLabel: 'Trọng tâm IELTS',
    badgeCls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
    importanceCls: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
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

const TRACK_TABS: { id: TrackFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'core', label: 'Nền tảng' },
  { id: 'toeic', label: 'Trọng tâm TOEIC' },
  { id: 'ielts', label: 'Trọng tâm IELTS' },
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
    const attempted = trackScopedTopics
      .map((t) => grammarProgress[t.id])
      .filter((p) => p && p.attemptsCount > 0);
    const avgAccuracy =
      attempted.length > 0
        ? Math.round(
            attempted.reduce((acc, p) => acc + (p.bestAccuracy || 0), 0) / attempted.length
          )
        : 0;
    return { total, completedCount, avgAccuracy, attemptedCount: attempted.length };
  }, [trackScopedTopics, grammarProgress]);

  const levelFilters = useMemo(() => getLevelFiltersForTrack(trackFilter), [trackFilter]);

  const openTopic = (id: string, tab: 'theory' | 'practice' = 'theory') => {
    navigate(`/grammar/${encodeURIComponent(id)}?tab=${tab}`);
  };

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Ngữ pháp tiếng Anh
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Hệ thống chủ điểm ngữ pháp cốt lõi cho nền tảng, TOEIC và IELTS kèm bài tập thực hành và giải thích chi tiết.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          <div>
            <span className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              {stats.completedCount}/{stats.total}
            </span>{' '}
            hoàn thành
          </div>
          <span className="h-4 w-px bg-[var(--border)]" />
          <div>
            <span className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              {stats.attemptedCount > 0 ? `${stats.avgAccuracy}%` : '—'}
            </span>{' '}
            độ chính xác TB
          </div>
        </div>
      </header>

      {/* Underlined Track Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-[var(--border)]">
        {TRACK_TABS.map((tab) => {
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
              className={`inline-flex items-center gap-1.5 pb-3 text-sm whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'border-blue-600 text-zinc-950 dark:text-zinc-50 font-semibold'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-xs tabular-nums opacity-70">{cnt}</span>
            </button>
          );
        })}
      </div>

      {/* Level Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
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
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                active
                  ? 'bg-blue-600 text-white dark:text-white'
                  : 'border border-[var(--border)] bg-[var(--g-surface)] text-zinc-700 dark:text-zinc-300 hover:border-[var(--border-strong)]'
              }`}
            >
              <span>{lv.label}</span>
              <span className={active ? 'opacity-80' : 'text-zinc-400 dark:text-zinc-500'}>
                {cnt}
              </span>
            </button>
          );
        })}
      </div>

      {/* Topic Grid */}
      {loading ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-12 flex items-center justify-center gap-3 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-medium">Đang tải danh mục ngữ pháp...</span>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-5 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-10 text-center space-y-2">
          <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Chưa có chủ điểm ở mức trình độ này
          </p>
          <button
            type="button"
            onClick={() => setLevelFilter('all')}
            className="mt-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white"
          >
            Xem tất cả trình độ
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredTopics.map((topic) => {
            const prog = grammarProgress[topic.id];
            const status = prog?.status || 'not-started';
            const track: GrammarTrack = topic.track || 'core';
            const trackMeta = GRAMMAR_TRACK_META[track];

            return (
              <article
                key={topic.id}
                onClick={() => openTopic(topic.id, 'theory')}
                className="group cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--g-surface)] hover:border-blue-500/60 p-4 flex flex-col justify-between gap-3.5 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                      <b className="font-mono text-zinc-700 dark:text-zinc-300">
                        {String(topic.order).padStart(2, '0')}
                      </b>{' '}
                      · {trackMeta.shortLabel} · {getTopicLevelDisplay(topic)}
                    </span>
                    {status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Hoàn thành
                      </span>
                    ) : status === 'in-progress' ? (
                      <span className="font-medium text-blue-600 dark:text-blue-400">Đang học</span>
                    ) : null}
                  </div>

                  <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                    {topic.title}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed line-clamp-2">
                    {topic.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)] text-xs">
                  <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                    {topic.exerciseCount} bài tập · ~{topic.estimatedMinutes}p
                    {prog && prog.attemptsCount > 0 ? ` · Cao nhất ${prog.bestAccuracy}%` : ''}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTopic(topic.id, 'theory');
                      }}
                      className="inline-flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Lý thuyết
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openTopic(topic.id, 'practice');
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400"
                    >
                      Bài tập
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
