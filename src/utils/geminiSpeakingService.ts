import {
  GeminiModelId,
  IeltsSpeakingEvaluationIssue,
  IeltsSpeakingEvaluationResult,
  IeltsSpeakingNaturalExpression,
} from '../types';
import {
  GeminiJsonParseError,
  getEffectiveGeminiKey,
  safeParseGeminiJson,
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

function parseFriendlySpeakingHttpError(
  status: number,
  bodyText: string,
  model: GeminiModelId
): string {
  const lower = bodyText.toLowerCase();
  if (status === 400 && (lower.includes('api key') || lower.includes('api_key_invalid'))) {
    return 'Gemini API Key không hợp lệ. Vui lòng mở "Cài đặt Gemini API" để kiểm tra lại khóa.';
  }
  if (status === 401 || status === 403) {
    return 'API Key bị từ chối quyền truy cập (401/403). Hãy kiểm tra lại khóa tại Google AI Studio.';
  }
  if (status === 429) {
    const altModel = model === 'gemini-2.5-flash' ? 'gemini-2.0-flash' : 'gemini-2.5-flash';
    return `Đã chạm giới hạn tốc độ/quota của ${model} (429). Vui lòng đợi 30–60 giây hoặc chuyển sang model dự phòng "${altModel}".`;
  }
  if (status >= 500) {
    return `Máy chủ Google Gemini đang quá tải tạm thời (HTTP ${status}). Vui lòng thử lại sau vài giây.`;
  }
  return `Lỗi gọi Gemini API (HTTP ${status}): ${bodyText.slice(0, 180)}`;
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
  model: GeminiModelId;
}

export async function evaluateIeltsSpeakingWithGemini(
  params: EvaluateIeltsSpeakingParams
): Promise<IeltsSpeakingEvaluationResult> {
  const { key } = getEffectiveGeminiKey();
  if (!key) {
    throw new Error(
      'Chưa có Gemini API Key. Hãy bấm "Cài đặt Gemini API" ở góc trên để dán khóa miễn phí từ Google AI Studio.'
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
6. Toàn bộ lời nhận xét và giải thích viết bằng tiếng Việt rõ ràng, thực chiến, súc tích.`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const MAX_ATTEMPTS = 2;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const promptForAttempt =
      attempt === 1
        ? systemPrompt
        : `${systemPrompt}\n\nCHÚ Ý: Chỉ trả về duy nhất 1 JSON object hợp lệ chuẩn RFC-8259 khớp schema, không thêm markdown hay giải thích ngoài JSON.`;

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptForAttempt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: SPEAKING_EVALUATION_RESPONSE_SCHEMA,
            temperature: attempt === 1 ? 0.25 : 0.15,
            maxOutputTokens: 6144,
          },
        }),
      });
    } catch {
      throw new Error(
        'Không thể kết nối tới máy chủ Google Gemini. Vui lòng kiểm tra kết nối mạng và thử lại.'
      );
    }

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(parseFriendlySpeakingHttpError(res.status, errBody, params.model));
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      payload.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';

    if (!text.trim()) {
      if (attempt < MAX_ATTEMPTS) continue;
      throw new Error('Gemini AI không trả về dữ liệu chấm Speaking. Vui lòng thử chấm lại.');
    }

    try {
      const parsed = safeParseGeminiJson<Record<string, unknown>>(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new GeminiJsonParseError();
      }
      return normalizeSpeakingEvaluation(parsed);
    } catch (err) {
      if (err instanceof GeminiJsonParseError && attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      throw err instanceof GeminiJsonParseError
        ? new Error('Phản hồi chấm Speaking từ Gemini chưa đúng chuẩn JSON. Vui lòng bấm thử lại.')
        : err;
    }
  }

  throw new Error('Không thể hoàn tất chấm điểm IELTS Speaking lúc này.');
}
