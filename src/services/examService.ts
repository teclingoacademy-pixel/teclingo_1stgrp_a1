import { apiUrl } from './apiConfig';

export interface ExamQuestion {
  id: string;
  skill: string;
  itemNumber: number;
  questionType: string;
  builderType?: string;
  instruction?: string;
  questionText: string;
  translationSentence?: string;
  optionsJson: string[];
  correctAnswer?: string;
  explanation?: string;
  vocabularyHint?: string;
  points: number;
  timeLimitSec?: number;
  precisionThreshold?: number;
  difficulty?: number;
  audioTTS?: any;
  audioUI?: string;
  uiDisplay?: string;
  voz?: string;
  acceptedAnswers?: string[];
}

export interface ExamInfo {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  type: string;
  durationMinutes: number;
  totalQuestions: number;
  passingScore: number;
  passingPercentage?: number;
  isCustom?: boolean;
  targetGroupId?: string | null;
}

export interface GradeResult {
  score: number;
  percentage: number;
  passed: boolean;
  passingScore?: number;
  passingPercentage?: number;
  correct: number;
  total: number;
  earnedPoints?: number;
  totalPoints?: number;
  details: Array<{
    id: string;
    questionText?: string;
    correct: boolean;
    expected: string;
    got: string;
    points?: number;
    earnedPoints?: number;
    type?: string;
    keywordScore?: number;
    precisionThreshold?: number;
  }>;
}

export type BuilderQuestionType = 'multiple-choice' | 'true-false' | 'fill-blanks' | 'speaking';

export interface BuilderQuestion {
  id: string;
  exerciseId?: string | null;
  type: BuilderQuestionType | string;
  question: string;
  options: string[];
  correctAnswer: string;
  points: number;
  timeLimit?: string;
  timeLimitSec?: number;
  precisionThreshold?: number;
  instruction?: string;
  skill?: string;
  acceptedAnswers?: string[];
  sourceExerciseId?: string;
  lessonId?: string;
  lessonTitle?: string;
  sourceQuestionType?: string;
}

export interface BuilderExam {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  type: string;
  isCustom: boolean;
  isPublished: boolean;
  semesterCode?: string | null;
  semesterLabel?: string | null;
  weekNumber?: number | null;
  weekNumbers?: number[];
  targetGroupId?: string | null;
  targetGroupCode?: string | null;
  targetGroupLabel?: string | null;
  durationMinutes: number;
  totalQuestions: number;
  questionCount?: number;
  totalPoints?: number;
  passingScore: number;
  passingPercentage?: number;
  createdByEmail?: string | null;
  createdAt?: string;
  updatedAt?: string;
  distributedAt?: string | null;
  questions?: BuilderQuestion[];
}

export interface GenerateExamParams {
  semesterCode?: string;
  semester?: string;
  weekNumbers?: number[];
  weekNumber?: number;
  targetGroupId?: string | null;
  questionCount?: number;
  types?: BuilderQuestionType[] | string[];
  difficulty?: string;
  topic?: string;
  instructions?: string;
  totalPoints?: number;
  existingQuestions?: Array<{ question: string }>;
}

export interface GenerateExamResponse {
  title: string;
  description: string;
  questions: BuilderQuestion[];
  meta: {
    provider: string;
    providersUsed?: string[];
    model: string;
    modelsUsed?: string[];
    requestedCount: number;
    generatedCount: number;
    totalPoints: number;
    warning?: string;
    semesterCode?: string;
    semesterLabel?: string;
    weekNumbers?: number[];
    targetGroupId?: string | null;
    groupLabel?: string;
    diagnosisFocus?: string;
    durationMs?: number;
  };
}

export interface SaveExamPayload {
  title: string;
  description?: string | null;
  semesterCode?: string | null;
  semester?: string | null;
  weekNumbers?: number[];
  weekNumber?: number | null;
  targetGroupId?: string | null;
  durationMinutes?: number;
  passingScore?: number | null;
  passingPercentage?: number | null;
  isPublished: boolean;
  questions: Array<Omit<BuilderQuestion, 'id'> & { id?: string }>;
}

export interface GroupDiagnosisData {
  groupId: string | null;
  name: string;
  hasData: boolean;
  hasGrades: boolean;
  sampleSize: number;
  gradedCount: number;
  attendanceSamples: number;
  avgGradePct: number | null;
  writtenPct: number | null;
  attendancePct: number | null;
  skillsPct: Record<string, number | null>;
  criticalCount: number;
  focusArea: string;
  source: string;
}

export interface ExamGroupOption {
  id: string;
  codeId: string;
  nombre: string;
  grupo: string;
  nivel: string;
  turno?: string;
  status: string;
  alumnosInscritos: number;
  activeMembers: number;
  label: string;
}

