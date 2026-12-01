import {
  GeminiModelId,
  IeltsSpeakingEvaluationIssue,
  IeltsSpeakingEvaluationResult,
  IeltsSpeakingNaturalExpression,
} from '../types';
import {
  callGeminiJsonWithCascade,
  getEffectiveGeminiKey,
  HEAVY_AI_MODEL_CASCADE,
} from './geminiWritingService';

const SPEAKING_EVALUATION_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overallBand: { type: 'NUMBER' },
    cefrLevel: { type: 'STRING', enum: ['A2', 'B1', 'B2', 'C1', 'C2'] },
    verdictLabel: { type: 'STRING', enum: ['Chưa đạt', 'Khá ổn', 'Tốt', 'Xuất sắc'] },
    summaryFeedbackVi: { type: 'STRING' },
    criteriaBands: {
      type: 'OBJECT',
      properties: {
        fluencyCoherence: { type: 'NUMBER' },
        lexicalResource: { type: 'NUMBER' },
        grammaticalRange: { type: 'NUMBER' },
        pronunciationNaturalness: { type: 'NUMBER' },
      },
      required: [
        'fluencyCoherence',
        'lexicalResource',
        'grammaticalRange',
        'pronunciationNaturalness',
      ],
    },
    criteriaFeedbackVi: {
      type: 'OBJECT',
      properties: {
        fluencyCoherence: { type: 'STRING' },
        lexicalResource: { type: 'STRING' },
        grammaticalRange: { type: 'STRING' },
        pronunciationNaturalness: { type: 'STRING' },
      },
      required: [
        'fluencyCoherence',
        'lexicalResource',
        'grammaticalRange',
        'pronunciationNaturalness',
      ],
    },
    issues: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          original: { type: 'STRING' },
          corrected: { type: 'STRING' },
          category: {
            type: 'STRING',
            enum: ['Lặp từ', 'Ngữ pháp', 'Diễn đạt kém tự nhiên', 'Mạch lạc / Liên kết', 'Từ vựng'],
          },
          explanationVi: { type: 'STRING' },
        },
        required: ['original', 'corrected', 'category', 'explanationVi'],
      },
    },
    naturalExpressions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          phrase: { type: 'STRING' },
          type: {
            type: 'STRING',
            enum: ['Idiom', 'Collocation', 'Discourse Marker', 'Phrasal Verb'],
          },
          meaningVi: { type: 'STRING' },
          exampleEn: { type: 'STRING' },
        },
        required: ['phrase', 'type', 'meaningVi', 'exampleEn'],
      },
    },
    upgradedResponse: { type: 'STRING' },
  },
  required: [
    'overallBand',
    'cefrLevel',
    'verdictLabel',
    'summaryFeedbackVi',
    'criteriaBands',
    'criteriaFeedbackVi',
    'issues',
    'naturalExpressions',
    'upgradedResponse',
  ],
} as const;

function roundToHalfBand(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(0, Math.min(9, num));
  return Math.round(clamped * 2) / 2;
}

