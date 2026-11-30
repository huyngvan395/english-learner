import {
  GeminiModelId,
  WordPOS,
  WritingChecklistEvaluation,
  WritingEvaluationResult,
  WritingInlineCorrection,
  WritingMode,
  WritingVocabTakeaway,
} from '../types';

const GEMINI_KEY_STORAGE = 'tmh_gemini_api_key_v1';
const GEMINI_MODEL_STORAGE = 'tmh_gemini_model_v1';

export const GEMINI_MODELS: { id: GeminiModelId; label: string; note: string }[] = [
  {
    id: 'gemini-2.5-flash',
    label: 'gemini-2.5-flash (Mặc định)',
    note: 'Chấm điểm sâu sắc, sửa lỗi tự nhiên & ổn định nhất',
  },
  {
    id: 'gemini-2.0-flash',
    label: 'gemini-2.0-flash (Dự phòng quota)',
    note: 'Tốc độ cực nhanh, dùng thay thế khi model chính chạm giới hạn 429',
  },
];

export function getSavedLocalGeminiKey(): string {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveLocalGeminiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getEnvGeminiKey(): string {
  const envVal = (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined) || '';
  return envVal.trim();
}

export function getEffectiveGeminiKey(): {
  key: string;
  source: 'local' | 'env' | 'none';
} {
  const localKey = getSavedLocalGeminiKey();
  if (localKey) return { key: localKey, source: 'local' };
  const envKey = getEnvGeminiKey();
  if (envKey) return { key: envKey, source: 'env' };
  return { key: '', source: 'none' };
}

export function getSavedGeminiModel(): GeminiModelId {
  try {
    const val = localStorage.getItem(GEMINI_MODEL_STORAGE);
    if (val === 'gemini-2.0-flash' || val === 'gemini-2.5-flash') {
      return val;
    }
  } catch {
    // Ignore
  }
  return 'gemini-2.5-flash';
}

export function saveGeminiModel(model: GeminiModelId): void {
  try {
    localStorage.setItem(GEMINI_MODEL_STORAGE, model);
  } catch {
    // Ignore
  }
}

export class GeminiJsonParseError extends Error {
  constructor(message = 'Phản hồi từ Gemini AI chưa đúng định dạng dữ liệu chấm bài. Vui lòng bấm "Thử chấm lại".') {
    super(message);
    this.name = 'GeminiJsonParseError';
  }
}

/**
 * Strict Gemini responseSchema matching WritingEvaluationResult so Gemini
 * is constrained at decode time to emit valid, schema-compliant JSON.
 */
const WRITING_EVALUATION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overallScore: { type: 'NUMBER' },
    cefrLevel: { type: 'STRING', enum: ['A2', 'B1', 'B2', 'C1', 'C2'] },
    toeicWritingEstimate: { type: 'INTEGER' },
    verdictLabel: { type: 'STRING', enum: ['Chưa đạt', 'Khá ổn', 'Tốt', 'Xuất sắc'] },
    summaryFeedbackVi: { type: 'STRING' },
    criteriaScores: {
      type: 'OBJECT',
      properties: {
        grammar: { type: 'NUMBER' },
        vocabulary: { type: 'NUMBER' },
        coherenceNaturalness: { type: 'NUMBER' },
        taskAccuracy: { type: 'NUMBER' },
      },
      required: ['grammar', 'vocabulary', 'coherenceNaturalness', 'taskAccuracy'],
    },
    inlineCorrections: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          original: { type: 'STRING' },
          corrected: { type: 'STRING' },
          errorType: { type: 'STRING' },
          explanationVi: { type: 'STRING' },
        },
        required: ['original', 'corrected', 'errorType', 'explanationVi'],
      },
    },
    checklistEvaluation: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          requirement: { type: 'STRING' },
          status: { type: 'STRING', enum: ['met', 'partial', 'missed'] },
          noteVi: { type: 'STRING' },
        },
        required: ['requirement', 'status', 'noteVi'],
      },
    },
    faithfulnessSummaryVi: { type: 'STRING' },
    smoothRevision: { type: 'STRING' },
    upgradedVersion: { type: 'STRING' },
    vocabTakeaways: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          pos: { type: 'STRING', enum: ['n', 'v', 'adj', 'adv', 'phrase'] },
          ipa: { type: 'STRING' },
          meaningVi: { type: 'STRING' },
          exampleEn: { type: 'STRING' },
          exampleVi: { type: 'STRING' },
        },
        required: ['word', 'pos', 'ipa', 'meaningVi', 'exampleEn', 'exampleVi'],
      },
    },
  },
  required: [
    'overallScore',
    'cefrLevel',
    'toeicWritingEstimate',
    'verdictLabel',
    'summaryFeedbackVi',
    'criteriaScores',
    'inlineCorrections',
    'checklistEvaluation',
    'faithfulnessSummaryVi',
    'smoothRevision',
    'upgradedVersion',
    'vocabTakeaways',
  ],
} as const;

