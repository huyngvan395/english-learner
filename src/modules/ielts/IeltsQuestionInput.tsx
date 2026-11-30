import React from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { IeltsOption, IeltsQuestion, IeltsQuestionGroup } from '../../types';
import { IeltsUserAnswer, isIeltsAnswerCorrect } from '../../utils/ieltsScoring';
import { IeltsExplanationModal } from './IeltsExplanationModal';

interface IeltsQuestionInputProps {
  group: IeltsQuestionGroup;
  question: IeltsQuestion;
  value: IeltsUserAnswer;
  isRevealed: boolean;
  mode: 'practice' | 'exam';
  skill: 'reading' | 'listening';
  onChange: (nextVal: string | string[]) => void;
  onCheckSingle?: () => void;
  onLocateEvidence?: (passageOrPartIndex: number, evidenceId: string) => void;
}

const TFNG_OPTIONS: IeltsOption[] = [
  { key: 'TRUE', label: 'TRUE' },
  { key: 'FALSE', label: 'FALSE' },
  { key: 'NOT GIVEN', label: 'NOT GIVEN' },
];

const YNNG_OPTIONS: IeltsOption[] = [
  { key: 'YES', label: 'YES' },
  { key: 'NO', label: 'NO' },
  { key: 'NOT GIVEN', label: 'NOT GIVEN' },
];

