import { apiUrl } from './apiConfig';

export type PassRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface PassStatus {
  ok: boolean;
  isSuperAdmin: boolean;
  hasActivePass: boolean;
  accessExpiresAt?: string | null;
}

export interface PassPreview {
  role: PassRole;
  roleUi: string;
  durationDays: number;
  expiresAt: string;
  usesLeft: number;
  label: string | null;
}

export interface PassSummary {
  id: string;
  label: string | null;
  role: PassRole;
  roleUi: string;
  durationDays: number;
  maxUses: number;
  uses: number;
  expiresAt: string;
  revokedAt: string | null;
  status: 'ACTIVO' | 'AGOTADO' | 'EXPIRADO' | 'REVOCADO';
  createdByEmail: string;
  createdAt: string;
  grants: Array<{ email: string; redeemedAt: string; accessExpiresAt: string }>;
}

export interface CreatedPass {
  id: string;
  code: string;
  link: string;
  role: PassRole;
  roleUi: string;
  durationDays: number;
  maxUses: number;
  expiresAt: string;
  label: string | null;
}

async function jsonRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body?.ok === false) {
    throw new Error(body?.error || `HTTP ${response.status}`);
  }
  return body as T;
}

export function getPassStatus(email: string): Promise<PassStatus> {
  return jsonRequest<PassStatus>(`/api/passes/status?email=${encodeURIComponent(email)}`);
}

export function validatePass(code: string): Promise<PassPreview> {
  return jsonRequest<PassPreview>('/api/passes/validate', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export function redeemPass(code: string, email: string, name?: string): Promise<{
  ok: boolean;
  token: string;
  perfil: { id: string; email: string; name: string | null; rol: PassRole; rolUi: string; access_expires_at: string };
}> {
  return jsonRequest('/api/passes/redeem', {
    method: 'POST',
    body: JSON.stringify({ code, email, name }),
  });
}

export function listPasses(): Promise<{ ok: boolean; data: PassSummary[] }> {
  return jsonRequest('/api/passes/admin');
}

export function createPass(payload: {
  role: PassRole;
  durationDays: number;
  maxUses: number;
  label?: string;
}): Promise<{ ok: boolean; pass: CreatedPass }> {
  return jsonRequest('/api/passes/admin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function revokePass(id: string): Promise<{ ok: boolean }> {
  return jsonRequest(`/api/passes/admin/${encodeURIComponent(id)}/revoke`, { method: 'POST' });
}

export function extendPass(id: string, days: number): Promise<{ ok: boolean; expiresAt: string }> {
  return jsonRequest(`/api/passes/admin/${encodeURIComponent(id)}/extend`, {
    method: 'POST',
    body: JSON.stringify({ days }),
  });
}
