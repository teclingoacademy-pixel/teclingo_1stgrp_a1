import { apiUrl } from './apiConfig';

export interface AccessLevelWeek {
  weekNumber: number;
  fechas?: string | null;
  ejeTematico?: string | null;
  unidadLibro?: string | null;
  kpi?: string | null;
}

export interface AccessLevel {
  code: string;
  name: string;
  cefrTag: string;
  semester: string;
  order: number;
  isPublished: boolean;
  weeks: AccessLevelWeek[];
}

export interface AccessUser {
  id: string;
  name: string;
  email: string;
  role: 'ALUMNO' | 'DOCENTE' | 'DIRECTOR' | string;
  controlNumber: string;
  nivel: string;
  avatar: string;
  active: boolean;
  unlockedCount: number;
  totalWeeks: number;
}

export interface AccessState {
  userId: string;
  levelCode: string;
  weeks: Record<string, boolean>;
  unlockedWeeks: number[];
  blockedWeeks: number[];
}

export interface AccessLogEntry {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  levelCode: string;
  weekNumber: number;
  action: string;
  actorEmail: string | null;
  createdAt: string;
}

export interface AccessSummary {
  lastUnlock: { userName: string; weekNumber: number; levelCode: string; createdAt: string } | null;
  modificationsThisWeek: number;
}

export interface StudentAccess {
  userId: string | null;
  email: string;
  levelCode: string;
  unlockedWeeks: number[];
  blockedWeeks: number[];
}

async function parseApiResponse<T>(resp: Response, fallbackError: string): Promise<T> {
  let res: any = null;
  try {
    res = await resp.json();
  } catch {
    throw new Error(`${fallbackError} (HTTP ${resp.status}: respuesta no JSON del servidor)`);
  }
  if (!resp.ok || !res?.success) {
    throw new Error(res?.error || `${fallbackError} (HTTP ${resp.status})`);
  }
  return res.data as T;
}

export async function fetchAccessLevels(): Promise<{ levels: AccessLevel[] }> {
  const resp = await fetch(apiUrl('/api/access-control/levels'));
  return parseApiResponse<{ levels: AccessLevel[] }>(resp, 'No se pudieron cargar los niveles');
}

export async function fetchAccessUsers(opts: { levelCode?: string; search?: string; role?: string } = {}): Promise<{
  levelCode: string;
  totalWeeks: number;
  users: AccessUser[];
}> {
  const params = new URLSearchParams();
  if (opts.levelCode) params.set('levelCode', opts.levelCode);
  if (opts.search) params.set('search', opts.search);
  if (opts.role) params.set('role', opts.role);
  const qs = params.toString();
  const resp = await fetch(apiUrl(`/api/access-control/users${qs ? `?${qs}` : ''}`));
  return parseApiResponse<{ levelCode: string; totalWeeks: number; users: AccessUser[] }>(
    resp,
    'No se pudo cargar el listado de usuarios',
  );
}

export async function fetchAccessState(userId: string, levelCode: string): Promise<AccessState> {
  const params = new URLSearchParams({ userId, levelCode });
  const resp = await fetch(apiUrl(`/api/access-control/state?${params.toString()}`));
  return parseApiResponse<AccessState>(resp, 'No se pudo cargar el estado de acceso');
}

export async function toggleAccess(payload: {
  userId: string;
  levelCode: string;
  weekNumber: number;
  unlocked: boolean;
}): Promise<AccessState> {
  const resp = await fetch(apiUrl('/api/access-control/toggle'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AccessState>(resp, 'No se pudo actualizar el acceso');
}

export async function bulkAccess(payload: {
  userId: string;
  levelCode: string;
  unlocked: boolean;
}): Promise<AccessState> {
  const resp = await fetch(apiUrl('/api/access-control/bulk'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AccessState>(resp, 'No se pudo actualizar el acceso masivo');
}

export async function fetchAccessLogs(opts: { limit?: number; userId?: string } = {}): Promise<{ logs: AccessLogEntry[] }> {
  const params = new URLSearchParams();
  if (opts.limit) params.set('limit', String(opts.limit));
  if (opts.userId) params.set('userId', opts.userId);
  const qs = params.toString();
  const resp = await fetch(apiUrl(`/api/access-control/logs${qs ? `?${qs}` : ''}`));
  return parseApiResponse<{ logs: AccessLogEntry[] }>(resp, 'No se pudo cargar la bitácora');
}

export async function fetchAccessSummary(): Promise<AccessSummary> {
  const resp = await fetch(apiUrl('/api/access-control/summary'));
  return parseApiResponse<AccessSummary>(resp, 'No se pudo cargar el resumen operativo');
}

export async function fetchStudentAccess(email: string, levelCode = 'S01'): Promise<StudentAccess> {
  const params = new URLSearchParams({ email, levelCode });
  const resp = await fetch(apiUrl(`/api/access-control/student?${params.toString()}`));
  return parseApiResponse<StudentAccess>(resp, 'No se pudieron cargar los permisos del alumno');
}
