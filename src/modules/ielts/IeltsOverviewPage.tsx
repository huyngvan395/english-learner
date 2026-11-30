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
  GraduationCap,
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
      time: '30 phút (+2 phút rà soát trên máy)',
      detail: '4 Parts • 40 câu hỏi • Nghe duy nhất 1 lần (Anh–Anh, Anh–Úc, Anh–Mỹ)',
      icon: Headphones,
      color: 'from-cyan-50 via-white to-blue-50/70 border-cyan-200 text-cyan-700 dark:from-cyan-500/20 dark:via-slate-900/80 dark:to-blue-500/15 dark:border-cyan-500/35 dark:text-cyan-300',
      to: '/ielts/listening',
      cta: 'Vào luyện Listening',
    },
    {
      title: 'Reading (Đọc hiểu)',
      time: '60 phút',
      detail: '3 Passages học thuật dài • 40 câu hỏi (TFNG, Matching, Fill-in, MCQ)',
      icon: FileText,
      color: 'from-indigo-50 via-white to-violet-50/70 border-indigo-200 text-indigo-700 dark:from-indigo-500/20 dark:via-slate-900/80 dark:to-violet-500/15 dark:border-indigo-500/35 dark:text-indigo-300',
      to: '/ielts/reading',
      cta: 'Vào luyện Reading',
    },
    {
      title: 'Writing (Viết học thuật)',
      time: '60 phút',
      detail: 'Task 1 (150+ từ • 20p) & Task 2 Essay (250+ từ • 40p) • AI Chấm Band 9.0',
      icon: PenTool,
      color: 'from-violet-50 via-white to-fuchsia-50/70 border-violet-200 text-violet-700 dark:from-violet-500/20 dark:via-slate-900/80 dark:to-fuchsia-500/15 dark:border-violet-500/35 dark:text-violet-300',
      to: '/writing/ielts',
      cta: 'Mở IELTS Writing AI',
    },
    {
      title: 'Speaking (Nói trực tiếp)',
      time: '11–14 phút',
      detail: 'Part 1 (Giới thiệu) • Part 2 (Cue Card 2p) • Part 3 (Thảo luận sâu)',
      icon: Mic,
      color: 'from-emerald-50 via-white to-teal-50/70 border-emerald-200 text-emerald-700 dark:from-emerald-500/20 dark:via-slate-900/80 dark:to-teal-500/15 dark:border-emerald-500/35 dark:text-emerald-300',
      to: '/ielts/speaking',
      cta: 'Mở phòng thi Speaking AI',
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
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl border border-violet-200 dark:border-violet-500/35 bg-gradient-to-br from-violet-50 via-white to-indigo-50/70 dark:from-[#1C163A] dark:via-[#111827] dark:to-[#0F172A] p-5 sm:p-7 shadow-sm dark:shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 border border-violet-300 px-3 py-1 text-xs font-extrabold text-violet-800 dark:bg-violet-500/20 dark:border-violet-400/35 dark:text-violet-200">
              <GraduationCap className="h-3.5 w-3.5" />
              IELTS Academic &amp; Computer-Delivered Hub
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Tổng quan &amp; Cấu trúc Kỳ thi IELTS (Band 1.0 – 9.0)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Luyện thi IELTS chuẩn giao diện máy tính (Computer-Delivered IELTS): chia đôi màn hình Reading, highlight vàng &amp; tra từ trực tiếp, trình phát Listening kèm Audio Script bôi sáng bẫy Distractor và chấm Writing 4 tiêu chí Band 9.0 bằng Gemini AI.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/ielts/tests"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition"
            >
              <Library className="h-4 w-4" />
              Mở kho đề Cambridge &amp; Actual
            </Link>
            <Link
              to="/ielts/practice"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:text-slate-100 transition"
            >
              <Layers className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              Học dạng bài nền tảng
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Skills Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {skillCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`rounded-2xl border bg-gradient-to-br p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-sm dark:shadow-none ${card.color}`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:border-transparent dark:bg-slate-950/60 dark:text-slate-200">
                    <Clock className="h-3 w-3" />
                    {card.time}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{card.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-200/90 leading-relaxed">{card.detail}</p>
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
            <Calculator className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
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
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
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
              <span className="text-lg font-black text-cyan-700 dark:text-cyan-300">{simScore} / 40</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={simScore}
              onChange={(e) => setSimScore(Number(e.target.value))}
              className="w-full accent-indigo-600 dark:accent-indigo-500 cursor-pointer"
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