/**
 * Walk JSON text char-by-char so we safely:
 *  - escape raw newlines / carriage returns / tabs / control chars INSIDE string literals
 *  - strip JS-style comments (`// ...`, `/* ... *\/`) OUTSIDE string literals
 */
function escapeStringsAndStripComments(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  const len = input.length;

  for (let i = 0; i < len; i += 1) {
    const ch = input[i];

    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      if (ch.charCodeAt(0) < 0x20) {
        continue;
      }
      out += ch;
      continue;
    }

    // Outside string literals
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === '/' && i + 1 < len && input[i + 1] === '/') {
      // Skip single-line comment until newline
      i += 2;
      while (i < len && input[i] !== '\n') i += 1;
      out += '\n';
      continue;
    }
    if (ch === '/' && i + 1 < len && input[i + 1] === '*') {
      // Skip block comment
      i += 2;
      while (i + 1 < len && !(input[i] === '*' && input[i + 1] === '/')) i += 1;
      i += 1;
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Safely parse JSON returned by Gemini / LLMs:
 *  1. Strip BOM & markdown fences (```json ... ```)
 *  2. Slice strictly from first '{' to last '}'
 *  3. Clean common LLM JSON issues: unescaped newlines/tabs in strings, comments,
 *     trailing commas (`,}` / `,]`), and unquoted/single-quoted property keys.
 * Throws GeminiJsonParseError (never raw JSON.parse SyntaxError) if unrecoverable.
 */
export function safeParseGeminiJson<T = Record<string, unknown>>(rawText: string): T {
  let cleaned = (rawText || '')
    .replace(/^\uFEFF/, '')
    .trim();

  // Strip fenced markdown code blocks anywhere wrapping the payload
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1] && fenceMatch[1].includes('{')) {
    cleaned = fenceMatch[1].trim();
  } else {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  // Extract strictly from first '{' to last '}'
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    throw new GeminiJsonParseError();
  }
  const sliced = cleaned.slice(firstBrace, lastBrace + 1);

  // Fast path: already valid JSON
  try {
    return JSON.parse(sliced) as T;
  } catch {
    // Proceed to progressive sanitization
  }

  // Pass 1: escape raw newlines/tabs inside string literals + strip comments + remove trailing commas
  let sanitized = escapeStringsAndStripComments(sliced);
  let prev = '';
  while (sanitized !== prev) {
    prev = sanitized;
    sanitized = sanitized.replace(/,\s*([}\]])/g, '$1');
  }

  try {
    return JSON.parse(sanitized) as T;
  } catch {
    // Proceed to Pass 2
  }

  // Pass 2: fix unquoted or single-quoted object keys (e.g. { grammar: 7.5 } or { 'grammar': 7.5 })
  const quotedKeys = sanitized
    .replace(/([{,]\s*)'([A-Za-z_][A-Za-z0-9_]*)'\s*:/g, '$1"$2":')
    .replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":');

  try {
    return JSON.parse(quotedKeys) as T;
  } catch {
    throw new GeminiJsonParseError();
  }
}

