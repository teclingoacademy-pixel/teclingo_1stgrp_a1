import type { ScheduleResponse, ScheduleShift, ScheduleDay, ScheduleBreak } from '../types/schedule';

// Ajusta si tu backend vive en otra URL. En dev suele ser http://localhost:3000
const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';

function authHeaders(): Record<string, string> {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('sessionToken') ||
    '';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers || {}) },
  });
  const text = await res.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
  if (!res.ok) {
    const err: any = new Error(body?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = body?.code;
    throw err;
  }
  return body as T;
}

export const scheduleService = {
  async getSchedule(): Promise<ScheduleShift[]> {
    const data = await req<ScheduleResponse>('/api/schedule');
    return data.shifts;
  },

  async updateDay(dayId: string, patch: Partial<Pick<ScheduleDay, 'enabled' | 'startTime' | 'endTime'>>): Promise<ScheduleDay> {
    const data = await req<{ success: boolean; day: ScheduleDay }>(`/api/schedule/days/${dayId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return data.day;
  },

  async createShift(payload: { name: string; days: Array<Omit<ScheduleDay, 'id' | 'shiftId' | 'breaks'> & { breaks?: Array<Omit<ScheduleBreak, 'id' | 'dayId' | 'sortOrder'>> }> }): Promise<ScheduleShift> {
    const data = await req<{ success: boolean; shift: ScheduleShift }>(`/api/schedule/shifts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.shift;
  },

  async updateShift(shiftId: string, patch: { name?: string; sortOrder?: number }): Promise<ScheduleShift> {
    const data = await req<{ success: boolean; shift: ScheduleShift }>(`/api/schedule/shifts/${shiftId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return data.shift;
  },

  async deleteShift(shiftId: string): Promise<void> {
    await req(`/api/schedule/shifts/${shiftId}`, { method: 'DELETE' });
  },

  async addBreak(dayId: string, brk: { label?: string; startTime: string; endTime: string }): Promise<ScheduleBreak> {
    const data = await req<{ success: boolean; break: ScheduleBreak }>(`/api/schedule/days/${dayId}/breaks`, {
      method: 'POST',
      body: JSON.stringify(brk),
    });
    return data.break;
  },

  async deleteBreak(breakId: string): Promise<void> {
    await req(`/api/schedule/breaks/${breakId}`, { method: 'DELETE' });
  },
};
