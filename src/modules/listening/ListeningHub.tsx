import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Image, MessageCircle, Mic, Users } from 'lucide-react';
import { ListeningMeta } from '../../types';
import { loadListeningMeta } from '../../utils/listeningLoader';
import { ListeningPart1View } from './ListeningPart1View';
import { ListeningPart2View } from './ListeningPart2View';
import { ListeningPart34View } from './ListeningPart34View';

function parseListeningPart(raw?: string): 1 | 2 | 3 | 4 | null {
  if (raw === 'part-1' || raw === '1') return 1;
  if (raw === 'part-2' || raw === '2') return 2;
  if (raw === 'part-3' || raw === '3') return 3;
  if (raw === 'part-4' || raw === '4') return 4;
  return null;
}

export const ListeningHub: React.FC = () => {
  const { part: partParam } = useParams<{ part?: string }>();
  const navigate = useNavigate();
  const parsedPart = parseListeningPart(partParam);
  const [meta, setMeta] = useState<ListeningMeta | null>(null);

  useEffect(() => {
    let mounted = true;
    loadListeningMeta()
      .then((m) => {
        if (mounted) setMeta(m);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  if (!parsedPart) {
    return <Navigate to="/listening/part-1" replace />;
  }

  const part = parsedPart;

  const parts = [
    {
      id: 1 as const,
      label: 'Part 1 · Mô tả tranh',
      sub: meta ? `${meta.part1.totalQuestions} câu hỏi thực tế` : 'Đang tải...',
      icon: Image,
    },
    {
      id: 2 as const,
      label: 'Part 2 · Hỏi – Đáp',
      sub: meta ? `${meta.part2.totalQuestions} câu hỏi ngắn` : 'Đang tải...',
      icon: MessageCircle,
    },
    {
      id: 3 as const,
      label: 'Part 3 · Hội thoại',
      sub: meta ? `${meta.part3.totalSets} bài (${meta.part3.totalQuestions} câu)` : 'Đang tải...',
      icon: Users,
    },
    {
      id: 4 as const,
      label: 'Part 4 · Bài nói ngắn',
      sub: meta ? `${meta.part4.totalSets} bài (${meta.part4.totalQuestions} câu)` : 'Đang tải...',
      icon: Mic,
    },
  ];

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Luyện nghe TOEIC (Part 1–4)
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-2xl">
          Luyện nghe theo từng phần kèm lời thoại song ngữ, phân tích từ đồng nghĩa và bẫy phát âm thường gặp.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {parts.map((p) => {
          const Icon = p.icon;
          const active = part === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => navigate(`/listening/part-${p.id}`)}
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

      {part === 1 && <ListeningPart1View meta={meta} />}
      {part === 2 && <ListeningPart2View meta={meta} />}
      {part === 3 && <ListeningPart34View key="part3" part={3} meta={meta} />}
      {part === 4 && <ListeningPart34View key="part4" part={4} meta={meta} />}
    </div>
  );
};
