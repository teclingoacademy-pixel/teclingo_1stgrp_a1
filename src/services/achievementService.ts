import { apiUrl } from './apiConfig';

export type AchievementCategory = 'TEACHER' | 'PLANET' | 'HISTORY' | 'STUDENT';
export type AchievementAccent = 'green' | 'cyan' | 'orange' | 'purple';

export interface AchievementRecord {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  value: string;
  iconName: 'Zap' | 'Star' | 'Trophy' | 'Leaf' | 'Medal' | 'Sparkles' | 'History' | 'Award';
  accent: AchievementAccent;
  isLeader: boolean;
  studentName: string;
  studentEmail: string;
  grantedByEmail: string;
  createdAt: string;
}

export interface StudentOption {
  name: string;
  email: string;
}

export interface GrantAchievementInput {
  studentEmail: string;
  title: string;
  description: string;
  value: string;
  iconName: string;
  accent: string;
  isLeader: boolean;
  grantedByEmail: string;
}

function formatDate(iso: string): string {
  if (!iso) return 'HOY';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'HOY';
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return 'HOY';
  if (days === 1) return 'AYER';
  if (days < 7) return `HACE ${days} DÍAS`;
  return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
}

function normalize(record: any): AchievementRecord {
  return {
    id: String(record.id),
    category: (record.category || 'STUDENT') as AchievementCategory,
    title: String(record.title || ''),
    description: String(record.description || ''),
    value: String(record.value || ''),
    iconName: (record.iconName || 'Award') as AchievementRecord['iconName'],
    accent: (record.accent || 'green') as AchievementAccent,
    isLeader: Boolean(record.isLeader),
    studentName: String(record.studentName || ''),
    studentEmail: String(record.studentEmail || ''),
    grantedByEmail: String(record.grantedByEmail || ''),
    createdAt: formatDate(record.createdAt),
  };
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.error || `HTTP ${response.status}`);
  }
  return payload as T;
}

export async function obtenerLogrosDelAlumno(email: string): Promise<AchievementRecord[]> {
  try {
    const params = new URLSearchParams({ email: email.toLowerCase().trim() });
    const payload = await requestJson<{ success: boolean; data: any[] }>(apiUrl(`/api/achievements?${params}`));
    return (payload.data || []).map(normalize);
  } catch (error) {
    console.error('[achievementService] Error al obtener logros:', error);
    return [];
  }
}

export async function obtenerTodosLosLogros(): Promise<AchievementRecord[]> {
  const payload = await requestJson<{ success: boolean; data: any[] }>(apiUrl('/api/achievements?all=1'));
  return (payload.data || []).map(normalize);
}

export async function obtenerEstudiantes(): Promise<StudentOption[]> {
  const payload = await requestJson<{ ok: boolean; usuarios: Array<{ nombre?: string; email?: string; status?: string }> }>(apiUrl('/api/users-list?filtro=ALUMNO'));
  return (payload.usuarios || [])
    .filter((user) => Boolean(user.email) && user.status !== 'SUSPENDED')
    .map((user) => ({ name: user.nombre || user.email || '', email: user.email || '' }));
}

export async function otorgarLogro(input: GrantAchievementInput): Promise<AchievementRecord> {
  const payload = await requestJson<{ success: boolean; data: any }>(apiUrl('/api/achievements'), {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return normalize(payload.data);
}

export async function revocarLogro(id: string, grantedByEmail: string): Promise<void> {
  await requestJson(apiUrl(`/api/achievements/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    body: JSON.stringify({ grantedByEmail }),
  });
}