function normalizeSpeakingEvaluation(raw: Record<string, unknown>): IeltsSpeakingEvaluationResult {
  const cb =
    raw.criteriaBands && typeof raw.criteriaBands === 'object'
      ? (raw.criteriaBands as Record<string, unknown>)
      : {};
  const cf =
    raw.criteriaFeedbackVi && typeof raw.criteriaFeedbackVi === 'object'
      ? (raw.criteriaFeedbackVi as Record<string, unknown>)
      : {};

  const fluencyCoherence = roundToHalfBand(cb.fluencyCoherence ?? raw.overallBand);
  const lexicalResource = roundToHalfBand(cb.lexicalResource ?? raw.overallBand);
  const grammaticalRange = roundToHalfBand(cb.grammaticalRange ?? raw.overallBand);
  const pronunciationNaturalness = roundToHalfBand(cb.pronunciationNaturalness ?? raw.overallBand);

  const avg = (fluencyCoherence + lexicalResource + grammaticalRange + pronunciationNaturalness) / 4;
  const overallBand = roundToHalfBand(raw.overallBand ?? avg);

  const cefrRaw = String(raw.cefrLevel || '').toUpperCase();
  const cefrLevel: IeltsSpeakingEvaluationResult['cefrLevel'] =
    cefrRaw === 'A2' || cefrRaw === 'B1' || cefrRaw === 'B2' || cefrRaw === 'C1' || cefrRaw === 'C2'
      ? cefrRaw
      : overallBand >= 8.0
      ? 'C2'
      : overallBand >= 7.0
      ? 'C1'
      : overallBand >= 5.5
      ? 'B2'
      : overallBand >= 4.5
      ? 'B1'
      : 'A2';

  const verdictLabel: IeltsSpeakingEvaluationResult['verdictLabel'] =
    overallBand >= 7.5
      ? 'Xuất sắc'
      : overallBand >= 6.5
      ? 'Tốt'
      : overallBand >= 5.0
      ? 'Khá ổn'
      : 'Chưa đạt';

  const validCats: IeltsSpeakingEvaluationIssue['category'][] = [
    'Lặp từ',
    'Ngữ pháp',
    'Diễn đạt kém tự nhiên',
    'Mạch lạc / Liên kết',
    'Từ vựng',
  ];
  const issues: IeltsSpeakingEvaluationIssue[] = Array.isArray(raw.issues)
    ? raw.issues
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, 8)
        .map((it) => {
          const catRaw = String(it.category || 'Ngữ pháp');
          const category = validCats.includes(catRaw as IeltsSpeakingEvaluationIssue['category'])
            ? (catRaw as IeltsSpeakingEvaluationIssue['category'])
            : 'Diễn đạt kém tự nhiên';
          return {
            original: String(it.original || '').trim(),
            corrected: String(it.corrected || '').trim(),
            category,
            explanationVi: String(it.explanationVi || '').trim(),
          };
        })
        .filter((it) => it.original || it.corrected)
    : [];

  const validTypes: IeltsSpeakingNaturalExpression['type'][] = [
    'Idiom',
    'Collocation',
    'Discourse Marker',
    'Phrasal Verb',
  ];
  const naturalExpressions: IeltsSpeakingNaturalExpression[] = Array.isArray(raw.naturalExpressions)
    ? raw.naturalExpressions
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .slice(0, 6)
        .map((it) => {
          const tRaw = String(it.type || 'Collocation');
          const type = validTypes.includes(tRaw as IeltsSpeakingNaturalExpression['type'])
            ? (tRaw as IeltsSpeakingNaturalExpression['type'])
            : 'Collocation';
          return {
            phrase: String(it.phrase || '').trim(),
            type,
            meaningVi: String(it.meaningVi || '').trim(),
            exampleEn: String(it.exampleEn || '').trim(),
          };
        })
        .filter((it) => it.phrase)
    : [];

  return {
    overallBand,
    cefrLevel,
    verdictLabel,
    summaryFeedbackVi:
      String(raw.summaryFeedbackVi || '').trim() ||
      'Đã hoàn tất đánh giá bài nói theo 4 tiêu chí IELTS Speaking.',
    criteriaBands: {
      fluencyCoherence,
      lexicalResource,
      grammaticalRange,
      pronunciationNaturalness,
    },
    criteriaFeedbackVi: {
      fluencyCoherence: String(cf.fluencyCoherence || '').trim(),
      lexicalResource: String(cf.lexicalResource || '').trim(),
      grammaticalRange: String(cf.grammaticalRange || '').trim(),
      pronunciationNaturalness: String(cf.pronunciationNaturalness || '').trim(),
    },
    issues,
    naturalExpressions,
    upgradedResponse: String(raw.upgradedResponse || '').trim(),
  };
}

export interface EvaluateIeltsSpeakingParams {
  part: 'part1' | 'part2' | 'part3';
  topic: string;
  questionOrCueCard: string;
  transcript: string;
  durationSec?: number;
  model?: GeminiModelId;
}

