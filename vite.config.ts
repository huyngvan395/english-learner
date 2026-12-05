import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import agoraToken from 'agora-token';

const { RtcRole, RtcTokenBuilder } = agoraToken;

const ALLOWED_MODEL_RE = /^(gemini|gemma)-[a-z0-9._-]+$/i;

interface FetchResponseLike {
  status: number;
  text: () => Promise<string>;
}

type GlobalFetchLike = (
  input: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string }
) => Promise<FetchResponseLike>;

interface NodeReqLike {
  method?: string;
  url?: string;
  on: (event: string, cb: (chunk?: unknown) => void) => void;
}

interface NodeResLike {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

function attachLocalGeminiProxy(
  middlewares: { use: (fn: (req: NodeReqLike, res: NodeResLike, next: () => void) => void) => void },
  apiKey: string
) {
  middlewares.use((req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath !== '/api/gemini') {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Allow', 'POST, OPTIONS');
      res.end('');
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }

    if (!apiKey) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Thiếu GEMINI_API_KEY trong file .env trên máy local.',
        })
      );
      return;
    }

    const chunks: string[] = [];
    req.on('data', (chunk) => {
      chunks.push(typeof chunk === 'string' ? chunk : String(chunk ?? ''));
    });
    req.on('end', () => {
      void (async () => {
        try {
          const parsed = JSON.parse(chunks.join('') || '{}') as {
            model?: unknown;
            body?: unknown;
          };
          const model = typeof parsed.model === 'string' ? parsed.model.trim() : '';
          if (!model || !ALLOWED_MODEL_RE.test(model) || !parsed.body || typeof parsed.body !== 'object') {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Invalid /api/gemini request payload.' }));
            return;
          }

          const upstreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`;

          const globalFetch = (globalThis as unknown as { fetch: GlobalFetchLike }).fetch;
          const upstream = await globalFetch(upstreamUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed.body),
          });
          const rawText = await upstream.text();
          const safeText = rawText.split(apiKey).join('[REDACTED]');
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(safeText);
        } catch {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: 'Không thể kết nối tới máy chủ Google Gemini. Vui lòng thử lại sau giây lát.',
            })
          );
        }
      })();
    });
  });
}

function attachLocalAgoraTokenProxy(
  middlewares: { use: (fn: (req: NodeReqLike, res: NodeResLike, next: () => void) => void) => void },
  agoraAppId: string,
  agoraAppCertificate: string
) {
  middlewares.use((req, res, next) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath !== '/api/agora-token') {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Allow', 'POST, OPTIONS');
      res.end('');
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }

    if (!agoraAppId || !agoraAppCertificate) {
      res.statusCode = 503;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Thiếu AGORA_APP_ID hoặc AGORA_APP_CERTIFICATE trong .env trên máy local.',
        })
      );
      return;
    }

    const chunks: string[] = [];
    req.on('data', (chunk) => {
      chunks.push(typeof chunk === 'string' ? chunk : String(chunk ?? ''));
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(chunks.join('') || '{}') as {
          roomId?: unknown;
          uid?: unknown;
          currentParticipants?: unknown;
        };
        const roomId = typeof parsed.roomId === 'string' ? parsed.roomId.trim() : '';
        const uid = Number(parsed.uid);
        const currentParticipants = Number(parsed.currentParticipants ?? 0);
        if (!roomId || !/^[a-zA-Z0-9_-]{3,80}$/.test(roomId)) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Mã phòng không hợp lệ.' }));
          return;
        }
        if (!Number.isInteger(uid) || uid <= 0 || uid >= 2147483647) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'UID không hợp lệ.' }));
          return;
        }
        if (Number.isFinite(currentParticipants) && currentParticipants >= 5) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Phòng luyện nói đã đủ tối đa 5 người tham gia.' }));
          return;
        }

        const channelName = `speaking_${roomId}`;
        const expireAt = Math.floor(Date.now() / 1000) + 3600;
        const token = RtcTokenBuilder.buildTokenWithUid(
          agoraAppId,
          agoraAppCertificate,
          channelName,
          uid,
          RtcRole.PUBLISHER,
          expireAt,
          expireAt
        );
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify({ appId: agoraAppId, token, channelName, uid, expiresIn: 3600 }));
      } catch {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Không thể tạo token Agora trên máy local.' }));
      }
    });
  });
}

function createLocalApiProxyPlugin(
  apiKey: string,
  agoraAppId: string,
  agoraAppCertificate: string
): Plugin {
  return {
    name: 'local-api-proxy',
    configureServer(server) {
      const mw = server.middlewares as unknown as Parameters<typeof attachLocalGeminiProxy>[0];
      attachLocalGeminiProxy(mw, apiKey);
      attachLocalAgoraTokenProxy(mw, agoraAppId, agoraAppCertificate);
    },
    configurePreviewServer(server) {
      const mw = server.middlewares as unknown as Parameters<typeof attachLocalGeminiProxy>[0];
      attachLocalGeminiProxy(mw, apiKey);
      attachLocalAgoraTokenProxy(mw, agoraAppId, agoraAppCertificate);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Server-side only: reads GEMINI_API_KEY & AGORA credentials from .env without ever exposing secrets to browser bundles
  const serverEnv = loadEnv(mode, '.', '');
  const serverGeminiKey = (serverEnv.GEMINI_API_KEY || serverEnv.VITE_GEMINI_API_KEY || '').trim();
  const serverAgoraAppId = (serverEnv.AGORA_APP_ID || '').trim();
  const serverAgoraCert = (serverEnv.AGORA_APP_CERTIFICATE || '').trim();

  return {
    plugins: [
      react(),
      createLocalApiProxyPlugin(serverGeminiKey, serverAgoraAppId, serverAgoraCert),
    ],
    envPrefix: ['VITE_', 'SUPABASE_'],
    server: {
      watch: {
        ignored: ['**/scripts/**'],
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'lucide-react'],
            'data-listening': [
              './src/data/listeningPart1.ts',
              './src/data/listeningPart2.ts',
              './src/data/listeningPart3.ts',
              './src/data/listeningPart4.ts',
            ],
          },
        },
      },
    },
  };
});
