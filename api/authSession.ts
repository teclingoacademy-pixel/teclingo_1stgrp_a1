import crypto from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET || 'teclingo-dev-session-secret-change-me';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function envEmails(): string[] {
  return (process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return envEmails().includes(String(email).toLowerCase().trim());
}

export function createSessionToken(email: string, role?: string, passUser = false): string {
  const payload = Buffer.from(JSON.stringify({
    email: email.toLowerCase().trim(),
    role: role || null,
    passUser,
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token?: string | null): { email: string; role: string | null; passUser: boolean } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.email || typeof data.exp !== 'number' || Date.now() > data.exp) return null;
    return { email: String(data.email).toLowerCase().trim(), role: data.role || null, passUser: Boolean(data.passUser) };
  } catch {
    return null;
  }
}

export function bearerToken(header?: string | null): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function hashPassCode(code: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(code.trim().toUpperCase()).digest('hex');
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generatePassCode(): string {
  const bytes = crypto.randomBytes(16);
  const chars: string[] = [];
  for (let i = 0; i < bytes.length; i++) {
    chars.push(CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length]);
  }
  const raw = chars.join('');
  return `TL-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}