function parseFriendlyHttpError(status: number, bodyText: string, model: GeminiModelId): string {
  const lower = bodyText.toLowerCase();
  if (status === 400 && (lower.includes('api key') || lower.includes('api_key_invalid'))) {
    return 'Gemini API Key không hợp lệ. Vui lòng mở "⚙ Cài đặt Gemini API" để kiểm tra lại khóa.';
  }
  if (status === 401 || status === 403) {
    return 'API Key bị từ chối quyền truy cập (401/403). Hãy kiểm tra lại khóa hoặc tạo khóa mới tại Google AI Studio.';
  }
  if (status === 429) {
    const altModel = model === 'gemini-2.5-flash' ? 'gemini-2.0-flash' : 'gemini-2.5-flash';
    return `Đã chạm giới hạn tốc độ/quota miễn phí của ${model} (Lỗi 429). Bạn có thể đợi 30–60 giây hoặc mở Cài đặt chuyển sang model dự phòng "${altModel}".`;
  }
  if (status === 404) {
    return `Model "${model}" hiện không khả dụng trên tài khoản này (404). Hãy chuyển sang model dự phòng trong Cài đặt Gemini API.`;
  }
  if (status >= 500) {
    return `Máy chủ Google Gemini đang quá tải tạm thời (HTTP ${status}). Vui lòng thử lại sau vài giây.`;
  }
  return `Lỗi gọi Gemini API (HTTP ${status}): ${bodyText.slice(0, 180)}`;
}

function clampScore(val: unknown, max: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(max, Math.round(num * 10) / 10));
}

function roundToHalfBand(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(0, Math.min(9, num));
  return Math.round(clamped * 2) / 2;
}

function normalizePos(val: unknown): WordPOS {
  const s = String(val || '').toLowerCase().trim();
  if (s === 'n' || s === 'noun') return 'n';
  if (s === 'v' || s === 'verb') return 'v';
  if (s === 'adj' || s === 'adjective') return 'adj';
  if (s === 'adv' || s === 'adverb') return 'adv';
  return 'phrase';
}