export async function evaluateIeltsSpeakingWithGemini(
  params: EvaluateIeltsSpeakingParams
): Promise<IeltsSpeakingEvaluationResult> {
  const { key } = getEffectiveGeminiKey();
  if (!key) {
    throw new Error(
      'Hệ thống AI chưa có API Key khả dụng. Bạn có thể bấm nút trạng thái AI ở góc trên để dùng API Key cá nhân.'
    );
  }

  const trimmed = params.transcript.trim();
  if (!trimmed || trimmed.split(/\s+/).length < 4) {
    throw new Error('Nội dung câu trả lời nói quá ngắn. Hãy thu âm hoặc nhập tối thiểu 1 câu hoàn chỉnh trước khi chấm.');
  }

  const partLabel =
    params.part === 'part1'
      ? 'IELTS Speaking Part 1 (Interview — câu trả lời ngắn tự nhiên 2–4 câu)'
      : params.part === 'part2'
      ? 'IELTS Speaking Part 2 (Long Turn Cue Card — bài nói liền mạch 1.5–2 phút, ~180–260 từ)'
      : 'IELTS Speaking Part 3 (Two-way Discussion — phân tích sâu, lập luận học thuật 4–6 câu)';

  const durationNote =
    params.durationSec && params.durationSec > 0
      ? `Thời lượng ghi âm thực tế: ${params.durationSec} giây.`
      : 'Người học nhập/chỉnh sửa trực tiếp bản transcript.';

  const systemPrompt = `Bạn là Giám khảo chấm thi IELTS Speaking chính thức (Examiner chuẩn IDP / British Council, kinh nghiệm chấm Band 9.0).
Hãy chấm điểm câu trả lời của thí sinh dựa trên bản transcript lời nói sau theo đúng 4 tiêu chí chính thức của IELTS Speaking (thang điểm 0.0 – 9.0, làm tròn từng nấc 0.5).

THÔNG TIN PHẦN THI:
- Phần thi: ${partLabel}
- Chủ đề: ${params.topic}
- Câu hỏi / Cue Card giám khảo đưa ra:
"""
${params.questionOrCueCard}
"""
- ${durationNote}

TRANSCRIPT CÂU TRẢ LỜI CỦA THÍ SINH:
"""
${trimmed}
"""

YÊU CẦU CHẤM ĐIỂM BẮT BUỘC:
1. Chấm 4 tiêu chí chuẩn IELTS Speaking (0.0 – 9.0, bước 0.5):
   - fluencyCoherence: Độ trôi chảy, mạch lạc, khả năng phát triển ý (không bị cụt, không lặp lại máy móc, dùng tốt discourse markers như Honestly, To be fair, That being said...).
   - lexicalResource: Độ đa dạng từ vựng, collocations tự nhiên, idioms đúng ngữ cảnh (phát hiện lỗi lặp từ cơ bản như good/very/many/think).
   - grammaticalRange: Độ đa dạng cấu trúc câu phức, mệnh đề quan hệ, câu điều kiện, thì chuẩn xác và độ chính xác ngữ pháp.
   - pronunciationNaturalness: Đánh giá độ tự nhiên của nhịp điệu câu nói, cấu trúc ngắt nghỉ/nối ý và độ "spoken English" dựa trên cách diễn đạt trong transcript (nêu rõ những chỗ mang văn viết cứng nhắc hoặc dễ gây vấp nhịp khi nói).
2. overallBand = trung bình 4 tiêu chí làm tròn tới 0.5 gần nhất. Nếu trả lời lạc đề, quá ngắn (ví dụ Part 2 dưới 60 từ) hoặc dùng tiếng Việt, chấm thấp trung thực (<= 4.5).
3. issues: Chỉ ra 2–6 lỗi cụ thể về lặp từ, ngữ pháp, hoặc diễn đạt kém tự nhiên kèm giải thích súc tích bằng tiếng Việt.
4. naturalExpressions: Gợi ý 4–5 cụm từ tự nhiên (Idiom / Collocation / Discourse Marker / Phrasal Verb) áp dụng ngay vào chính chủ đề này.
5. upgradedResponse: Viết lại bài nói phiên bản nâng cấp chuẩn **Band 7.5–8.0** bằng văn nói tiếng Anh tự nhiên (giữ trọn vẹn ý tưởng gốc của thí sinh, không bịa hoàn toàn câu chuyện khác).
6. Toàn bộ lời nhận xét và giải thích viết bằng tiếng Việt rõ ràng, thực chiến, súc tích.

TRẢ VỀ JSON ĐÚNG CẤU TRÚC:
{
  "overallBand": 6.5,
  "cefrLevel": "B2",
  "verdictLabel": "Tốt",
  "summaryFeedbackVi": "...",
  "criteriaBands": { "fluencyCoherence": 6.5, "lexicalResource": 6.5, "grammaticalRange": 6.5, "pronunciationNaturalness": 6.5 },
  "criteriaFeedbackVi": { "fluencyCoherence": "...", "lexicalResource": "...", "grammaticalRange": "...", "pronunciationNaturalness": "..." },
  "issues": [{ "original": "...", "corrected": "...", "category": "Ngữ pháp", "explanationVi": "..." }],
  "naturalExpressions": [{ "phrase": "...", "type": "Collocation", "meaningVi": "...", "exampleEn": "..." }],
  "upgradedResponse": "..."
}`;

  const { data: parsed, modelUsed } = await callGeminiJsonWithCascade<Record<string, unknown>>({
    apiKey: key,
    cascade: HEAVY_AI_MODEL_CASCADE,
    preferredModel: params.model,
    userPrompt: systemPrompt,
    responseSchema: SPEAKING_EVALUATION_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    temperature: 0.25,
    maxOutputTokens: 6144,
  });

  return {
    ...normalizeSpeakingEvaluation(parsed),
    modelUsed,
  };
}
