import React, { useEffect } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Quote,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Crosshair,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { IeltsPracticeQuestion } from '../../types';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface IeltsPracticeExplanationModalProps {
  question: IeltsPracticeQuestion | null;
  userAnswer: string;
  isCorrect: boolean;
  skill: 'reading' | 'listening';
  onClose: () => void;
  onLocateEvidence?: (sentenceId: string) => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 text-[0.9em] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const IeltsPracticeExplanationModal: React.FC<IeltsPracticeExplanationModalProps> = ({
  question,
  userAnswer,
  isCorrect,
  skill,
  onClose,
  onLocateEvidence,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}) => {
  useBodyScrollLock(Boolean(question));

  useEffect(() => {
    if (!question) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [question, onClose]);

  if (!question) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4 overscroll-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Giải thích câu ${question.number}`}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
            isCorrect
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60'
              : 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isCorrect ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Câu {question.number} • {isCorrect ? 'Chính xác' : 'Cần xem kỹ bẫy'}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                Đáp án đúng:{' '}
                <span className="text-emerald-700 dark:text-emerald-400">{question.answer}</span>
                {userAnswer ? (
                  <span className="text-slate-500 dark:text-slate-400 font-normal">
                    {' '}
                    • Bạn chọn: <strong className="text-slate-800 dark:text-slate-200">{userAnswer}</strong>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            aria-label="Đóng giải thích"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Question Prompt */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
            <span className="font-bold text-indigo-600 dark:text-indigo-400 mr-1.5">
              Q{question.number}.
            </span>
            {question.prompt}
          </div>

          {/* Evidence Quote */}
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                <Quote className="w-3.5 h-3.5" />
                Dẫn chứng nguyên văn ({skill === 'reading' ? 'trong bài đọc' : 'trong Audio Script'})
              </div>
              {question.evidenceSentenceId && onLocateEvidence && (
                <button
                  type="button"
                  onClick={() => {
                    onLocateEvidence(question.evidenceSentenceId!);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Định vị dẫn chứng
                </button>
              )}
            </div>
            <p className="text-sm italic text-slate-800 dark:text-slate-100 leading-relaxed">
              “{question.evidenceQuote}”
            </p>
          </div>

          {/* Paraphrase Map */}
          {question.paraphraseMap && question.paraphraseMap.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                Bảng Paraphrasing (Chìa khóa ăn điểm IELTS)
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {question.paraphraseMap.map((item, i) => (
                  <div key={i} className="p-3.5 text-sm space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
                        {item.inQuestion}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200/70 dark:border-emerald-800/60">
                        {item.inPassage}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      → {item.meaningVi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Vietnamese Explanation */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Phân tích chi tiết
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {renderBoldText(question.explanation)}
            </p>
            {question.acceptedAnswers && question.acceptedAnswers.length > 1 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Các cách viết được chấp nhận:{' '}
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {question.acceptedAnswers.join(' / ')}
                </span>
              </p>
            )}
          </div>

          {/* Classic Trap Callout */}
          {question.trapNoteVi && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                <span className="font-bold">Cạm bẫy cần nhớ: </span>
                {question.trapNoteVi}
              </div>
            </div>
          )}
        </div>

        {/* Footer Nav */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {onPrev && (
              <button
                type="button"
                disabled={!hasPrev}
                onClick={onPrev}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Câu trước
              </button>
            )}
            {onNext && (
              <button
                type="button"
                disabled={!hasNext}
                onClick={onNext}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Câu sau
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 transition-colors"
          >
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