function normalizeEvaluation(
  raw: Record<string, unknown>,
  fallbackChecklist: string[],
  mode: WritingMode = 'translation',
  ieltsTaskType?: 'task1' | 'task2'
): WritingEvaluationResult {
  const isIelts = mode === 'ielts';

  const cs = (raw.criteriaScores && typeof raw.criteriaScores === 'object'
    ? (raw.criteriaScores as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const rawOverall = isIelts ? roundToHalfBand(raw.overallScore) : clampScore(raw.overallScore, 10);

  const criteriaScores = isIelts
    ? {
        grammar: roundToHalfBand(cs.grammar ?? rawOverall),
        vocabulary: roundToHalfBand(cs.vocabulary ?? rawOverall),
        coherenceNaturalness: roundToHalfBand(cs.coherenceNaturalness ?? rawOverall),
        taskAccuracy: roundToHalfBand(cs.taskAccuracy ?? rawOverall),
      }
    : {
        grammar: clampScore(cs.grammar ?? rawOverall, 10),
        vocabulary: clampScore(cs.vocabulary ?? rawOverall, 10),
        coherenceNaturalness: clampScore(cs.coherenceNaturalness ?? rawOverall, 10),
        taskAccuracy: clampScore(cs.taskAccuracy ?? rawOverall, 10),
      };

  // Official IELTS rounding: average of 4 criteria rounded to nearest 0.5 when overall is absent/0
  const overallScore = isIelts
    ? rawOverall > 0
      ? rawOverall
      : roundToHalfBand(
          (criteriaScores.grammar +
            criteriaScores.vocabulary +
            criteriaScores.coherenceNaturalness +
            criteriaScores.taskAccuracy) /
            4
        )
    : rawOverall;

  const rawCefr = String(raw.cefrLevel || '').toUpperCase();
  const cefrLevel: WritingEvaluationResult['cefrLevel'] =
    rawCefr === 'A2' || rawCefr === 'B1' || rawCefr === 'B2' || rawCefr === 'C1' || rawCefr === 'C2'
      ? rawCefr
      : isIelts
      ? overallScore >= 8.5
        ? 'C2'
        : overallScore >= 7.0
        ? 'C1'
        : overallScore >= 5.5
        ? 'B2'
        : overallScore >= 4.5
        ? 'B1'
        : 'A2'
      : overallScore >= 8.5
      ? 'C1'
      : overallScore >= 7
      ? 'B2'
      : overallScore >= 5
      ? 'B1'
      : 'A2';

  const toeicWritingEstimate = isIelts
    ? Math.round(Math.max(0, Math.min(200, (overallScore / 9) * 200)))
    : Math.round(Math.max(0, Math.min(200, Number(raw.toeicWritingEstimate) || overallScore * 20)));

  const rawVerdict = String(raw.verdictLabel || '').trim();
  const verdictLabel: WritingEvaluationResult['verdictLabel'] =
    rawVerdict === 'Chưa đạt' || rawVerdict === 'Khá ổn' || rawVerdict === 'Tốt' || rawVerdict === 'Xuất sắc'
      ? rawVerdict
      : isIelts
      ? overallScore >= 7.5
        ? 'Xuất sắc'
        : overallScore >= 6.5
        ? 'Tốt'
        : overallScore >= 5.0
        ? 'Khá ổn'
        : 'Chưa đạt'
      : overallScore >= 8.5
      ? 'Xuất sắc'
      : overallScore >= 7
      ? 'Tốt'
      : overallScore >= 5
      ? 'Khá ổn'
      : 'Chưa đạt';

  const inlineCorrections: WritingInlineCorrection[] = Array.isArray(raw.inlineCorrections)
    ? raw.inlineCorrections
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((c) => ({
          original: String(c.original || '').trim(),
          corrected: String(c.corrected || '').trim(),
          errorType: String(c.errorType || 'Ngữ pháp').trim(),
          explanationVi: String(c.explanationVi || '').trim(),
        }))
        .filter((c) => c.original && c.corrected)
    : [];

  const checklistEvaluation: WritingChecklistEvaluation[] = Array.isArray(raw.checklistEvaluation)
    ? raw.checklistEvaluation
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((item) => {
          const st = String(item.status || 'partial').toLowerCase();
          return {
            requirement: String(item.requirement || '').trim(),
            status: (st === 'met' || st === 'missed' ? st : 'partial') as 'met' | 'partial' | 'missed',
            noteVi: String(item.noteVi || '').trim(),
          };
        })
        .filter((item) => item.requirement)
    : fallbackChecklist.map((req) => ({
        requirement: req,
        status: 'partial' as const,
        noteVi: 'Đã xem xét trong đánh giá tổng quan.',
      }));

  const vocabTakeaways: WritingVocabTakeaway[] = Array.isArray(raw.vocabTakeaways)
    ? raw.vocabTakeaways
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((v) => ({
          word: String(v.word || '').trim(),
          pos: normalizePos(v.pos),
          ipa: String(v.ipa || '').trim() || '/.../',
          meaningVi: String(v.meaningVi || '').trim(),
          exampleEn: String(v.exampleEn || '').trim(),
          exampleVi: String(v.exampleVi || '').trim(),
        }))
        .filter((v) => v.word && v.meaningVi)
        .slice(0, 6)
    : [];

  return {
    overallScore,
    scoringScale: isIelts ? 'ielts-9' : 'toeic-10',
    ...(isIelts && ieltsTaskType ? { ieltsTaskType } : {}),
    cefrLevel,
    toeicWritingEstimate,
    verdictLabel,
    summaryFeedbackVi:
      String(raw.summaryFeedbackVi || '').trim() ||
      'Bài viết đã thể hiện được ý chính. Hãy xem chi tiết sửa lỗi từng câu và bản nâng cấp bên dưới để cải thiện điểm số.',
    criteriaScores,
    inlineCorrections,
    checklistEvaluation,
    faithfulnessSummaryVi:
      String(raw.faithfulnessSummaryVi || '').trim() ||
      'Mức độ bám sát yêu cầu đề bài đã được phân tích theo từng hạng mục checklist.',
    smoothRevision: String(raw.smoothRevision || '').trim(),
    upgradedVersion: String(raw.upgradedVersion || '').trim(),
    vocabTakeaways,
  };
}

export async function testGeminiConnection(
  apiKey: string,
  model: GeminiModelId
): Promise<{ ok: boolean; message: string; latencyMs?: number }> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, message: 'Vui lòng nhập Gemini API Key trước khi kiểm tra.' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    key
  )}`;
  const t0 = performance.now();
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Reply with JSON {"status":"ok"}' }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0,
          maxOutputTokens: 32,
        },
      }),
    });

    const latencyMs = Math.round(performance.now() - t0);
    if (!res.ok) {
      const errBody = await res.text();
      return { ok: false, message: parseFriendlyHttpError(res.status, errBody, model) };
    }
    return {
      ok: true,
      latencyMs,
      message: `Kết nối thành công tới ${model} (${latencyMs}ms). Bạn đã sẵn sàng chấm bài Writing!`,
    };
  } catch {
    return {
      ok: false,
      message: 'Không thể kết nối tới máy chủ Google Gemini. Vui lòng kiểm tra kết nối mạng.',
    };
  }
}

export interface EvaluateWritingParams {
  apiKey: string;
  model: GeminiModelId;
  mode: WritingMode;
  ieltsTask?: 'task1' | 'task2';
  ieltsSubtype?: string;
  promptTitle: string;
  sourcePassage: string;
  sourceLanguage: 'vi' | 'en';
  instructions: string;
  checklist: string[];
  userText: string;
}

export async function evaluateWritingWithGemini(
  params: EvaluateWritingParams
): Promise<WritingEvaluationResult> {
  const key = params.apiKey.trim();
  if (!key) {
    throw new Error('Chưa cấu hình Gemini API Key. Hãy bấm "⚙ Cài đặt Gemini API" ở góc trên phải để nhập khóa miễn phí.');
  }

  const checklistBlock =
    params.checklist.length > 0
      ? params.checklist.map((c, idx) => `${idx + 1}. ${c}`).join('\n')
      : '1. Truyền tải đầy đủ, chính xác ý chính của đề bài.\n2. Ngữ pháp chuẩn xác và diễn đạt tiếng Anh tự nhiên.';

  const isIelts = params.mode === 'ielts';
  const isIeltsTask1 = params.ieltsTask === 'task1';

  const modeDescription = isIelts
    ? isIeltsTask1
      ? `Bài thi IELTS WRITING TASK 1 (${params.ieltsSubtype || 'Academic / General Training'}): yêu cầu tối thiểu 150 từ. Chấm nghiêm ngặt theo 4 tiêu chí chính thức của IELTS (Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy). Với Academic Task 1, bắt buộc kiểm tra Overview, chọn lọc số liệu/so sánh chính xác và không đưa ý kiến cá nhân; với General Letter, kiểm tra đủ 3 bullet points và đúng giọng văn (Formal/Semi-formal).`
      : `Bài thi IELTS WRITING TASK 2 (${params.ieltsSubtype || 'Essay'}): yêu cầu tối thiểu 250 từ. Chấm nghiêm ngặt theo 4 tiêu chí chính thức của IELTS (Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy). Kiểm tra lập trường rõ ràng (position), phát triển luận điểm có chiều sâu, liên kết đoạn mượt mà, từ vựng học thuật và cấu trúc câu phức.`
    : params.mode === 'translation'
    ? 'Bài tập DỊCH & VIẾT ĐOẠN VĂN (Việt → Anh): đánh giá chặt độ sát nghĩa so với đoạn tiếng Việt gốc, phát hiện lỗi dịch word-by-word (Vietlish), sai thì, thiếu mạo từ/giới từ và lỗi collocation.'
    : params.mode === 'toeic-email'
    ? 'Bài thi TOEIC WRITING Questions 6–7 (Respond to a Written Request): đánh giá phong cách email công sở chuyên nghiệp, mức độ hoàn thành đủ các yêu cầu trong đề, ngữ pháp và độ tự nhiên.'
    : params.mode === 'opinion'
    ? 'Bài thi TOEIC WRITING Question 8 / Paraphrase & Summary: đánh giá lập luận rõ ràng, cấu trúc câu linh hoạt, từ nối học thuật/công sở và khả năng diễn đạt ý không chép nguyên văn đoạn gốc.'
    : 'Bài tập TỰ TẠO (Custom Passage): đánh giá bài viết tiếng Anh của người học dựa trên đoạn văn gốc và yêu cầu cụ thể do người học nhập.';

  const systemPrompt = isIelts
    ? `Bạn là Giám khảo chấm thi IELTS Writing chính thức (Certified IELTS Examiner) giàu kinh nghiệm hướng dẫn học viên Việt Nam nâng từ Band 5.5–6.5 lên Band 7.5–8.0+.
