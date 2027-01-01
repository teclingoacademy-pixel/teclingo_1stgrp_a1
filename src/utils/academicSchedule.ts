export const ACADEMIC_SHIFTS = [
  { value: 'MATUTINO', label: 'Matutino' },
  { value: 'VESPERTINO', label: 'Vespertino' },
  { value: 'SABATINO', label: 'Sabatino' },
  { value: 'EN_LINEA', label: 'En línea' },
  { value: 'ESPECIAL', label: 'Especial' },
] as const;

export type AcademicShift = typeof ACADEMIC_SHIFTS[number]['value'];
export type SessionsPerDay = number;

export function parseSessionsPerDay(value: string): SessionsPerDay | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(12, Math.floor(n));
}

export interface ShiftScheduleConfig {
  startTime: string;
  endTime: string;
  recessStart: string;
  recessEnd: string;
  sessionsPerDay: SessionsPerDay | null;
  sessionsOverride?: boolean;
  specialHours: boolean;
}

export interface AcademicScheduleConfig {
  sessionDurationMinutes: 50;
  shifts: Partial<Record<AcademicShift, ShiftScheduleConfig>>;
}

const SHIFT_BREAKS: Partial<Record<AcademicShift, Pick<ShiftScheduleConfig, 'recessStart' | 'recessEnd'>>> = {
  MATUTINO: { recessStart: '09:30', recessEnd: '10:00' },
  VESPERTINO: { recessStart: '15:30', recessEnd: '16:00' },
  SABATINO: { recessStart: '09:30', recessEnd: '10:00' },
};

const validTime = (value: unknown): value is string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function createDefaultShiftConfig(shift: AcademicShift): ShiftScheduleConfig {
  const recess = SHIFT_BREAKS[shift];
  return {
    startTime: '',
    endTime: '',
    recessStart: recess?.recessStart || '',
    recessEnd: recess?.recessEnd || '',
    sessionsPerDay: null,
    sessionsOverride: false,
    specialHours: shift === 'EN_LINEA' || shift === 'ESPECIAL',
  };
}

export function createEmptyAcademicScheduleConfig(): AcademicScheduleConfig {
  return { sessionDurationMinutes: 50, shifts: {} };
}

export function normalizeAcademicScheduleConfig(value: unknown): AcademicScheduleConfig {
  const empty = createEmptyAcademicScheduleConfig();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return empty;

  const candidate = value as Record<string, unknown>;
  const rawShifts = candidate.shifts;
  if (!rawShifts || typeof rawShifts !== 'object' || Array.isArray(rawShifts)) return empty;

  const shifts: AcademicScheduleConfig['shifts'] = {};
  for (const { value: shift } of ACADEMIC_SHIFTS) {
    const raw = (rawShifts as Record<string, unknown>)[shift];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const saved = raw as Record<string, unknown>;
    const defaults = createDefaultShiftConfig(shift);
    const specialHours = saved.specialHours === true;
    const sessions = Number(saved.sessionsPerDay);
    shifts[shift] = {
      startTime: validTime(saved.startTime) ? saved.startTime : '',
      endTime: validTime(saved.endTime) ? saved.endTime : '',
      recessStart: specialHours && validTime(saved.recessStart)
        ? saved.recessStart
        : defaults.recessStart,
      recessEnd: specialHours && validTime(saved.recessEnd)
        ? saved.recessEnd
        : defaults.recessEnd,
      sessionsPerDay: Number.isFinite(sessions) && sessions >= 1 ? Math.min(12, Math.floor(sessions)) : null,
      sessionsOverride: saved.sessionsOverride === true,
      specialHours,
    };
  }

  return { sessionDurationMinutes: 50, shifts };
}

export function defaultRecessForShift(
  shift: string | null | undefined
): Pick<ShiftScheduleConfig, 'recessStart' | 'recessEnd'> | null {
  const normalized = String(shift || '').trim().toUpperCase();
  const entry = SHIFT_BREAKS[normalized as AcademicShift];
  return entry ? { ...entry } : null;
}

