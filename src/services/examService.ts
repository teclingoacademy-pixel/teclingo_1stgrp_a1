import { apiUrl } from './apiConfig';

export interface ExamQuestion {
  id: string;
  skill: string;
  itemNumber: number;
  questionType: string;
  instruction?: string;
  questionText: string;
  translationSentence?: string;
  optionsJson: string[];
  explanation?: string;
  vocabularyHint?: string;
  points: number;
  timeLimitSec?: number;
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
  type: string;
  durationMinutes: number;
  totalQuestions: number;
  passingScore: number;
}

export interface GradeResult {
  score: number;
  percentage: number;
  passed: boolean;
  correct: number;
  total: number;
  details: Array<{ id: string; correct: boolean; expected: string; got: string }>;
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
  const res = await resp.json();
  if (!resp.ok || !res?.success) throw new Error(res?.error || 'No se pudo calificar');
  return res.data as GradeResult;
}