Hãy chấm bài viết IELTS của học viên trung thực, nghiêm khắc đúng chuẩn Band Descriptors của British Council / IDP và giải thích sâu sắc, dễ hiểu bằng tiếng Việt.

LOẠI BÀI THI: ${modeDescription}
TIÊU ĐỀ ĐỀ BÀI: ${params.promptTitle}

ĐỀ BÀI & DỮ LIỆU GỐC:
"""
${params.sourcePassage}
"""

YÊU CẦU ĐỀ BÀI:
${params.instructions}

CHECKLIST TIÊU CHÍ CẦN ĐẠT:
${checklistBlock}

BÀI VIẾT CỦA HỌC VIÊN:
"""
${params.userText}
"""

HÃY TRẢ VỀ DUY NHẤT MỘT JSON OBJECT HỢP LỆ THEO ĐÚNG CẤU TRÚC SAU (không thêm bất kỳ chữ hay markdown nào ngoài JSON):
{
  "overallScore": 6.5,
  "cefrLevel": "B2",
  "toeicWritingEstimate": 145,
  "verdictLabel": "Tốt",
  "summaryFeedbackVi": "2-3 câu nhận xét thẳng thắn chuẩn giám khảo IELTS bằng tiếng Việt: chỉ rõ Band hiện tại, điểm mạnh nhất và 1-2 rào cản chính đang giữ điểm dưới Band 7.0+.",
  "criteriaScores": {
    "taskAccuracy": 6.5,
    "coherenceNaturalness": 6.5,
    "vocabulary": 6.0,
    "grammar": 6.5
  },
  "inlineCorrections": [
    {
      "original": "trích chính xác cụm từ/câu bị lỗi hoặc diễn đạt dưới Band 7.0 từ bài của học viên",
      "corrected": "cụm từ/câu đã sửa chuẩn học thuật IELTS Band 7.5+",
      "errorType": "Chọn 1 trong: Task Achievement / Response | Coherence & Cohesion | Lexical Resource | Grammatical Range | Ngữ pháp | Từ vựng / Collocation | Diễn đạt chưa học thuật",
      "explanationVi": "Giải thích ngắn gọn theo tiêu chí IELTS vì sao cần sửa để tăng Band."
    }
  ],
  "checklistEvaluation": [
    {
      "requirement": "nhắc lại đúng từng mục trong checklist",
      "status": "met | partial | missed",
      "noteVi": "Nhận xét ngắn gọn học viên đã đáp ứng tốt chỗ nào hoặc còn thiếu gì."
    }
  ],
  "faithfulnessSummaryVi": "1-2 câu đánh giá tổng thể mức độ đáp ứng yêu cầu ${isIeltsTask1 ? 'Task Achievement (Overview, số liệu/chi tiết chính, tone & đủ 150+ từ)' : 'Task Response (trả lời hết các vế câu hỏi, lập trường nhất quán, độ sâu lập luận & đủ 250+ từ)'}.",
  "smoothRevision": "Bản sửa mượt (IELTS Band 6.5–7.0): giữ nguyên dàn ý và lập luận của học viên, sửa lỗi ngữ pháp, cải thiện từ nối và diễn đạt tự nhiên hơn.",
  "upgradedVersion": "Bản nâng cấp chuẩn IELTS Band 7.5–8.0: viết lại đầy đủ bố cục chuẩn mực (${isIeltsTask1 ? '160–200 từ' : '260–310 từ'}), dùng từ vựng học thuật chính xác, collocations đắt giá và đa dạng cấu trúc câu phức.",
  "vocabTakeaways": [
    {
      "word": "từ vựng / collocation học thuật Band 7.5+ trích từ bản nâng cấp",
      "pos": "n | v | adj | adv | phrase",
      "ipa": "/phiên âm IPA chuẩn/",
      "meaningVi": "nghĩa tiếng Việt ngắn gọn, sát ngữ cảnh IELTS",
      "exampleEn": "1 câu ví dụ chuẩn văn phong IELTS Writing.",
      "exampleVi": "Dịch tiếng Việt câu ví dụ."
    }
  ]
}

