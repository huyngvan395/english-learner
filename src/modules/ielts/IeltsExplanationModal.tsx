import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Lightbulb,
  MapPin,
  SearchCheck,
  X,
  XCircle,
} from 'lucide-react';
import { IeltsQuestion, IeltsQuestionType } from '../../types';
import {
  formatIeltsCorrectAnswer,
  IeltsUserAnswer,
  isIeltsAnswerCorrect,
} from '../../utils/ieltsScoring';
import { QuickNoteBox } from '../../components/QuickNoteBox';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

interface IeltsExplanationModalProps {
  question: IeltsQuestion;
  groupType: IeltsQuestionType;
  userAnswer: IeltsUserAnswer;
  skill: 'reading' | 'listening';
  onLocateEvidence?: (passageOrPartIndex: number, evidenceId: string) => void;
}

export const IeltsExplanationModal: React.FC<IeltsExplanationModalProps> = ({
  question,
  groupType,
  userAnswer,
  skill,
  onLocateEvidence,
}) => {
  const [open, setOpen] = useState(false);
  const isCorrect = isIeltsAnswerCorrect(question, groupType, userAnswer);
  const formattedCorrect = formatIeltsCorrectAnswer(question);
  const formattedUser = Array.isArray(userAnswer)
    ? userAnswer.join(' & ')
    : userAnswer || '—';
  const exp = question.explanation;
  const hasEvidence = Boolean(onLocateEvidence && exp?.evidenceId);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open]);

  const handleLocate = () => {
    if (!onLocateEvidence || !exp?.evidenceId) return;
    setOpen(false);
    onLocateEvidence(exp.passageOrPartIndex ?? 0, exp.evidenceId);
  };

  const portal = open
    ? createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4 animate-fade-up overscroll-none"
          onClick={() => setOpen(false)}
        >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Giải thích IELTS Câu ${question.number}`}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-2xl max-h-[88dvh] sm:max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-indigo-500/35 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden"
            >
              {/* Mobile Drag Handle */}
              <div className="sm:hidden shrink-0 flex justify-center pt-2.5 pb-1 bg-slate-50 dark:bg-slate-900/95">
                <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
              </div>

              {/* Header */}
              <div className="shrink-0 flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 px-4 sm:px-6 py-3.5 sm:py-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 truncate">
                    IELTS {skill === 'reading' ? 'Reading' : 'Listening'} • Câu {question.number}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <span
                      className={`text-sm sm:text-base font-extrabold ${
                        isCorrect
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {isCorrect
                        ? `Chính xác! Đáp án: ${formattedCorrect}`
                        : `Chưa đúng — Đáp án đúng: ${formattedCorrect} (bạn trả lời: ${formattedUser})`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {hasEvidence && (
                    <button
                      type="button"
                      onClick={handleLocate}
                      className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/50 hover:bg-amber-200/80 dark:hover:bg-amber-500/30 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 transition active:scale-95"
                    >
                      <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      {skill === 'reading' ? 'Xem dẫn chứng trên bài đọc' : 'Xem câu trong Audio Script'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Đóng giải thích"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
                {hasEvidence && (
                  <button
                    type="button"
                    onClick={handleLocate}
                    className="sm:hidden w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/50 hover:bg-amber-200/80 dark:hover:bg-amber-500/30 px-3 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 transition"
                  >
                    <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    {skill === 'reading' ? 'Xem dẫn chứng trên bài đọc' : 'Xem câu trong Audio Script'}
                  </button>
                )}

                {/* Dạng bài */}
                <div className="rounded-xl border border-blue-200 dark:border-blue-500/25 bg-blue-50/70 dark:bg-blue-950/25 p-3.5 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    <SearchCheck className="h-4 w-4" />
                    1. Dạng câu hỏi &amp; Mấu chốt nhận diện
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{exp?.ruleOrType || 'IELTS Question'}</p>
                </div>

                {/* Giải thích & Dẫn chứng */}
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/20 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    2. Giải thích chi tiết &amp; Dẫn chứng gốc
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {exp?.answerReasonVi || '—'}
                  </p>
                  {exp?.evidenceQuote && (
                    <blockquote className="rounded-lg border-l-4 border-amber-500 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs italic text-amber-950 dark:text-amber-100">
                      &ldquo;{exp.evidenceQuote}&rdquo;
                    </blockquote>
                  )}
                </div>

                {/* Bẫy Distractor nếu có */}
                {exp?.distractorNoteVi && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/20 p-3.5 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="h-4 w-4" />
                      3. Bẫy Distractor cần tránh
                    </div>
                    <p className="text-xs sm:text-sm text-rose-900 dark:text-rose-100/90 leading-relaxed">
                      {exp.distractorNoteVi}
                    </p>
                  </div>
                )}

                {/* Bảng Paraphrase */}
                {exp?.paraphraseTable && exp.paraphraseTable.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="px-3 py-2">Trong bài gốc</th>
                          <th className="px-3 py-2">
                            <span className="inline-flex items-center gap-1">
                              <ArrowRightLeft className="h-3 w-3 text-cyan-600 dark:text-cyan-400" />
                              Paraphrase ở câu hỏi
                            </span>
                          </th>
                          <th className="px-3 py-2">Nghĩa tiếng Việt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-950/40">
                        {exp.paraphraseTable.map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 font-semibold text-amber-800 dark:text-amber-200">{row.inPassage}</td>
                            <td className="px-3 py-2 font-semibold text-cyan-800 dark:text-cyan-300">{row.inQuestion}</td>
                            <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{row.meaningVi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <QuickNoteBox
                  targetType={skill === 'reading' ? 'reading' : 'listening'}
                  targetId={question.id}
                  title={`IELTS ${skill === 'reading' ? 'Reading' : 'Listening'} — Câu ${question.number}`}
                  subtitle={exp?.ruleOrType || question.prompt.slice(0, 60)}
                  placeholder="Ghi chú lại từ đồng nghĩa hoặc bẫy câu hỏi này để ôn lại..."
                />
              </div>

              {/* Footer */}
              <div className="shrink-0 flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 px-4 sm:px-6 py-3">
                <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
                  Nhấn <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800 dark:text-slate-200">Esc</kbd> hoặc bấm ra ngoài để đóng
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full sm:w-auto rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2 text-xs font-bold text-slate-800 dark:text-white transition"
                >
                  Đóng giải thích
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div
        className={`mt-3 rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
          isCorrect
            ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10'
            : 'border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isCorrect ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span
            className={`text-xs sm:text-sm font-extrabold leading-snug ${
              isCorrect
                ? 'text-emerald-800 dark:text-emerald-300'
                : 'text-rose-800 dark:text-rose-300'
            }`}
          >
            {isCorrect
              ? `Chính xác! (${formattedCorrect})`
              : `Chưa đúng — Đáp án đúng: ${formattedCorrect}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasEvidence && (
            <button
              type="button"
              onClick={handleLocate}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-300 dark:border-amber-400/50 bg-amber-100 dark:bg-amber-500/15 hover:bg-amber-200/80 dark:hover:bg-amber-500/25 px-2.5 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 transition active:scale-95"
            >
              <MapPin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Dẫn chứng</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500 dark:border-indigo-400/50 bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition active:scale-95"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
            <span>Xem giải thích chi tiết</span>
          </button>
        </div>
      </div>

      {portal}
    </>
  );
};
