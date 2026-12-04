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
      .catch(() => {});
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
      label: 'Part 5 · Hoàn thành câu',
      sub: meta?.part5
        ? `${meta.part5.totalQuestions ?? 0} câu · ${meta.part5.topics?.length ?? 9} chủ điểm`
        : 'Đang tải...',
      icon: BookOpen,
    },
    {
      id: 6 as const,
      label: 'Part 6 · Điền đoạn văn',
      sub: meta?.part6
        ? `${meta.part6.totalPassages ?? 0} đoạn (${meta.part6.totalQuestions ?? 0} câu)`
        : 'Đang tải...',
      icon: Layers,
    },
    {
      id: 7 as const,
      label: 'Part 7 · Đọc hiểu',
      sub: meta?.part7
        ? `${meta.part7.totalSets ?? 0} bộ bài đọc (${meta.part7.totalQuestions ?? 0} câu)`
        : 'Đang tải...',
      icon: FileText,
    },
  ];

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Luyện đọc TOEIC (Part 5–7)
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Thực hành ngữ pháp, từ vựng và đọc hiểu đa văn bản kèm dẫn chứng và giải thích chi tiết.
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--g-surface)] p-1 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode('practice')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'practice'
                ? 'bg-blue-600 text-white dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Luyện tập
          </button>
          <button
            type="button"
            onClick={() => setMode('exam')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'exam'
                ? 'bg-blue-600 text-white dark:text-white'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            Thi thử tính giờ
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {partMeta.map((p) => {
          const Icon = p.icon;
          const active = part === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                navigate(`/reading/part-${p.id}${mode === 'exam' ? '?mode=exam' : ''}`)
              }
              className={`rounded-xl border p-4 text-left transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/10'
                  : 'border-[var(--border)] bg-[var(--g-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                />
                <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {p.label}
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{p.sub}</p>
            </button>
          );
        })}
      </div>

      {part === 5 && <ReadingPart5View mode={mode} meta={meta} />}
      {part === 6 && <ReadingPart6View mode={mode} meta={meta} />}
      {part === 7 && <ReadingPart7View mode={mode} meta={meta} />}
    </div>
  );
};