QUY TẮC CHẤM IELTS BẮT BUỘC:
- ÁNH XẠ 4 TIÊU CHÍ CHÍNH THỨC:
  * criteriaScores.taskAccuracy = ${isIeltsTask1 ? 'Task Achievement (TA)' : 'Task Response (TR)'}
  * criteriaScores.coherenceNaturalness = Coherence & Cohesion (CC)
  * criteriaScores.vocabulary = Lexical Resource (LR)
  * criteriaScores.grammar = Grammatical Range & Accuracy (GRA)
- THANG ĐIỂM BAND IELTS: overallScore và cả 4 criteriaScores BẮT BUỘC nằm trên thang 0.0–9.0 và làm tròn theo bước 0.5 (ví dụ: 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0). overallScore phải bằng trung bình cộng 4 tiêu chí làm tròn tới 0.5 gần nhất.
- Nếu bài quá ngắn (dưới ${isIeltsTask1 ? '120' : '200'} từ), lạc đề hoặc viết bằng tiếng Việt, phải hạ điểm Task Achievement/Response trung thực (1.0–4.5, verdictLabel: "Chưa đạt").
- verdictLabel chỉ chọn 1 trong 4 nhãn: "Chưa đạt" (<5.0), "Khá ổn" (5.0–6.0), "Tốt" (6.5–7.0), "Xuất sắc" (>=7.5).
- inlineCorrections: liệt kê tối đa 10 điểm cần sửa/nâng cấp quan trọng nhất.
- vocabTakeaways: trích xuất từ 4 đến 6 từ/collocations học thuật Band 7.5+ đắt giá nhất có trong upgradedVersion.`
    : `Bạn là Giám khảo chấm thi TOEIC Writing (ETS) & Chuyên gia giảng dạy Tiếng Anh Thương mại cao cấp cho người Việt.
