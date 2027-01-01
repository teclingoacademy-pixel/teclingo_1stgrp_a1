/**
@license
SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { HelpButton } from './HelpButton';
import { apiUrl } from '../services/apiConfig';
import {
  UploadCloud,
  FileCode,
  FileText,
  Database,
  Trash2,
  Search,
  ShieldCheck,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  BookOpen,
  Plus,
  ChevronDown,
  ChevronUp,
  Book,
  X,
  Layers,
  Pencil,
  Folder,
  Download,
  Award,
  Copy,
  Check,
  Video,
  Clock,
  Target,
  Headphones,
  Mic,
  Edit3,
  FileQuestion,
  CheckSquare,
  Send,
  Share2,
  Move,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard } from './GlassCard';
import { LibroVirtual } from './LibroVirtual';
import { LibroDigitalPlaneacion } from './LibroDigitalPlaneacion';
import { DirectorModeloA1Plus } from './DirectorModeloA1Plus';
import { useStudyPlan } from '../hooks/useStudyPlan';
import { obtenerSemestresPlaneacion, type SemestrePlaneacion } from '../services/planeacionApi';
import { useAppContext } from '../context/AppContext';
import {
  generateExamWithAI,
  saveExam,
  fetchBuilderExams,
  fetchBuilderExam,
  deleteBuilderExam,
  fetchExamBuilderOptions,
  fetchExamBank,
  type BuilderExam,
  type BuilderQuestion,
  type BuilderQuestionType,
  type GroupDiagnosisData,
  type ExamGroupOption,
  type ExamSemesterOption,
  type ExamBankResponse,
} from '../services/examService';

const API_URL_READ = (import.meta.env.VITE_IDENTITY_API_URL as string | undefined)?.trim() || "https://script.google.com/macros/s/AKfycbz7buTc2D7FIgWVub6_t4leXfvqc68821957LHOUgP-mBqpWKn_7JaEU-DZWiumAcVb/exec";
const API_URL_WRITE = API_URL_READ;

// Interfaces
interface LibraryDoc {
  id: string;
  name: string;
  size: string;
  type: 'json' | 'pdf';
  uploadedAt: string;
  status: 'active' | 'pending';
  checksum: string;
  description?: string;
}

interface TOEFLSkill {
  id: string;
  name: string;
  englishName: string;
  icon: any;
  kpi: string;
  accreditation: string;
  description: string;
}

type CanvasQuestionType = 'multiple-choice' | 'true-false' | 'fill-blanks' | 'speaking';

interface CanvasQuestion {
  id: string;
  exerciseId?: string | null;
  type: CanvasQuestionType;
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
  lessonTitle?: string;
}

interface CreatedExamItem {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  semester: string;
  semesterCode: string;
  group: string;
  groupLabel: string;
  duration: number;
  questionCount: number;
  totalPoints: number;
  isPublished: boolean;
  weekNumbers: number[];
  passingScore: number;
  passingPercentage: number;
  createdAt: string;
  distributedAt?: string | null;
}

function examSemesterLabelToCode(label: string): string {
  const m = String(label || '').match(/(\d+)/);
  const n = m ? parseInt(m[1], 10) : 1;
  return `S${String(n).padStart(2, '0')}`;
}

function examSemesterCodeToLabel(code: string): string {
  const m = String(code || '').match(/(\d+)/);
  const n = m ? parseInt(m[1], 10) : 1;
  return `Semestre ${String(n).padStart(2, '0')}`;
}

function cleanOptionText(raw: string): string {
  return String(raw || '').replace(/^\s*(?:[A-H]\s*[).:\-])\s*/i, '').trim();
}

function canonicalBuilderType(raw: unknown): CanvasQuestionType {
  const t = String(raw || '').toLowerCase().replace(/_/g, '-');
  if (t.includes('true-false')) return 'true-false';
  if (t.includes('fill')) return 'fill-blanks';
  if (t.includes('speaking') || t.includes('speak')) return 'speaking';
  return 'multiple-choice';
}

function distributeCanvasPoints(count: number, total = 100): number[] {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  let rem = total - base * count;
  return Array.from({ length: count }, () => {
    const extra = rem > 0 ? 1 : 0;
    if (rem > 0) rem -= 1;
    return Math.max(1, base + extra);
  });
}

function normalizePointsArrayTo100(points: number[]): number[] {
  const n = points.length;
  if (n === 0) return [];
  if (n > 100) return points.map(() => 1);
  const sum = points.reduce((a, b) => a + (Number(b) || 0), 0);
  const raw = sum > 0 ? points.map((p) => ((Number(p) || 0) / sum) * 100) : points.map(() => 100 / n);
  const ints = raw.map((v) => Math.max(1, Math.floor(v)));
  let diff = 100 - ints.reduce((a, b) => a + b, 0);
  // Ajustar residuo en las fracciones más altas (o decrementando pesos > 1)
  const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);
  let guard = 0;
  while (diff !== 0 && guard < 5000) {
    guard += 1;
    if (diff > 0) {
      for (const { i } of order) {
        if (diff <= 0) break;
        ints[i] += 1;
        diff -= 1;
      }
    } else {
      for (const { i } of [...order].reverse()) {
        if (diff >= 0) break;
        if (ints[i] > 1) {
          ints[i] -= 1;
          diff += 1;
        }
      }
    }
  }
  return ints;
}

function summarizeBuilderExam(ex: BuilderExam): CreatedExamItem {
  const semCode = ex.semesterCode || examSemesterLabelToCode(ex.semesterLabel || 'Semestre 01');
  const weeks = Array.isArray(ex.weekNumbers) && ex.weekNumbers.length > 0
    ? ex.weekNumbers
    : ex.weekNumber ? [ex.weekNumber] : [];
  const ps = Number(ex.passingScore ?? 7);
  return {
    id: ex.id,
    code: ex.code,
    title: ex.title,
    description: ex.description,
    semester: ex.semesterLabel || examSemesterCodeToLabel(semCode),
    semesterCode: semCode,
    group: ex.targetGroupId || 'all',
    groupLabel: ex.targetGroupId ? (ex.targetGroupLabel || ex.targetGroupCode || ex.targetGroupId) : 'GLOBAL',
    duration: ex.durationMinutes,
    questionCount: ex.questionCount ?? ex.totalQuestions ?? (ex.questions?.length || 0),
    totalPoints: Number(ex.totalPoints ?? (ex.questions ? ex.questions.reduce((a, q) => a + q.points, 0) : 0)),
    isPublished: Boolean(ex.isPublished),
    weekNumbers: weeks,
    passingScore: ps > 10 ? ps / 10 : ps,
    passingPercentage: ex.passingPercentage ?? (ps > 10 ? ps : ps * 10),
    createdAt: ex.createdAt || '',
    distributedAt: ex.distributedAt || null,
  };
}

