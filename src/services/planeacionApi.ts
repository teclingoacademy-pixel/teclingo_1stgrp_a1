/**
 * Cliente de planeación, libro digital y calificaciones alineadas (PostgreSQL).
 * Todos los datos provienen del backend Express/Prisma; sin mocks ni hardcodeo.
 */

import { apiUrl } from './apiConfig';
import {
  getEffectiveWeekNumber,
  getPlanningSessionsForDate,
  isTecNMInstructionalDay,
} from '../utils/academicSchedule';

export interface SemanaPlaneacion {
  id: string;
  mallaWeekId: string | null;
  studyWeekId: string | null;
  weekNumber: number;
  levelCode?: string;
  title?: string | null;
  shortTitle?: string | null;
  phase?: string | null;
  mcer?: string | null;
  grammarFocus?: string | null;
  isExamWeek?: boolean;
  isClosingWeek?: boolean;
  isVacation?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  sessionsCount?: number;
  sessions?: Array<{
    id: string;
    sessionNumber: number;
    date: string | null;
    durationMinutes: number;
    type: string;
    lessonId: string | null;
    examType: string | null;
    title: string | null;
    description: string | null;
  }>;
  fechas?: string;
  ejeTematico?: string;
  unidadLibro?: string;
  paginas?: string;
  kpi?: string;
  horasJson?: unknown;
  lessonIds: string[];
  lessons?: Array<{ id: string; order: number; title: string; temaPrincipal?: string | null; duracionMin?: number | null }>;
}

export interface SemestrePlaneacion {
  id: string;
  code: string;
  name: string;
  order: number;
  cefrTag: string;
  levelCode?: string;
  skills: Array<{
    id?: string;
    skill: string;
    order: number;
    name: string;
    englishName?: string;
    iconKey?: string;
    kpi: string;
    accreditation?: string;
    description?: string;
  }>;
  weeks: SemanaPlaneacion[];
  counts?: Record<string, number>;
}

export interface DetalleSemestre extends SemestrePlaneacion {
  studyLevelId: string | null;
  lessons: Array<{
    id: string;
    order: number;
    title: string;
    level: string;
    semana: number | null;
    sesion: string | null;
    temaPrincipal: string | null;
    duracionMin: number | null;
    weekId: string | null;
    _count?: Record<string, number>;
  }>;
  grammarTopics: TemaGramatica[];
  counts: Record<string, number>;
  weekNumbers: number[];
}

export interface TemaGramatica {
  id: string;
  title: string;
  titleEn: string;
  mcer: string;
  category: string;
  summary: string;
  explanation?: string;
  structure?: string;
  keywords?: string[];
  examples?: Array<{ id: string; topicId?: string; order: number; en: string; es: string; note?: string | null }>;
}

export interface LibroDigitalLesson {
  id: string;
  order: number;
  level: string;
  title: string;
  description?: string | null;
  semana: number | null;
  sesion: string | null;
  temaPrincipal: string | null;
  duracionMin: number | null;
  weekId: string | null;
  semesterId: string | null;
  week: {
    id: string;
    weekNumber: number;
    phase: string | null;
    fechas: string;
    ejeTematico: string;
    unidadLibro: string;
    paginas: string;
    kpi: string;
    horasJson: unknown;
    levelCode: string;
    cefrTag: string;
  } | null;
  mallaWeeks: Array<{ id: string; weekNumber: number; levelCode: string; title: string | null; grammarFocus: string | null }>;
  texts: Array<{
    id: string; lessonId: string; title: string; content: string; translation?: string | null;
    wordCount: number; difficulty: number; timeAudioSec: number; vocabList: string[];
    verbsList: string[]; perfil: string; fase: string; parrafos: number;
  }>;
  teacherScript: {
    id: string; lessonId: string; title: string; content: string; contentEn?: string | null; duration: number;
  } | null;
  theorySections: Array<{ id: string; lessonId: string; order: number; title: string; text: string }>;
  quickVocab: Array<{ id: string; lessonId: string; order: number; word: string; translation: string }>;
  grammarTips: Array<{ id: string; lessonId: string; title: string; rule: string; commonMistake?: string | null; examples: unknown }>;
  curriculum: {
    id: string; lessonId: string; order: number; classCode: string; topic: string;
    description: string; level: string; grammarFocus: string; vocabFocus: string[];
    keyStructures: string[]; suggestedPrompt: string;
  } | null;
  grammarTopics: TemaGramatica[];
  knowledgeMap: { raw: string[]; vocabTopics: string[] } | null;
  exercisesCount: number;
}

export interface LibroDigitalResponse {
  filters: { semesterId: string | null; weekId: string | null; lessonId: string | null };
  semester: { id: string; code: string; name: string; cefrTag: string; levelCode: string } | null;
  week: SemanaPlaneacion | null;
  lessons: LibroDigitalLesson[];
  grammarTopics: TemaGramatica[];
  counts: Record<string, number>;
}

