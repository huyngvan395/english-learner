import React from 'react';
import { Award, Clock, FileCheck2, HelpCircle } from 'lucide-react';
import { PostAttachmentType, QuestionRefAttachment, TestResultAttachment } from '../../types/community';

interface PostAttachmentCardProps {
  type: PostAttachmentType;
  data: Record<string, unknown>;
}

function formatDuration(seconds?: number): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}p ${String(secs).padStart(2, '0')}s`;
}

export const PostAttachmentCard: React.FC<PostAttachmentCardProps> = ({ type, data }) => {
  if (type === 'none' || !data || Object.keys(data).length === 0) return null;

  if (type === 'test_result') {
    const result = data as unknown as TestResultAttachment;
    const totalCorrect = (result.listeningCorrect || 0) + (result.readingCorrect || 0);
    const totalQuestions = (result.listeningTotal || 0) + (result.readingTotal || 0);
    const duration = formatDuration(result.elapsedSeconds);
    const modeLabel =
      result.mode === 'full'
        ? 'Full Test'
        : result.mode === 'mini'
        ? 'Mini Test'
        : 'Luyện tập';

    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <Award className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {result.testTitle || 'Kết quả luyện đề TOEIC'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <span>{modeLabel}</span>
                {duration && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {duration}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {totalQuestions > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
              <FileCheck2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Đúng {totalCorrect}/{totalQuestions}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111318] px-2.5 py-2">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Tổng điểm</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {result.totalScore !== null && result.totalScore !== undefined
                ? result.totalScore
                : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111318] px-2.5 py-2">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Listening</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {result.listeningScore !== null && result.listeningScore !== undefined
                ? result.listeningScore
                : `${result.listeningCorrect || 0}/${result.listeningTotal || 0}`}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111318] px-2.5 py-2">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Reading</p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {result.readingScore !== null && result.readingScore !== undefined
                ? result.readingScore
                : `${result.readingCorrect || 0}/${result.readingTotal || 0}`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'question_ref') {
    const q = data as unknown as QuestionRefAttachment;
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1016] px-3.5 py-3 flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
          <HelpCircle className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {q.testTitle || q.testId} · Câu {q.questionNumber} (Part {q.part})
          </p>
          {q.excerpt && (
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
              {q.excerpt}
            </p>
          )}
        </div>
      </div>
    );
  }

  return null;
};