export function buildTimeOptions(startHour = 5, endHour = 23, stepMinutes = 15): string[] {
  const options: string[] = [];
  for (let minutes = startHour * 60; minutes <= endHour * 60; minutes += stepMinutes) {
    options.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
  }
  return options;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

// Semestres oficiales TecNM 2026-2027 (calendario oficial)
const SEMESTER_STARTS = [
  { start: Date.UTC(2026, 7, 24), end: Date.UTC(2026, 11, 11) }, // Ago-Dic 2026
  { start: Date.UTC(2027, 0, 25), end: Date.UTC(2027, 4, 28) },  // Ene-Jun 2027
] as const;

const VACATIONS = [
  [Date.UTC(2026, 11, 21), Date.UTC(2027, 0, 5)], // invierno
  [Date.UTC(2027, 2, 22), Date.UTC(2027, 3, 2)],  // primavera
  [Date.UTC(2027, 6, 5), Date.UTC(2027, 7, 2)],   // verano
] as const;

const INHABILES = new Set([
  // Ago-Dic 2026
  '2026-09-16',
  '2026-11-02',
  '2026-11-16',
  '2026-12-25',
  // Ene-Jun 2027
  '2027-01-01',
  '2027-02-01',
  '2027-03-15',
  '2027-05-05',
  '2027-05-10',
]);

function getSemesterStartFor(dayUtc: number): number | null {
  for (const sem of SEMESTER_STARTS) {
    if (dayUtc >= sem.start && dayUtc <= sem.end) return sem.start;
  }
  return null;
}

function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function utcDateValue(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getEffectiveWeekNumber(date: Date): number | null {
  const currentDay = utcDateValue(date);
  const semesterStart = getSemesterStartFor(currentDay);
  if (semesterStart === null) return null;
  if (VACATIONS.some(([start, end]) => currentDay >= start && currentDay <= end)) return null;

  const calendarWeek = Math.floor((currentDay - semesterStart) / WEEK_MS);
  const calendarWeekStart = semesterStart + calendarWeek * WEEK_MS;
  const calendarWeekEnd = calendarWeekStart + WEEK_MS - DAY_MS;
  if (VACATIONS.some(([start, end]) => calendarWeekStart <= end && calendarWeekEnd >= start)) {
    return null;
  }
  const skippedWeeks = VACATIONS.reduce((count, [start, end]) => {
    if (start < semesterStart) return count;
    const vacationWeek = Math.floor((start - semesterStart) / WEEK_MS);
    const vacationWeekCount = Math.ceil((end - start + DAY_MS) / WEEK_MS);
    return count + (calendarWeek >= vacationWeek + vacationWeekCount ? vacationWeekCount : 0);
  }, 0);
  const effectiveWeek = calendarWeek + 1 - skippedWeeks;
  return effectiveWeek >= 1 && effectiveWeek <= 16 ? effectiveWeek : null;
}

export function isTecNMInstructionalDay(date: Date): boolean {
  const key = localDateKey(date);
  return !INHABILES.has(key) && !VACATIONS.some(([start, end]) => {
    const day = utcDateValue(date);
    return day >= start && day <= end;
  });
}

export function getPlanningSessionsForDate<T extends { semana: number | null; sesion: string | null; order: number }>(
  lessons: T[],
  date: Date,
  sessionsPerDay: number | null | undefined
): T[] {
  const weekNumber = getEffectiveWeekNumber(date);
  if (!weekNumber || !isTecNMInstructionalDay(date) || !sessionsPerDay) return [];
  const sessionOrder: Record<string, number> = { A: 1, B: 2, C: 3 };

  return lessons
    .filter((lesson) => lesson.semana === weekNumber)
    .sort((a, b) => {
      const aSession = sessionOrder[String(a.sesion || '').trim().toUpperCase()] || 99;
      const bSession = sessionOrder[String(b.sesion || '').trim().toUpperCase()] || 99;
      return aSession - bSession || a.order - b.order;
    })
    .slice(0, Math.min(12, Math.max(1, sessionsPerDay)));
}