export const IeltsQuestionInput: React.FC<IeltsQuestionInputProps> = ({
  group,
  question,
  value,
  isRevealed,
  mode,
  skill,
  onChange,
  onCheckSingle,
  onLocateEvidence,
}) => {
  const isCorrect = isRevealed && isIeltsAnswerCorrect(question, group.type, value);
  const hasAnswer = Array.isArray(value)
    ? value.length > 0
    : Boolean(typeof value === 'string' && value.trim().length > 0);

  const toggleMultiOption = (optKey: string) => {
    if (isRevealed) return;
    const current = Array.isArray(value) ? value : [];
    const maxSelect = question.maxSelect || 2;
    if (current.includes(optKey)) {
      onChange(current.filter((k) => k !== optKey));
      return;
    }
    if (current.length >= maxSelect) {
      // Replace oldest selection so user doesn't get stuck
      onChange([...current.slice(1), optKey]);
      return;
    }
    onChange([...current, optKey]);
  };

  const renderControl = () => {
    // 1. TRUE/FALSE/NOT GIVEN or YES/NO/NOT GIVEN
    if (group.type === 'tfng' || group.type === 'ynng') {
      const opts = group.type === 'tfng' ? TFNG_OPTIONS : YNNG_OPTIONS;
      return (
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {opts.map((opt) => {
            const selected = value === opt.key;
            const right = question.correctAnswer === opt.key;
            let cls =
              'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-slate-800 dark:text-slate-300 hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-slate-800 dark:hover:text-white shadow-sm dark:shadow-none';
            if (isRevealed) {
              if (right)
                cls =
                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 font-extrabold';
              else if (selected)
                cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200';
              else
                cls =
                  'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/40 text-slate-400 dark:text-slate-500';
            } else if (selected) {
              cls =
                'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/25 text-indigo-950 dark:text-white ring-2 ring-indigo-500/30';
            }
            return (
              <button
                key={opt.key}
                type="button"
                disabled={isRevealed}
                onClick={() => onChange(opt.key)}
                className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${cls}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      );
    }

    // 2. FILL IN THE BLANK / NOTE / SUMMARY / TABLE COMPLETION
    if (group.type === 'fill-blank') {
      const textVal = typeof value === 'string' ? value : '';
      return (
        <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            value={textVal}
            disabled={isRevealed}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && mode === 'practice' && !isRevealed && hasAnswer && onCheckSingle) {
                e.preventDefault();
                onCheckSingle();
              }
            }}
            placeholder={
              group.wordLimit
                ? `Nhập đáp án (${group.wordLimit})...`
                : 'Nhập từ / số cần điền...'
            }
            className={`w-full sm:max-w-sm rounded-xl border px-3.5 py-2.5 text-base sm:text-sm font-semibold focus:outline-none transition ${
              isRevealed
                ? isCorrect
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'
            }`}
          />
          {group.wordLimit && !isRevealed && (
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300/90">
              Giới hạn: {group.wordLimit}
            </span>
          )}
        </div>
      );
    }

    // 3. MATCHING HEADINGS / MATCHING INFORMATION / FEATURES
    if (group.type === 'matching-headings' || group.type === 'matching-info') {
      const opts = question.options || group.sharedOptions || [];
      const currentVal = typeof value === 'string' ? value : '';
      return (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <select
            value={currentVal}
            disabled={isRevealed}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`Chọn đáp án cho câu ${question.number}`}
            className={`w-full sm:w-auto min-w-[210px] max-w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold focus:outline-none transition ${
              isRevealed
                ? isCorrect
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:border-indigo-500'
            }`}
          >
            <option value="">-- Chọn đáp án khớp --</option>
            {opts.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Quick letter pills for rapid computer-delivered clicking */}
          <div className="flex flex-wrap gap-1.5">
            {opts.map((opt) => {
              const selected = currentVal === opt.key;
              const right = question.correctAnswer === opt.key;
              let cls =
                'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-white';
              if (isRevealed) {
                if (right)
                  cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200';
                else if (selected)
                  cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200';
                else
                  cls = 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/40 text-slate-400 dark:text-slate-500';
              } else if (selected) {
                cls = 'border-indigo-600 bg-indigo-600 text-white shadow-sm';
              }
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={isRevealed}
                  onClick={() => onChange(opt.key)}
                  title={opt.label}
                  className={`h-8 min-w-[34px] rounded-lg border px-2 text-xs font-extrabold transition ${cls}`}
                >
                  {opt.key}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. MULTIPLE CHOICE — CHOOSE TWO (mcq-multi)
    if (group.type === 'mcq-multi') {
      const opts = question.options || group.sharedOptions || [];
      const selectedList = Array.isArray(value) ? value : [];
      const correctList = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [String(question.correctAnswer)];
      const maxSelect = question.maxSelect || 2;

      return (
        <div className="mt-2.5 space-y-2">
          <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
            Đã chọn {selectedList.length}/{maxSelect} đáp án
          </p>
          <div className="space-y-2">
            {opts.map((opt) => {
              const selected = selectedList.includes(opt.key);
              const right = correctList.includes(opt.key);
              let cls =
                'border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 shadow-sm dark:shadow-none';
              if (isRevealed) {
                if (right)
                  cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-100';
                else if (selected)
                  cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-900 dark:text-rose-100';
                else
                  cls = 'border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500';
              } else if (selected) {
                cls =
                  'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-950 dark:text-white ring-1 ring-indigo-500/40';
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={isRevealed}
                  onClick={() => toggleMultiOption(opt.key)}
                  className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${cls}`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold ${
                      selected
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {selected ? <Check className="h-3.5 w-3.5" /> : opt.key}
                  </span>
                  <span>
                    <strong className="mr-1.5">{opt.key}.</strong>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 5. MULTIPLE CHOICE — SINGLE
    const opts = question.options || group.sharedOptions || [];
    return (
      <div className="mt-2.5 space-y-2">
        {opts.map((opt) => {
          const selected = value === opt.key;
          const right = question.correctAnswer === opt.key;
          let cls =
            'border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-slate-800/80 shadow-sm dark:shadow-none';
          if (isRevealed) {
            if (right)
              cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-100';
            else if (selected)
              cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-900 dark:text-rose-100';
            else
              cls = 'border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500';
          } else if (selected) {
            cls =
              'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-950 dark:text-white ring-2 ring-indigo-500/30';
          }
          return (
            <button
              key={opt.key}
              type="button"
              disabled={isRevealed}
              onClick={() => onChange(opt.key)}
              className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${cls}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                  selected && !isRevealed
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {opt.key}
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      id={`ielts-q-${question.number}`}
      className="rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-50/90 dark:bg-slate-900/55 p-3.5 sm:p-4 scroll-mt-24 space-y-1.5"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-500/20 border border-indigo-300 dark:border-indigo-400/35 px-1.5 text-xs font-black text-indigo-800 dark:text-indigo-200">
          {question.number}
        </span>
        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-relaxed flex-1">
          {question.prompt}
        </p>
      </div>

      {renderControl()}

      {mode === 'practice' && !isRevealed && onCheckSingle && (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={!hasAnswer}
            onClick={onCheckSingle}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              hasAnswer
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm hover:brightness-110 active:scale-95'
                : 'border border-slate-300 dark:border-slate-700 bg-slate-200/90 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Kiểm tra câu {question.number}
          </button>
        </div>
      )}

      {isRevealed && (
        <IeltsExplanationModal
          question={question}
          groupType={group.type}
          userAnswer={value}
          skill={skill}
          onLocateEvidence={onLocateEvidence}
        />
      )}
    </div>
  );
};