export interface ContextoCalificacion {
  student: {
    id: string; email: string; name: string | null; role: string;
    studentProfile: Record<string, unknown> | null;
    groups: Array<{ id: string; role: string; nombre: string; grupo: string; nivel: string }>;
  };
  planeacion: {
    semesterId: string | null;
    code: string | null;
    name: string | null;
    cefrTag: string | null;
    levelCode: string | null;
    semesters?: Array<{ id: string; code: string; name: string; order: number; cefrTag: string; skills: Array<{ id: string; skill: string; name: string; kpi: string }> }>;
    weeks: Array<{ weekNumber: number; mallaWeekId?: string | null; studyWeekId?: string | null; title: string; ejeTematico?: string; lessonIds: string[]; [k: string]: unknown }>;
    lessons: Array<{ id: string; title: string; order: number; weekNumber: number | null; [k: string]: unknown }>;
  };
  progreso: {
    userProgress: Array<Record<string, unknown>>;
    submissions: Array<Record<string, unknown>>;
    examResults: Array<Record<string, unknown>>;
    gradeRecords: Array<Record<string, unknown>>;
  };
  resumen: {
    totalLessons: number;
    completedLessons: number;
    progressEntries: number;
    totalSubmissions: number;
    correctSubmissions: number;
    accuracyPct: number;
    examResultsCount: number;
    bySkill: Record<string, { attempts: number; correct: number; accuracyPct: number; score10: number }>;
    porSemana: Array<Record<string, unknown>>;
    aiContext: {
      semesterId: string | null; semesterCode: string | null; levelCode: string | null;
      weekNumbers: number[]; lessonIds: string[]; studentId: string; studentEmail: string;
    };
  };
}

export function obtenerSemanaEfectiva(fecha: Date): number | null {
  return getEffectiveWeekNumber(fecha);
}

export function obtenerSesionesPlaneacionDelDia<T extends {
  semana: number | null;
  sesion: string | null;
  order: number;
}>(lecciones: T[], fecha: Date, sesionesPorDia: number | null | undefined): T[] {
  return getPlanningSessionsForDate(lecciones, fecha, sesionesPorDia);
}

export function esDiaLectivoTecNM(fecha: Date): boolean {
  return isTecNMInstructionalDay(fecha);
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(apiUrl(path));
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || `Error ${res.status} al consultar ${path}`);
  }
  return json.data as T;
}

export function obtenerSemestresPlaneacion(email?: string | null): Promise<SemestrePlaneacion[]> {
  const query = email ? `?email=${encodeURIComponent(email)}` : '';
  return getJson<SemestrePlaneacion[]>(`/api/planeacion/semestres${query}`);
}

export function obtenerDetalleSemestre(semesterId: string, email?: string | null): Promise<DetalleSemestre> {
  const params = new URLSearchParams();
  if (email) params.set('email', email);
  const query = params.toString() ? `?${params.toString()}` : '';
  return getJson<DetalleSemestre>(`/api/planeacion/semestre/${encodeURIComponent(semesterId)}${query}`);
}

export function obtenerLibroDigital(
  filters: { semesterId?: string | null; weekId?: string | null; lessonId?: string | null },
  email?: string | null
): Promise<LibroDigitalResponse> {
  const params = new URLSearchParams();
  if (filters.semesterId) params.set('semesterId', filters.semesterId);
  if (filters.weekId) params.set('weekId', filters.weekId);
  if (filters.lessonId) params.set('lessonId', filters.lessonId);
  if (email) params.set('email', email);
  return getJson<LibroDigitalResponse>(`/api/libro-digital?${params.toString()}`);
}

export function obtenerContextoCalificacion(studentId: string, email?: string | null): Promise<ContextoCalificacion> {
  const query = email ? `?email=${encodeURIComponent(email)}` : '';
  return getJson<ContextoCalificacion>(`/api/calificaciones/planeacion/${encodeURIComponent(studentId)}${query}`);
}

export async function evaluarConPlaneacion(payload: {
  studentId: string;
  email?: string | null;
  groupId?: string;
  period?: string;
  persist?: boolean;
}) {
  const res = await fetch(apiUrl('/api/calificaciones/planeacion/evaluar'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `Error ${res.status} al evaluar con planeación`);
  }
  return json.data as {
    student: ContextoCalificacion['student'];
    evaluation: { scores: Record<string, number>; finalScore: number; progressPct: number; riskStatus: string; aiBreakdown: Record<string, unknown> };
    saved: boolean;
    gradeRecord: Record<string, unknown> | null;
    changed: boolean;
    lastEvaluatedAt: string | null;
  };
}

export interface EvaluacionExamenResultado {
  examResultId: string;
  exam: { id: string; title: string; code: string };
  student: { id: string; email: string; name: string | null };
  evaluation: {
    scores: Record<string, number>;
    finalScore: number;
    percentage: number;
    passed: boolean;
    riskStatus: string;
    aiBreakdown: Record<string, unknown>;
  };
  saved: boolean;
  changed: boolean;
  examResult: Record<string, unknown> | null;
}

export async function evaluarExamenConPlaneacion(payload: {
  examResultId?: string;
  studentId?: string;
  email?: string | null;
  groupId?: string;
  persist?: boolean;
}) {
  const res = await fetch(apiUrl('/api/calificaciones/examen/evaluar'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `Error ${res.status} al evaluar el examen`);
  }
  return json.data as EvaluacionExamenResultado;
}