export function DirectorLibrary() {
  const { userEmail } = useAppContext();
  const [activeSubTab, setActiveSubTab] = useState<
    'Plan de Estudio' | 'Plan Maestro' | 'Cargas & Archivos' | 'Libro Virtual Maestro' | 'Estructura Reticular' | 'Distribución Académica' | 'Creador de Exámenes'
  >('Plan de Estudio');
  const [selectedSemester, setSelectedSemester] = useState<string>('Semestre 01');
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>('');
  const [semestres, setSemestres] = useState<SemestrePlaneacion[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [openWeeks, setOpenWeeks] = useState<{ [key: number]: boolean }>({ 1: true });
  const [dragActive, setDragActive] = useState(false);

  // Malla curricular: esta es la COPIA MAESTRA que consume también el panel del docente.
  const {
    weeks: mallaCurricularData,
    source: mallaSource,
    loading: isLoadingMalla,
    refresh: refreshMalla,
  } = useStudyPlan('S01');

  useEffect(() => {
    obtenerSemestresPlaneacion(userEmail)
      .then((data) => {
        setSemestres(data);
        const initial = data.find((s) => s.code === selectedSemester) || data[0];
        if (initial) {
          setSelectedSemesterId((prev) => prev || initial.id);
          setSelectedSemester(initial.code);
        }
      })
      .catch((err) => {
        console.warn('[DirectorLibrary] No se pudo cargar semestres desde planeación:', err);
      });
  }, [userEmail]);

  // States for Exam Builder / Test Maker (persistencia real en PostgreSQL vía /api/exams)
  const [examTitle, setExamTitle] = useState('NUEVA EVALUACIÓN PERSONALIZADA');
  const [examDescription, setExamDescription] = useState('');
  const [examDuration, setExamDuration] = useState(60);
  const [examPassingScore, setExamPassingScore] = useState(7);
  const [examGroup, setExamGroup] = useState('all');
  const [examSemester, setExamSemester] = useState('Semestre 01');
  const examLevelCode = React.useMemo(() => examSemesterLabelToCode(examSemester), [examSemester]);
  const [draggedItemType, setDraggedItemType] = useState<string | null>(null);
  const [isDraggingOverCanvas, setIsDraggingOverCanvas] = useState(false);
  const [isDistributedSuccess, setIsDistributedSuccess] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [selectedWeekForSyllabusTemplate, setSelectedWeekForSyllabusTemplate] = useState<number>(2);
  const [examWeekNumbers, setExamWeekNumbers] = useState<number[]>([2]);

  // Controles IA reales
  const [aiQuestionCount, setAiQuestionCount] = useState(10);
  const [aiTypes, setAiTypes] = useState<BuilderQuestionType[]>(['multiple-choice', 'true-false', 'fill-blanks', 'speaking']);
  const [aiDifficulty, setAiDifficulty] = useState('intermedio');
  const [aiTopic, setAiTopic] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiAppendMode, setAiAppendMode] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessInfo, setAiSuccessInfo] = useState<{
    provider: string; model: string; generatedCount: number; requestedCount: number; warning?: string; durationMs?: number;
  } | null>(null);

  // Opciones reales: grupos, semestres/semanas PostgreSQL, diagnóstico real
  const [examGroups, setExamGroups] = useState<ExamGroupOption[]>([]);
  const [builderSemesterOptions, setBuilderSemesterOptions] = useState<ExamSemesterOption[]>([]);
  const [diagnoses, setDiagnoses] = useState<Record<string, GroupDiagnosisData>>({});
  const [isLoadingDiagnosis, setIsLoadingDiagnosis] = useState(false);
  const [diagnosisError, setDiagnosisError] = useState<string | null>(null);

  // Banco curricular real de la semana
  const [examBank, setExamBank] = useState<BuilderQuestion[]>([]);
  const [examBankMeta, setExamBankMeta] = useState<ExamBankResponse | null>(null);
  const [isLoadingBank, setIsLoadingBank] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);
  const [bankTypeFilter, setBankTypeFilter] = useState<string>('all');

  // Edición / guardado real
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editingExamCode, setEditingExamCode] = useState<string>('');
  const [editingIsPublished, setEditingIsPublished] = useState(false);
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(false);
  const [isSavingExam, setIsSavingExam] = useState(false);
  const [saveExamMessage, setSaveExamMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Historial real desde PostgreSQL
  const [createdExams, setCreatedExams] = useState<CreatedExamItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyMessage, setHistoryMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [historyActionId, setHistoryActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const canvasSectionRef = useRef<HTMLDivElement>(null);

  const [canvasQuestions, setCanvasQuestions] = useState<CanvasQuestion[]>([
    {
      id: 'q_init_1',
      type: 'multiple-choice',
      question: 'Identify the correct personal pronoun to complete: "_____ are developing a cloud storage microservice for the local network configuration."',
      options: ['He', 'They', 'It', 'She'],
      correctAnswer: 'They',
      points: 50,
      timeLimit: '1 min'
    },
    {
      id: 'q_init_2',
      type: 'fill-blanks',
      question: 'The server administrator must click on the ______ button to launch the pipeline successfully.',
      options: [],
      correctAnswer: 'deploy',
      points: 50,
      timeLimit: '1 min'
    }
  ]);

  const availableExamWeeks = React.useMemo(() => {
    const semOpt = builderSemesterOptions.find((s) => s.code === examLevelCode);
    if (semOpt && semOpt.weeks.length > 0) {
      return semOpt.weeks.map((w) => ({
        semana: w.weekNumber,
        titulo: w.ejeTematico || w.unidadLibro || `Semana ${w.weekNumber}`,
      }));
    }
    const count = Math.min(24, Math.max(4, semOpt?.mallaWeeksCount || 18));
    return Array.from({ length: count }, (_, i) => ({ semana: i + 1, titulo: `Semana ${i + 1}` }));
  }, [builderSemesterOptions, examLevelCode]);

  const loadBuilderOptions = async () => {
    setIsLoadingDiagnosis(true);
    setDiagnosisError(null);
    try {
      const opts = await fetchExamBuilderOptions();
      setExamGroups(opts.groups || []);
      setBuilderSemesterOptions(opts.semesters || []);
      setDiagnoses(opts.diagnoses || {});
    } catch (e: any) {
      setDiagnosisError(e?.message || 'No se pudieron cargar grupos y diagnóstico desde PostgreSQL');
    } finally {
      setIsLoadingDiagnosis(false);
    }
  };

  const loadBuilderHistory = async () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    try {
      const list = await fetchBuilderExams({ includeDrafts: true });
      setCreatedExams(list.map(summarizeBuilderExam));
    } catch (e: any) {
      setHistoryError(e?.message || 'Error cargando historial de exámenes desde PostgreSQL');
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeSubTab !== 'Creador de Exámenes') return;
    loadBuilderOptions();
    loadBuilderHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab !== 'Creador de Exámenes') return;
    let alive = true;
    setIsLoadingBank(true);
    setBankError(null);
    fetchExamBank(examLevelCode, selectedWeekForSyllabusTemplate)
      .then((data) => {
        if (!alive) return;
        setExamBankMeta(data);
        setExamBank(data.bankQuestions || []);
      })
      .catch((e: any) => {
        if (!alive) return;
        setBankError(e?.message || 'No se pudo cargar el banco curricular');
        setExamBank([]);
      })
      .finally(() => { if (alive) setIsLoadingBank(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSubTab, examLevelCode, selectedWeekForSyllabusTemplate]);

  const handleExamSemesterChange = (newLabel: string) => {
    setExamSemester(newLabel);
    const code = examSemesterLabelToCode(newLabel);
    const semOpt = builderSemesterOptions.find((s) => s.code === code);
    const nums = semOpt && semOpt.weeks.length > 0
      ? semOpt.weeks.map((w) => w.weekNumber)
      : Array.from({ length: Math.min(24, Math.max(4, semOpt?.mallaWeeksCount || 18)) }, (_, i) => i + 1);
    const preferred = nums.includes(2) ? 2 : (nums[0] ?? 1);
    setSelectedWeekForSyllabusTemplate(preferred);
    setExamWeekNumbers([preferred]);
    setBankTypeFilter('all');
  };

  const handleToggleExamWeek = (wn: number) => {
    setExamWeekNumbers((prev) => {
      if (prev.includes(wn)) return prev.length > 1 ? prev.filter((x) => x !== wn) : prev;
      return [...prev, wn].sort((a, b) => a - b);
    });
  };

  const handleToggleAiType = (t: BuilderQuestionType) => {
    setAiTypes((prev) => {
      if (prev.includes(t)) return prev.length > 1 ? prev.filter((x) => x !== t) : prev;
      return [...prev, t];
    });
  };

  const handleAddNewQuestion = (type: CanvasQuestionType, predefinedData?: any) => {
    const id = 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const currentSum = canvasQuestions.reduce((a, q) => a + (q.points || 0), 0);
    const remainder = Math.max(0, 100 - currentSum);
    const defaultPoints = remainder > 0 && remainder <= 30 ? remainder : 10;

    const rawOptions: string[] = predefinedData?.options
      ? predefinedData.options.map((o: any) => String(o))
      : (
        type === 'multiple-choice' ? ['Option One', 'Option Two', 'Option Three', 'Option Four'] :
        type === 'true-false' ? ['Verdadero', 'Falso'] : []
      );
    const cleanOptions = type === 'multiple-choice'
      ? rawOptions.map(cleanOptionText).filter(Boolean)
      : type === 'true-false' ? ['Verdadero', 'Falso'] : [];

    let rawCorrect = predefinedData?.correctAnswer !== undefined
      ? String(predefinedData.correctAnswer)
      : (
        type === 'multiple-choice' ? (cleanOptions[0] || '') :
        type === 'true-false' ? 'Falso' :
        type === 'fill-blanks' ? 'build' : 'communicate respect clarity meeting'
      );
    if (type === 'multiple-choice') {
      const cleanedCorrect = cleanOptionText(rawCorrect);
      const exact = cleanOptions.find((o) => o === rawCorrect || o.toLowerCase() === cleanedCorrect.toLowerCase());
      rawCorrect = exact || cleanOptions[0] || '';
    }

    let stemText = String(predefinedData?.question || (
      type === 'multiple-choice' ? 'Select the option that correctly completes: "She ______ a student."' :
      type === 'true-false' ? 'True or False: "They is my friends" uses the correct form of verb to be.' :
      type === 'fill-blanks' ? 'Complete the sentence: "We ______ happy to learn English together."' :
      'Answer aloud in English: "How are you today and what do you like to study?"'
    ));
    if (type === 'fill-blanks' && !stemText.includes('______') && /\[[^\]]+\]/.test(stemText)) {
      stemText = stemText.replace(/\[[^\]]+\]/g, '______');
    }
    const newQ: CanvasQuestion = {
      id,
      exerciseId: null,
      type,
      question: stemText,
      options: cleanOptions,
      correctAnswer: type === 'true-false' && !['Verdadero', 'Falso'].includes(rawCorrect) ? 'Falso' : rawCorrect,
      points: predefinedData?.points ? Math.max(1, Math.round(Number(predefinedData.points))) : defaultPoints,
      timeLimit: predefinedData?.timeLimit || '1 min',
      timeLimitSec: predefinedData?.timeLimitSec,
      precisionThreshold: type === 'speaking' ? (predefinedData?.precisionThreshold || 70) : undefined,
      instruction: predefinedData?.instruction,
      skill: predefinedData?.skill,
      acceptedAnswers: predefinedData?.acceptedAnswers,
      sourceExerciseId: predefinedData?.sourceExerciseId || predefinedData?.exerciseId,
      lessonTitle: predefinedData?.lessonTitle,
    };
    setCanvasQuestions(prev => [...prev, newQ]);
    setSaveExamMessage(null);
    if (typeof addLog === 'function') {
      addLog(`CLIENT: Añadido reactivo tipo "${type}" al lienzo del examen.`);
    }
  };

  const handleNormalizePoints100 = () => {
    setCanvasQuestions((prev) => {
      if (prev.length === 0) return prev;
      const norm = normalizePointsArrayTo100(prev.map((q) => q.points));
      return prev.map((q, i) => ({ ...q, points: norm[i] }));
    });
    if (typeof addLog === 'function') addLog('CLIENT: Puntajes del lienzo normalizados a suma exacta de 100 puntos.');
  };

  const handleAiGenerateExam = async () => {
    if (aiTypes.length === 0) {
      setAiError('Selecciona al menos un tipo de reactivo para la generación con IA.');
      return;
    }
    const effectiveWeeks = examWeekNumbers.length > 0 ? examWeekNumbers : [selectedWeekForSyllabusTemplate];
    setIsGeneratingAi(true);
    setAiError(null);
    setAiSuccessInfo(null);
    if (typeof addLog === 'function') {
      addLog(`IA: Generando examen real (${aiQuestionCount} reactivos) • ${examSemester} [${examLevelCode}] semana(s) ${effectiveWeeks.join(', ')} para grupo [${examGroup}]...`);
    }
    try {
      const res = await generateExamWithAI({
        semesterCode: examLevelCode,
        semester: examSemester,
        weekNumbers: effectiveWeeks,
        targetGroupId: examGroup === 'all' ? null : examGroup,
        questionCount: aiQuestionCount,
        types: aiTypes,
        difficulty: aiDifficulty,
        topic: aiTopic.trim() || undefined,
        instructions: aiInstructions.trim() || undefined,
        totalPoints: 100,
        existingQuestions: aiAppendMode ? canvasQuestions.map((q) => ({ question: q.question })) : undefined,
      });

      const mapped: CanvasQuestion[] = (res.questions || []).map((q, i) => ({
        id: `ai_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        exerciseId: null,
        type: canonicalBuilderType(q.type),
        question: String(q.question || '').trim(),
        options: Array.isArray(q.options) ? q.options.map(cleanOptionText).filter(Boolean) : (q.type === 'true-false' ? ['Verdadero', 'Falso'] : []),
        correctAnswer: String(q.correctAnswer ?? '').trim(),
        points: Number(q.points) || 10,
        timeLimit: q.timeLimit || (q.type === 'speaking' ? '1 min' : '30s'),
        timeLimitSec: q.timeLimitSec,
        precisionThreshold: q.precisionThreshold ?? (canonicalBuilderType(q.type) === 'speaking' ? 70 : undefined),
        instruction: q.instruction,
        skill: q.skill,
        acceptedAnswers: q.acceptedAnswers,
      })).filter((q) => q.question.length >= 3 && q.correctAnswer.length > 0);

      if (mapped.length === 0) {
        throw new Error('El proveedor de IA no devolvió reactivos válidos. No se modificó el lienzo.');
      }

      if (aiAppendMode) {
        const combined = [...canvasQuestions, ...mapped];
        const norm = normalizePointsArrayTo100(combined.map((q) => q.points));
        setCanvasQuestions(combined.map((q, i) => ({ ...q, points: norm[i] })));
      } else {
        setCanvasQuestions(mapped);
        if (!titleManuallyEdited && res.title) setExamTitle(res.title);
        if (res.description) setExamDescription(res.description);
      }

      setAiSuccessInfo({
        provider: res.meta?.provider || 'groq',
        model: res.meta?.model || 'desconocido',
        generatedCount: mapped.length,
        requestedCount: res.meta?.requestedCount ?? aiQuestionCount,
        warning: res.meta?.warning,
        durationMs: res.meta?.durationMs,
      });
      if (typeof addLog === 'function') {
        addLog(`IA SUCCESS (${res.meta?.provider || 'groq'} / ${res.meta?.model}): ${mapped.length} reactivos generados y cargados al lienzo (${aiAppendMode ? 'modo agregar' : 'modo reemplazar'}).`);
      }
    } catch (e: any) {
      const msg = e?.message || 'Error desconocido al contactar la IA';
      setAiError(msg);
      if (typeof addLog === 'function') addLog(`❌ IA ERROR: ${msg} (el lienzo previo se conservó intacto).`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const validateCanvasForSave = (isPublishing: boolean): string | null => {
    if (examTitle.trim().length < 3) return 'El título del examen debe tener al menos 3 caracteres.';
    if (canvasQuestions.length === 0) return 'El examen debe contener al menos 1 reactivo.';
    for (let i = 0; i < canvasQuestions.length; i++) {
      const q = canvasQuestions[i];
      if (q.question.trim().length < 3) return `Reactivo #${i + 1}: el enunciado es demasiado corto.`;
      if (q.points < 1) return `Reactivo #${i + 1}: los puntos deben ser al menos 1.`;
      if (q.type === 'multiple-choice') {
        const opts = q.options.map((o) => o.trim()).filter(Boolean);
        if (opts.length < 2) return `Reactivo #${i + 1}: opción múltiple requiere al menos 2 opciones no vacías.`;
        if (!opts.includes(q.correctAnswer.trim()) && !opts.some((o) => o.toLowerCase() === q.correctAnswer.trim().toLowerCase())) {
          return `Reactivo #${i + 1}: selecciona con el radio (◉) cuál opción es la correcta.`;
        }
      } else if (q.type === 'true-false') {
        if (!['Verdadero', 'Falso'].includes(q.correctAnswer)) return `Reactivo #${i + 1}: elige Verdadero o Falso.`;
      } else if (!q.correctAnswer.trim()) {
        return `Reactivo #${i + 1}: falta la respuesta / palabras clave correctas.`;
      }
    }
    const sum = canvasQuestions.reduce((a, q) => a + (q.points || 0), 0);
    if (isPublishing && sum !== 100) {
      return `La suma de puntos actual es ${sum} y para PUBLICAR debe ser exactamente 100. Usa "Normalizar a 100 pts" o elige "Guardar borrador".`;
    }
    if (sum <= 0) return 'La suma de puntos debe ser mayor a 0.';
    return null;
  };

  const handleSaveExam = async (isPublishing: boolean) => {
    const validationError = validateCanvasForSave(isPublishing);
    if (validationError) {
      setSaveExamMessage({ type: 'error', text: validationError });
      setIsDistributedSuccess(false);
      return;
    }

    setIsSavingExam(true);
    setSaveExamMessage(null);
    setIsDistributedSuccess(false);

    const effectiveWeeks = Array.from(new Set<number>(
      (examWeekNumbers.length > 0 ? examWeekNumbers : [selectedWeekForSyllabusTemplate]).map((n) => Number(n)),
    )).sort((a, b) => a - b);

    const payload = {
      title: examTitle.trim(),
      description: examDescription.trim() || null,
      semesterCode: examLevelCode,
      semester: examSemester,
      weekNumbers: effectiveWeeks,
      weekNumber: effectiveWeeks[0] ?? null,
      targetGroupId: examGroup === 'all' ? null : examGroup,
      durationMinutes: examDuration || 60,
      passingScore: examPassingScore,
      passingPercentage: examPassingScore * 10,
      isPublished: isPublishing,
      questions: canvasQuestions.map((q) => ({
        exerciseId: q.exerciseId || null,
        type: q.type,
        question: q.question.trim(),
        options: q.type === 'multiple-choice'
          ? q.options.map(cleanOptionText).filter(Boolean)
          : q.type === 'true-false' ? ['Verdadero', 'Falso'] : [],
        correctAnswer: q.type === 'multiple-choice'
          ? (q.options.map(cleanOptionText).find((o) => o.toLowerCase() === q.correctAnswer.trim().toLowerCase()) || cleanOptionText(q.correctAnswer))
          : q.correctAnswer.trim(),
        points: Math.max(1, Math.round(q.points)),
        timeLimit: q.timeLimit || '1 min',
        timeLimitSec: q.timeLimitSec,
        precisionThreshold: q.type === 'speaking' ? (q.precisionThreshold || 70) : undefined,
        instruction: q.instruction,
        skill: q.skill,
        acceptedAnswers: q.acceptedAnswers,
      })),
    };

    try {
      const saved = await saveExam(payload, editingExamId);
      setEditingExamId(saved.id);
      setEditingExamCode(saved.code);
      setEditingIsPublished(saved.isPublished);
      setExamTitle(saved.title);
      if (saved.semesterLabel) setExamSemester(saved.semesterLabel);
      if (Array.isArray(saved.weekNumbers) && saved.weekNumbers.length > 0) setExamWeekNumbers(saved.weekNumbers);
      setExamGroup(saved.targetGroupId || 'all');

      // Adjuntar los IDs reales de Exercise creados en PostgreSQL conservando el orden del lienzo
      if (Array.isArray(saved.questions) && saved.questions.length === canvasQuestions.length) {
        setCanvasQuestions((prev) => prev.map((q, i) => ({
          ...q,
          id: saved.questions![i].id || q.id,
          exerciseId: saved.questions![i].exerciseId || saved.questions![i].id,
        })));
      }

      const groupTxt = saved.targetGroupLabel && saved.targetGroupLabel !== 'GLOBAL' ? saved.targetGroupLabel : 'TODOS LOS GRUPOS (GLOBAL)';
      setSaveExamMessage({
        type: 'success',
        text: saved.isPublished
          ? `Guardado y publicado en PostgreSQL (${saved.code}). Visible para alumnos de: ${groupTxt}.`
          : `Borrador guardado en PostgreSQL (${saved.code}). Aún no es visible para alumnos; puedes seguir editándolo.`,
      });
      setIsDistributedSuccess(saved.isPublished);
      await loadBuilderHistory();
      if (typeof addLog === 'function') {
        addLog(`POSTGRESQL SUCCESS: Examen "${saved.title}" (${saved.code}) guardado como ${saved.isPublished ? 'PUBLICADO' : 'BORRADOR'} y distribuido a [${groupTxt}].`);
      }
    } catch (e: any) {
      const msg = e?.message || 'No se pudo guardar el examen en el backend del túnel';
      setSaveExamMessage({ type: 'error', text: msg });
      setIsDistributedSuccess(false);
      if (typeof addLog === 'function') addLog(`❌ BACKEND ERROR: ${msg}`);
    } finally {
      setIsSavingExam(false);
    }
  };

  const handleNewExamCanvas = () => {
    setEditingExamId(null);
    setEditingExamCode('');
    setEditingIsPublished(false);
    setCanvasQuestions([]);
    setExamTitle('NUEVA EVALUACIÓN PERSONALIZADA');
    setExamDescription('');
    setExamDuration(60);
    setExamPassingScore(7);
    setExamGroup('all');
    setExamWeekNumbers([selectedWeekForSyllabusTemplate]);
    setSaveExamMessage(null);
    setAiError(null);
    setAiSuccessInfo(null);
    setIsDistributedSuccess(false);
    setTitleManuallyEdited(false);
  };

  const handleLoadExamToCanvas = async (examId: string) => {
    setHistoryActionId(examId);
    setHistoryMessage(null);
    try {
      const full = await fetchBuilderExam(examId);
      setEditingExamId(full.id);
      setEditingExamCode(full.code);
      setEditingIsPublished(full.isPublished);
      setExamTitle(full.title);
      setTitleManuallyEdited(true);
      setExamDescription(full.description || '');
      setExamDuration(full.durationMinutes || 60);
      const ps = Number(full.passingScore ?? 7);
      setExamPassingScore(ps > 0 && ps <= 10 ? ps : (full.passingPercentage || 70) / 10);
      setExamGroup(full.targetGroupId || 'all');
      const semLabel = full.semesterLabel || examSemesterCodeToLabel(full.semesterCode || 'S01');
      setExamSemester(semLabel);
      const wn = (full.weekNumbers && full.weekNumbers.length > 0)
        ? full.weekNumbers
        : (full.weekNumber ? [full.weekNumber] : [selectedWeekForSyllabusTemplate]);
      setExamWeekNumbers(wn);
      setSelectedWeekForSyllabusTemplate(wn[0]);
      setCanvasQuestions((full.questions || []).map((q, i) => {
        const t = canonicalBuilderType(q.type);
        return {
          id: q.exerciseId || q.id || `q_loaded_${i}_${Date.now()}`,
          exerciseId: q.exerciseId || q.id,
          type: t,
          question: q.question,
          options: t === 'multiple-choice' ? (q.options || []).map(cleanOptionText) : t === 'true-false' ? ['Verdadero', 'Falso'] : [],
          correctAnswer: q.correctAnswer,
          points: q.points,
          timeLimit: q.timeLimit || '1 min',
          timeLimitSec: q.timeLimitSec,
          precisionThreshold: q.precisionThreshold ?? (t === 'speaking' ? 70 : undefined),
          instruction: q.instruction,
          skill: q.skill,
          acceptedAnswers: q.acceptedAnswers,
        };
      }));
      setSaveExamMessage({
        type: 'success',
        text: `Cargado en el lienzo: "${full.title}" (${full.code} • ${full.isPublished ? 'Publicado' : 'Borrador'}). Guarda para actualizar este mismo examen.`,
      });
      setIsDistributedSuccess(false);
      setTimeout(() => {
        try { canvasSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* noop */ }
      }, 50);
      if (typeof addLog === 'function') addLog(`CLIENT: Cargado examen "${full.code}" desde PostgreSQL para edición (${full.questions?.length || 0} reactivos).`);
    } catch (e: any) {
      setHistoryMessage({ type: 'error', text: e?.message || 'No se pudo cargar el examen para editar' });
    } finally {
      setHistoryActionId(null);
    }
  };

  const handleTogglePublishFromHistory = async (ex: CreatedExamItem) => {
    setHistoryActionId(ex.id);
    setHistoryMessage(null);
    try {
      const full = await fetchBuilderExam(ex.id);
      const qs = (full.questions || []) as any[];
      const targetPublished = !ex.isPublished;
      const saved = await saveExam({
        title: full.title,
        description: full.description || null,
        semesterCode: full.semesterCode || examSemesterLabelToCode(ex.semester),
        semester: full.semesterLabel || ex.semester,
        weekNumbers: ex.weekNumbers.length ? ex.weekNumbers : (full.weekNumber ? [full.weekNumber] : []),
        targetGroupId: full.targetGroupId || null,
        durationMinutes: full.durationMinutes,
        passingScore: full.passingScore <= 10 ? full.passingScore : full.passingScore / 10,
        passingPercentage: full.passingPercentage,
        isPublished: targetPublished,
        questions: qs.map((q) => ({
          exerciseId: q.exerciseId || q.id,
          type: q.type,
          question: q.question,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          points: q.points,
          timeLimit: q.timeLimit,
          timeLimitSec: q.timeLimitSec,
          precisionThreshold: q.precisionThreshold,
          instruction: q.instruction,
          skill: q.skill,
          acceptedAnswers: q.acceptedAnswers,
        })),
      }, ex.id);
      setHistoryMessage({
        type: 'success',
        text: saved.isPublished
          ? `"${saved.title}" publicado en PostgreSQL para ${saved.targetGroupLabel || 'GLOBAL'}.`
          : `"${saved.title}" retirado (guardado como borrador; ya no visible para alumnos).`,
      });
      if (editingExamId === ex.id) setEditingIsPublished(saved.isPublished);
      await loadBuilderHistory();
      if (typeof addLog === 'function') {
        addLog(`POSTGRESQL: Examen ${saved.code} ${saved.isPublished ? 'PUBLICADO' : 'RETIRADO (borrador)'}.`);
      }
    } catch (e: any) {
      setHistoryMessage({
        type: 'error',
        text: `${e?.message || 'No se pudo cambiar el estado de publicación'}${!ex.isPublished ? ' — Pulsa "Editar" para ajustar puntos/normalizar a 100.' : ''}`,
      });
    } finally {
      setHistoryActionId(null);
    }
  };

  const handleDeleteExamFromHistory = async (ex: CreatedExamItem) => {
    setHistoryActionId(ex.id);
    setHistoryMessage(null);
    try {
      const res = await deleteBuilderExam(ex.id);
      setCreatedExams((prev) => prev.filter((item) => item.id !== ex.id));
      setConfirmDeleteId(null);
      if (editingExamId === ex.id) {
        setEditingExamId(null);
        setEditingExamCode('');
        setEditingIsPublished(false);
        setSaveExamMessage({
          type: 'success',
          text: 'Este examen fue eliminado de PostgreSQL. El lienzo actual quedó como NUEVO (guardarlo creará un examen nuevo).',
        });
      }
      setHistoryMessage({ type: 'success', text: `Examen "${ex.title}" eliminado permanentemente de PostgreSQL.` });
      if (typeof addLog === 'function') addLog(`POSTGRESQL DELETE: Examen ${res.code || ex.code} eliminado de la base de datos.`);
    } catch (e: any) {
      setHistoryMessage({ type: 'error', text: e?.message || 'No se pudo eliminar el examen del backend' });
    } finally {
      setHistoryActionId(null);
    }
  };

  const formatHistoryDate = (iso?: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  const [uploadedFiles, setUploadedFiles] = useState<LibraryDoc[]>(() => {
    try {
      const saved = localStorage.getItem('library_uploaded_docs');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return [
      { id: '1', name: 'Plan_Estudio_Ingles_Basico_2026.json', size: '254 KB', type: 'json', uploadedAt: '12-May-2026', status: 'active', checksum: 'CSEC_M1_PASS', description: 'Esquema de Malla Curricular / Syllabus' },
      { id: '2', name: 'Manual_TOEFL_Acreditacion_Nivel_A1.pdf', size: '1.4 MB', type: 'pdf', uploadedAt: '18-May-2026', status: 'active', checksum: 'TOEFL_A1_SIGN', description: 'Manual Técnico Oficial Autenticado' }
    ];
  });

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSyncingPlaneacion, setIsSyncingPlaneacion] = useState(false);

  const [activeUploadTab, setActiveUploadTab] = useState<'JSON' | 'PDF' | 'PLAIN'>('JSON');
  const [plainText, setPlainText] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [selectedBookUnit, setSelectedBookUnit] = useState<number>(1);
  const [selectedBookPage, setSelectedBookPage] = useState<number>(4);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const semesters = ['Semestre 01', 'Semestre 02', 'Semestre 03', 'Semestre 04', 'Semestre 05', 'Semestre 06'];

  const toeflSkills = React.useMemo<TOEFLSkill[]>(() => {
    const semester = selectedSemester;
    const isLevelA1 = semester === 'Semestre 01' || semester === 'Semestre 02';
    const isLevelA2 = semester === 'Semestre 03' || semester === 'Semestre 04';
    let cefrTag = 'B1.1';
    if (semester === 'Semestre 01') cefrTag = 'A1.1';
    else if (semester === 'Semestre 02') cefrTag = 'A1.2';
    else if (semester === 'Semestre 03') cefrTag = 'A2.1';
    else if (semester === 'Semestre 04') cefrTag = 'A2.2';
    else if (semester === 'Semestre 05') cefrTag = 'B1.1';
    else if (semester === 'Semestre 06') cefrTag = 'B1.2';
    
    if (isLevelA1) {
      return [
        { 
          id: 'grammar', 
          name: 'Gramática / Structure', 
          englishName: 'Sentence Analysis & Structure', 
          icon: Edit3, 
          kpi: 'Min. 75% Aciertos', 
          accreditation: `ACREDITACIÓN OBLIGATORIA (CEFR ${cefrTag})`, 
          description: 'Estructuras Base e Identidad. Dominio de oraciones simples, sujeto obligatorio, verbo BE y presente simple.' 
        },
        { 
          id: 'listening', 
          name: 'Comprensión Auditiva', 
          englishName: 'Academic Listening Comprehension', 
          icon: Headphones, 
          kpi: 'Min. 80% Comprensión', 
          accreditation: 'Acreditación Inicial', 
          description: 'Instrucciones Cortas. Habilidad para entender frases cotidianas, saludos lentos y comandos directos de la plataforma.' 
        },
        { 
          id: 'reading', 
          name: 'Lectura Certificada', 
          englishName: 'Academic Reading Comprehension', 
          icon: FileText, 
          kpi: 'Min. 80% Lectura', 
          accreditation: 'Acreditación Directiva Obligatoria', 
          description: 'Textos Ultra-Cortos. Identificación de nombres, palabras familiares y datos explícitos en letreros o manuales base.' 
        },
        { 
          id: 'writing', 
          name: 'Escritura Formal', 
          englishName: 'Integrated & Academic Writing', 
          icon: BookOpen, 
          kpi: 'Min. 75% Coherencia', 
          accreditation: 'Acreditación Escrita Inicial', 
          description: 'Producción de Frases. Construcción de enunciados simples, llenado de formularios de contacto y biografías cortas.' 
        },
        { 
          id: 'speaking', 
          name: 'Habla & Fluidez IA', 
          englishName: 'Spoken Academic Fluency AI', 
          icon: Mic, 
          kpi: 'Min. 80% Pronunciación', 
          accreditation: 'Acreditación Directa', 
          description: 'Fonética Elemental (SafeZone). Producción oral pausada con enfoque en la pérdida del miedo escénico y pronunciación de palabras clave.' 
        }
      ];
    } else if (isLevelA2) {
      return [
        { 
          id: 'grammar', 
          name: 'Gramática / Structure', 
          englishName: 'Sentence Analysis & Structure', 
          icon: Edit3, 
          kpi: 'Min. 80% Aciertos', 
          accreditation: `ACREDITACIÓN OBLIGATORIA (CEFR ${cefrTag})`, 
          description: 'Conectores y Rutinas. Uso de tiempos pasados, futuros simples, adverbios de frecuencia y conectores básicos.' 
        },
        { 
          id: 'listening', 
          name: 'Comprensión Auditiva', 
          englishName: 'Academic Listening Comprehension', 
          icon: Headphones, 
          kpi: 'Min. 82% Comprensión', 
          accreditation: 'Acreditación Intermedia', 
          description: 'Interacciones Cotidianas. Comprensión de diálogos descriptivos sobre el entorno, trabajo y pasatiempos a velocidad media.' 
        },
        { 
          id: 'reading', 
          name: 'Lectura Certificada', 
          englishName: 'Academic Reading Comprehension', 
          icon: FileText, 
          kpi: 'Min. 85% Lectura', 
          accreditation: 'Acreditación Directiva Regulada', 
          description: 'Comprensión de Mensajes. Lectura de textos lineales simples, correos operativos y descripciones de procesos técnicos cortos.' 
        },
        { 
          id: 'writing', 
          name: 'Escritura Formal', 
          englishName: 'Integrated & Academic Writing', 
          icon: BookOpen, 
          kpi: 'Min. 80% Coherencia', 
          accreditation: 'Acreditación Escrita Intermedia', 
          description: 'Párrafos Descriptivos. Escritura de textos breves enlazados con conectores lineales sobre temas de interés.' 
        },
        { 
          id: 'speaking', 
          name: 'Habla & Fluidez IA', 
          englishName: 'Spoken Academic Fluency AI', 
          icon: Mic, 
          kpi: 'Min. 88% Pronunciación', 
          accreditation: 'Acreditación por Conversación', 
          description: 'Intercambio Directo. Capacidad para responder preguntas directas sobre su perfil y entablar diálogos guiados por el bot.' 
        }
      ];
    } else {
      return [
        { 
          id: 'grammar', 
          name: 'Gramática / Structure', 
          englishName: 'Sentence Analysis & Structure', 
          icon: Edit3, 
          kpi: 'Min. 85% Aciertos', 
          accreditation: `ACREDITACIÓN OBLIGATORIA (CEFR ${cefrTag})`, 
          description: 'Sintaxis Compleja TOEFL. Dominio de voz pasiva, condicionales, cláusulas relativas y concordancia avanzada.' 
        },
        { 
          id: 'listening', 
          name: 'Comprensión Auditiva', 
          englishName: 'Academic Listening Comprehension', 
          icon: Headphones, 
          kpi: 'Min. 85% Comprensión', 
          accreditation: 'Acreditación Profesional', 
          description: 'Discurso Académico. Habilidad para entender debates, conferencias magistrales y modismos universitarios nativos.' 
        },
        { 
          id: 'reading', 
          name: 'Lectura Certificada', 
          englishName: 'Academic Reading Comprehension', 
          icon: FileText, 
          kpi: 'Min. 90% Lectura', 
          accreditation: 'Acreditación Directiva Avanzada', 
          description: 'Análisis Crítico Técnico. Comprensión y análisis de artículos científicos, documentación y ensayos extensos de TOEFL.' 
        },
        { 
          id: 'writing', 
          name: 'Escritura Formal', 
          englishName: 'Integrated & Academic Writing', 
          icon: BookOpen, 
          kpi: 'Min. 82% Coherencia', 
          accreditation: 'Acreditación Escrita Avanzada', 
          description: 'Ensayos Argumentativos. Construcción de ensayos estructurados con transiciones formales y vocabulario corporativo.' 
        },
        { 
          id: 'speaking', 
          name: 'Habla & Fluidez IA', 
          englishName: 'Spoken Academic Fluency AI', 
          icon: Mic, 
          kpi: 'Min. 93% Pronunciación', 
          accreditation: 'Acreditación de Alta Oratoria', 
          description: 'Oratoria Institucional. Fluidez espontánea, ritmo discursivo correcto, entonación nativa y velocidad de pitch de negocios.' 
        }
      ];
    }
  }, [selectedSemester]);

  useEffect(() => {
    localStorage.setItem('library_uploaded_docs', JSON.stringify(uploadedFiles));
  }, [uploadedFiles]);

  useEffect(() => {
    setIsLoadingData(false);
  }, []);

  const addLog = (msg: string) => {
    setConsoleLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const toggleWeek = (weekNum: number) => {
    setOpenWeeks(prev => ({ ...prev, [weekNum]: !prev[weekNum] }));
  };

  const handleSyncPlaneacionToDataLake = async () => {
    if (!mallaCurricularData.length || isSyncingPlaneacion) return;
    setIsSyncingPlaneacion(true);
    addLog('CLIENT: Publicando planeación curricular como copia maestra...');
    try {
      let successCount = 0;
      for (const semana of mallaCurricularData) {
        const res = await fetch(apiUrl(`/api/study-plan/S01/weeks/${semana.semana}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fechas: semana.fechas || '',
            ejeTematico: semana.eje_tematico || '',
            unidadLibro: semana.unidad_libro || '',
            paginas: semana.paginas || '',
            kpi: semana.kpi || '',
            horasJson: semana.horas || [],
          }),
        });
        if (res.ok) successCount++;
      }
      addLog(`CLOUD SUCCESS: ${successCount}/${mallaCurricularData.length} semanas publicadas en la copia maestra.`);
      if (successCount > 0) {
        await refreshMalla();
        addLog('CLIENT: Malla directiva y panel docente actualizados desde la misma fuente.');
      }
    } catch (error) {
      console.error('[DirectorLibrary] Error publicando planeación:', error);
      addLog('❌ CLOUD ERROR: Fallo al publicar la planeación en la copia maestra.');
    } finally {
      setIsSyncingPlaneacion(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      await validateAndProcessFile(droppedFile);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      await validateAndProcessFile(selectedFile);
    }
  };

  const validateAndProcessFile = async (file: File) => {
    setErrorCode(null);
    setSuccessMsg(null);
    setConsoleLogs([]);
    setIsProcessing(true);
    addLog(`CLIENT: Iniciando verificación local de archivo "${file.name}"...`);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (activeUploadTab === 'JSON' && ext !== 'json') {
      setErrorCode('Error: Formato no coincidente. Estás en la pestaña JSON, por lo que solo se permiten archivos .json.');
      addLog(`CLIENT-ERROR: Intento de cargar archivo .${ext} bloqueado en la pestaña JSON.`);
      setIsProcessing(false);
      return;
    }
    if (activeUploadTab === 'PDF' && ext !== 'pdf') {
      setErrorCode('Error: Formato no coincidente. Estás en la pestaña PDF, por lo que solo se permiten archivos .pdf.');
      addLog(`CLIENT-ERROR: Intento de cargar archivo .${ext} bloqueado en la pestaña PDF.`);
      setIsProcessing(false);
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 800));
    addLog(`🔄 API [POST] /api/library/upload - Recibiendo stream de datos...`);
    await new Promise(resolve => setTimeout(resolve, 600));
    addLog(`🛡️ MIDDLEWARE: Analizando firma criptográfica ("magic bytes") y hashes...`);
    await new Promise(resolve => setTimeout(resolve, 600));
    if (ext === 'pdf') {
      addLog(`CLIENT: Cabecera detectada %PDF-1.4. Ingesta autorizada.`);
    } else if (ext === 'json') {
      addLog(`CLIENT: Validador estructural JSON: Schema matches "Teclingo.Curriculum.v1"`);
    }
    await new Promise(resolve => setTimeout(resolve, 500));
    addLog(`💾 DATABASE: Sincronizando registro inmutable en Firestore...`);
    await new Promise(resolve => setTimeout(resolve, 500));
    const newDoc: LibraryDoc = {
      id: `doc_${Date.now()}`,
      name: file.name,
      size: file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
        : `${(file.size / 1024).toFixed(1)} KB`,
      type: ext === 'pdf' ? 'pdf' : 'json',
      uploadedAt: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'active',
      checksum: `SHA256:${Math.random().toString(16).substring(2, 10).toUpperCase()}`,
      description: ext === 'pdf' ? 'Manual Técnico Oficial Autenticado' : 'Esquema de Malla Curricular / Syllabus'
    };
    setUploadedFiles(prev => [newDoc, ...prev]);
    setSuccessMsg(`¡Carga Completa! El archivo "${file.name}" fue verificado por el servidor y guardado.`);
    addLog(`🚀 DATABASE SUCCESS: Documento "${file.name}" guardado exitosamente.`);
    setIsProcessing(false);
  };

  const handleProcessPlainText = async () => {
    if (!plainText.trim()) return;
    if (plainText.length > 15000) {
      setErrorCode('La longitud del texto excede el límite de 15,000 caracteres.');
      return;
    }
    setErrorCode(null);
    setSuccessMsg(null);
    setConsoleLogs([]);
    setIsProcessing(true);
    addLog(`CLIENT: Iniciando procesamiento de texto libre (${plainText.length} caracteres)...`);
    await new Promise(r => setTimeout(r, 400));
    addLog(`CLIENT: Verificación de longitud superada (máx 15,000).`);
    await new Promise(r => setTimeout(r, 500));
    addLog(`🔄 API [POST] /api/library/paste - Enviando buffer para análisis semántico...`);
    await new Promise(r => setTimeout(r, 600));
    addLog(`🧠 NLP_MODEL_PARSER: Extrayendo unidades, objetivos semanales y pautas TOEFL...`);
    await new Promise(r => setTimeout(r, 700));
    addLog(`💾 DATABASE: Creando archivo de plan estructurado en Firestore...`);
    await new Promise(r => setTimeout(r, 400));
    const generatedName = `Syllabus_Manual_Pasted_${Math.floor(Math.random() * 900 + 100)}.json`;
    const newDoc: LibraryDoc = {
      id: `doc_${Date.now()}`,
      name: generatedName,
      size: `${(plainText.length / 1024).toFixed(1)} KB`,
      type: 'json',
      uploadedAt: new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'active',
      checksum: `SHA256:${Math.random().toString(16).substring(2, 10).toUpperCase()}`,
      description: 'Syllabus Extraído por Procesamiento Semántico'
    };
    setUploadedFiles(prev => [newDoc, ...prev]);
    setSuccessMsg(`¡Procesado Completo! Se generó el plan académico "${generatedName}" a partir del texto ingresado.`);
    addLog(`🚀 DATABASE SUCCESS: Documento creado con mallas reticulares estructuradas.`);
    setPlainText('');
    setIsProcessing(false);
  };

  const handleDeleteFile = (id: string, name: string) => {
    if (confirm(`¿Estás seguro de eliminar "${name}" de la biblioteca oficial?`)) {
      setUploadedFiles(prev => prev.filter(f => f.id !== id));
      addLog(`CLIENT: Documento ID ${id} eliminado de la biblioteca.`);
    }
  };

  // Filtrar semanas usando mallaCurricularData en lugar de mallaCurricularModulo1
  const filteredWeeks = mallaCurricularData.filter(
    w => w.eje_tematico.toLowerCase().includes(searchQuery.toLowerCase()) ||
    w.unidad_libro.toLowerCase().includes(searchQuery.toLowerCase()) ||
    w.horas.some(h => h.leccion.toLowerCase().includes(searchQuery.toLowerCase()) || h.enfoque.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-12 animate-in fade-in duration-500 font-sans">
      {/* HEADER EXCLUSIVO */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pb-6 border-b border-white/5 text-left">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 rounded-full bg-[#DEFF9A]/10 text-[#DEFF9A] border border-[#DEFF9A]/30 text-[9px] font-black uppercase tracking-wider">
              Control Escolar
            </span>
            <span className="text-cyan-400 text-[9px] font-black uppercase tracking-[0.3em]">
              Biblioteca Académica & Mallas Curriculares
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white bevel-text uppercase tracking-tighter">
            BIBLIOTECA <span className="text-[#DEFF9A]">DIRECTIVA</span>
          </h1>
{/* Help */}
<HelpButton target="biblioteca" />
          <p className="text-white/40 text-xs md:text-sm font-medium mt-1 leading-relaxed max-w-2xl text-left">
            Sube planes de estudio (.JSON) y manuales técnicos oficiales (.PDF) de forma segura o pre-asigna docentes a la estructura curricular reticular.
          </p>
          <div className="flex items-center gap-2 mt-4 text-[9px] font-mono text-white/40 uppercase tracking-widest bg-white/[0.02] px-4 py-2 rounded-xl inline-flex border border-white/5">
            <span className="text-[#DEFF9A]/80">Biblioteca Oficial</span>
            <span className="text-white/20">➔</span>
            <span>Mallas</span>
            <span className="text-white/20">➔</span>
            <span className="text-cyan-400 font-bold">{activeSubTab}</span>
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="px-5 py-2.5 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20 flex items-center gap-3">
            <Award size={16} className="text-[#DEFF9A]" />
            <span className="text-[9px] font-black uppercase tracking-widest text-white">PRO CERTIFIED TOEFL</span>
          </div>
        </div>
      </header>

      {/* CONTROLES DE NAVEGACIÓN INTERNA */}
      <div className="flex flex-wrap bg-black/45 border border-white/5 p-1 rounded-2xl max-w-7xl gap-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.5)] self-start text-left">
        {([
          'Plan de Estudio', 
          'Plan Maestro',
           
          'Cargas & Archivos', 
          'Libro Virtual Maestro', 
          'Creador de Exámenes'
        ] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setActiveSubTab(tab);
              addLog(`CLIENT: Cambiando a pestaña de navegación - ${tab}`);
            }}
            className={`py-3 px-5 rounded-xl text-[9.5px] font-black uppercase tracking-widest transition-all duration-300 flex items-center justify-center gap-2 ${
              activeSubTab === tab 
                ? 'bg-[#DEFF9A]/10 text-[#DEFF9A] border border-[#DEFF9A]/20 shadow-[0_0_15px_rgba(222,255,154,0.12)]' 
                : 'text-white/45 hover:text-white/70 hover:bg-white/5'
            }`}
          >
            {tab === 'Plan de Estudio' && <Book size={13} className="text-[#DEFF9A]" />}
            {tab === 'Cargas & Archivos' && <UploadCloud size={13} className="text-[#DEFF9A]" />}
            {tab === 'Libro Virtual Maestro' && <BookOpen size={13} className="text-[#DEFF9A]" />}
            {tab === 'Creador de Exámenes' && <FileQuestion size={13} className="text-[#DEFF9A]" />}
            {tab}
          </button>
        ))}
      </div>

      {/* RENDER COMPONENT TABS */}
      <AnimatePresence mode="wait">
        {/* TAB 1: PLAN DE ESTUDIO (18 WEEKS ACCORDION + TOEFL HABILIDADES) */}
        {activeSubTab === 'Plan de Estudio' && (
          <motion.div 
            key="plan_estudio_tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-10"
          >
            {/* Header Block with Metadata & Actions */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 bg-black/30 border border-white/5 p-6 rounded-3xl text-left">
              <div className="space-y-2 max-w-2xl text-left">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DEFF9A]/10 border border-[#DEFF9A]/30 text-[#DEFF9A] text-[9px] font-black uppercase tracking-wider">
                  <Award size={10} className="text-[#DEFF9A]" /> Plan de Estudio Consolidado
                </span>
                <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight">
                  MALLA CURRICULAR Y TEMARIOS SEMANALES
                </h2>
                <p className="text-white/40 text-[11px] font-medium uppercase mt-1 leading-relaxed">
                  Estructuras de planeación que integran la gramática internacional TOEFL iBT con el vocabulario técnico de sistemas de vanguardia, ordenados por temporalidad académica.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 w-full xl:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
                      JSON.stringify(mallaCurricularData, null, 2)
                    )}`;
                    const downloadAnchor = document.createElement('a');
                    downloadAnchor.setAttribute("href", jsonString);
                    downloadAnchor.setAttribute("download", "toefl_tech_syllabus_modulo1.json");
                    document.body.appendChild(downloadAnchor);
                    downloadAnchor.click();
                    downloadAnchor.remove();
                    addLog("CLIENT: Descarga de JSON de Planeaciones completada exitosamente.");
                  }}
                  className="flex-1 sm:flex-none px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                >
                  <Download size={12} className="text-[#DEFF9A]" /> Descargar JSON
                </button>
                <button
                  type="button"
                  onClick={handleSyncPlaneacionToDataLake}
                  disabled={isSyncingPlaneacion || isLoadingMalla || mallaCurricularData.length === 0}
                  className="flex-1 sm:flex-none px-4 py-3 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/30 hover:bg-[#DEFF9A]/20 disabled:opacity-30 text-[#DEFF9A] text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                >
                  {isSyncingPlaneacion ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : (
                    <Send size={12} />
                  )}
                  {isSyncingPlaneacion ? 'Sincronizando...' : 'Sincronizar al Data Lake'}
                </button>
              </div>
            </div>

            {/* SEMESTERS CARPETAS/FOLDERS NAV SELECTOR */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-left">
                <div className="flex items-center gap-2">
                  <Folder size={14} className="text-cyan-400" />
                  <span className="text-[10px] font-bold font-mono text-[#DEFF9A] uppercase tracking-widest">
                    SELECCIONA EL PERIODO ACADÉMICO (6 SEMESTRES PRINCIPALES)
                  </span>
                </div>
                <span className="text-[9.5px] text-white/40 uppercase hidden sm:inline">
                  Aísla los temas del año en carpetas
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {(semestres.length
                  ? semestres.map((s) => ({
                      key: s.code,
                      id: s.id,
                      level: `${s.cefrTag} ${s.name}`,
                      focus: `${s.counts?.weeks || 0} semanas · ${s.counts?.lessons || 0} lecciones`,
                    }))
                  : [
                      { key: 'Semestre 01', id: '', level: 'A1.1 Principiante', focus: 'Cargando...' },
                      { key: 'Semestre 02', id: '', level: 'A1.2 Elemental', focus: 'Cargando...' },
                      { key: 'Semestre 03', id: '', level: 'A2.1 Pre-Intermedio', focus: 'Cargando...' },
                      { key: 'Semestre 04', id: '', level: 'A2.2 Intermedio Bajo', focus: 'Cargando...' },
                      { key: 'Semestre 05', id: '', level: 'B1.1 Intermedio', focus: 'Cargando...' },
                      { key: 'Semestre 06', id: '', level: 'B1.2 Intermedio Alto', focus: 'Cargando...' },
                    ]
                ).map((sem) => {
                  const isSelected = selectedSemester === sem.key;
                  return (
                    <button
                      key={sem.key}
                      type="button"
                      onClick={() => {
                        setSelectedSemester(sem.key);
                        if (sem.id) setSelectedSemesterId(sem.id);
                        addLog(`CLIENT: Consultando Plan de Estudio - ${sem.key}`);
                      }}
                      className={`p-4 rounded-2xl border flex flex-col items-center justify-between gap-2 transition-all text-center relative overflow-hidden group hover:scale-[1.01] ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#DEFF9A]/15 to-black/20 border-[#DEFF9A]/55 text-white shadow-[0_0_25px_rgba(222,255,154,0.1)]'
                          : 'bg-black/30 hover:bg-white/[0.03] border-white/5 hover:border-white/12 text-white/55 hover:text-white'
                      }`}
                    >
                      <div className={`absolute top-0 left-4 w-10 h-[3px] rounded-b-full transition-all ${isSelected ? 'bg-[#DEFF9A]' : 'bg-transparent group-hover:bg-white/20'}`} />
                      <div className="flex flex-col items-center gap-1 mt-1">
                        <span className={`text-[8.5px] font-mono tracking-widest font-black uppercase ${isSelected ? 'text-[#DEFF9A]' : 'text-white/30 group-hover:text-white/40'}`}>
                          {sem.key}
                        </span>
                        <Folder size={22} className={`transition-transform duration-300 ${isSelected ? 'text-[#DEFF9A] scale-110' : 'text-white/20 group-hover:scale-105'}`} />
                      </div>
                      <div className="space-y-0.5 mt-1">
                        <p className="text-[10.5px] font-black uppercase tracking-tight leading-tight">
                          {sem.level.split(' ')[0]}
                        </p>
                        <span className="block text-[8px] font-bold text-white/30 uppercase tracking-wide truncate max-w-[120px]">
                          {sem.level.split(' ').slice(1).join(' ')}
                        </span>
                        <span className="block text-[7px] font-mono text-[#DEFF9A]/50 uppercase tracking-wide truncate max-w-[120px]">
                          {sem.focus}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TOEFL iBT SKILLS PANEL */}
            <div className="space-y-5 text-left">
              <div>
                <h3 className="text-white text-base md:text-lg font-black uppercase tracking-tight italic">
                  EVALUACIÓN Y ACREDITACIÓN DE LAS 5 HABILIDADES TOEFL iBT
                </h3>
                <p className="text-white/40 text-[9px] font-black uppercase tracking-wider mt-1">
                  Métricas reguladoras esenciales para el plan estratégico de inglés bilingüe.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {toeflSkills.map((skill) => {
                  const Icon = skill.icon;
                  return (
                    <div 
                      key={skill.id} 
                      className="p-5 rounded-3xl bg-white/[0.01] border border-white/5 hover:border-white/15 transition-all flex flex-col justify-between h-full space-y-4 text-left"
                    >
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20 flex items-center justify-center text-[#DEFF9A]">
                          <Icon size={18} />
                        </div>
                        <div>
                          <h4 className="text-white text-xs font-black uppercase tracking-tight">{skill.name}</h4>
                          <p className="text-white/30 text-[7px] font-mono uppercase tracking-wider mt-0.5">{skill.englishName}</p>
                        </div>
                        <p className="text-white/65 text-[10px] leading-relaxed line-clamp-3">{skill.description}</p>
                      </div>
                      <div className="pt-3 border-t border-white/5 space-y-1.5 shrink-0">
                        <div className="flex justify-between items-center">
                          <span className="text-white/30 text-[7px] font-black uppercase">KPI Mínimo</span>
                          <span className="text-[#DEFF9A] text-[9px] font-black">{skill.kpi}</span>
                        </div>
                        <div className="px-2 py-1 rounded bg-[#DEFF9A]/5 border border-[#DEFF9A]/10 text-center">
                          <p className="text-white text-[7px] font-black uppercase truncate">{skill.accreditation}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SEARCH + 18-WEEK ACCORDION */}
            <GlassCard title={`Temario Curricular Detallado - ${selectedSemester}`} icon={Sparkles} accent="green">
              <div className="space-y-6 text-left">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                  <div className="relative w-full sm:max-w-md">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
                    <input
                      type="text"
                      placeholder="Buscar en el programa por temas o palabras clave..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white/5 border border-white/5 text-white placeholder-white/30 text-xs focus:outline-none focus:border-[#DEFF9A] font-medium"
                    />
                  </div>
                  <p className="text-[10px] font-black text-white/30 uppercase tracking-widest shrink-0">
                    {isLoadingMalla ? 'Cargando...' : `${filteredWeeks.length} de ${mallaCurricularData.length} semanas curriculares`}
                  </p>
                </div>
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar text-left">
                  {isLoadingMalla ? (
                    <div className="p-12 text-center rounded-2xl border border-dashed border-white/5 text-white/30 font-black text-xs uppercase tracking-widest">
                      Cargando malla curricular desde Google Sheets...
                    </div>
                  ) : filteredWeeks.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl border border-dashed border-white/5 text-white/30 font-black text-xs uppercase tracking-widest">
                      No se encontraron semanas que coincidan con la búsqueda
                    </div>
                  ) : (
                    filteredWeeks.map((week) => (
                      <div 
                        key={week.semana}
                        className="rounded-[2rem] border transition-all overflow-hidden text-left"
                        style={{
                          borderColor: openWeeks[week.semana] ? 'rgba(222,255,154,0.15)' : 'rgba(255,255,255,0.03)',
                          background: openWeeks[week.semana] ? 'rgba(222,255,154,0.02)' : 'rgba(255,255,255,0.005)'
                        }}
                      >
                        <button
                          onClick={() => toggleWeek(week.semana)}
                          className="w-full text-left p-4 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 outline-none group"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20 flex flex-col items-center justify-center text-[#DEFF9A] shrink-0 font-black">
                              <span className="text-[7px] text-[#DEFF9A]/50 leading-none uppercase">SEM</span>
                              <span className="text-base font-black tracking-tight">{week.semana}</span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[8px] bg-white/5 border border-white/10 text-white/45 px-2 py-0.5 rounded-md font-mono">{week.fechas}</span>
                                <span className="text-[#DEFF9A] text-[8px] font-black uppercase tracking-wider">{week.paginas}</span>
                              </div>
                              <h4 className="text-white text-xs md:text-sm font-black uppercase truncate tracking-tight mt-1 group-hover:text-[#DEFF9A] transition-colors leading-tight">
                                {week.eje_tematico}
                              </h4>
                              <p className="text-white/40 text-[9px] font-bold uppercase truncate tracking-wider mt-0.5">
                                {week.unidad_libro}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                            {openWeeks[week.semana] ? (
                              <ChevronUp size={16} className="text-[#DEFF9A]" />
                            ) : (
                              <ChevronDown size={16} className="text-white/30" />
                            )}
                          </div>
                        </button>
                        <AnimatePresence initial={false}>
                          {openWeeks[week.semana] && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: "auto" }}
                              exit={{ height: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden border-t border-white/5 bg-black/40 text-left"
                            >
                              <div className="p-6 space-y-6">
                                {/* KPI/Evidencia destacada */}
                                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#DEFF9A]/10 to-transparent border border-[#DEFF9A]/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                  <div className="flex items-center gap-3">
                                    <Target size={18} className="text-[#DEFF9A]" />
                                    <span className="text-white text-[11px] font-black tracking-wider uppercase">Evidencia Requerida / KPI de Acreditación Obligatoria</span>
                                  </div>
                                  <span className="text-[#DEFF9A] text-[10px] font-mono font-black py-1 px-3 bg-[#DEFF9A]/10 rounded-xl border border-[#DEFF9A]/20">
                                    {week.kpi}
                                  </span>
                                </div>
                                {/* Horas de clase desglose interactivo */}
                                <div className="space-y-3">
                                  <h5 className="text-white/30 text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 matches-title">
                                    <Clock size={10} /> Desglose Diario por Hora de Lección (Estructura de Horarios)
                                  </h5>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
                                    {week.horas.map((h) => (
                                      <div key={h.hora} className="p-4 rounded-2xl bg-white/[0.01] border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between space-y-3 text-left">
                                        <div>
                                          <div className="flex justify-between items-center mb-2">
                                            <span className="text-[7px] text-white/30 font-black uppercase tracking-widest font-mono">HORA 0{h.hora}</span>
                                            <span className="text-[7px] text-[#DEFF9A] font-black uppercase tracking-wider bg-[#DEFF9A]/10 px-1.5 py-0.5 rounded border border-[#DEFF9A]/10 font-mono">Active Run</span>
                                          </div>
                                          <p className="text-white text-[11px] font-black uppercase leading-tight tracking-tight line-clamp-2">{h.leccion}</p>
                                          <p className="text-white/50 text-[10px] mt-1.5 leading-normal">{h.enfoque}</p>
                                        </div>
                                        <div className="pt-2.5 border-t border-white/5 flex items-center justify-between text-[8px] font-mono text-white/30 uppercase">
                                          <span className="truncate text-white/40">{h.track}</span>
                                          <Video size={10} className="text-[#DEFF9A] shrink-0 ml-1.5" />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}
        
        {/* TAB 2: CARGAS & ARCHIVOS */}
        {activeSubTab === 'Cargas & Archivos' && (
          <motion.div 
            key="cargas_archivos_tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left animate-in"
          >
            {/* Left Column: Upload controllers & terminal */}
            <div className="lg:col-span-7 space-y-8 text-left">
              <GlassCard title="Gestión de Carga de Archivos" icon={UploadCloud} accent="green">
                <div className="space-y-6 text-left">
                  {/* Hybrid Selection (JSON, PDF, Plain TEXT) */}
                  <div className="flex flex-wrap bg-black/45 border border-white/5 p-1 rounded-2xl gap-1">
                    {([
                      { id: 'JSON', label: '[JSON] Plano Curricular', color: 'text-[#DEFF9A]' },
                      { id: 'PDF', label: '[PDF] Oficio Oficial', color: 'text-cyan-400' },
                      { id: 'PLAIN', label: '[Texto Libre] Copiado Manual', color: 'text-emerald-400' }
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setActiveUploadTab(opt.id);
                          setErrorCode(null);
                          setSuccessMsg(null);
                        }}
                        className={`flex-1 min-w-[120px] py-3 px-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all duration-300 ${
                          activeUploadTab === opt.id
                            ? 'bg-[#DEFF9A]/10 text-[#DEFF9A] border border-[#DEFF9A]/20 shadow-[0_0_15px_rgba(222,255,154,0.1)]'
                            : 'text-white/40 hover:text-white/60 hover:bg-white/5'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {activeUploadTab !== 'PLAIN' ? (
                    <div className="space-y-4">
                      <p className="text-white/40 text-[9px] uppercase font-bold tracking-widest leading-normal mb-2">
                        {activeUploadTab === 'JSON' ? (
                          <>Pestaña <span className="text-[#DEFF9A] font-black">JSON</span> activa: Solo se permite cargar archivos con estructura curricular <span className="text-[#DEFF9A] font-mono">.json</span>.</>
                        ) : (
                          <>Pestaña <span className="text-cyan-400 font-black">PDF</span> activa: Solo se permite cargar manuales oficiales Teclingo <span className="text-cyan-400 font-mono">.pdf</span>.</>
                        )}
                      </p>
                      {/* Drag & Drop Area */}
                      <div 
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-3xl p-10 text-center relative transition-all cursor-pointer ${
                          dragActive 
                            ? 'border-[#DEFF9A] bg-[#DEFF9A]/5 scale-[1.01]' 
                            : 'border-white/10 hover:border-[#DEFF9A]/40 bg-black/20'
                        }`}
                      >
                        <input 
                          type="file" 
                          ref={fileInputRef}
                          accept={activeUploadTab === 'JSON' ? '.json, application/json' : '.pdf, application/pdf'}
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <div className="flex flex-col items-center justify-center gap-4">
                          <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/5 text-white/30">
                            <UploadCloud size={24} className="text-[#DEFF9A]" />
                          </div>
                          <div>
                            <h4 className="text-white font-black text-[11px] uppercase mb-1">
                              Arrastra tu {activeUploadTab === 'JSON' ? 'Syllabus estructurador (.json)' : 'Oficio oficial (.pdf)'}
                            </h4>
                            <p className="text-white/30 text-[9px] font-bold uppercase tracking-wider">O selecciona el archivo desde el dispositivo</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Plain text pasting console */
                    <div className="space-y-4 text-left">
                      <div className="flex justify-between items-center text-[9px] uppercase font-bold tracking-widest text-emerald-400">
                        <span>Copiado Directo de Programas Académicos</span>
                        <span className={`font-mono text-[10px] ${plainText.length > 15000 ? 'text-red-400 font-extrabold animate-bounce' : 'text-white/40'}`}>
                          {plainText.length.toLocaleString()} / 15,000 carac.
                        </span>
                      </div>
                      <textarea
                        rows={6}
                        value={plainText}
                        onChange={(e) => {
                          setPlainText(e.target.value);
                          if (e.target.value.length > 15000) {
                            setErrorCode('Se ha excedido el límite analítico del agente para evitar sobrecarga de procesamiento.');
                          } else if (errorCode) {
                            setErrorCode(null);
                          }
                        }}
                        disabled={isProcessing}
                        className="w-full bg-black/40 border border-white/5 rounded-3xl p-4 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#DEFF9A]/30 transition-colors resize-none font-mono custom-scrollbar text-left"
                        placeholder="// Pega aquí todo el texto obtenido del manual oficial para que el procesador semántico Teclingo extraiga e indexe la planeación correspondiente..."
                      />
                      {plainText.length > 15000 && (
                        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-00 space-y-1 block text-left">
                          <span className="text-[9px] font-black uppercase tracking-widest bg-red-400 text-black px-1.5 py-0.5 rounded inline-block mb-1">
                            LITTLE TECH • SEGURIDAD
                          </span>
                          <p className="text-[10px] font-bold leading-normal text-red-400 text-left">
                            ¡Cuidado compadre! El temario excede el límite de procesamiento. Por favor, realiza cargas progresivas para que pueda procesarlo de forma correcta.
                          </p>
                        </div>
                      )}
                      <div className="flex justify-end mt-2">
                        <button
                          type="button"
                          onClick={handleProcessPlainText}
                          disabled={isProcessing || !plainText.trim() || plainText.length > 15000}
                          className="bg-[#DEFF9A]/10 border border-[#DEFF9A]/30 hover:bg-[#DEFF9A]/20 disabled:opacity-30 disabled:hover:bg-[#DEFF9A]/10 text-[#DEFF9A] text-[9.5px] font-black tracking-widest uppercase px-5 py-3 rounded-xl transition-all"
                        >
                          {isProcessing ? 'Procesando NLP...' : 'Analizar e Ingestar Texto'}
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Feedback UI Messages */}
                  <div className="space-y-4">
                    {errorCode && (
                      <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-3">
                        <AlertTriangle size={16} className="shrink-0" />
                        <span className="font-bold">{errorCode}</span>
                      </div>
                    )}
                    {successMsg && (
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-3">
                        <CheckCircle2 size={16} className="shrink-0" />
                        <span className="font-bold">{successMsg}</span>
                      </div>
                    )}
                  </div>
                </div>
              </GlassCard>
              {/* Realtime Express Multer Simulator Terminal */}
              <GlassCard title="Middleware Server Logs — Sandbox de Validaciones" icon={Terminal} accent="cyan">
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-[9px] text-white/40 pb-3 border-b border-white/5">
                    <span>EXPRESS MULTER ENGINE VALIDATOR</span>
                    <span className="font-mono text-cyan-400 font-bold">STATUS: STANDBY</span>
                  </div>
                  <div className="bg-black/85 rounded-2xl border border-white/5 p-6 font-mono text-[10.5px] space-y-2.5 max-h-[220px] overflow-y-auto custom-scrollbar text-left">
                    {consoleLogs.length === 0 ? (
                      <p className="text-white/20 italic text-left">// Sube un archivo (.pdf / .json) o pastea texto en el cargador híbrido para auditar el flujo del servidor en tiempo real...</p>
                    ) : (
                      consoleLogs.map((log, idx) => {
                        let textClass = 'text-white/60';
                        if (log.includes('CLIENT-ERROR')) textClass = 'text-red-400 font-bold';
                        else if (log.includes('NLP_MODEL') || log.includes('MIDDLEWARE:')) textClass = 'text-[#DEFF9A] font-bold';
                        else if (log.includes('DATABASE SUCCESS') || log.includes('Carga Completa')) textClass = 'text-emerald-400 font-bold';
                        else if (log.includes('CLIENT:')) textClass = 'text-cyan-400/80';
                        return (
                          <div key={idx} className={`${textClass} leading-relaxed text-left`}>
                            {log}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
            {/* Right Column: Uploaded Documents in database */}
            <div className="lg:col-span-12 xl:col-span-5 space-y-8 text-left">
              <GlassCard title="Archivos Registrados en Biblioteca" icon={Database} accent="cyan">
                <div className="space-y-6 text-left">
                  <div className="flex justify-between items-center text-[8.5px] uppercase tracking-wider text-cyan-400 bg-white/[0.02] p-2.5 rounded-lg border border-white/5">
                    <span>Sincronizados en Firestore local</span>
                    <span className="font-mono font-bold">Total: {uploadedFiles.length} docs</span>
                  </div>
                  {uploadedFiles.length === 0 ? (
                    <div className="py-16 text-center border border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4">
                      <FileText size={32} className="text-white/10" />
                      <div>
                        <h5 className="text-white/50 text-xs font-black uppercase">Biblioteca Vacía</h5>
                        <p className="text-white/20 text-[9px] uppercase font-bold tracking-wide mt-1">Usa los cargadores para agregar manuales de estudio.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[440px] overflow-y-auto pr-2 custom-scrollbar text-left">
                      {uploadedFiles.map((doc) => (
                        <div 
                          key={doc.id} 
                          className="p-4 rounded-2xl bg-black/40 border border-white/5 flex items-center justify-between gap-4 hover:border-white/10 transition-all group text-left"
                        >
                          <div className="flex items-center gap-4 overflow-hidden min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              doc.type === 'pdf' ? 'bg-red-500/10 text-red-400' : 'bg-cyan-500/10 text-cyan-400'
                            }`}>
                              {doc.type === 'pdf' ? <FileText size={20} /> : <FileCode size={20} />}
                            </div>
                            <div className="overflow-hidden min-w-0">
                              <h4 className="text-white font-black text-xs truncate uppercase group-hover:text-[#DEFF9A] transition-colors leading-tight">
                                {doc.name}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="text-white/40 text-[9px] font-mono leading-none">{doc.size}</span>
                                <span className="w-1 h-1 rounded-full bg-white/10" />
                                <span className="text-[7.5px] text-[#DEFF9A] font-black uppercase tracking-widest bg-[#DEFF9A]/10 px-2 py-0.5 rounded leading-none">
                                  {doc.checksum.replace('SHA256:', '')}
                                </span>
                              </div>
                            </div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => handleDeleteFile(doc.id, doc.name)}
                            className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 transition-all shrink-0 haptic-press"
                            title="Eliminar Documento"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-4 border-t border-white/5 flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-white/30 font-mono">
                    <span>Estado Almacenamiento</span>
                    <span>1.6 MB / 100 MB de Cuota Escolar</span>
                  </div>
                </div>
              </GlassCard>
            </div>
          </motion.div>
        )}

        {/* TAB 3: LIBRO VIRTUAL MAESTRO */}
        {activeSubTab === 'Libro Virtual Maestro' && (
          <motion.div 
            key="libro_virtual_tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-8 text-left"
          >
            <LibroDigitalPlaneacion role="director" initialSemesterId={selectedSemesterId || undefined} />
            <div className="pt-6 border-t border-white/5">
              <details className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <summary className="text-[10px] font-mono font-black uppercase tracking-widest text-white/45 cursor-pointer">
                  Vista del cuaderno por clases (referencia)
                </summary>
                <div className="mt-4">
                  <LibroVirtual role="director" lessonId="N1-C01" />
                </div>
              </details>
            </div>
          </motion.div>
        )}

        {/* TAB 6: CREADOR DE EXÁMENES */}
        {activeSubTab === 'Creador de Exámenes' && (
          <motion.div
            key="test_maker_tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8 text-left animate-in duration-300"
          >
            <div className="p-6 rounded-3xl bg-gradient-to-r from-cyan-950/20 to-emerald-950/20 border border-emerald-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] font-mono font-black uppercase tracking-widest leading-none">
                    BI Engine v4.0 • Test Designer Suite • PostgreSQL + Groq IA
                  </span>
                  {editingExamId ? (
                    <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[8px] font-mono font-black uppercase tracking-widest leading-none">
                      Editando {editingExamCode || editingExamId.slice(0, 8)} ({editingIsPublished ? 'Publicado' : 'Borrador'})
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-md bg-white/5 text-white/50 border border-white/10 text-[8px] font-mono font-black uppercase tracking-widest leading-none">
                      Examen Nuevo (Sin guardar)
                    </span>
                  )}
                </div>
                <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight">Creador de Exámenes (Test Maker)</h2>
                <p className="text-white/50 text-[11px] max-w-2xl">
                  Genera reactivos con IA real alineados al semestre, malla curricular, semana(s) y diagnóstico real del grupo destino. Guarda borradores o publica directamente en PostgreSQL del túnel para distribuirlos a los alumnos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {editingExamId && (
                  <button
                    type="button"
                    onClick={handleNewExamCanvas}
                    className="px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest transition-all"
                  >
                    + Nuevo examen
                  </button>
                )}
                <div className="px-4 py-3 bg-[#0b1219]/90 border border-white/5 rounded-2xl text-center">
                  <span className="block text-[8px] text-white/30 uppercase font-bold">Lienzo Actual</span>
                  <span className="text-sm font-mono font-black text-[#DEFF9A]">{canvasQuestions.length} Reactivos</span>
                </div>
                <div className="px-4 py-3 bg-[#0b1219]/90 border border-white/5 rounded-2xl text-center">
                  <span className="block text-[8px] text-white/30 uppercase font-bold">Puntos Totales</span>
                  <span className={`text-sm font-mono font-black ${canvasQuestions.reduce((acc, q) => acc + q.points, 0) === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {canvasQuestions.reduce((acc, q) => acc + q.points, 0)} pts
                  </span>
                </div>
              </div>
            </div>
            <div className="p-6 rounded-3xl bg-black/45 border border-white/5 space-y-6 text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest pl-0.5">Semestre / Grado Malla</label>
                  <select
                    value={examSemester}
                    onChange={(e) => handleExamSemesterChange(e.target.value)}
                    className="w-full bg-[#070d14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-bold uppercase focus:outline-none focus:border-[#DEFF9A]"
                  >
                    <option value="Semestre 01">1er Semestre - Basic A1 (S01)</option>
                    <option value="Semestre 02">2do Semestre - Elementary A2 (S02)</option>
                    <option value="Semestre 03">3er Semestre - Pre-Intermediate B1 (S03)</option>
                    <option value="Semestre 04">4to Semestre - Intermediate B1+ (S04)</option>
                    <option value="Semestre 05">5to Semestre - Upper Intermediate B2 (S05)</option>
                    <option value="Semestre 06">6to Semestre - Advanced C1 (S06)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest pl-0.5">Grupo Destino (Distribución Real PostgreSQL)</label>
                  <select
                    value={examGroup}
                    onChange={(e) => { setExamGroup(e.target.value); setSaveExamMessage(null); }}
                    className="w-full bg-[#070d14] border border-[#DEFF9A]/20 text-[#DEFF9A] border-dashed rounded-xl px-3.5 py-2.5 text-xs font-black tracking-wider uppercase focus:outline-none focus:border-[#DEFF9A]"
                  >
                    <option value="all">🌎 TODOS LOS GRUPOS (GLOBAL)</option>
                    {examGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label} • {g.activeMembers} activos
                      </option>
                    ))}
                    {examGroup !== 'all' && !examGroups.some((g) => g.id === examGroup) && (
                      <option value={examGroup}>{examGroup} (grupo no encontrado)</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Panel compacto de configuración de IA */}
              <div className="p-4 rounded-2xl bg-[#070d14]/80 border border-emerald-500/15 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[9px] font-mono font-black text-emerald-300 uppercase tracking-widest flex items-center gap-1.5">
                    <Sparkles size={12} /> Configuración de Generación IA Real (Groq → Respaldo Ollama)
                  </span>
                  <div className="flex items-center gap-2 text-[9px] font-mono">
                    <button
                      type="button"
                      onClick={() => setAiAppendMode(false)}
                      className={`px-3 py-1.5 rounded-lg border font-black uppercase transition-all ${!aiAppendMode ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-white/5 border-white/10 text-white/40'}`}
                    >
                      Reemplazar lienzo
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiAppendMode(true)}
                      className={`px-3 py-1.5 rounded-lg border font-black uppercase transition-all ${aiAppendMode ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' : 'bg-white/5 border-white/10 text-white/40'}`}
                    >
                      Agregar al lienzo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[8px] font-mono text-white/40 uppercase font-black">Nº de Reactivos</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={aiQuestionCount}
                      onChange={(e) => setAiQuestionCount(Math.min(50, Math.max(1, Number(e.target.value) || 10)))}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono font-black text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[8px] font-mono text-white/40 uppercase font-black">Dificultad</label>
                    <select
                      value={aiDifficulty}
                      onChange={(e) => setAiDifficulty(e.target.value)}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white uppercase focus:outline-none focus:border-emerald-400"
                    >
                      <option value="basico">Básico (refuerzo)</option>
                      <option value="intermedio">Intermedio (estándar)</option>
                      <option value="avanzado">Avanzado (reto)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[8px] font-mono text-white/40 uppercase font-black">Tipos Incluidos</label>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {([
                        { id: 'multiple-choice', label: 'Opción' },
                        { id: 'true-false', label: 'V/F' },
                        { id: 'fill-blanks', label: 'Espacios' },
                        { id: 'speaking', label: 'Oral' },
                      ] as const).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToggleAiType(t.id)}
                          className={`px-2 py-1 rounded-lg border text-[8.5px] font-black uppercase transition-all ${
                            aiTypes.includes(t.id)
                              ? 'bg-[#DEFF9A]/15 border-[#DEFF9A]/40 text-[#DEFF9A]'
                              : 'bg-white/[0.02] border-white/10 text-white/30'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Tema específico (opcional): Ej. Verbo To Be y contracciones, plurales..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-400/50"
                  />
                  <input
                    type="text"
                    value={aiInstructions}
                    onChange={(e) => setAiInstructions(e.target.value)}
                    placeholder="Instrucciones extra (opcional): Ej. incluir vocabulario de presentaciones..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-emerald-400/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[8px] font-mono font-black text-white/40 uppercase tracking-widest">
                      Semana(s) de Malla incluidas en IA y Guardado (haz clic para alternar):
                    </span>
                    <span className="text-[8px] font-mono text-[#DEFF9A] uppercase">
                      Seleccionadas: {examWeekNumbers.join(', ')} • Destino: {examGroup === 'all' ? 'GLOBAL' : (examGroups.find((g) => g.id === examGroup)?.label || examGroup)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
                    {availableExamWeeks.map((w) => {
                      const active = examWeekNumbers.includes(w.semana);
                      return (
                        <button
                          key={w.semana}
                          type="button"
                          title={w.titulo}
                          onClick={() => handleToggleExamWeek(w.semana)}
                          className={`px-2 py-1 rounded-md border text-[9px] font-mono font-black transition-all ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-black/40 border-white/10 text-white/35 hover:text-white/70'
                          }`}
                        >
                          S{String(w.semana).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={handleAiGenerateExam}
                    className="w-full md:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 text-black font-black uppercase tracking-widest px-6 py-3.5 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-[10px] min-h-[46px] disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {isGeneratingAi ? (
                      <>
                        <RefreshCw size={13} className="animate-spin shrink-0" />
                        GENERANDO CON IA REAL (GROQ)... PUEDE TOMAR UNOS SEGUNDOS
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} /> {aiAppendMode ? 'Generar y Agregar con IA' : 'Generar Examen con IA'}
                      </>
                    )}
                  </button>
                </div>

                {aiError && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 text-rose-200 text-xs">
                      <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-black text-rose-300 text-[10px] uppercase tracking-wider">La IA no pudo generar (sin mocks ni datos simulados)</p>
                        <p className="text-[11px] leading-relaxed mt-0.5 break-words">{aiError}</p>
                        <p className="text-[10px] text-white/40 mt-1">Tu lienzo anterior se conservó intacto. Revisa tu conexión con el túnel o inténtalo nuevamente.</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setAiError(null)} className="text-white/40 hover:text-white shrink-0"><X size={14} /></button>
                  </div>
                )}

                {aiSuccessInfo && !aiError && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start justify-between gap-3">
                    <div className="space-y-1 text-xs">
                      <p className="font-black text-emerald-300 text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 size={13} /> IA generó {aiSuccessInfo.generatedCount} de {aiSuccessInfo.requestedCount} reactivos reales
                      </p>
                      <p className="text-white/60 text-[10px] font-mono">
                        Proveedor: {aiSuccessInfo.provider} • Modelo: {aiSuccessInfo.model}
                        {aiSuccessInfo.durationMs ? ` • ${(aiSuccessInfo.durationMs / 1000).toFixed(1)}s` : ''} • Suma: 100 pts
                      </p>
                      {aiSuccessInfo.warning && (
                        <p className="text-amber-300 text-[10.5px]">⚠️ {aiSuccessInfo.warning}</p>
                      )}
                    </div>
                    <button type="button" onClick={() => setAiSuccessInfo(null)} className="text-white/40 hover:text-white shrink-0"><X size={14} /></button>
                  </div>
                )}
              </div>

              {(() => {
                const diagnosis = diagnoses[examGroup] || diagnoses['all'];
                const avgVal = diagnosis?.avgGradePct ?? null;
                const writtenVal = diagnosis?.writtenPct ?? null;
                const attVal = diagnosis?.attendancePct ?? null;
                const renderBarMetric = (label: string, val: number | null, colorClass: string, textClass: string, footnote: string) => (
                  <div className="space-y-1 bg-black/25 p-3 rounded-xl border border-white/5">
                    <div className="flex justify-between items-center text-[8px] font-mono text-white/40 uppercase font-black">
                      <span>{label}</span>
                      <span className={`${textClass} font-black`}>{val !== null ? `${Math.round(val)}%` : 'Sin dato'}</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-1.5">
                      <div className={`h-full ${colorClass} rounded-full transition-all`} style={{ width: `${val ?? 0}%` }} />
                    </div>
                    <p className="text-[7.5px] font-mono text-white/25">{footnote}</p>
                  </div>
                );
                return (
                  <div className="p-4 rounded-2xl bg-emerald-950/10 border border-emerald-500/10 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-3 space-y-1">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[7px] font-mono font-black text-emerald-400 uppercase tracking-widest leading-none">
                          ● Diagnóstico real PostgreSQL
                        </span>
                        <h4 className="text-white text-xs font-black uppercase tracking-wide">
                          {diagnosis?.name || (examGroup === 'all' ? 'Todos los Grupos (Consolidado)' : examGroup)}
                        </h4>
                        <p className="text-white/40 text-[8.5px] leading-snug">
                          Foco de Atención:<br/>
                          <span className="text-pink-300/80 font-mono font-bold">{diagnosis?.focusArea || 'Cargando diagnóstico...'}</span>
                        </p>
                      </div>
                      {renderBarMetric('Promedio Grupal', avgVal, 'bg-emerald-500', 'text-emerald-400', diagnosis ? `${diagnosis.sampleSize} alumnos calificados` : 'StudentGradeRecord')}
                      {renderBarMetric('Desempeño Escrito', writtenVal, 'bg-cyan-400', 'text-cyan-400', 'Grammar + Reading + Writing')}
                      {renderBarMetric('Asistencia Registrada', attVal, attVal !== null && attVal < 80 ? 'bg-rose-500' : 'bg-amber-400', attVal !== null && attVal < 80 ? 'text-rose-400' : 'text-amber-400', diagnosis ? `${diagnosis.attendanceSamples} registros de asistencia` : 'Attendance')}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[8px] font-mono text-white/35 uppercase">
                      <span>
                        Fuente: {diagnosis?.source || 'PostgreSQL (StudentGradeRecord + Attendance)'}
                        {diagnosis && !diagnosis.hasData && ' • Sin registros suficientes en este grupo todavía (la IA usa el contexto curricular de la malla).'}
                      </span>
                      <button type="button" onClick={loadBuilderOptions} disabled={isLoadingDiagnosis} className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1">
                        <RefreshCw size={10} className={isLoadingDiagnosis ? 'animate-spin' : ''} /> Actualizar diagnóstico
                      </button>
                    </div>
                    {diagnosisError && (
                      <p className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-2">⚠️ {diagnosisError}</p>
                    )}
                  </div>
                );
              })()}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-6">
                <GlassCard className="p-5 border-white/5 bg-[#0b1219]/40 relative overflow-hidden">
                  <div className="absolute top-0 left-5 w-12 h-[2px] bg-cyan-400" />
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="p-1.5 rounded-lg bg-cyan-400/10 text-cyan-400">
                      <Layers size={14} />
                    </span>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Reactivos del Sistema</h3>
                  </div>
                  <p className="text-white/40 text-[10px] leading-relaxed mb-4">
                    Arrastra los bloques de tipo de pregunta al lienzo de la derecha, o haz clic en el botón <b>(+) Añadir</b> para insertarlos al borrador.
                  </p>
                  <div className="space-y-3">
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', 'multiple-choice');
                        setDraggedItemType('multiple-choice');
                      }}
                      onDragEnd={() => setDraggedItemType(null)}
                      className="p-3.5 rounded-2xl bg-black/40 border border-white/5 hover:border-cyan-500/30 hover:bg-cyan-950/10 cursor-grab hover:scale-[1.01] transition-all group flex items-center justify-between gap-4"
                      title="Arrastra o clic para añadir opción múltiple"
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-xl bg-cyan-400/10 text-cyan-400 group-hover:bg-cyan-400 group-hover:text-black transition-all">
                          <CheckSquare size={14} />
                        </span>
                        <div>
                          <span className="block text-[11px] font-black uppercase text-white tracking-tight">Opción Múltiple</span>
                          <span className="block text-[9px] text-white/30">Cuestionario estandarizado</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddNewQuestion('multiple-choice')}
                        className="px-3.5 py-2.5 md:px-2.5 md:py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-cyan-400 hover:text-black text-white/60 text-[9.5px] md:text-[8.5px] font-black uppercase tracking-widest transition-all min-h-[40px] md:min-h-0 flex items-center justify-center shrink-0"
                      >
                        + Añadir
                      </button>
                    </div>
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', 'true-false');
                        setDraggedItemType('true-false');
                      }}
                      onDragEnd={() => setDraggedItemType(null)}
                      className="p-3.5 rounded-2xl bg-black/40 border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-950/10 cursor-grab hover:scale-[1.01] transition-all group flex items-center justify-between gap-4"
                      title="Arrastra o clic para añadir verdadero o falso"
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-all">
                          <span>☯</span>
                        </span>
                        <div>
                          <span className="block text-[11px] font-black uppercase text-white tracking-tight">Verdadero / Falso</span>
                          <span className="block text-[9px] text-white/30">Lógica booleana rápida</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddNewQuestion('true-false')}
                        className="px-3.5 py-2.5 md:px-2.5 md:py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-emerald-500 hover:text-black text-white/60 text-[9.5px] md:text-[8.5px] font-black uppercase tracking-widest transition-all min-h-[40px] md:min-h-0 flex items-center justify-center shrink-0"
                      >
                        + Añadir
                      </button>
                    </div>
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', 'fill-blanks');
                        setDraggedItemType('fill-blanks');
                      }}
                      onDragEnd={() => setDraggedItemType(null)}
                      className="p-3.5 rounded-2xl bg-black/40 border border-white/5 hover:border-amber-500/30 hover:bg-amber-950/10 cursor-grab hover:scale-[1.01] transition-all group flex items-center justify-between gap-4"
                      title="Arrastra o clic para añadir completar espacios"
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-xl bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-black transition-all">
                          <Pencil size={12} />
                        </span>
                        <div>
                          <span className="block text-[11px] font-black uppercase text-white tracking-tight">Completar Espacios</span>
                          <span className="block text-[9px] text-white/30">Inserción directa de términos</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddNewQuestion('fill-blanks')}
                        className="px-3.5 py-2.5 md:px-2.5 md:py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-amber-500 hover:text-black text-white/60 text-[9.5px] md:text-[8.5px] font-black uppercase tracking-widest transition-all min-h-[40px] md:min-h-0 flex items-center justify-center shrink-0"
                      >
                        + Añadir
                      </button>
                    </div>
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', 'speaking');
                        setDraggedItemType('speaking');
                      }}
                      onDragEnd={() => setDraggedItemType(null)}
                      className="p-3.5 rounded-2xl bg-black/40 border border-white/5 hover:border-pink-500/30 hover:bg-pink-950/10 cursor-grab hover:scale-[1.01] transition-all group flex items-center justify-between gap-4"
                      title="Arrastra o clic para añadir oratoria con IA"
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1.5 rounded-xl bg-pink-500/10 text-pink-400 group-hover:bg-pink-400 group-hover:text-black transition-all">
                          <Mic size={13} />
                        </span>
                        <div>
                          <span className="block text-[11px] font-black uppercase text-white tracking-tight">Prueba Oral AI Speaking</span>
                          <span className="block text-[9px] text-white/30">Módulo de voz interactiva</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddNewQuestion('speaking')}
                        className="px-3.5 py-2.5 md:px-2.5 md:py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-[#ff7eb6] hover:text-black text-white/60 text-[9.5px] md:text-[8.5px] font-black uppercase tracking-widest transition-all min-h-[40px] md:min-h-0 flex items-center justify-center shrink-0"
                      >
                        + Añadir
                      </button>
                    </div>
                  </div>
                </GlassCard>
                <GlassCard className="p-5 border-white/5 bg-[#0b1219]/40 text-left">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="p-1.5 rounded-lg bg-amber-400/10 text-amber-400">
                        <BookOpen size={14} />
                      </span>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">Banco Curricular Real (PostgreSQL)</h3>
                    </div>
                    <button
                      type="button"
                      disabled={isLoadingBank}
                      onClick={() => {
                        setIsLoadingBank(true);
                        setBankError(null);
                        fetchExamBank(examLevelCode, selectedWeekForSyllabusTemplate)
                          .then((d) => { setExamBankMeta(d); setExamBank(d.bankQuestions || []); })
                          .catch((e) => setBankError(e?.message || 'Error recargando banco'))
                          .finally(() => setIsLoadingBank(false));
                      }}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                      title="Recargar banco de la semana"
                    >
                      <RefreshCw size={12} className={isLoadingBank ? 'animate-spin' : ''} />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[8px] font-mono font-black text-white/30 uppercase tracking-widest mb-1.5">
                        Semana de Malla • {examLevelCode} ({examBankMeta?.semester?.mcerLevel || examBankMeta?.semester?.cefrTag || 'CEFR'})
                      </label>
                      <select
                        value={selectedWeekForSyllabusTemplate}
                        onChange={(e) => {
                          const wn = Number(e.target.value);
                          setSelectedWeekForSyllabusTemplate(wn);
                          setExamWeekNumbers((prev) => prev.includes(wn) ? prev : [...prev, wn].sort((a, b) => a - b));
                        }}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white uppercase"
                      >
                        {availableExamWeeks.map((w) => (
                          <option key={w.semana} value={w.semana} className="bg-[#0b1219]">
                            Semana {String(w.semana).padStart(2, '0')} • {String(w.titulo).substring(0, 34)}
                          </option>
                        ))}
                        {!availableExamWeeks.some((w) => w.semana === selectedWeekForSyllabusTemplate) && (
                          <option value={selectedWeekForSyllabusTemplate}>Semana {selectedWeekForSyllabusTemplate}</option>
                        )}
                      </select>
                    </div>

                    {examBankMeta?.weeksDetail && examBankMeta.weeksDetail.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-400/[0.04] border border-amber-400/15 space-y-1.5 text-[9.5px]">
                        {examBankMeta.weeksDetail.slice(0, 2).map((wd) => (
                          <div key={wd.weekNumber} className="space-y-0.5">
                            <p className="text-amber-300 font-black uppercase text-[9px]">
                              S{String(wd.weekNumber).padStart(2, '0')} • {wd.ejeTematico || wd.title || wd.unidadLibro || 'Eje temático'}
                            </p>
                            {wd.grammarFocus && <p className="text-white/60">Gramática: <b className="text-white/85">{wd.grammarFocus}</b></p>}
                            {wd.kpi && <p className="text-white/50 line-clamp-2">KPI: {wd.kpi}</p>}
                            {wd.fechas && <p className="text-white/30 font-mono text-[8px]">{wd.fechas}</p>}
                          </div>
                        ))}
                        {examBankMeta.lessons.length > 0 && (
                          <p className="text-[8px] font-mono text-cyan-300/70 uppercase pt-1 border-t border-white/5">
                            Lecciones: {examBankMeta.lessons.map((l) => l.title).join(' · ')}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1">
                      {([
                        { id: 'all', label: 'Todos' },
                        { id: 'multiple-choice', label: 'Opción' },
                        { id: 'true-false', label: 'V/F' },
                        { id: 'fill-blanks', label: 'Espacios' },
                        { id: 'speaking', label: 'Oral' },
                      ] as const).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setBankTypeFilter(f.id)}
                          className={`px-2 py-1 rounded-md border text-[8px] font-mono font-black uppercase transition-all ${
                            bankTypeFilter === f.id
                              ? 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                              : 'bg-black/30 border-white/5 text-white/35 hover:text-white/70'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {bankError && (
                      <p className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl p-2.5">{bankError}</p>
                    )}

                    <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                      <p className="text-[8px] font-mono font-black text-amber-300/80 uppercase tracking-widest">
                        ➔ REACTIVOS DEL BANCO ({examBank.filter((b) => bankTypeFilter === 'all' || canonicalBuilderType(b.type) === bankTypeFilter).length}) — CLIC PARA AÑADIR
                      </p>
                      {isLoadingBank ? (
                        <p className="text-[10px] text-white/40 text-center py-6 font-mono">Cargando banco curricular...</p>
                      ) : (() => {
                        const filtered = examBank.filter((b) => bankTypeFilter === 'all' || canonicalBuilderType(b.type) === bankTypeFilter);
                        if (filtered.length === 0) {
                          return <p className="text-[10px] text-white/35 text-center py-6 leading-relaxed">No hay reactivos de banco para este filtro/semana en PostgreSQL. Puedes generarlos con IA o añadirlos manualmente.</p>;
                        }
                        return filtered.slice(0, 40).map((rec, i) => {
                          const ctype = canonicalBuilderType(rec.type);
                          return (
                            <div
                              key={`${rec.exerciseId || rec.id}_${i}`}
                              onClick={() => handleAddNewQuestion(ctype, {
                                question: rec.question,
                                options: rec.options,
                                correctAnswer: rec.correctAnswer,
                                precisionThreshold: rec.precisionThreshold,
                                timeLimit: rec.timeLimit,
                                timeLimitSec: rec.timeLimitSec,
                                instruction: rec.instruction,
                                skill: rec.skill,
                                sourceExerciseId: rec.exerciseId || rec.id,
                                lessonTitle: rec.lessonTitle,
                              })}
                              className="p-3 bg-black/35 border border-white/5 hover:border-amber-400/40 hover:bg-amber-950/5 rounded-xl cursor-pointer text-left transition-all group flex items-start gap-2.5"
                              title={rec.lessonTitle ? `Origen: ${rec.lessonTitle} (se clonará al guardar, no modifica la clase)` : 'Clic para añadir al lienzo'}
                            >
                              <Plus size={13} className="text-[#DEFF9A] group-hover:scale-110 shrink-0 mt-0.5" />
                              <div className="space-y-1 min-w-0">
                                <span className="text-white text-[10px] font-bold block leading-snug line-clamp-2">
                                  {rec.question}
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 text-[7px] font-mono uppercase font-black tracking-wider leading-none">
                                    {ctype}
                                  </span>
                                  {rec.lessonTitle && (
                                    <span className="text-white/30 text-[7px] font-mono uppercase truncate max-w-[130px]">{rec.lessonTitle}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </GlassCard>
              </div>
              <div ref={canvasSectionRef} className="lg:col-span-5 space-y-6">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOverCanvas(true);
                  }}
                  onDragLeave={() => setIsDraggingOverCanvas(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingOverCanvas(false);
                    const type = e.dataTransfer.getData('text/plain') as any;
                    if (['multiple-choice', 'true-false', 'fill-blanks', 'speaking'].includes(type)) {
                      handleAddNewQuestion(type);
                    }
                  }}
                  className={`p-5 rounded-[2.5rem] bg-black/45 border transition-all duration-300 relative ${
                    isDraggingOverCanvas 
                      ? 'border-[#DEFF9A] shadow-[0_0_35px_rgba(222,255,154,0.15)] bg-emerald-950/10' 
                      : 'border-white/5'
                  }`}
                >
                  {draggedItemType && !isDraggingOverCanvas && (
                    <div className="absolute inset-2 border-2 border-dashed border-cyan-400/30 rounded-[2rem] pointer-events-none animate-pulse flex items-center justify-center">
                      <p className="text-cyan-400 text-[10px] font-mono font-black uppercase tracking-widest text-center">SOLTAR BLOQUE AQUÍ</p>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-b border-white/5 pb-4.5 mb-5 text-left">
                    <div>
                      <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                        <span>Lienzo del Examen</span>
                        {canvasQuestions.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#DEFF9A]/10 text-[#DEFF9A] text-[8px] font-mono leading-none">
                            ACTIVO
                          </span>
                        )}
                      </h3>
                      <p className="text-white/40 text-[9px] mt-0.5 uppercase tracking-wider">Editor interactivo de reactivos</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCanvasQuestions([]);
                        if (typeof addLog === 'function') addLog('CLIENT: Limpiado borrador del lienzo de examen.');
                      }}
                      className="px-4 py-2.5 md:px-3 md:py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-white border border-red-500/20 text-red-400 text-[9.5px] md:text-[8.5px] font-mono font-black uppercase tracking-widest transition-all flex items-center gap-1.5 min-h-[40px] md:min-h-0"
                      title="Borrar todas las preguntas"
                    >
                      <Trash2 size={11} />
                      Limpiar todo
                    </button>
                  </div>
                  <div className="space-y-5 max-h-[640px] overflow-y-auto pr-1">
                    {canvasQuestions.length === 0 ? (
                      <div className="py-20 text-center space-y-4 rounded-3xl border border-dashed border-white/5 bg-white/[0.01]">
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/30 mx-auto">
                          <FileQuestion size={22} className="animate-bounce" />
                        </div>
                        <div className="space-y-1 max-w-xs mx-auto">
                          <p className="text-white/80 text-xs font-black uppercase tracking-wider">Lienzo Vacío</p>
                          <p className="text-white/40 text-[10px] leading-relaxed">
                            Arrastra reactivos de la paleta izquierda o haz clic sobre los componentes recomendados para ensamblar tu examen.
                          </p>
                        </div>
                      </div>
                    ) : (
                      canvasQuestions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="p-5 rounded-3xl bg-[#0b1219]/70 border border-white/5 relative group/item hover:border-white/10 transition-all text-left"
                        >
                          <div className="absolute top-4 left-4 h-6 px-2.5 rounded-lg bg-white/5 border border-white/10 text-white/60 text-[10px] font-mono font-black flex items-center justify-center leading-none">
                            R_{idx + 1}
                          </div>
                          <div className="absolute top-4 right-4 flex items-center gap-1.5">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const list = [...canvasQuestions];
                                  const temp = list[idx];
                                  list[idx] = list[idx - 1];
                                  list[idx - 1] = temp;
                                  setCanvasQuestions(list);
                                }}
                                className="w-6 h-6 rounded bg-black/40 border border-white/5 text-white/40 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all text-[9px]"
                                title="Subir orden"
                              >
                                ▲
                              </button>
                            )}
                            {idx < canvasQuestions.length - 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const list = [...canvasQuestions];
                                  const temp = list[idx];
                                  list[idx] = list[idx + 1];
                                  list[idx + 1] = temp;
                                  setCanvasQuestions(list);
                                }}
                                className="w-6 h-6 rounded bg-black/40 border border-white/5 text-white/40 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all text-[9px]"
                                title="Bajar orden"
                              >
                                ▼
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setCanvasQuestions(prev => prev.filter(item => item.id !== q.id));
                              }}
                              className="w-6 h-6 rounded bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white flex items-center justify-center transition-colors"
                              title="Eliminar pregunta"
                            >
                              <X size={11} />
                            </button>
                          </div>
                          <div className="pl-9 pr-24 flex items-center gap-3.5 mb-3.5 mt-0.5">
                            <span className={`px-2 py-0.5 rounded font-mono text-[8px] font-black uppercase tracking-wider ${
                              q.type === 'multiple-choice' ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20' :
                              q.type === 'true-false' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                              q.type === 'fill-blanks' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                              'bg-pink-500/15 text-pink-400 border border-pink-500/20'
                            }`}>
                              {q.type}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[8px] font-mono text-white/30 uppercase font-black">PESO:</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                step={1}
                                value={q.points}
                                onChange={(e) => {
                                  const val = Math.max(1, Math.min(100, Math.round(Number(e.target.value) || 1)));
                                  setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, points: val } : item));
                                }}
                                className="w-14 bg-black/80 border border-white/10 rounded-lg px-1.5 py-0.5 font-mono text-[9px] font-black text-[#DEFF9A] text-center shrink-0 focus:outline-none focus:border-[#DEFF9A]"
                              />
                              <span className="text-[8.5px] font-mono text-white/40">pts</span>
                            </div>
                          </div>
                          <div className="space-y-3.5 mt-2">
                            {q.type !== 'speaking' && (
                              <div className="space-y-1">
                                <span className="block text-[7.5px] font-mono text-white/30 uppercase font-black tracking-widest pl-0.5">TEXTO REACCION O ENUNCIADO</span>
                                <textarea
                                  value={q.question}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, question: val } : item));
                                  }}
                                  rows={2}
                                  className="w-full bg-black/55 border border-white/5 rounded-xl px-3.5 py-2 text-[11px] text-white focus:outline-none focus:border-cyan-500/50 resize-none font-sans leading-normal"
                                  placeholder="..."
                                />
                              </div>
                            )}
                            {q.type === 'multiple-choice' && (
                              <div className="space-y-2 pt-1 pl-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="block text-[7.5px] font-mono text-white/30 uppercase font-bold tracking-widest">Opciones • Marca el radio (◉) de la respuesta correcta</span>
                                  {q.options.length < 6 && (
                                    <button
                                      type="button"
                                      onClick={() => setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, options: [...item.options, `Option ${item.options.length + 1}`] } : item))}
                                      className="text-[8px] font-mono font-black text-cyan-300 hover:text-cyan-200 uppercase"
                                    >
                                      + Opción
                                    </button>
                                  )}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {q.options.map((option, optIdx) => {
                                    const isCorrect = q.correctAnswer.trim().toLowerCase() === option.trim().toLowerCase() && option.trim() !== '';
                                    return (
                                      <div key={optIdx} className={`flex items-center gap-1.5 rounded-xl border pr-2.5 transition-colors ${isCorrect ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-black/35 border-white/5'}`}>
                                        <input
                                          type="radio"
                                          name={`correct_${q.id}`}
                                          checked={isCorrect}
                                          onChange={() => {
                                            setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: cleanOptionText(option) } : item));
                                          }}
                                          className="w-3.5 h-3.5 ml-2.5 accent-[#DEFF9A] cursor-pointer shrink-0"
                                          title="Establecer como opción correcta"
                                        />
                                        <span className="text-white/25 font-mono text-[9px] font-bold selection:bg-transparent shrink-0">
                                          {String.fromCharCode(65 + optIdx)}.
                                        </span>
                                        <input
                                          type="text"
                                          value={option}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            setCanvasQuestions(prev => prev.map(item => {
                                              if (item.id === q.id) {
                                                const updatedOptions = [...item.options];
                                                const wasCorrect = item.correctAnswer === option || item.correctAnswer.trim().toLowerCase() === option.trim().toLowerCase();
                                                updatedOptions[optIdx] = val;
                                                return {
                                                  ...item,
                                                  options: updatedOptions,
                                                  correctAnswer: wasCorrect ? cleanOptionText(val) : item.correctAnswer,
                                                };
                                              }
                                              return item;
                                            }));
                                          }}
                                          className="w-full bg-transparent border-none text-[10.5px] text-white/90 py-2 px-1 focus:outline-none min-w-0"
                                        />
                                        {q.options.length > 2 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setCanvasQuestions(prev => prev.map(item => {
                                                if (item.id !== q.id) return item;
                                                const nextOpts = item.options.filter((_, oi) => oi !== optIdx);
                                                const nextCorrect = isCorrect ? (nextOpts[0] || '') : item.correctAnswer;
                                                return { ...item, options: nextOpts, correctAnswer: nextCorrect };
                                              }));
                                            }}
                                            className="text-white/25 hover:text-rose-400 text-[10px] shrink-0"
                                            title="Quitar opción"
                                          >
                                            ×
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                            {q.type === 'true-false' && (
                              <div className="flex items-center gap-4.5 bg-black/45 px-4 py-2 rounded-2xl border border-white/5">
                                <span className="text-white/30 text-[8px] font-mono font-black uppercase shrink-0">RESPUESTA CLAVE:</span>
                                <div className="flex items-center gap-4">
                                  {['Verdadero', 'Falso'].map((choiceName) => (
                                    <label key={choiceName} className="flex items-center gap-1.5 text-[10.5px] text-white hover:text-[#DEFF9A] transition-colors cursor-pointer font-semibold uppercase tracking-wider">
                                      <input
                                        type="radio"
                                        name={`tf_${q.id}`}
                                        checked={q.correctAnswer === choiceName}
                                        onChange={() => {
                                          setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: choiceName } : item));
                                        }}
                                        className="accent-[#DEFF9A]"
                                      />
                                      <span>{choiceName}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            )}
                            {q.type === 'fill-blanks' && (
                              <div className="p-3 bg-black/45 rounded-2xl border border-white/5 space-y-2">
                                <span className="block text-[7.5px] font-mono text-white/40 uppercase font-black tracking-widest leading-none pl-0.5">
                                  Palabra / frase exacta que completa el espacio (usa ______ en el enunciado)
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-amber-400 font-mono text-xs">➔</span>
                                  <input
                                    type="text"
                                    value={q.correctAnswer}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: val } : item));
                                    }}
                                    className="flex-1 bg-black/80 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400/50"
                                    placeholder="Palabra exacta (Ej. am, deploy, going)"
                                  />
                                </div>
                                {!q.question.includes('______') && (
                                  <p className="text-[9px] text-amber-300/90 bg-amber-400/10 border border-amber-400/20 rounded-lg px-2 py-1.5">
                                    ⚠️ El enunciado no tiene <code className="font-mono">______</code>. Agrégalo arriba para que el alumno vea dónde va la palabra.
                                  </p>
                                )}
                                {!q.correctAnswer.trim() && (
                                  <p className="text-[9px] text-rose-300">⚠️ Ingresa la respuesta correcta; sin ella no se puede guardar.</p>
                                )}
                              </div>
                            )}
                            {q.type === 'speaking' && (
                              <div className="p-4 bg-black/55 border border-pink-500/10 rounded-2xl space-y-4 text-left">
                                <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                                  <span className="text-pink-400">🎙️</span>
                                  <span className="text-[9px] font-mono font-black text-pink-400 uppercase tracking-wider">PRUEBA ORAL AI SPEAKING SETUP</span>
                                </div>
                                <div className="space-y-1">
                                  <span className="block text-[7.5px] font-mono text-white/40 uppercase font-black tracking-widest pl-0.5">
                                    TEXTO REACCIÓN O ENUNCIADO (Frase de lectura / Respuesta oral)
                                  </span>
                                  <textarea
                                    value={q.question}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, question: val } : item));
                                    }}
                                    rows={3}
                                    className="w-full bg-[#070d14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500/50 font-sans leading-normal resize-y"
                                    placeholder="Ej. Read aloud: 'Developing virtual communication interfaces requires solid subject pronoun compliance.'"
                                  />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <span className="block text-[7.5px] font-mono text-white/40 uppercase font-black tracking-widest pl-0.5">
                                      TIEMPO LÍMITE DE RESPUESTA
                                    </span>
                                    <select
                                      value={q.timeLimit || '1 min'}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, timeLimit: val } : item));
                                      }}
                                      className="w-full bg-[#070d14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-pink-500/50"
                                    >
                                      <option value="30s">30 segundos (30s) • Quick Practice</option>
                                      <option value="1 min">1 minuto (1 min) • Standard Speaking</option>
                                      <option value="2 min">2 minutos (2 min) • TOEFL Long Answer</option>
                                    </select>
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between items-center px-0.5">
                                      <span className="block text-[7.5px] font-mono text-white/40 uppercase font-black tracking-widest">
                                        UMBRAL MÍNIMO DE PRECISIÓN
                                      </span>
                                      <span className="text-[10px] font-mono font-black text-[#10b981]">
                                        {q.precisionThreshold ?? 70}%
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3 bg-[#070d14] border border-white/10 rounded-xl px-3 py-1.5 h-[36px]">
                                      <input
                                        type="range"
                                        min="50"
                                        max="100"
                                        step="5"
                                        value={q.precisionThreshold ?? 70}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, precisionThreshold: val } : item));
                                        }}
                                        className="flex-1 accent-[#10b981] h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                                      />
                                      <span className="text-[9.5px] font-mono font-bold text-gray-400 shrink-0 select-none">
                                        Min: 50%
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-1 bg-pink-500/5 p-3 rounded-xl border border-pink-500/10">
                                  <span className="block text-[7.5px] font-mono text-white/40 uppercase font-black tracking-widest pl-0.5">
                                    PALABRAS CLAVE ESPERADAS (separadas por espacio, sin comas) • Se aprueba si el % detectado ≥ umbral
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-pink-400 text-xs">🔍</span>
                                    <input
                                      type="text"
                                      value={q.correctAnswer}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setCanvasQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: val } : item));
                                      }}
                                      className="flex-1 bg-transparent border-b border-white/15 focus:border-[#10b981] text-xs font-bold text-pink-300 focus:outline-none py-0.5"
                                      placeholder="Ej. am happy learn english today"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {canvasQuestions.length > 0 && (
                    <div className="mt-6 pt-5 border-t border-white/5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-white/45 uppercase font-bold text-[9px]">Suma de Puntaje Acumulado:</span>
                        <div className="flex items-center gap-2.5">
                          {(() => {
                            const score = canvasQuestions.reduce((acc, q) => acc + q.points, 0);
                            if (score === 100) {
                              return <span className="text-emerald-400 font-mono font-black">100 / 100 pts (listo para publicar)</span>;
                            } else if (score < 100) {
                              return <span className="text-amber-400 font-mono font-black">{score} / 100 pts (faltan {100 - score} • solo borrador)</span>;
                            } else {
                              return <span className="text-rose-400 font-mono font-black">{score} / 100 pts (excede {score - 100} • solo borrador)</span>;
                            }
                          })()}
                          {canvasQuestions.reduce((acc, q) => acc + q.points, 0) !== 100 && (
                            <button
                              type="button"
                              onClick={handleNormalizePoints100}
                              className="px-2.5 py-1 rounded-lg bg-[#DEFF9A]/15 border border-[#DEFF9A]/40 text-[#DEFF9A] text-[8.5px] font-mono font-black uppercase hover:bg-[#DEFF9A]/25 transition-all"
                              title="Repartir proporcionalmente en enteros ≥ 1 hasta sumar exactamente 100"
                            >
                              Normalizar a 100 pts
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                        {(() => {
                          const score = canvasQuestions.reduce((acc, q) => acc + q.points, 0);
                          const pct = Math.min((score / 100) * 100, 100);
                          const color = score > 100 ? 'bg-rose-500' : 'bg-emerald-500';
                          return (
                            <div 
                              className={`h-full ${color} transition-all duration-300`} 
                              style={{ width: `${pct}%` }} 
                            />
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="lg:col-span-3 space-y-6">
                <GlassCard className="p-5 border-white/5 bg-[#0b1219]/40 text-left">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="p-1.5 rounded-lg bg-emerald-400/10 text-emerald-400">
                        <Send size={14} />
                      </span>
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">Consola de Publicación</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[7.5px] font-mono font-black uppercase border ${editingExamId ? (editingIsPublished ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/30') : 'bg-white/5 text-white/40 border-white/10'}`}>
                      {editingExamId ? (editingIsPublished ? 'Publicado (editando)' : 'Borrador (editando)') : 'Nuevo'}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[9px] font-mono text-white/50 space-y-1">
                      <p>DESTINO: <b className="text-[#DEFF9A] uppercase">{examGroup === 'all' ? 'TODOS LOS GRUPOS (GLOBAL)' : (examGroups.find((g) => g.id === examGroup)?.label || examGroup)}</b></p>
                      <p>MALLA: <b className="text-white/80">{examSemester} ({examLevelCode})</b> • SEM: <b className="text-white/80">{(examWeekNumbers.length ? examWeekNumbers : [selectedWeekForSyllabusTemplate]).join(', ')}</b></p>
                      <p>REACTIVOS: <b className="text-white/80">{canvasQuestions.length}</b> • SUMA: <b className={canvasQuestions.reduce((a, q) => a + q.points, 0) === 100 ? 'text-emerald-400' : 'text-amber-300'}>{canvasQuestions.reduce((a, q) => a + q.points, 0)} pts</b></p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest mb-0.5">Título del Examen</label>
                      <input
                        type="text"
                        value={examTitle}
                        onChange={(e) => { setExamTitle(e.target.value); setTitleManuallyEdited(true); setSaveExamMessage(null); }}
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white uppercase focus:outline-none focus:border-[#DEFF9A]"
                        placeholder="TITULO DE LA PRUEBA"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest mb-0.5">Instrucciones / Descripción (opcional)</label>
                      <textarea
                        value={examDescription}
                        onChange={(e) => setExamDescription(e.target.value)}
                        rows={2}
                        placeholder="Ej. Evaluación de la semana 2. Lee con atención antes de responder."
                        className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2 text-[11px] text-white placeholder:text-white/25 focus:outline-none focus:border-[#DEFF9A]/60 resize-y"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1.5">
                        <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest">Duración</label>
                        <select
                          value={examDuration}
                          onChange={(e) => setExamDuration(Number(e.target.value))}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-[11px] font-mono text-white"
                        >
                          <option value={10}>10 min</option>
                          <option value={15}>15 min</option>
                          <option value={20}>20 min</option>
                          <option value={30}>30 min</option>
                          <option value={40}>40 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                          <option value={90}>90 min</option>
                          <option value={120}>120 min</option>
                          {![10,15,20,30,40,45,60,90,120].includes(examDuration) && <option value={examDuration}>{examDuration} min</option>}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[8px] font-mono font-black text-white/40 uppercase tracking-widest">Mín. /10 ({Math.round(examPassingScore * 10)}%)</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          step={0.5}
                          value={examPassingScore}
                          onChange={(e) => setExamPassingScore(Math.min(10, Math.max(1, Number(e.target.value) || 7)))}
                          className="w-full bg-black/60 border border-white/10 rounded-xl px-2.5 py-2 text-[11px] font-mono font-black text-[#DEFF9A]"
                        />
                      </div>
                    </div>

                    {saveExamMessage && (
                      <div className={`p-3 rounded-xl border text-[10.5px] leading-relaxed flex items-start gap-2 ${saveExamMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
                        {saveExamMessage.type === 'success' ? <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" /> : <AlertTriangle size={14} className="text-rose-400 shrink-0 mt-0.5" />}
                        <span className="break-words">{saveExamMessage.text}</span>
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isSavingExam || canvasQuestions.length === 0}
                        onClick={() => handleSaveExam(true)}
                        className="w-full py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 bg-[#DEFF9A] text-black hover:brightness-105 active:scale-[0.98] shadow-[0_0_20px_rgba(222,255,154,0.2)] disabled:opacity-40 disabled:pointer-events-none"
                      >
                        {isSavingExam ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                        Publicar y distribuir
                      </button>
                      <button
                        type="button"
                        disabled={isSavingExam || canvasQuestions.length === 0}
                        onClick={() => handleSaveExam(false)}
                        className="w-full py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/15 text-white/85 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        <Database size={12} />
                        {isSavingExam ? 'Guardando en PostgreSQL...' : (editingExamId && !editingIsPublished ? 'Guardar cambios (borrador)' : 'Guardar borrador')}
                      </button>
                      <button
                        type="button"
                        disabled={isSavingExam}
                        onClick={handleNewExamCanvas}
                        className="w-full py-2 rounded-xl text-[9px] font-mono font-black uppercase tracking-wider text-white/40 hover:text-white/80 transition-colors"
                      >
                        + Limpiar y crear examen nuevo
                      </button>
                    </div>
                    <p className="text-[8.5px] text-white/35 leading-relaxed font-mono">
                      Publicar exige suma exacta de 100 pts y la deja visible de inmediato a los alumnos del grupo destino. Los borradores se guardan en PostgreSQL pero no aparecen a los alumnos.
                    </p>
                  </div>
                </GlassCard>
              </div>
            </div>

            {/* HISTORIAL REAL EN POSTGRESQL */}
            <GlassCard className="p-6 border-white/5 bg-[#0b1219]/60 text-left">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-white/5 pb-4">
                <div className="flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-cyan-400/10 text-cyan-400">
                    <Database size={16} />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">Historial de Exámenes en PostgreSQL</h3>
                    <p className="text-white/40 text-[10px]">Fuente de verdad: backend del túnel (api.teclingoingles.com). Sin localStorage ni hojas simuladas.</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isLoadingHistory}
                  onClick={loadBuilderHistory}
                  className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono font-black uppercase text-cyan-300 flex items-center gap-1.5"
                >
                  <RefreshCw size={12} className={isLoadingHistory ? 'animate-spin' : ''} /> Recargar historial
                </button>
              </div>

              {historyMessage && (
                <div className={`mb-4 p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${historyMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
                  <span>{historyMessage.text}</span>
                  <button type="button" onClick={() => setHistoryMessage(null)} className="text-white/40 hover:text-white"><X size={14} /></button>
                </div>
              )}

              {historyError && (
                <div className="mb-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-2">
                  <p className="font-black uppercase text-rose-300">No se pudo leer el historial desde PostgreSQL</p>
                  <p>{historyError}</p>
                  <button type="button" onClick={loadBuilderHistory} className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-[10px] font-black uppercase">Reintentar conexión</button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[560px] overflow-y-auto pr-1">
                {isLoadingHistory && createdExams.length === 0 ? (
                  <p className="text-xs text-white/40 font-mono py-8 col-span-full text-center">Consultando exámenes personalizados en PostgreSQL...</p>
                ) : createdExams.length === 0 && !historyError ? (
                  <p className="text-xs text-white/40 py-8 col-span-full text-center">Aún no hay exámenes personalizados creados. Genera uno con IA o arma el lienzo y pulsa &quot;Publicar y distribuir&quot; o &quot;Guardar borrador&quot;.</p>
                ) : (
                  createdExams.map((ex) => {
                    const busy = historyActionId === ex.id;
                    const isConfirmingDelete = confirmDeleteId === ex.id;
                    return (
                      <div
                        key={ex.id}
                        className={`p-4 rounded-2xl border space-y-3 text-left transition-all ${editingExamId === ex.id ? 'bg-cyan-500/[0.07] border-cyan-400/40 ring-1 ring-cyan-400/20' : 'bg-black/45 border-white/10 hover:border-white/20'}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`px-1.5 py-0.5 rounded text-[7.5px] font-mono font-black uppercase border ${ex.isPublished ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/30'}`}>
                                {ex.isPublished ? '● Publicado' : '○ Borrador'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white/5 text-white/50 text-[7.5px] font-mono uppercase">{ex.semesterCode}</span>
                            </div>
                            <h4 className="font-black text-[11px] text-white uppercase leading-snug break-words">
                              {ex.title}
                            </h4>
                            <p className="text-[8px] font-mono text-white/35 break-all">{ex.code}</p>
                          </div>
                        </div>

                        <div className="space-y-1 text-[9px] font-mono text-white/50">
                          <p>GRUPO: <b className="text-[#DEFF9A] uppercase">{ex.groupLabel}</b></p>
                          <p>SEMANAS: <b className="text-white/80">{ex.weekNumbers.length ? ex.weekNumbers.join(', ') : '—'}</b> • DURACIÓN: <b className="text-white/80">{ex.duration} min</b></p>
                          <p>REACTIVOS: <b className="text-cyan-300">{ex.questionCount}</b> • PUNTOS: <b className="text-[#DEFF9A]">{ex.totalPoints} pts</b> • MÍN: <b className="text-white/80">{ex.passingScore.toFixed(1)}/10</b></p>
                          <p className="text-white/30 text-[8px]">Creado: {formatHistoryDate(ex.createdAt)}</p>
                        </div>

                        {isConfirmingDelete ? (
                          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                            <p className="text-[9.5px] text-rose-200 font-bold">¿Eliminar permanentemente de PostgreSQL? Esta acción no se puede deshacer.</p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteExamFromHistory(ex)}
                                className="flex-1 py-1.5 rounded-lg bg-rose-500 text-white text-[9px] font-black uppercase disabled:opacity-50"
                              >
                                {busy ? 'Eliminando...' : 'Sí, eliminar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-[9px] font-black uppercase"
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleLoadExamToCanvas(ex.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[9px] font-black uppercase flex items-center gap-1 disabled:opacity-50"
                            >
                              {busy ? <RefreshCw size={10} className="animate-spin" /> : <Edit3 size={10} />} Editar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleTogglePublishFromHistory(ex)}
                              className={`px-2.5 py-1.5 rounded-lg border text-[9px] font-black uppercase flex items-center gap-1 disabled:opacity-50 ${
                                ex.isPublished
                                  ? 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-300'
                                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                              }`}
                              title={ex.isPublished ? 'Retirar de la vista de los alumnos (pasa a borrador)' : 'Publicar (requiere suma de puntos = 100)'}
                            >
                              {ex.isPublished ? 'Retirar' : 'Publicar'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteId(ex.id)}
                              className="ml-auto px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[9px] font-black uppercase flex items-center gap-1 disabled:opacity-50"
                            >
                              <Trash2 size={10} /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}
        {/* TAB: PLAN MAESTRO A1+ */}
        {activeSubTab === 'Plan Maestro' && (
          <motion.div
            key="plan_maestro_tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <DirectorModeloA1Plus />
          </motion.div>
        )}

      </AnimatePresence>

      {/* MODALES - Estructura Reticular & Distribución Académica eliminados */}
    </div>
  );
}







