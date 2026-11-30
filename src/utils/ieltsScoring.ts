import { IeltsQuestion, IeltsQuestionType } from '../types';

export interface BandConversionRow {
  band: number;
  listeningRange: string;
  academicReadingRange: string;
  generalReadingRange: string;
  cefr: string;
  descriptorVi: string;
}

/**
 * Official IELTS Band Score conversion reference table (raw score 0–40 → Band 1.0–9.0).
 */
export const IELTS_BAND_TABLE: BandConversionRow[] = [
  { band: 9.0, listeningRange: '39–40', academicReadingRange: '39–40', generalReadingRange: '40', cefr: 'C2', descriptorVi: 'Chuyên gia (Expert User)' },
  { band: 8.5, listeningRange: '37–38', academicReadingRange: '37–38', generalReadingRange: '39', cefr: 'C2', descriptorVi: 'Rất xuất sắc' },
  { band: 8.0, listeningRange: '35–36', academicReadingRange: '35–36', generalReadingRange: '37–38', cefr: 'C1+', descriptorVi: 'Rất giỏi (Very Good User)' },
  { band: 7.5, listeningRange: '32–34', academicReadingRange: '33–34', generalReadingRange: '36', cefr: 'C1', descriptorVi: 'Giỏi vững vàng' },
  { band: 7.0, listeningRange: '30–31', academicReadingRange: '30–32', generalReadingRange: '34–35', cefr: 'C1', descriptorVi: 'Giỏi (Good User)' },
  { band: 6.5, listeningRange: '26–29', academicReadingRange: '27–29', generalReadingRange: '32–33', cefr: 'B2+', descriptorVi: 'Khá tốt' },
  { band: 6.0, listeningRange: '23–25', academicReadingRange: '23–26', generalReadingRange: '30–31', cefr: 'B2', descriptorVi: 'Thành thạo (Competent User)' },
  { band: 5.5, listeningRange: '18–22', academicReadingRange: '19–22', generalReadingRange: '27–29', cefr: 'B2-', descriptorVi: 'Trung bình khá' },
  { band: 5.0, listeningRange: '16–17', academicReadingRange: '15–18', generalReadingRange: '23–26', cefr: 'B1', descriptorVi: 'Khá cơ bản (Modest User)' },
  { band: 4.5, listeningRange: '13–15', academicReadingRange: '13–14', generalReadingRange: '19–22', cefr: 'B1-', descriptorVi: 'Hạn chế khá' },
  { band: 4.0, listeningRange: '10–12', academicReadingRange: '10–12', generalReadingRange: '15–18', cefr: 'B1-', descriptorVi: 'Hạn chế (Limited User)' },
  { band: 3.5, listeningRange: '8–9', academicReadingRange: '8–9', generalReadingRange: '12–14', cefr: 'A2', descriptorVi: 'Rất hạn chế' },
  { band: 3.0, listeningRange: '6–7', academicReadingRange: '6–7', generalReadingRange: '9–11', cefr: 'A2', descriptorVi: 'Cực kỳ hạn chế' },
  { band: 2.5, listeningRange: '4–5', academicReadingRange: '4–5', generalReadingRange: '6–8', cefr: 'A1', descriptorVi: 'Ngắt quãng' },
  { band: 2.0, listeningRange: '2–3', academicReadingRange: '2–3', generalReadingRange: '4–5', cefr: 'A1', descriptorVi: 'Rất cơ bản' },
  { band: 1.0, listeningRange: '0–1', academicReadingRange: '0–1', generalReadingRange: '0–3', cefr: 'A1', descriptorVi: 'Chưa sử dụng được' },
];