Hãy chấm bài viết tiếng Anh của học viên một cách trung thực, thẳng thắn, sâu sắc và dễ hiểu bằng tiếng Việt.

LOẠI BÀI TẬP: ${modeDescription}
TIÊU ĐỀ BÀI: ${params.promptTitle}
NGÔN NGỮ ĐỀ GỐC: ${params.sourceLanguage === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'}

ĐOẠN VĂN / TÌNH HUỐNG GỐC:
"""
${params.sourcePassage}
"""

YÊU CẦU BÀI VIẾT:
${params.instructions}

CHECKLIST YÊU CẦU CẦN ĐÁP ỨNG:
${checklistBlock}

BÀI VIẾT CỦA HỌC VIÊN:
"""
${params.userText}
"""

HÃY TRẢ VỀ DUY NHẤT MỘT JSON OBJECT HỢP LỆ THEO ĐÚNG CẤU TRÚC SAU (không thêm bất kỳ chữ hay markdown nào ngoài JSON):
{
  "overallScore": 7.5,
  "cefrLevel": "B2",
  "toeicWritingEstimate": 150,
  "verdictLabel": "Tốt",
  "summaryFeedbackVi": "2-3 câu nhận xét thẳng thắn bằng tiếng Việt: chỉ rõ điểm mạnh nổi bật nhất và 1-2 điểm yếu cốt lõi cần sửa ngay để tăng điểm.",
  "criteriaScores": {
    "grammar": 7.5,
    "vocabulary": 7.0,
    "coherenceNaturalness": 7.5,
    "taskAccuracy": 8.0
  },
  "inlineCorrections": [
    {
      "original": "trích chính xác cụm từ/vế câu bị lỗi hoặc kém tự nhiên từ bài của học viên",
      "corrected": "cụm từ/vế câu đã sửa chuẩn tự nhiên",
      "errorType": "Chọn 1 trong: Ngữ pháp | Sai từ loại | Diễn đạt Word-by-word | Thiếu giới từ | Chính tả | Từ vựng / Collocation | Dấu câu / Phong cách",
      "explanationVi": "Giải thích ngắn gọn bản chất vì sao sai để học viên nhớ và tránh lặp lại."
    }
  ],
  "checklistEvaluation": [
    {
      "requirement": "nhắc lại đúng từng mục trong checklist",
      "status": "met | partial | missed",
      "noteVi": "Nhận xét ngắn gọn học viên đã truyền tải tốt chỗ nào hoặc thiếu/lệch nghĩa ở đâu."
    }
  ],
  "faithfulnessSummaryVi": "1-2 câu tổng kết mức độ bám sát đoạn gốc / yêu cầu đề bài (có sót ý, dịch lệch hay lạc đề không).",
  "smoothRevision": "Bản sửa mượt (Band B1/B2): giữ nguyên khung ý của học viên, chỉ sửa tối thiểu lỗi ngữ pháp và câu chữ lủng củng cho tự nhiên.",
  "upgradedVersion": "Bản nâng cấp chuyên nghiệp (Band C1 / TOEIC 180-200): viết lại sắc bén, văn phong thương mại chuẩn bản xứ với collocations đắt giá.",
  "vocabTakeaways": [
    {
      "word": "từ hoặc cụm collocation đắt giá trích từ bài sửa/nâng cấp",
      "pos": "n | v | adj | adv | phrase",
      "ipa": "/phiên âm IPA chuẩn/",
      "meaningVi": "nghĩa tiếng Việt ngắn gọn, sát ngữ cảnh",
      "exampleEn": "1 câu ví dụ tiếng Anh thương mại ngắn gọn dễ áp dụng.",
      "exampleVi": "Dịch tiếng Việt câu ví dụ."
    }
  ]
}

QUY TẮC CHẤM BẮT BUỘC:
- Nếu bài viết quá ngắn, lạc đề hoàn toàn hoặc viết bằng tiếng Việt, phải chấm điểm thấp trung thực (0–3.5, verdictLabel: "Chưa đạt").
- overallScore & 4 criteriaScores trên thang 0.0–10.0 (làm tròn 1 chữ số thập phân); verdictLabel chỉ chọn 1 trong 4 nhãn: "Chưa đạt" (<5.0), "Khá ổn" (5.0–6.9), "Tốt" (7.0–8.4), "Xuất sắc" (>=8.5).
- inlineCorrections: liệt kê tối đa 10 lỗi quan trọng nhất (nếu bài gần như hoàn hảo, vẫn gợi ý 1–2 chỗ nâng cấp diễn đạt tự nhiên hơn).
- vocabTakeaways: trích xuất từ 3 đến 6 từ/collocations đắt giá nhất có trong smoothRevision / upgradedVersion.`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const MAX_ATTEMPTS = 2;
  let lastParseFailure = false;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const promptForAttempt =
      attempt === 1
        ? systemPrompt
        : `${systemPrompt}\n\nLƯU Ý QUAN TRỌNG: Chỉ trả về duy nhất 1 JSON object hợp lệ chuẩn RFC-8259 (không trailing comma, mọi chuỗi xuống dòng đều escape thành \\n, không thêm text hay markdown bên ngoài).`;

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptForAttempt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: WRITING_EVALUATION_RESPONSE_SCHEMA,
            temperature: attempt === 1 ? 0.25 : 0.15,
            maxOutputTokens: 8192,
          },
        }),
      });
    } catch {
      throw new Error(
        'Không thể kết nối tới máy chủ Google Gemini. Vui lòng kiểm tra kết nối mạng rồi bấm "Thử chấm lại".'
      );
    }

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(parseFriendlyHttpError(res.status, errBody, params.model));
    }

    const payload = (await res.json()) as {
      candidates?: {
        content?: { parts?: { text?: string }[] };
        finishReason?: string;
      }[];
    };

    const candidate = payload.candidates?.[0];
    const text = candidate?.content?.parts?.map((p) => p.text || '').join('') || '';

    if (!text.trim()) {
      lastParseFailure = true;
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }
      throw new Error(
        'Gemini AI không trả về nội dung đánh giá. Vui lòng bấm "Thử chấm lại" hoặc kiểm tra lại độ dài bài viết.'
      );
    }

    try {
      const parsed = safeParseGeminiJson<Record<string, unknown>>(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new GeminiJsonParseError();
      }
      return normalizeEvaluation(parsed, params.checklist, params.mode, params.ieltsTask);
    } catch (err) {
      if (err instanceof GeminiJsonParseError) {
        lastParseFailure = true;
        if (attempt < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 350));
          continue;
        }
        throw new Error(
          candidate?.finishReason === 'MAX_TOKENS'
            ? 'Phản hồi chấm bài từ Gemini bị ngắt giữa chừng do quá dài. Vui lòng bấm "Thử chấm lại" hoặc rút gọn nhẹ bài viết.'
            : 'Gemini AI trả về định dạng chấm bài chưa chuẩn sau 2 lần thử. Vui lòng bấm "Thử chấm lại" hoặc chuyển sang model dự phòng trong Cài đặt.'
        );
      }
      throw err;
    }
  }

  throw new Error(
    lastParseFailure
      ? 'Gemini AI trả về định dạng chấm bài chưa chuẩn. Vui lòng bấm "Thử chấm lại".'
      : 'Có lỗi xảy ra khi chấm bài bằng Gemini AI. Vui lòng thử lại.'
  );
}
