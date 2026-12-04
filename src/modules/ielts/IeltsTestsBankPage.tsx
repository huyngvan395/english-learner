import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Loader2,
  Mic,
  PenTool,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  IeltsCatalogItem,
  IeltsSeries,
  IeltsSkill,
  IeltsUnifiedCatalogItem,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { loadIeltsCatalog, loadIeltsUnifiedCatalog } from '../../utils/ieltsLoader';
import { getBandBadgeStyle } from '../../utils/ieltsScoring';

export const IeltsTestsBankPage: React.FC = () => {
  const { ieltsHistory } = useApp();
  const [unifiedCatalog, setUnifiedCatalog] = useState<IeltsUnifiedCatalogItem[]>([]);
  const [catalog, setCatalog] = useState<IeltsCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seriesFilter, setSeriesFilter] = useState<'all' | IeltsSeries>('all');
  const [moduleFilter, setModuleFilter] = useState<'all' | 'Academic' | 'General'>('all');
  const [skillFilter, setSkillFilter] = useState<'all' | IeltsSkill>('all');
  const [yearFilter, setYearFilter] = useState<'all' | string>('all');

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([loadIeltsUnifiedCatalog(), loadIeltsCatalog()])
      .then(([uniRes, catRes]) => {
        if (!mounted) return;
        if (uniRes.status === 'fulfilled') {
          setUnifiedCatalog(uniRes.value);
        }
        if (catRes.status === 'fulfilled') {
          setCatalog(catRes.value);
        } else if (uniRes.status === 'rejected') {
          setError('Không thể tải kho đề thi IELTS.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const readyUnified = useMemo(
    () => unifiedCatalog.filter((u) => u.status === 'ready'),
    [unifiedCatalog]
  );

  const fullTestCount = useMemo(
    () => readyUnified.filter((u) => u.hasReading && u.hasListening).length,
    [readyUnified]
  );

  const singleSkillCount = useMemo(
    () => readyUnified.filter((u) => !(u.hasReading && u.hasListening)).length,
    [readyUnified]
  );

  const availableYears = useMemo(() => {
    const yrs = Array.from(
      new Set([
        ...readyUnified.map((u) => String(u.year)),
        ...catalog.filter((c) => c.status === 'ready' && c.skill === 'writing').map((c) => String(c.year)),
      ])
    ).sort((a, b) => Number(b) - Number(a));
    return yrs;
  }, [readyUnified, catalog]);

  const filteredFullTests = useMemo(() => {
    return readyUnified.filter((item) => {
      if (!(item.hasReading && item.hasListening)) return false;
      if (seriesFilter !== 'all' && item.series !== seriesFilter) return false;
      if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (skillFilter === 'reading' && !item.hasReading) return false;
      if (skillFilter === 'listening' && !item.hasListening) return false;
      if (skillFilter === 'writing' && !item.hasWriting) return false;
      if (skillFilter === 'speaking' && !item.hasSpeaking) return false;
      return true;
    });
  }, [readyUnified, seriesFilter, moduleFilter, skillFilter, yearFilter]);

  const filteredSingleAndWriting = useMemo(() => {
    const singleItems: IeltsCatalogItem[] = readyUnified
      .filter((item) => !(item.hasReading && item.hasListening))
      .map((item) => {
        const skill: IeltsSkill = item.hasReading ? 'reading' : 'listening';
        const qCount = item.hasReading
          ? item.readingQuestionCount || item.questionCount
          : item.listeningQuestionCount || item.questionCount;
        return {
          id: item.id,
          title: item.title,
          series: item.series,
          bookLabel: item.source,
          year: item.year,
          skill,
          moduleType: item.module === 'General' ? 'General Training' : 'Academic',
          difficulty: item.difficulty,
          questionCount: qCount,
          durationMinutes: skill === 'reading' ? (qCount >= 35 ? 60 : 20) : 30,
          topics: item.topics || [],
          status: 'ready',
          file: item.file,
        };
      });

    const writingItems = catalog.filter((item) => item.skill === 'writing' && item.status === 'ready');
    const combined = [...writingItems, ...singleItems];

    return combined.filter((item) => {
      if (seriesFilter !== 'all' && item.series !== seriesFilter) return false;
      if (skillFilter !== 'all' && item.skill !== skillFilter) return false;
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (moduleFilter !== 'all') {
        const mod = item.moduleType === 'General Training' ? 'General' : 'Academic';
        if (mod !== moduleFilter) return false;
      }
      return true;
    });
  }, [readyUnified, catalog, seriesFilter, moduleFilter, skillFilter, yearFilter]);

  const bestBandBySkillTest = useMemo(() => {
    const map = new Map<string, number>();
    for (const h of ieltsHistory) {
      const key = `${h.skill}:${h.testId}`;
      const prev = map.get(key) ?? -1;
      if (h.bandScore > prev) map.set(key, h.bandScore);
    }
    return map;
  }, [ieltsHistory]);

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Kho đề thi IELTS
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Bộ đề Cambridge 10–21 và Recent Actual 4 kỹ năng, hỗ trợ luyện tập và thi thử bấm giờ.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
          <span>
            <b className="text-base font-bold text-zinc-950 dark:text-zinc-50">{fullTestCount}</b> Full Test
          </span>
          <span className="h-4 w-px bg-[var(--border)]" />
          <span>
            <b className="text-base font-bold text-zinc-950 dark:text-zinc-50">{singleSkillCount}</b> đề chuyên sâu
          </span>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">
              Bộ đề
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'Cambridge', label: 'Cambridge' },
                  { id: 'Recent Actual', label: 'Recent Actual' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeriesFilter(s.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    seriesFilter === s.id
                      ? 'bg-blue-600 text-white dark:text-white'
                      : 'border border-[var(--border)] bg-[var(--g-alt)] text-zinc-700 dark:text-zinc-300 hover:border-[var(--border-strong)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              Module
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'Academic', label: 'Academic' },
                  { id: 'General', label: 'General' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModuleFilter(m.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    moduleFilter === m.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              Kỹ năng
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'reading', label: 'Reading' },
                  { id: 'listening', label: 'Listening' },
                  { id: 'writing', label: 'Writing' },
                  { id: 'speaking', label: 'Speaking' },
                ] as const
              ).map((sk) => (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => setSkillFilter(sk.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    skillFilter === sk.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {sk.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
              Năm phát hành
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setYearFilter('all')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  yearFilter === 'all'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Mọi năm
              </button>
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    yearFilter === yr
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1E293B] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-violet-600 dark:text-violet-400" />
          Đang tải kho đề thi IELTS...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/30 p-6 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      ) : filteredFullTests.length === 0 && filteredSingleAndWriting.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          Không tìm thấy đề thi nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Unified Full Tests (Reading 40 + Listening 40) */}
          {filteredFullTests.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Đề thi Full 4 Kỹ năng Chuẩn (Listening • Reading • Writing • Speaking)
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredFullTests.map((item) => {
                  const bestR = bestBandBySkillTest.get(`reading:${item.id}`);
                  const bestL = bestBandBySkillTest.get(`listening:${item.id}`);

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-indigo-200/90 bg-white hover:border-indigo-400 shadow-sm dark:border-indigo-500/35 dark:bg-gradient-to-br dark:from-[#131C31] dark:via-[#111827] dark:to-[#0F172A] dark:shadow-card dark:hover:border-indigo-400/60 p-5 flex flex-col justify-between gap-4 transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="rounded-md bg-emerald-50 border border-emerald-300 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:border-emerald-400/35 dark:text-emerald-200">
                              {item.hasReading && item.hasListening && item.hasWriting && item.hasSpeaking
                                ? `FULL 4 KỸ NĂNG • ${item.questionCount} CÂU + W/S`
                                : item.hasReading && item.hasListening
                                ? `FULL TEST • ${item.questionCount} CÂU`
                                : item.hasReading
                                ? `READING • ${item.questionCount} CÂU`
                                : `LISTENING • ${item.questionCount} CÂU`}
                            </span>
                            <span className="rounded-md bg-violet-50 border border-violet-200 px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-500/20 dark:border-violet-400/30 dark:text-violet-200">
                              {item.source} • Test {item.testNumber}
                            </span>
                            <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:border-transparent dark:bg-slate-800 dark:text-slate-300">
                              {item.module} • {item.year}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-amber-700 dark:text-amber-300">{item.difficulty}</span>
                        </div>

                        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </h3>

                        {item.topics && item.topics.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.topics.map((tp) => (
                              <span
                                key={tp}
                                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-300"
                              >
                                {tp}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 4-Skill Launchers: Listening, Reading, Writing, Speaking */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80">
                        {item.hasListening && (
                          <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 dark:border-cyan-500/30 dark:bg-cyan-950/25 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-900 dark:text-cyan-200">
                                <Headphones className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                                Listening ({item.listeningQuestionCount || 40} câu • 30p)
                              </span>
                              {bestL !== undefined && (
                                <span
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${getBandBadgeStyle(
                                    bestL
                                  )}`}
                                >
                                  Band {bestL.toFixed(1)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/ielts/listening/${item.id}`}
                                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-2.5 py-1.5 text-xs font-extrabold text-white transition"
                              >
                                <GraduationCap className="h-3.5 w-3.5" />
                                Luyện tập
                              </Link>
                              <Link
                                to={`/ielts/listening/${item.id}?mode=exam`}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-200 transition"
                              >
                                <Timer className="h-3.5 w-3.5" />
                                Thi 30p
                              </Link>
                            </div>
                          </div>
                        )}

                        {item.hasReading && (
                          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/25 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900 dark:text-indigo-200">
                                <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                                Reading ({item.readingQuestionCount || 40} câu • 60p)
                              </span>
                              {bestR !== undefined && (
                                <span
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${getBandBadgeStyle(
                                    bestR
                                  )}`}
                                >
                                  Band {bestR.toFixed(1)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/ielts/reading/${item.id}`}
                                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-xs font-extrabold text-white transition"
                              >
                                <GraduationCap className="h-3.5 w-3.5" />
                                Luyện tập
                              </Link>
                              <Link
                                to={`/ielts/reading/${item.id}?mode=exam`}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-extrabold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-200 transition"
                              >
                                <Timer className="h-3.5 w-3.5" />
                                Thi 60p
                              </Link>
                            </div>
                          </div>
                        )}

                        {item.hasWriting && (
                          <div className="rounded-xl border border-violet-200 bg-violet-50/70 dark:border-violet-500/30 dark:bg-violet-950/25 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-900 dark:text-violet-200">
                                <PenTool className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                                Writing (Task 1 &amp; 2 • 60p)
                              </span>
                              <span className="rounded-md border border-violet-300 bg-white dark:border-violet-400/35 dark:bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-black text-violet-800 dark:text-violet-200">
                                AI Band 9.0
                              </span>
                            </div>
                            <Link
                              to={`/ielts/writing/${item.id}`}
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-2.5 py-1.5 text-xs font-extrabold text-white transition"
                            >
                              <PenTool className="h-3.5 w-3.5" />
                              Viết Task 1 &amp; Task 2
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        )}

                        {item.hasSpeaking && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/25 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                                <Mic className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                Speaking (Part 1–3 • 14p)
                              </span>
                              <span className="rounded-md border border-emerald-300 bg-white dark:border-emerald-400/35 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-black text-emerald-800 dark:text-emerald-200">
                                Thu âm &amp; AI
                              </span>
                            </div>
                            <Link
                              to={`/ielts/speaking/${item.id}`}
                              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-xs font-extrabold text-white transition"
                            >
                              <Mic className="h-3.5 w-3.5" />
                              Vào phòng thi Speaking
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* IELTS Writing Bank & Focused Single-Skill Tests (100% Playable) */}
          {filteredSingleAndWriting.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-200">
                  Kho IELTS Writing AI &amp; Đề luyện chuyên sâu ({filteredSingleAndWriting.length} đề sẵn sàng)
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredSingleAndWriting.map((item) => {
                  const best = bestBandBySkillTest.get(`${item.skill}:${item.id}`);
                  const SkillIcon =
                    item.skill === 'reading'
                      ? FileText
                      : item.skill === 'listening'
                      ? Headphones
                      : PenTool;
                  const practiceUrl =
                    item.skill === 'writing'
                      ? '/writing/ielts'
                      : `/ielts/${item.skill}/${item.id}`;
                  const examUrl =
                    item.skill === 'writing'
                      ? '/writing/ielts'
                      : `/ielts/${item.skill}/${item.id}?mode=exam`;

                  return (
                    <div
                      key={`${item.skill}-${item.id}`}
                      className="rounded-2xl border border-slate-200 bg-white hover:border-indigo-400 shadow-sm dark:border-slate-700/80 dark:bg-[#111827] dark:hover:border-indigo-500/50 dark:shadow-card p-5 flex flex-col justify-between gap-4 transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 border border-violet-200 px-2 py-0.5 text-[11px] font-extrabold text-violet-800 dark:bg-violet-500/20 dark:border-violet-400/30 dark:text-violet-200">
                              <SkillIcon className="h-3 w-3" />
                              {item.skill.toUpperCase()}
                            </span>
                            <span className="rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:border-transparent dark:bg-slate-800 dark:text-slate-300">
                              {item.bookLabel} • {item.year}
                            </span>
                          </div>

                          {best !== undefined && (
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-[11px] font-black ${getBandBadgeStyle(
                                best
                              )}`}
                            >
                              Best Band {best.toFixed(1)}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                            {item.durationMinutes} phút
                          </span>
                          <span>•</span>
                          <span>{item.questionCount} câu</span>
                          <span>•</span>
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">{item.difficulty}</span>
                        </div>

                        {item.topics && item.topics.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.topics.map((tp) => (
                              <span
                                key={tp}
                                className="max-w-[240px] truncate rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                title={tp}
                              >
                                {tp}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-800/80">
                        <Link
                          to={practiceUrl}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-extrabold text-white transition"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          {item.skill === 'writing' ? 'Mở IELTS Writing' : 'Luyện tập'}
                        </Link>
                        {item.skill !== 'writing' && (
                          <Link
                            to={examUrl}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-2 text-xs font-extrabold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-200 transition"
                          >
                            <Timer className="h-3.5 w-3.5" />
                            Thi thử
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