export function raw40ToBand(rawScore: number, skill: 'listening' | 'reading'): number {
  const s = Math.max(0, Math.min(40, Math.round(rawScore)));
  if (skill === 'listening') {
    if (s >= 39) return 9.0;
    if (s >= 37) return 8.5;
    if (s >= 35) return 8.0;
    if (s >= 32) return 7.5;
    if (s >= 30) return 7.0;
    if (s >= 26) return 6.5;
    if (s >= 23) return 6.0;
    if (s >= 18) return 5.5;
    if (s >= 16) return 5.0;
    if (s >= 13) return 4.5;
    if (s >= 10) return 4.0;
    if (s >= 8) return 3.5;
    if (s >= 6) return 3.0;
    if (s >= 4) return 2.5;
    if (s >= 2) return 2.0;
    return 1.0;
  }
  // Academic Reading
  if (s >= 39) return 9.0;
  if (s >= 37) return 8.5;
  if (s >= 35) return 8.0;
  if (s >= 33) return 7.5;
  if (s >= 30) return 7.0;
  if (s >= 27) return 6.5;
  if (s >= 23) return 6.0;
  if (s >= 19) return 5.5;
  if (s >= 15) return 5.0;
  if (s >= 13) return 4.5;
  if (s >= 10) return 4.0;
  if (s >= 8) return 3.5;
  if (s >= 6) return 3.0;
  if (s >= 4) return 2.5;
  if (s >= 2) return 2.0;
  return 1.0;
}

/**
 * Scales a test's raw correct count onto the standard 40-question IELTS scale
 * and returns both the scaled score (0–40) and official Band Score (1.0–9.0).
 */
export function calculateIeltsBand(
  correctCount: number,
  totalQuestions: number,
  skill: 'reading' | 'listening'
): { scaledOutOf40: number; bandScore: number; clampedPracticeBand: number } {
  if (totalQuestions <= 0) {
    return { scaledOutOf40: 0, bandScore: 1.0, clampedPracticeBand: 4.0 };
  }
  const scaledOutOf40 =
    totalQuestions === 40
      ? Math.max(0, Math.min(40, correctCount))
      : Math.round((correctCount / totalQuestions) * 40);
  const bandScore = raw40ToBand(scaledOutOf40, skill);
  return {
    scaledOutOf40,
    bandScore,
    clampedPracticeBand: Math.max(4.0, bandScore),
  };
}

export function normalizeIeltsText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/[.,!?;:"()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export type IeltsUserAnswer = string | string[] | undefined;

export function isIeltsAnswerCorrect(
  question: IeltsQuestion,
  groupType: IeltsQuestionType,
  userAnswer: IeltsUserAnswer
): boolean {
  if (userAnswer === undefined) return false;

  if (groupType === 'mcq-multi' || Array.isArray(question.correctAnswer)) {
    const expected = (
      Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer]
    )
      .map((s) => normalizeIeltsText(s))
      .sort();

    const actual = (Array.isArray(userAnswer) ? userAnswer : [userAnswer])
      .map((s) => normalizeIeltsText(s))
      .filter(Boolean)
      .sort();

    if (expected.length !== actual.length) return false;
    return expected.every((val, i) => val === actual[i]);
  }

  const actualStr = Array.isArray(userAnswer) ? userAnswer.join(' ') : userAnswer;
  const normActual = normalizeIeltsText(actualStr);
  if (!normActual) return false;

  if (groupType === 'fill-blank') {
    const accepted = [
      ...(Array.isArray(question.acceptedAnswers) ? question.acceptedAnswers : []),
      ...(typeof question.correctAnswer === 'string' ? [question.correctAnswer] : []),
    ]
      .map(normalizeIeltsText)
      .filter(Boolean);
    return accepted.includes(normActual);
  }

  const normExpected = normalizeIeltsText(String(question.correctAnswer));
  return normActual === normExpected;
}

export function formatIeltsCorrectAnswer(question: IeltsQuestion): string {
  if (Array.isArray(question.correctAnswer)) {
    return question.correctAnswer.join(' & ');
  }
  if (question.acceptedAnswers && question.acceptedAnswers.length > 1) {
    return question.acceptedAnswers.slice(0, 3).join(' / ');
  }
  return String(question.correctAnswer);
}

export function getBandBadgeStyle(band: number): string {
  if (band >= 7.5)
    return 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200';
  if (band >= 6.5)
    return 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-500/20 dark:text-cyan-200';
  if (band >= 5.5)
    return 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200';
  return 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200';
}
