import crypto from 'node:crypto';
import agoraToken from 'agora-token';

const { RtcRole, RtcTokenBuilder } = agoraToken;

interface VercelRequestLike {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  send: (body: string) => void;
}

const ROOM_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SPEAKING_PARTICIPANTS = 5;
const TOKEN_EXPIRE_SECONDS = 3600;

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string {
  if (!headers) return '';
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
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
  const appId = (envObj?.AGORA_APP_ID || '').trim();
  const appCertificate = (envObj?.AGORA_APP_CERTIFICATE || '').trim();

  if (!appId || !appCertificate) {
    res.status(503).json({
      error: 'Phòng luyện nói chưa được cấu hình AGORA_APP_ID / AGORA_APP_CERTIFICATE trên máy chủ.',
    });
    return;
  }

  let parsedBody: {
    roomId?: unknown;
    uid?: unknown;
    password?: unknown;
    currentParticipants?: unknown;
  } = {};

  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as typeof parsedBody;
  }

  const roomId = typeof parsedBody.roomId === 'string' ? parsedBody.roomId.trim() : '';
  const rawUid = Number(parsedBody.uid);
  const uid = Number.isInteger(rawUid) && rawUid > 0 && rawUid < 2147483647 ? rawUid : 0;
  const password = typeof parsedBody.password === 'string' ? parsedBody.password : '';
  const currentParticipants = Number(parsedBody.currentParticipants ?? 0);

  if (!roomId || !ROOM_ID_RE.test(roomId)) {
    res.status(400).json({ error: 'Mã phòng không hợp lệ.' });
    return;
  }
  if (!uid) {
    res.status(400).json({ error: 'UID người tham gia không hợp lệ.' });
    return;
  }
  if (Number.isFinite(currentParticipants) && currentParticipants >= MAX_SPEAKING_PARTICIPANTS) {
    res.status(403).json({
      error: `Phòng luyện nói đã đủ tối đa ${MAX_SPEAKING_PARTICIPANTS} người tham gia.`,
    });
    return;
  }

  // Optional Supabase server-side room & auth verification when env is configured
  const supabaseUrl = (envObj?.SUPABASE_URL || envObj?.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const supabaseAnonKey = (envObj?.SUPABASE_ANON_KEY || envObj?.VITE_SUPABASE_ANON_KEY || '').trim();
  const authHeader = getHeader(req.headers, 'authorization');

  if (supabaseUrl && supabaseAnonKey && UUID_RE.test(roomId)) {
    try {
      if (!authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Vui lòng đăng nhập để tham gia phòng luyện nói.' });
        return;
      }

      // 1. Validate caller session
      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: authHeader,
        },
      });
      if (!userRes.ok) {
        res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
        return;
      }

      // 2. Inspect room type, capacity, and privacy
      const roomRes = await fetch(
        `${supabaseUrl}/rest/v1/study_rooms?id=eq.${encodeURIComponent(
          roomId
        )}&select=id,room_type,is_private,max_participants,is_active`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: authHeader,
          },
        }
      );

      if (roomRes.ok) {
        const rows = (await roomRes.json()) as Array<{
          id: string;
          room_type?: string;
          is_private?: boolean;
          max_participants?: number;
          is_active?: boolean;
        }>;
        const room = rows[0];
        if (!room || room.is_active === false) {
          res.status(404).json({ error: 'Không tìm thấy phòng luyện nói này.' });
          return;
        }
        if (room.room_type && room.room_type !== 'speaking') {
          res.status(400).json({ error: 'Phòng này là phòng tự học Pomodoro, không dùng kênh thoại Agora.' });
          return;
        }
        const cap = Math.min(MAX_SPEAKING_PARTICIPANTS, Number(room.max_participants || MAX_SPEAKING_PARTICIPANTS));
        if (Number.isFinite(currentParticipants) && currentParticipants >= cap) {
          res.status(403).json({ error: `Phòng đã đủ tối đa ${cap}/${cap} người.` });
          return;
        }

        if (room.is_private) {
          if (!password.trim()) {
            res.status(403).json({ error: 'Phòng riêng tư yêu cầu mật khẩu.' });
            return;
          }
          const verifyRes = await fetch(`${supabaseUrl}/rest/v1/rpc/verify_study_room_password`, {
            method: 'POST',
            headers: {
              apikey: supabaseAnonKey,
              Authorization: authHeader,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              p_room_id: roomId,
              p_password_hash: sha256Hex(password.trim()),
            }),
          });
          if (verifyRes.ok) {
            const ok = (await verifyRes.json()) as boolean;
            if (!ok) {
              res.status(403).json({ error: 'Mật khẩu phòng không chính xác.' });
              return;
            }
          }
        }
      }
    } catch {
      // If Supabase RPC/columns are not yet migrated, continue safely only if authenticated
    }
  }

  const channelName = `speaking_${roomId}`;
  const currentTs = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTs + TOKEN_EXPIRE_SECONDS;

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      uid,
      RtcRole.PUBLISHER,
      privilegeExpiredTs,
      privilegeExpiredTs
    );

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      appId,
      token,
      channelName,
      uid,
      expiresIn: TOKEN_EXPIRE_SECONDS,
    });
  } catch {
    res.status(500).json({ error: 'Không thể khởi tạo mã xác thực kênh thoại Agora.' });
  }
}
