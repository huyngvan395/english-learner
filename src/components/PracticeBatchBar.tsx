import React from 'react';
import { Layers } from 'lucide-react';

export interface PracticeBatchOption {
  id: string;
  label: string;
  countText?: string;
}

interface PracticeBatchBarProps {
  title?: string;
  summaryText?: string;
  batches: PracticeBatchOption[];
  activeBatchId: string;
  onSelectBatch: (id: string) => void;
}

export const PracticeBatchBar: React.FC<PracticeBatchBarProps> = ({
  title = 'Bộ luyện tập',
  summaryText,
  batches,
  activeBatchId,
  onSelectBatch,
}) => {
  if (batches.length <= 1) return null;

  return (
    <div
      data-practice-batch-bar="true"
      className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] px-4 py-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
          <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>{title}</span>
          <span className="text-zinc-400 dark:text-zinc-500 font-normal tabular-nums">
            ({batches.length} bộ)
          </span>
        </div>
        {summaryText && (
          <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {summaryText}
          </span>
        )}
      </div>

      <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
        {batches.map((b) => {
          const active = b.id === activeBatchId;
          return (
            <button
              key={b.id}
              type="button"
              data-batch-id={b.id}
              onClick={() => onSelectBatch(b.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-blue-600 text-white dark:text-white'
                  : 'border border-[var(--border)] bg-zinc-50/70 dark:bg-[#0D1016] text-zinc-700 dark:text-zinc-300 hover:border-[var(--border-strong)] hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              <span>{b.label}</span>
              {b.countText && (
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-blue-100' : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {b.countText}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
