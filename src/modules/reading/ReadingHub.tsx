import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, FileText, GraduationCap, Layers, Timer } from 'lucide-react';
import { ReadingMeta } from '../../types';
import { loadReadingMeta } from '../../utils/readingLoader';
import { ReadingPart5View } from './ReadingPart5View';
import { ReadingPart6View } from './ReadingPart6View';
import { ReadingPart7View } from './ReadingPart7View';

function parseReadingPart(raw?: string): 5 | 6 | 7 | null {
  if (raw === 'part-5' || raw === '5') return 5;
  if (raw === 'part-6' || raw === '6') return 6;
  if (raw === 'part-7' || raw === '7') return 7;
  return null;
}

export const ReadingHub: React.FC = () => {
  const { part: partParam } = useParams<{ part?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const parsedPart = parseReadingPart(partParam);
  const mode: 'practice' | 'exam' = searchParams.get('mode') === 'exam' ? 'exam' : 'practice';
  const [meta, setMeta] = useState<ReadingMeta | null>(null);

  const setMode = (nextMode: 'practice' | 'exam') => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextMode === 'practice') next.delete('mode');
        else next.set('mode', nextMode);
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    let mounted = true;
    loadReadingMeta()
      .then((m) => {
        if (mounted) setMeta(m);
      })
      .catch(() => {
        // Handled per-view if needed
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!parsedPart) {
    return <Navigate to="/reading/part-5" replace />;
  }

  const part = parsedPart;

  const partMeta = [
    {
      id: 5 as const,
      label: 'Part 5: Incomplete Sentences',
      sub: meta?.part5
        ? `${meta.part5.totalQuestions ?? 0} câu • ${meta.part5.topics?.length ?? 9} chuyên đề • Phân trang 10 câu/trang`
        : 'Đang tải kho câu hỏi Part 5...',
    },
    {
      id: 6 as const,
      label: 'Part 6: Text Completion',
      sub: meta?.part6
        ? `${meta.part6.totalPassages ?? 0} đoạn văn (${meta.part6.totalQuestions ?? 0} câu) • Đủ dạng Điền câu`
        : 'Đang tải kho đoạn văn Part 6...',
    },
    {
      id: 7 as const,
      label: 'Part 7: Reading Comprehension',
      sub: meta?.part7
        ? `${meta.part7.totalSets ?? 0} bộ (${meta.part7.singleCount ?? 0} Single, ${meta.part7.doubleCount ?? 0} Double, ${meta.part7.tripleCount ?? 0} Triple • ${meta.part7.totalQuestions ?? 0} câu)`
        : 'Đang tải kho bài đọc Part 7...',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#16203A] via-[#111827] to-[#0F172A] p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 px-3 py-1 text-xs font-bold text-indigo-300">
              <FileText className="h-3.5 w-3.5" />
              TOEIC Reading Mastery — Hiểu bản chất &amp; Áp dụng thực chiến
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold text-white">
              Luyện Thi TOEIC Reading (Part 5, 6, 7)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Tải lười theo lô siêu mượt, khung công thức bản chất chuyên đề 5 giây, giải thích 5 bước kèm phân tích khung câu, cầu nối ngữ cảnh &amp; liên kết chéo Double/Triple Passage.
            </p>
          </div>

          {/* Mode Toggle: Practice vs Exam */}
          <div className="flex items-center rounded-2xl bg-slate-900/90 p-1.5 border border-slate-700/70 shrink-0 self-start lg:self-center">
            <button
              type="button"
              onClick={() => setMode('practice')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                mode === 'practice'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Chế độ Luyện tập
            </button>
            <button
              type="button"
              onClick={() => setMode('exam')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                mode === 'exam'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Timer className="h-4 w-4" />
              Chế độ Thi thử
            </button>
          </div>
        </div>

        {/* Part Switcher Cards */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {partMeta.map((p) => {
            const active = part === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(`/reading/part-${p.id}${mode === 'exam' ? '?mode=exam' : ''}`)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-50 shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:shadow-glow'
                    : 'border-slate-200 bg-white/90 hover:border-slate-300 dark:border-slate-800/90 dark:bg-[#1E293B]/60 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  {p.id === 5 ? (
                    <BookOpen className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  ) : p.id === 6 ? (
                    <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <FileText className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  )}
                  <span
                    className={`text-sm font-extrabold ${
                      active ? 'text-indigo-900 dark:text-white' : 'text-slate-800 dark:text-white'
                    }`}
                  >
                    {p.label}
                  </span>
                </div>
                <p
                  className={`mt-1 text-xs ${
                    active ? 'text-indigo-700/80 dark:text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p.sub}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {part === 5 && <ReadingPart5View mode={mode} meta={meta} />}
      {part === 6 && <ReadingPart6View mode={mode} meta={meta} />}
      {part === 7 && <ReadingPart7View mode={mode} meta={meta} />}
    </div>
  );
};
