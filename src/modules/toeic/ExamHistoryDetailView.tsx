import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  OptionKey,
  Part2OptionKey,
  ToeicExamHistoryItem,
  ToeicPartNumber,
  ToeicTestData,
} from '../../types';
import { loadToeicTest } from '../../utils/toeicLoader';
import { getToeicLevelBadge, TOEIC_PART_LABELS } from '../../utils/toeicScore';
import { ToeicExplanationModal, ToeicExplanationTarget } from './ToeicExplanationModal';

interface ExamHistoryDetailViewProps {
  record: ToeicExamHistoryItem;
  onBack: () => void;
  onRetakeTest?: (testId: string) => void;
}

type StatusFilter = 'all' | 'correct' | 'wrong' | 'skipped';

interface ReviewQuestionRow {
  id: string;
  displayNumber: number;
  part: ToeicPartNumber;
  promptPreview: string;
  topicLabel: string;
  userAnswer?: string;
  correctAnswer: string;
  status: 'correct' | 'wrong' | 'skipped';
  explanationTarget: ToeicExplanationTarget;
}

function sliceHalf<T>(arr: T[]): T[] {
  if (arr.length <= 1) return arr;
  return arr.slice(0, Math.max(1, Math.ceil(arr.length / 2)));
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

export const ExamHistoryDetailView: React.FC<ExamHistoryDetailViewProps> = ({
  record,
  onBack,
  onRetakeTest,
}) => {
  const [testData, setTestData] = useState<ToeicTestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [partFilter, setPartFilter] = useState<ToeicPartNumber | 'all'>('all');
  const [explanationTarget, setExplanationTarget] = useState<ToeicExplanationTarget | null>(null);

  const hasSavedAnswers = record.answers !== undefined && record.answers !== null;
  const answersMap = record.answers || {};

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    loadToeicTest(record.testId)
      .then((data) => {
        if (!cancelled) {
          setTestData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Không thể tải dữ liệu chi tiết của đề thi này.'
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [record.testId]);

  const orderedParts = useMemo<ToeicPartNumber[]>(() => {
    const raw =
      record.selectedParts && record.selectedParts.length > 0
        ? record.selectedParts
        : record.partBreakdown.map((p) => p.part);
    return ([1, 2, 3, 4, 5, 6, 7] as ToeicPartNumber[]).filter((p) => raw.includes(p));
  }, [record.selectedParts, record.partBreakdown]);

  const rows = useMemo<ReviewQuestionRow[]>(() => {
    if (!testData || !hasSavedAnswers) return [];
    const isMini = record.mode === 'mini';
    const has = (p: ToeicPartNumber) => orderedParts.includes(p);

    const p1 = has(1) ? (isMini ? sliceHalf(testData.parts.part1) : testData.parts.part1) : [];
    const p2 = has(2) ? (isMini ? sliceHalf(testData.parts.part2) : testData.parts.part2) : [];
    const p3 = has(3) ? (isMini ? sliceHalf(testData.parts.part3) : testData.parts.part3) : [];
    const p4 = has(4) ? (isMini ? sliceHalf(testData.parts.part4) : testData.parts.part4) : [];
    const p5 = has(5) ? (isMini ? sliceHalf(testData.parts.part5) : testData.parts.part5) : [];
    const p6 = has(6) ? (isMini ? sliceHalf(testData.parts.part6) : testData.parts.part6) : [];
    const p7 = has(7) ? (isMini ? sliceHalf(testData.parts.part7) : testData.parts.part7) : [];

    const result: ReviewQuestionRow[] = [];
    let num = 1;

    const getStatus = (selected: string | undefined, correct: string): ReviewQuestionRow['status'] => {
      if (!selected) return 'skipped';
      return selected === correct ? 'correct' : 'wrong';
    };

    p1.forEach((item) => {
      const displayNumber = num++;
      const selected = answersMap[item.id] as OptionKey | undefined;
      result.push({
        id: item.id,
        displayNumber,
        part: 1,
        promptPreview: item.title || `Mô tả tranh — Câu ${displayNumber}`,
        topicLabel: item.sceneType || 'Mô tả tranh',
        userAnswer: selected,
        correctAnswer: item.correctAnswer,
        status: getStatus(selected, item.correctAnswer),
        explanationTarget: { kind: 'part1', item, displayNumber, selected },
      });
    });

    p2.forEach((item) => {
      const displayNumber = num++;
      const selected = answersMap[item.id] as Part2OptionKey | undefined;
      result.push({
        id: item.id,
        displayNumber,
        part: 2,
        promptPreview: item.questionLine?.en || item.title || `Hỏi – Đáp Câu ${displayNumber}`,
        topicLabel: item.questionType || 'Hỏi – Đáp',
        userAnswer: selected,
        correctAnswer: item.correctAnswer,
        status: getStatus(selected, item.correctAnswer),
        explanationTarget: { kind: 'part2', item, displayNumber, selected },
      });
    });

    p3.forEach((set) => {
      set.questions.forEach((question) => {
        const displayNumber = num++;
        const selected = answersMap[question.id] as OptionKey | undefined;
        result.push({
          id: question.id,
          displayNumber,
          part: 3,
          promptPreview: question.prompt,
          topicLabel: question.questionType || 'Hội thoại ngắn',
          userAnswer: selected,
          correctAnswer: question.correctAnswer,
          status: getStatus(selected, question.correctAnswer),
          explanationTarget: { kind: 'part34', set, question, displayNumber, selected },
        });
      });
    });

    p4.forEach((set) => {
      set.questions.forEach((question) => {
        const displayNumber = num++;
        const selected = answersMap[question.id] as OptionKey | undefined;
        result.push({
          id: question.id,
          displayNumber,
          part: 4,
          promptPreview: question.prompt,
          topicLabel: question.questionType || 'Bài nói ngắn',
          userAnswer: selected,
          correctAnswer: question.correctAnswer,
          status: getStatus(selected, question.correctAnswer),
          explanationTarget: { kind: 'part34', set, question, displayNumber, selected },
        });
      });
    });

    p5.forEach((item) => {
      const displayNumber = num++;
      const selected = answersMap[item.id] as OptionKey | undefined;
      result.push({
        id: item.id,
        displayNumber,
        part: 5,
        promptPreview: item.sentence,
        topicLabel: item.topic || 'Hoàn thành câu',
        userAnswer: selected,
        correctAnswer: item.correctAnswer,
        status: getStatus(selected, item.correctAnswer),
        explanationTarget: { kind: 'part5', item, displayNumber, selected },
      });
    });

    p6.forEach((passage) => {
      passage.questions.forEach((question) => {
        const displayNumber = num++;
        const selected = answersMap[question.id] as OptionKey | undefined;
        result.push({
          id: question.id,
          displayNumber,
          part: 6,
          promptPreview: `${passage.title} · Chỗ trống [${question.blankNumber}]`,
          topicLabel: question.questionType || 'Hoàn thành đoạn văn',
          userAnswer: selected,
          correctAnswer: question.correctAnswer,
          status: getStatus(selected, question.correctAnswer),
          explanationTarget: { kind: 'part6', passage, question, displayNumber, selected },
        });
      });
    });

    p7.forEach((set) => {
      set.questions.forEach((question) => {
        const displayNumber = num++;
        const selected = answersMap[question.id] as OptionKey | undefined;
        result.push({
          id: question.id,
          displayNumber,
          part: 7,
          promptPreview: question.prompt,
          topicLabel: question.questionType || 'Đọc hiểu',
          userAnswer: selected,
          correctAnswer: question.correctAnswer,
          status: getStatus(selected, question.correctAnswer),
          explanationTarget: { kind: 'part7', set, question, displayNumber, selected },
        });
      });
    });

    return result;
  }, [testData, hasSavedAnswers, record.mode, orderedParts, answersMap]);

  const counts = useMemo(() => {
    if (rows.length > 0) {
      const correct = rows.filter((r) => r.status === 'correct').length;
      const wrong = rows.filter((r) => r.status === 'wrong').length;
      const skipped = rows.filter((r) => r.status === 'skipped').length;
      return { total: rows.length, correct, wrong, skipped };
    }
    const total = record.listeningTotal + record.readingTotal;
    const correct = record.listeningCorrect + record.readingCorrect;
    return { total, correct, wrong: Math.max(0, total - correct), skipped: 0 };
  }, [rows, record]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const matchPart = partFilter === 'all' || r.part === partFilter;
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchPart && matchStatus;
    });
  }, [rows, partFilter, statusFilter]);

  const levelBadge = getToeicLevelBadge(record.totalScore);
  const modeLabel =
    record.mode === 'full'
      ? 'Full Test'
      : record.mode === 'mini'
      ? 'Mini Test (50%)'
      : 'Luyện Part lẻ';

  return (
    <div data-exam-history-detail="true" className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại Lịch sử làm đề</span>
        </button>

        {onRetakeTest && (
          <button
            type="button"
            onClick={() => onRetakeTest(record.testId)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white dark:text-white transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Thi lại đề này</span>
          </button>
        )}
      </div>

      {/* Summary Header Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                {modeLabel}
              </span>
              <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${levelBadge.colorClass}`}>
                {levelBadge.cefr} · {levelBadge.label}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {record.testTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {new Date(record.timestamp).toLocaleString('vi-VN')}
              </span>
              <span>Thời gian làm: {formatDuration(record.elapsedSeconds)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1117] px-4 py-3 text-center">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Tổng điểm</p>
              <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                {record.totalScore !== null ? record.totalScore : '—'}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">/ 990</p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1117] px-4 py-3 text-center">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Listening</p>
              <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                {record.listeningScore !== null ? record.listeningScore : '—'}
              </p>
              <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {record.listeningTotal > 0
                  ? `${record.listeningCorrect}/${record.listeningTotal}`
                  : 'Không chọn'}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1117] px-4 py-3 text-center">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Reading</p>
              <p className="mt-0.5 text-2xl sm:text-3xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                {record.readingScore !== null ? record.readingScore : '—'}
              </p>
              <p className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {record.readingTotal > 0
                  ? `${record.readingCorrect}/${record.readingTotal}`
                  : 'Không chọn'}
              </p>
            </div>
          </div>
        </div>

        {/* Correct / Wrong / Skipped Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Đúng
            </span>
            <span className="text-base font-bold tabular-nums text-emerald-800 dark:text-emerald-200">
              {counts.correct}
            </span>
          </div>
          <div className="rounded-xl border border-rose-200/80 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/20 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
              <XCircle className="h-4 w-4 shrink-0" />
              Sai
            </span>
            <span className="text-base font-bold tabular-nums text-rose-800 dark:text-rose-200">
              {counts.wrong}
            </span>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0D1117] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              <MinusCircle className="h-4 w-4 shrink-0" />
              Bỏ trống
            </span>
            <span className="text-base font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
              {counts.skipped}
            </span>
          </div>
        </div>

        {/* Per-Part Accuracy Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          {record.partBreakdown.map((pb) => {
            const pct = Math.round((pb.correct / Math.max(1, pb.total)) * 100);
            const active = partFilter === pb.part;
            return (
              <button
                key={pb.part}
                type="button"
                onClick={() => setPartFilter(active ? 'all' : pb.part)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#0D1117] hover:border-blue-500/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-zinc-900 dark:text-zinc-100">Part {pb.part}</span>
                  <span
                    className={
                      pct >= 80
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : pct >= 50
                        ? 'text-zinc-700 dark:text-zinc-300'
                        : 'text-rose-700 dark:text-rose-400'
                    }
                  >
                    {pb.correct}/{pb.total} ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-blue-600' : 'bg-rose-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Question-by-Question Review Section */}
      {!hasSavedAnswers ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-6 flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Bản ghi cũ chưa lưu chi tiết từng đáp án
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Lần làm bài này được ghi nhận trước khi hệ thống lưu chi tiết từng lựa chọn của bạn. Mọi bài thi nộp mới từ bây giờ đều cho phép xem lại từng câu Đúng/Sai/Bỏ trống và mở giải thích đầy đủ.
            </p>
          </div>
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-10 flex flex-col items-center justify-center gap-3 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-sm font-medium">Đang tải chi tiết bài làm...</p>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/25 p-5 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
              Không thể tải bộ đề gốc
            </p>
            <p className="text-xs text-rose-700 dark:text-rose-300">{loadError}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Filter Controls */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `Tất cả (${counts.total})` },
                    { id: 'correct', label: `Câu đúng (${counts.correct})` },
                    { id: 'wrong', label: `Câu sai (${counts.wrong})` },
                    { id: 'skipped', label: `Bỏ trống (${counts.skipped})` },
                  ] as { id: StatusFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-history-status-filter={f.id}
                    onClick={() => setStatusFilter(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                      statusFilter === f.id
                        ? 'bg-blue-600 text-white dark:text-white'
                        : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPartFilter('all')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    partFilter === 'all'
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                      : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  Tất cả Part
                </button>
                {orderedParts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPartFilter(p)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      partFilter === p
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                        : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    P{p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Question List */}
          {filteredRows.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-10 text-center space-y-1.5">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Không có câu hỏi nào khớp bộ lọc hiện tại
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Thử chọn lại &ldquo;Tất cả&rdquo; hoặc chuyển sang Part khác.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredRows.map((row) => {
                const statusBadge =
                  row.status === 'correct'
                    ? {
                        label: 'Đúng',
                        cls: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300',
                        icon: CheckCircle2,
                      }
                    : row.status === 'wrong'
                    ? {
                        label: 'Sai',
                        cls: 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300',
                        icon: XCircle,
                      }
                    : {
                        label: 'Bỏ trống',
                        cls: 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300',
                        icon: MinusCircle,
                      };
                const StatusIcon = statusBadge.icon;

                return (
                  <div
                    key={row.id}
                    data-history-question-row="true"
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[var(--g-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 text-xs font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                          Câu {row.displayNumber}
                        </span>
                        <span className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                          Part {row.part} · {TOEIC_PART_LABELS[row.part].shortDesc || row.topicLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {statusBadge.label}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-relaxed">
                        {row.promptPreview}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="text-zinc-500 dark:text-zinc-400">
                          Bạn chọn:{' '}
                          <b
                            className={
                              row.status === 'correct'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : row.status === 'wrong'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-zinc-600 dark:text-zinc-300'
                            }
                          >
                            {row.userAnswer || 'Chưa chọn'}
                          </b>
                        </span>
                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                        <span className="text-zinc-500 dark:text-zinc-400">
                          Đáp án đúng:{' '}
                          <b className="text-emerald-700 dark:text-emerald-400">
                            {row.correctAnswer}
                          </b>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-open-explanation-btn="true"
                      onClick={() => setExplanationTarget(row.explanationTarget)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Xem giải thích chi tiết</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Full TOEIC Explanation Modal with Audio Segment, Transcript & Bilingual Controls */}
      <ToeicExplanationModal
        target={explanationTarget}
        testId={record.testId}
        fullAudioUrl={testData?.fullAudioUrl}
        onClose={() => setExplanationTarget(null)}
      />
    </div>
  );
};
