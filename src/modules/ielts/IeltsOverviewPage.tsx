import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  FileText,
  Headphones,
  Layers,
  Library,
  Mic,
  PenTool,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getBandBadgeStyle,
  IELTS_BAND_TABLE,
  raw40ToBand,
} from '../../utils/ieltsScoring';

export const IeltsOverviewPage: React.FC = () => {
  const { ieltsHistory } = useApp();
  const [simScore, setSimScore] = useState<number>(30);
  const [simSkill, setSimSkill] = useState<'reading' | 'listening'>('reading');

  const computedBand = raw40ToBand(simScore, simSkill);

  const skillCards = [
    {
      title: 'Listening (Nghe)',
      time: '30 phút',
      detail: '4 Parts · 40 câu hỏi · Nghe 1 lần với giọng Anh, Úc, Mỹ.',
      icon: Headphones,
      to: '/ielts/listening',
      cta: 'Luyện Listening',
    },
    {
      title: 'Reading (Đọc hiểu)',
      time: '60 phút',
      detail: '3 bài đọc học thuật · 40 câu (TFNG, Matching, Fill-in, MCQ).',
      icon: FileText,
      to: '/ielts/reading',
      cta: 'Luyện Reading',
    },
    {
      title: 'Writing (Viết học thuật)',
      time: '60 phút',
      detail: 'Task 1 (150+ từ) & Task 2 Essay (250+ từ) · Chấm Band 9.0.',
      icon: PenTool,
      to: '/writing/ielts',
      cta: 'Luyện Writing',
    },
    {
      title: 'Speaking (Nói trực tiếp)',
      time: '11–14 phút',
      detail: 'Part 1 (Giới thiệu) · Part 2 (Cue Card) · Part 3 (Thảo luận).',
      icon: Mic,
      to: '/ielts/speaking',
      cta: 'Luyện Speaking',
    },
  ];

  const roadmapStages = [
    {
      stage: 'Giai đoạn 1 • Band 5.0 → 6.0',
      focus: 'Nền tảng từ vựng học thuật & làm chủ Part 1–2',
      bullets: [
        'Nắm chắc ngữ pháp câu phức, mệnh đề quan hệ và từ loại chuẩn xác.',
        'Luyện kỹ dạng Fill-in-the-blank (Form/Note Completion) & TFNG ở Passage 1.',
        'Xây thói quen nghe bắt bẫy tự sửa lời (Self-Correction Distractors) ở Listening Part 1–2.',
      ],
    },
    {
      stage: 'Giai đoạn 2 • Band 6.0 → 7.0',
      focus: 'Tăng tốc Paraphrase & Chiến thuật 60 phút',
      bullets: [
        'Thành thạo Matching Headings, Matching Features & Summary Completion ở Passage 2.',
        'Luyện IELTS Writing Task 1 (Overview + so sánh số liệu) & 5 dạng Essay Task 2.',
        'Áp dụng chế độ Thi thử bấm giờ 60p/30p đạt ổn định 30–32/40 câu đúng.',
      ],
    },
    {
      stage: 'Giai đoạn 3 • Band 7.0 → 8.0+',
      focus: 'Xử lý Passage 3 & Lecture Part 4 tốc độ cao',
      bullets: [
        'Giải quyết triệt để dạng Yes/No/Not Given (quan điểm tác giả) và MCQ Choose TWO.',
        'Nghe hiểu lập luận học thuật nhanh ở Listening Part 3–4 không bị lệch nhịp.',
        'Nâng cấp bài Writing lên Band 7.5–8.0 qua phản hồi 4 tiêu chí từ Gemini AI.',
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Tổng quan IELTS (Band 1.0 – 9.0)
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Luyện thi IELTS Academic 4 kỹ năng trên giao diện máy tính kèm lời thoại, highlight dẫn chứng và chấm Band 9.0.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/ielts/tests"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-white transition-colors"
          >
            <Library className="h-4 w-4" />
            Mở kho đề IELTS
          </Link>
          <Link
            to="/ielts/practice"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--g-surface)] hover:border-[var(--border-strong)] px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
          >
            <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Luyện dạng bài
          </Link>
        </div>
      </header>

      {/* 4 Skills Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {skillCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-xl border border-[var(--border)] bg-[var(--g-surface)] hover:border-blue-500/60 p-4 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="inline-flex items-center gap-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    <Clock className="h-3 w-3" />
                    {card.time}
                  </span>
                </div>
                <h2 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50">{card.title}</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{card.detail}</p>
              </div>
              <Link
                to={card.to}
                className="inline-flex items-center justify-between rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-sm dark:border-white/15 dark:bg-slate-950/60 dark:hover:bg-slate-900 dark:text-white transition"
              >
                <span>{card.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* Interactive Band Score Calculator + Official 0-40 Conversion Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Calculator */}
        <div className="xl:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <Calculator className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Máy tính quy đổi Band Score (0–40 câu đúng)
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'reading', label: 'Academic Reading' },
                { id: 'listening', label: 'IELTS Listening' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSimSkill(opt.id)}
                className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                  simSkill === opt.id
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/75 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Số câu đúng (0 – 40):</span>
              <span className="text-lg font-black text-blue-700 dark:text-blue-400 tabular-nums">{simScore} / 40</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={simScore}
              onChange={(e) => setSimScore(Number(e.target.value))}
              className="w-full accent-blue-600 dark:accent-blue-500 cursor-pointer"
            />
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Band Score quy đổi
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {simScore >= 30
                    ? 'Đủ chuẩn Band 7.0+ học bổng & du học'
                    : simScore >= 23
                    ? 'Đạt ngưỡng Band 6.0–6.5 đại học quốc tế'
                    : 'Cần củng cố nền tảng để vượt mốc 23/40 (Band 6.0)'}
                </p>
              </div>
              <div
                className={`flex h-16 w-20 flex-col items-center justify-center rounded-2xl border-2 font-black ${getBandBadgeStyle(
                  computedBand
                )}`}
              >
                <span className="text-[10px] uppercase">Band</span>
                <span className="text-2xl leading-none">{computedBand.toFixed(1)}</span>
              </div>
            </div>
          </div>

          {/* Recent IELTS Attempts */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                <Award className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                Lịch sử làm đề IELTS gần đây ({ieltsHistory.length})
              </span>
            </div>
            {ieltsHistory.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Bạn chưa hoàn thành bài thi IELTS Reading/Listening nào. Hãy thử làm đề đầu tiên để theo dõi Band Score tự động!
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {ieltsHistory.slice(0, 6).map((h) => (
                  <Link
                    key={h.id}
                    to={`/ielts/${h.skill}/${h.testId}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950/75 dark:hover:border-indigo-500/40 px-3 py-2 text-xs transition"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{h.testTitle}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {h.correctCount}/{h.totalQuestions} câu (quy đổi {h.scaledOutOf40}/40) •{' '}
                        {new Date(h.timestamp).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg border px-2 py-0.5 text-xs font-extrabold ${getBandBadgeStyle(
                        h.bandScore
                      )}`}
                    >
                      Band {h.bandScore.toFixed(1)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Full Official Band Conversion Table */}
        <div className="xl:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-3 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Bảng quy đổi điểm IELTS chuẩn (Band 1.0 – 9.0 từ 0 – 40 câu đúng)
            </h2>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Chuẩn Cambridge / British Council / IDP</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2.5 font-extrabold">Band</th>
                  <th className="px-3 py-2.5 font-extrabold">Listening</th>
                  <th className="px-3 py-2.5 font-extrabold">Academic Reading</th>
                  <th className="px-3 py-2.5 font-extrabold">General Reading</th>
                  <th className="px-3 py-2.5 font-extrabold">CEFR</th>
                  <th className="px-3 py-2.5 font-extrabold">Mức năng lực</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 bg-white dark:bg-slate-950/50">
                {IELTS_BAND_TABLE.map((row) => {
                  const isActive = row.band === computedBand;
                  return (
                    <tr
                      key={row.band}
                      className={
                        isActive
                          ? 'bg-indigo-50 text-indigo-950 font-semibold dark:bg-indigo-500/20 dark:text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }
                    >
                      <td className="px-3 py-2 font-black text-indigo-700 dark:text-indigo-300">
                        {row.band.toFixed(1)}
                      </td>
                      <td className="px-3 py-2 font-mono">{row.listeningRange}</td>
                      <td className="px-3 py-2 font-mono">{row.academicReadingRange}</td>
                      <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">{row.generalReadingRange}</td>
                      <td className="px-3 py-2 font-bold text-cyan-700 dark:text-cyan-300">{row.cefr}</td>
                      <td className="px-3 py-2">{row.descriptorVi}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 3-Stage Study Roadmap */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4 shadow-sm dark:shadow-none">
        <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400" />
          Lộ trình chinh phục IELTS 3 giai đoạn (từ 5.0 lên 8.0+)
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {roadmapStages.map((s) => (
            <div
              key={s.stage}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/75 p-4 space-y-2.5"
            >
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-100 border border-indigo-200 px-2.5 py-1 text-xs font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:border-indigo-400/30 dark:text-indigo-200">
                <BookOpen className="h-3.5 w-3.5" />
                {s.stage}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{s.focus}</h3>
              <ul className="space-y-1.5">
                {s.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