export interface ExamSemesterOption {
  code: string;
  label: string;
  order: number;
  cefrTag?: string | null;
  name: string;
  hasDbWeeks: boolean;
  mallaWeeksCount: number;
  weeks: Array<{
    weekNumber: number;
    fechas?: string | null;
    ejeTematico?: string | null;
    unidadLibro?: string | null;
    kpi?: string | null;
    horasJson?: any;
  }>;
}

export interface ExamBuilderOptions {
  groups: ExamGroupOption[];
  semesters: ExamSemesterOption[];
  diagnoses: Record<string, GroupDiagnosisData>;
  selectedDiagnosis: GroupDiagnosisData;
}

export interface ExamBankWeekDetail {
  weekNumber: number;
  fechas?: string | null;
  ejeTematico?: string | null;
  unidadLibro?: string | null;
  kpi?: string | null;
  grammarFocus?: string | null;
  title?: string | null;
  mcer?: string | null;
  horas?: any;
}

export interface ExamBankResponse {
  semester: { code: string; label: string; cefrTag?: string; mcerLevel?: string; levelName?: string };
  weekNumber: number;
  weeksDetail: ExamBankWeekDetail[];
  lessons: Array<{ id: string; title: string; tema?: string | null; semana?: number }>;
  bankQuestions: BuilderQuestion[];
  totalAvailable: number;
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

export async function getExamQuestions(idOrCode: string): Promise<{ exam: ExamInfo; questions: ExamQuestion[] }> {
  const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(idOrCode)}/questions`));
  const res = await resp.json();
  if (!resp.ok || !res?.success) throw new Error(res?.error || 'No se pudo cargar el examen');
  return { exam: res.data.exam, questions: res.data.questions };
}

export async function gradeExam(
  idOrCode: string,
  email: string,
  answers: Record<string, string>,
): Promise<GradeResult> {
  const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(idOrCode)}/grade`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, answers }),
  });
  return parseApiResponse<GradeResult>(resp, 'No se pudo calificar el examen');
}

export async function generateExamWithAI(params: GenerateExamParams): Promise<GenerateExamResponse> {
  const resp = await fetch(apiUrl('/api/exams/generate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<GenerateExamResponse>(resp, 'La IA no pudo generar el examen');
}

export async function saveExam(payload: SaveExamPayload, examId?: string | null): Promise<BuilderExam> {
  const url = examId
    ? apiUrl(`/api/exams/${encodeURIComponent(examId)}`)
    : apiUrl('/api/exams');
  const resp = await fetch(url, {
    method: examId ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<BuilderExam>(resp, examId ? 'No se pudo actualizar el examen' : 'No se pudo guardar el examen');
}

export async function fetchBuilderExams(opts: { includeDrafts?: boolean } = {}): Promise<BuilderExam[]> {
  const params = new URLSearchParams();
  params.set('scope', 'custom');
  if (opts.includeDrafts !== false) params.set('includeDrafts', 'true');
  const resp = await fetch(apiUrl(`/api/exams?${params.toString()}`));
  return parseApiResponse<BuilderExam[]>(resp, 'No se pudo cargar el historial de exámenes desde PostgreSQL');
}

export async function fetchBuilderExam(idOrCode: string): Promise<BuilderExam> {
  const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(idOrCode)}`));
  return parseApiResponse<BuilderExam>(resp, 'No se pudo cargar el examen desde PostgreSQL');
}

export async function deleteBuilderExam(idOrCode: string): Promise<{ deletedId: string; code: string }> {
  const resp = await fetch(apiUrl(`/api/exams/${encodeURIComponent(idOrCode)}`), {
    method: 'DELETE',
  });
  return parseApiResponse<{ deletedId: string; code: string }>(resp, 'No se pudo eliminar el examen');
}

export async function fetchExamBuilderOptions(groupId?: string | null): Promise<ExamBuilderOptions> {
  const qs = groupId && groupId !== 'all' ? `?groupId=${encodeURIComponent(groupId)}` : '';
  const resp = await fetch(apiUrl(`/api/exams/builder/options${qs}`));
  return parseApiResponse<ExamBuilderOptions>(resp, 'No se pudieron cargar opciones del Test Maker');
}

export async function fetchExamBank(semesterCode: string, weekNumber: number): Promise<ExamBankResponse> {
  const params = new URLSearchParams({
    semesterCode: semesterCode || 'S01',
    weekNumber: String(weekNumber || 1),
  });
  const resp = await fetch(apiUrl(`/api/exams/builder/bank?${params.toString()}`));
  return parseApiResponse<ExamBankResponse>(resp, 'No se pudo cargar el banco curricular');
}
