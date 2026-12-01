interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  send: (body: string) => void;
}

const ALLOWED_MODEL_RE = /^(gemini|gemma)-[a-z0-9._-]+$/i;

function sanitizeErrorText(text: string, secret: string): string {
  if (!secret) return text;
  return text.split(secret).join('[REDACTED]');
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).send('');
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const envObj = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env;
  const apiKey = (envObj?.GEMINI_API_KEY || envObj?.VITE_GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    res.status(500).json({
      error: 'Hệ thống AI chưa được cấu hình GEMINI_API_KEY trên máy chủ.',
    });
    return;
  }

  let parsedBody: { model?: unknown; body?: unknown } = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as { model?: unknown; body?: unknown };
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as { model?: unknown; body?: unknown };
  }

  const model = typeof parsedBody.model === 'string' ? parsedBody.model.trim() : '';
  if (!model || !ALLOWED_MODEL_RE.test(model)) {
    res.status(400).json({ error: 'Invalid or unsupported AI model identifier.' });
    return;
  }

  const payload = parsedBody.body;
  if (!payload || typeof payload !== 'object') {
    res.status(400).json({ error: 'Missing Gemini request payload.' });
    return;
  }

  const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const rawText = await upstream.text();
    const safeText = sanitizeErrorText(rawText, apiKey);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(upstream.status).send(safeText);
  } catch {
    res.status(502).json({
      error: 'Không thể kết nối tới máy chủ Google Gemini. Vui lòng thử lại sau giây lát.',
    });
  }
}
