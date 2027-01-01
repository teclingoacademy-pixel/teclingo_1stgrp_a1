/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * folioService.ts
 * Servicio de Folios — API local (Prisma/PostgreSQL)
 * CRUD completo de folios institucionales con firmas digitales
 */

/* ================================================================
   CONFIG
   ================================================================ */

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3000';

export type FolioStatus = 'PENDING' | 'COMPLETED';

export interface FolioData {
  id: string;
  folio_id?: string;
  title: string;
  subject: string;
  content: string;
  date: string;
  sender_name: string;
  sender_email: string;
  assigned_to_ids: string;
  status: FolioStatus;
  created_at: string;
  updated_at: string;
  assignees?: { email: string; name?: string }[];
  signatures?: FolioFirma[];
  evidence?: { id?: string; teacherId?: string; teacherName?: string; fileName: string; fileUrl: string; timestamp?: string }[];
}

export interface FolioFirma {
  id: string;
  folio_id: string;
  teacher_id: string;
  teacher_name: string;
  signature_url: string;
  timestamp: string;
  ip_address: string;
  device: string;
}

export interface CrearFolioResult {
  ok: boolean;
  folio_id?: string;
  folio?: FolioData;
  error?: string;
  mensaje?: string;
}

export interface ObtenerFoliosResult {
  ok: boolean;
  folios: FolioData[];
  count: number;
  error?: string;
}

export interface FirmarFolioResult {
  ok: boolean;
  firma_id?: string;
  folio_id?: string;
  error?: string;
  mensaje?: string;
}

/* ================================================================
   HELPERS
   ================================================================ */

function getUserEmail(): string {
  const direct = localStorage.getItem('teclingo_user_email');
  if (direct) return direct;
  const session = localStorage.getItem('tecnolingo_session');
  if (session) {
    try {
      const parsed = JSON.parse(session);
      if (parsed?.email) return parsed.email;
    } catch { /* noop */ }
  }
  return '';
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('teclingo_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...getAuthHeaders(), ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: (data as any).error || `http_${res.status}`, ...(data as any) } as T;
  return data as T;
}

/* ================================================================
   CRUD
   ================================================================ */

export async function crearFolio(data: {
  folio_code?: string;
  title: string;
  subject: string;
  content: string;
  date?: string;
  assigned_to_ids: string[];
}): Promise<CrearFolioResult> {
  const email = getUserEmail();
  try {
    return await api<CrearFolioResult>('/api/folios', {
      method: 'POST',
      body: JSON.stringify({ ...data, email }),
    });
  } catch (err) {
    console.error('[folioService] crearFolio error:', err);
    return { ok: false, error: 'network_error', mensaje: 'Error de conexión al crear folio' };
  }
}

export async function obtenerFolios(filters?: {
  status?: string;
  search?: string;
  rol?: string;
}): Promise<ObtenerFoliosResult> {
  const email = getUserEmail();
  try {
    const params = new URLSearchParams();
    if (email) params.set('email', email);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.search) params.set('search', filters.search);
    if (filters?.rol) params.set('rol', filters.rol);
    return await api<ObtenerFoliosResult>(`/api/folios?${params.toString()}`);
  } catch (err) {
    console.error('[folioService] obtenerFolios error:', err);
    return { ok: false, folios: [], count: 0, error: 'network_error' };
  }
}

export async function firmarFolio(data: {
  folio_id: string;
  teacher_name: string;
  signature_url: string;
}): Promise<FirmarFolioResult> {
  const email = getUserEmail();
  try {
    return await api<FirmarFolioResult>(`/api/folios/${encodeURIComponent(data.folio_id)}/sign`, {
      method: 'POST',
      body: JSON.stringify({ email, teacher_name: data.teacher_name, signature_url: data.signature_url }),
    });
  } catch (err) {
    console.error('[folioService] firmarFolio error:', err);
    return { ok: false, error: 'network_error', mensaje: 'Error de conexión al firmar' };
  }
}

export async function completarFolio(folioId: string): Promise<{ ok: boolean; error?: string }> {
  const email = getUserEmail();
  try {
    return await api(`/api/folios/${encodeURIComponent(folioId)}/complete`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    console.error('[folioService] completarFolio error:', err);
    return { ok: false, error: 'network_error' };
  }
}

export async function obtenerFirmas(folioId: string): Promise<{ ok: boolean; firmas: FolioFirma[]; count: number }> {
  try {
    const res = await api<ObtenerFoliosResult>(`/api/folios?search=${encodeURIComponent(folioId)}`);
    const folio = res.folios?.find((f: any) => f.id === folioId || f.folio_id === folioId);
    const firmas = (folio?.signatures || []) as any;
    return { ok: true, firmas, count: firmas.length };
  } catch (err) {
    console.error('[folioService] obtenerFirmas error:', err);
    return { ok: false, firmas: [], count: 0 };
  }
}

export async function agregarEvidenciaFolio(data: {
  folio_id: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string;
  fileSize?: number;
}): Promise<{ ok: boolean; error?: string }> {
  const email = getUserEmail();
  try {
    return await api(`/api/folios/${encodeURIComponent(data.folio_id)}/evidence`, {
      method: 'POST',
      body: JSON.stringify({ email, fileName: data.fileName, fileUrl: data.fileUrl, mimeType: data.mimeType, fileSize: data.fileSize }),
    });
  } catch (err) {
    console.error('[folioService] agregarEvidenciaFolio error:', err);
    return { ok: false, error: 'network_error' };
  }
}
