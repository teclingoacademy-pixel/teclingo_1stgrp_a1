/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { HelpButton } from './HelpButton';
import {
  ClipboardList,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  Play,
  Zap,
  BookOpen,
  Plus,
  Upload,
  FileText,
  X,
  Loader2,
  Trash2,
  StickyNote,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { TaskAttachmentList, formatTaskDeadline } from './TaskAttachments';
import { TaskDetailModal } from './TaskDetailModal';
import { apiUrl } from '../services/apiConfig';
import {
  acceptTaskProposal,
  createTask,
  deleteTask,
  fetchPublishedExams,
  fetchTaskPlanning,
  fetchTasks,
  generateTaskProposals,
  updateTaskStatus,
  uploadTaskFile,
  type ExamSummary,
  type GenerateTasksResponse,
  type PlanningResponse,
  type Task,
  type TaskProposal,
} from '../services/taskService';

interface TeacherTasksProps {
  userEmail?: string;
}

interface GroupOption {
  grupo_id: string;
  nombre: string;
  grupo: string;
  nivel: string;
}

interface PendingUpload {
  fileName: string;
  fileUrl: string;
  fileMimeType: string;
  fileSize: number;
}

const ACCEPTED_FILES =
  'image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.md,.rtf,.ppt,.pptx,.zip,.json,.odt,.ods';

const ACTIVITY_TYPES = ['READING', 'WRITING', 'SPEAKING', 'LISTENING', 'PROJECT', 'EXAM'];

function isoToLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TeacherTasks({ userEmail }: TeacherTasksProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState<'ai' | 'manual'>('ai');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [formGroupId, setFormGroupId] = useState('');
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);
  const [manualValue, setManualValue] = useState(10);
  const [manualDelivery, setManualDelivery] = useState(100);
  const [manualActivityType, setManualActivityType] = useState('READING');
  const [manualExplanation, setManualExplanation] = useState('');
  const [planning, setPlanning] = useState<PlanningResponse | null>(null);
  const [planningWeek, setPlanningWeek] = useState<number | undefined>(undefined);
  const [planningLoading, setPlanningLoading] = useState(false);
  const [teacherNotes, setTeacherNotes] = useState('');
  const [proposal, setProposal] = useState<GenerateTasksResponse | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activityDraft, setActivityDraft] = useState<TaskProposal | null>(null);
  const [generating, setGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadGroups() {
    if (!userEmail) return;
    try {
      const resp = await fetch(apiUrl(`/api/english-groups/${encodeURIComponent(userEmail)}`));
      const res = await resp.json();
      if (resp.ok && res?.ok && Array.isArray(res.grupos)) {
        const list: GroupOption[] = res.grupos.map((g: any) => ({
          grupo_id: g.grupo_id,
          nombre: g.nombre,
          grupo: g.grupo,
          nivel: g.nivel,
        }));
        setGroups(list);
        if (list.length > 0) {
          setSelectedGroupId((prev) => prev || list[0].grupo_id);
          setFormGroupId((prev) => prev || list[0].grupo_id);
        }
      }
    } catch (err) {
      console.warn('[TeacherTasks] Error cargando grupos:', err);
    }
  }

  async function loadTasks(groupId = selectedGroupId) {
    setLoading(true);
    setError(null);
    const result = await fetchTasks(groupId || undefined, groupId ? undefined : userEmail);
    if (result.ok && result.tasks) {
      setTasks(result.tasks);
    } else {
      setError(result.error || 'Error cargando tareas');
    }
    setLoading(false);
  }

  useEffect(() => {
    loadGroups();
    fetchPublishedExams().then(setExams);
  }, [userEmail]);

  useEffect(() => {
    if (userEmail) loadTasks(selectedGroupId);
    else setLoading(false);
  }, [userEmail, selectedGroupId]);

  useEffect(() => {
    if (!showModal) return;
    setPlanningLoading(true);
    fetchTaskPlanning(planningWeek).then((res) => {
      setPlanning(res);
      if (res && planningWeek === undefined) setPlanningWeek(res.suggestedWeek);
      setPlanningLoading(false);
    });
  }, [showModal, planningWeek]);

  const pendingCount = tasks.filter((t) => t.status === 'PENDING').length;
  const visibleTasks = onlyPending ? tasks.filter((t) => t.status === 'PENDING') : tasks;
  const activeExam = exams[0] || null;
  const activeWeek = planning?.weeks.find((w) => w.weekNumber === planningWeek) || planning?.selectedWeek || null;

  function openModal(tab: 'ai' | 'manual') {
    setFormError(null);
    setModalTab(tab);
    setShowModal(true);
  }

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setFormError(null);
    setUploadingCount((c) => c + files.length);
    try {
      const results = await Promise.all(
        files.map(async (file) => {
          const res = await uploadTaskFile(file, userEmail || 'teclingo');
          if (!res.ok || !res.fileUrl) {
            setFormError(`No se pudo subir ${file.name}: ${res.error || 'error'}`);
            return null;
          }
          return {
            fileName: file.name,
            fileUrl: res.fileUrl,
            fileMimeType: file.type || 'application/octet-stream',
            fileSize: file.size,
          } as PendingUpload;
        }),
      );
      setUploads((prev) => [...prev, ...results.filter(Boolean) as PendingUpload[]]);
    } finally {
      setUploadingCount(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleAddNoteAsFile() {
    const note = description.trim();
    if (!note) {
      setFormError('Escribe una nota antes de adjuntarla como archivo.');
      return;
    }
    const safeName = `nota_${Date.now()}.txt`;
    const file = new File([note], safeName, { type: 'text/plain;charset=utf-8' });
    await handleFiles([file]);
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !formGroupId || !userEmail) {
      setFormError('Completa el título, selecciona un grupo y asegúrate de tener una sesión activa.');
      return;
    }
    setSaving(true);
    setFormError(null);
    const result = await createTask({
      title: title.trim(),
      description: description.trim() || null,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      value: manualValue,
      deliveryPercentage: manualDelivery,
      explanation: manualExplanation.trim() || null,
      activityType: manualActivityType,
      weekNumber: planningWeek ?? null,
      semesterCode: planning?.semesterCode ?? null,
      moduleCode: planning?.moduleCode ?? null,
      groupId: formGroupId,
      teacherEmail: userEmail,
      attachments: uploads,
      fileName: uploads[0]?.fileName || 'sin_archivo.txt',
      fileUrl: uploads[0]?.fileUrl || '',
      fileMimeType: uploads[0]?.fileMimeType || 'text/plain',
    });
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || 'No se pudo publicar la tarea');
      return;
    }
    setTitle('');
    setDescription('');
    setDueDate('');
    setManualExplanation('');
    setUploads([]);
    setShowModal(false);
    await loadTasks(selectedGroupId);
  }

  async function handleGenerate() {
    setGenerating(true);
    setFormError(null);
    const res = await generateTaskProposals(planningWeek, teacherNotes.trim() || undefined);
    setGenerating(false);
    if (!res || !res.activities.length) {
      setFormError('No se pudo generar la propuesta con Ollama. Verifica que el modelo esté activo.');
      return;
    }
    setProposal(res);
    setSelectedIdx(0);
    setActivityDraft(res.activities[0]);
    if (res.warning) setFormError(res.warning);
  }

  function handleSelectActivity(idx: number) {
    if (!proposal) return;
    setSelectedIdx(idx);
    setActivityDraft(proposal.activities[idx]);
  }

  function updateDraft<K extends keyof TaskProposal>(key: K, value: TaskProposal[K]) {
    setActivityDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function handleAcceptProposal() {
    if (!activityDraft || !formGroupId || !userEmail || !proposal) {
      setFormError('Selecciona un grupo y genera una propuesta antes de aceptarla.');
      return;
    }
    setSaving(true);
    setFormError(null);
    const result = await acceptTaskProposal({
      groupId: formGroupId,
      teacherEmail: userEmail,
      activity: activityDraft,
      weekNumber: proposal.weekNumber,
      semesterCode: proposal.semesterCode,
      moduleCode: proposal.moduleCode,
      aiGenerated: proposal.aiGenerated,
      aiPrompt: proposal.aiPrompt,
      aiResponse: proposal.aiResponse,
    });
    setSaving(false);
    if (!result.ok) {
      setFormError(result.error || 'No se pudo guardar la tarea propuesta');
      return;
    }
    setProposal(null);
    setActivityDraft(null);
    setTeacherNotes('');
    setShowModal(false);
    await loadTasks(selectedGroupId);
  }

  async function handleDelete(id: string) {
    const res = await deleteTask(id);
    if (res.ok) setTasks((prev) => prev.filter((t) => t.id !== id));
    else setError(res.error || 'No se pudo eliminar la tarea');
  }

  async function handleToggleStatus(task: Task) {
    const nextStatus = task.status === 'PENDING' ? 'COMPLETED' : 'PENDING';
    const res = await updateTaskStatus(task.id, nextStatus as Task['status']);
    if (res.ok && res.task) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.task! : t)));
    }
  }

  const groupLabel = (groupId: string) => {
    const g = groups.find((item) => item.grupo_id === groupId);
    return g ? `${g.nombre} · Grupo ${g.grupo} (${g.nivel})` : groupId;
  };

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-[#DEFF9A] text-[10px] font-black uppercase tracking-[0.4em] mb-2">Control de Responsabilidad</h2>
          <h1 className="text-3xl font-black text-white bevel-text uppercase tracking-tight">Tareas y Evaluaciones</h1>
{/* Help */}
<HelpButton target="tareas" />
        </div>
        <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4">
          <AlertCircle className="text-orange-400" size={20} />
          <span className="text-xs font-black text-white uppercase tracking-widest">{pendingCount} TAREAS PENDIENTES ESTA SEMANA</span>
        </div>
      </header>

      <div className="p-1 px-1 rounded-[3rem] bg-gradient-to-r from-cyan-500/20 via-[#DEFF9A]/20 to-orange-500/20 shadow-[0_0_50px_rgba(222,255,154,0.1)]">
        <GlassCard className="!bg-[#061a1a]/80 !border-0 !p-10 flex flex-col md:flex-row items-center gap-10">
          <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400 relative">
            <Zap className="animate-pulse" size={48} fill="currentColor" />
            <div className="absolute inset-0 bg-cyan-400/20 blur-2xl rounded-full" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-4">
            <div>
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-black uppercase tracking-widest">Evaluación Activa</span>
              <h3 className="text-3xl font-black text-white uppercase tracking-tighter mt-2">
                {activeExam ? activeExam.title : 'Sin evaluaciones activas'}
              </h3>
            </div>
            <p className="text-white/40 text-sm font-medium leading-relaxed max-w-xl">
              {activeExam?.description || 'Publica una evaluación desde el catálogo de exámenes para activarla en el panel de los alumnos.'}
            </p>
            {activeExam && (
              <a
                href={`/examen/${encodeURIComponent(activeExam.code)}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-cyan-400 text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-cyan-300 transition-all"
              >
                <Play size={14} fill="currentColor" /> Iniciar Evaluación
              </a>
            )}
          </div>
        </GlassCard>
      </div>

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-white text-xl font-black uppercase tracking-tight flex items-center gap-3">
            <ClipboardList className="text-[#DEFF9A]" size={20} /> Listado de Actividades
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedGroupId}
              onChange={(e) => {
                setSelectedGroupId(e.target.value);
                setFormGroupId(e.target.value);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-[#DEFF9A]/50"
            >
              <option value="" className="bg-[#061a1a]">Todas mis tareas</option>
              {groups.map((g) => (
                <option key={g.grupo_id} value={g.grupo_id} className="bg-[#061a1a]">
                  {g.nombre} · {g.grupo} ({g.nivel})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setOnlyPending((v) => !v)}
              className={`px-4 py-2.5 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                onlyPending ? 'bg-orange-500/20 border-orange-500/40 text-orange-300' : 'bg-white/5 border-white/10 text-white/50 hover:text-white'
              }`}
            >
              {onlyPending ? 'Solo pendientes' : 'Todas'}
            </button>
            <button
              type="button"
              onClick={() => openModal('ai')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#DEFF9A] text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all"
            >
              <Plus size={14} /> Nueva Tarea
            </button>
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[2rem] bg-[#081414] border border-[#DEFF9A]/25 shadow-[0_0_80px_rgba(0,0,0,0.8)] p-6 md:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <h3 className="text-white text-lg font-black uppercase tracking-tight flex items-center gap-2">
                    <Sparkles size={18} className="text-[#DEFF9A]" /> Nueva Tarea · Agente de Diseño Académico
                  </h3>
                  <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider mt-1">
                    Planeación oficial de la biblioteca académica + modelos Ollama locales
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/5"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setModalTab('ai')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    modalTab === 'ai' ? 'bg-[#DEFF9A] text-[#061a1a]' : 'bg-white/5 text-white/50 hover:text-white'
                  }`}
                >
                  Propuesta IA (Ollama)
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('manual')}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    modalTab === 'manual' ? 'bg-[#DEFF9A] text-[#061a1a]' : 'bg-white/5 text-white/50 hover:text-white'
                  }`}
                >
                  Creación manual con archivos
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-2">
                  <span className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em]">Grupo *</span>
                  <select
                    value={formGroupId}
                    onChange={(e) => setFormGroupId(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                  >
                    <option value="" className="bg-[#061a1a]">Selecciona un grupo</option>
                    {groups.map((g) => (
                      <option key={g.grupo_id} value={g.grupo_id} className="bg-[#061a1a]">
                        {g.nombre} · Grupo {g.grupo} ({g.nivel})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2">
                  <span className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em]">Semana del curso (planeación)</span>
                  <select
                    value={planningWeek ?? ''}
                    onChange={(e) => {
                      setPlanningWeek(e.target.value ? Number(e.target.value) : undefined);
                      setProposal(null);
                      setActivityDraft(null);
                    }}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                  >
                    <option value="" className="bg-[#061a1a]">Semana sugerida por fecha</option>
                    {(planning?.weeks || []).map((w) => (
                      <option key={w.weekNumber} value={w.weekNumber} className="bg-[#061a1a]">
                        S{String(w.weekNumber).padStart(2, '0')} — {w.ejeTematico} ({w.fechas})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {planningLoading ? (
                <div className="flex items-center gap-3 text-white/50 text-xs font-bold uppercase tracking-wider py-4">
                  <Loader2 size={16} className="animate-spin text-[#DEFF9A]" /> Consultando biblioteca académica...
                </div>
              ) : activeWeek && (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[9px] font-black text-[#DEFF9A] uppercase tracking-[0.2em]">
                      Planeación Oficial · {planning?.semesterCode} · {planning?.moduleCode} · Semana {activeWeek.weekNumber}
                    </span>
                    <span className="text-[9px] font-bold text-white/40 uppercase tracking-wider">{activeWeek.fechas} · {activeWeek.phase || ''}</span>
                  </div>
                  <p className="text-white text-xs font-bold">{activeWeek.ejeTematico}</p>
                  <p className="text-white/50 text-[11px] font-medium">
                    {activeWeek.unidadLibro} · {activeWeek.paginas} · KPI: {activeWeek.kpi}
                  </p>
                </div>
              )}

              {modalTab === 'ai' ? (
                <div className="space-y-5">
                  <label className="block space-y-2">
                    <span className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em]">Notas adicionales para el agente (opcional)</span>
                    <input
                      value={teacherNotes}
                      onChange={(e) => setTeacherNotes(e.target.value)}
                      placeholder="Ej. enfatizar speaking, nivel A1, incluir repaso de pronombres..."
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-medium placeholder:text-white/20 focus:outline-none focus:border-[#DEFF9A]/50"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating || !formGroupId}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-400 text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-cyan-300 transition-all disabled:opacity-50"
                  >
                    {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    {generating ? 'Analizando planeación y generando con Ollama...' : 'Generar Propuesta'}
                  </button>

                  {proposal && (
                    <div className="space-y-4 border-t border-white/10 pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">
                          Tema confirmado: {proposal.weekTheme}
                        </span>
                        <span className="text-[9px] font-bold text-cyan-400 uppercase tracking-wider">
                          {proposal.aiGenerated ? `Generado por ${proposal.aiModel || 'Ollama'}` : 'Basado en planeación local'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {proposal.activities.map((act, idx) => (
                          <button
                            key={`${act.type}-${idx}`}
                            type="button"
                            onClick={() => handleSelectActivity(idx)}
                            className={`p-4 rounded-2xl border text-left transition-all ${
                              selectedIdx === idx
                                ? 'bg-[#DEFF9A]/10 border-[#DEFF9A]/50'
                                : 'bg-white/[0.02] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <span className="text-[8px] font-black text-[#DEFF9A] uppercase tracking-widest">{act.type}</span>
                            <p className="text-white text-xs font-black mt-1 line-clamp-2">{act.title}</p>
                            <span className="text-[9px] font-bold text-white/40">{act.value} pts · {act.deliveryPercentage}%</span>
                          </button>
                        ))}
                      </div>

                      {activityDraft && (
                        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <label className="space-y-1.5 md:col-span-2">
                              <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Título</span>
                              <input
                                value={activityDraft.title}
                                onChange={(e) => updateDraft('title', e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                              />
                            </label>
                            <label className="space-y-1.5">
                              <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Tipo de actividad</span>
                              <select
                                value={ACTIVITY_TYPES.includes(activityDraft.type) ? activityDraft.type : 'READING'}
                                onChange={(e) => updateDraft('type', e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                              >
                                {ACTIVITY_TYPES.map((t) => <option key={t} value={t} className="bg-[#061a1a]">{t}</option>)}
                              </select>
                            </label>
                          </div>
                          <label className="block space-y-1.5">
                            <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Descripción</span>
                            <textarea
                              value={activityDraft.description}
                              onChange={(e) => updateDraft('description', e.target.value)}
                              rows={2}
                              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-[#DEFF9A]/50"
                            />
                          </label>
                          <label className="block space-y-1.5">
                            <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Explicación académica</span>
                            <textarea
                              value={activityDraft.explanation}
                              onChange={(e) => updateDraft('explanation', e.target.value)}
                              rows={2}
                              className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-[#DEFF9A]/50"
                            />
                          </label>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <label className="space-y-1.5">
                              <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Fecha de terminación</span>
                              <input
                                type="datetime-local"
                                value={isoToLocalInput(activityDraft.dueDate)}
                                onChange={(e) => updateDraft('dueDate', e.target.value ? new Date(e.target.value).toISOString() : '')}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50 [color-scheme:dark]"
                              />
                            </label>
                            <label className="space-y-1.5">
                              <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Valor (puntos)</span>
                              <input
                                type="number"
                                min={1}
                                max={1000}
                                value={activityDraft.value}
                                onChange={(e) => updateDraft('value', Number(e.target.value))}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                              />
                            </label>
                            <label className="space-y-1.5">
                              <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">% de entrega</span>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={activityDraft.deliveryPercentage}
                                onChange={(e) => updateDraft('deliveryPercentage', Number(e.target.value))}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                              />
                            </label>
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={handleAcceptProposal}
                              disabled={saving || !activityDraft.title.trim()}
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#DEFF9A] text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                            >
                              {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                              {saving ? 'Guardando...' : 'Aceptar Propuesta'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handlePublish} className="space-y-5 border-t border-white/10 pt-5">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <label className="space-y-1.5 md:col-span-2">
                      <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Título *</span>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Ej. Airport Vocabulary Review"
                        required
                        className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold placeholder:text-white/20 focus:outline-none focus:border-[#DEFF9A]/50"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Valor (puntos)</span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={manualValue}
                        onChange={(e) => setManualValue(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                      />
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">% de entrega</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={manualDelivery}
                        onChange={(e) => setManualDelivery(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="space-y-1.5">
                      <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Tipo de actividad</span>
                      <select
                        value={manualActivityType}
                        onChange={(e) => setManualActivityType(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50"
                      >
                        {ACTIVITY_TYPES.map((t) => <option key={t} value={t} className="bg-[#061a1a]">{t}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1.5">
                      <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Fecha límite (opcional)</span>
                      <input
                        type="datetime-local"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold focus:outline-none focus:border-[#DEFF9A]/50 [color-scheme:dark]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Descripción / Instrucciones</span>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={2}
                      placeholder="Escribe las instrucciones o notas para los alumnos..."
                      className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-medium placeholder:text-white/20 focus:outline-none focus:border-[#DEFF9A]/50"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Explicación académica</span>
                    <textarea
                      value={manualExplanation}
                      onChange={(e) => setManualExplanation(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-medium focus:outline-none focus:border-[#DEFF9A]/50"
                    />
                  </label>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept={ACCEPTED_FILES}
                        onChange={(e) => e.target.files && handleFiles(e.target.files)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingCount > 0}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-[#DEFF9A]/30 text-[#DEFF9A] text-[10px] font-black uppercase tracking-widest hover:bg-[#DEFF9A]/10 transition-all disabled:opacity-50"
                      >
                        {uploadingCount > 0 ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        {uploadingCount > 0 ? `Subiendo ${uploadingCount}...` : 'Subir imágenes, PDF, XLS, TXT, etc.'}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddNoteAsFile}
                        disabled={uploadingCount > 0}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 text-[10px] font-black uppercase tracking-widest hover:text-white hover:border-white/30 transition-all disabled:opacity-50"
                      >
                        <StickyNote size={14} /> Adjuntar nota como .txt
                      </button>
                    </div>

                    {uploads.length > 0 && (
                      <div className="space-y-2">
                        {uploads.map((u, i) => (
                          <div key={`${u.fileName}-${i}`} className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                            <FileText size={14} className="text-[#DEFF9A] shrink-0" />
                            <span className="flex-1 text-[10px] font-bold text-white/90 truncate">{u.fileName}</span>
                            <span className="text-[8px] font-black text-[#4ADE80] uppercase">Subido</span>
                            <button
                              type="button"
                              onClick={() => setUploads((prev) => prev.filter((_, idx) => idx !== i))}
                              className="p-1 text-white/40 hover:text-red-400"
                              title="Quitar archivo"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-white/60 text-[10px] font-black uppercase tracking-widest hover:text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saving || uploadingCount > 0}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#DEFF9A] text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
                    >
                      {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                      {saving ? 'Publicando...' : 'Publicar Tarea'}
                    </button>
                  </div>
                </form>
              )}

              {formError && (
                <p className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                  {formError}
                </p>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold">
            Error: {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-[#DEFF9A]" size={40} />
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white/[0.02] border border-white/10 text-center">
            <BookOpen className="text-white/20 mx-auto mb-4" size={48} />
            <p className="text-white/40 text-sm font-black uppercase tracking-widest">No hay tareas registradas</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleTasks.map((task) => (
              <motion.div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                whileHover={{ y: -5 }}
                className="p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/10 hover:border-[#DEFF9A]/20 transition-all group flex flex-col justify-between h-full"
              >
                <div className="space-y-6">
                  <div className="flex justify-between items-start gap-2">
                    <div className={`p-3 rounded-2xl ${task.status === 'COMPLETED' || task.status === 'GRADED' ? 'bg-[#4ADE80]/10 text-[#4ADE80]' : 'bg-white/5 text-white/40'}`}>
                      {task.status === 'COMPLETED' || task.status === 'GRADED' ? <CheckCircle2 size={20} /> : <BookOpen size={20} />}
                    </div>
                    <span className={`text-[8px] font-black px-2 py-1 rounded-full border ${
                      task.status === 'PENDING'
                        ? 'bg-orange-500/10 text-orange-400 border-orange-500/20'
                        : 'bg-[#4ADE80]/10 text-[#4ADE80] border-[#4ADE80]/20'
                    }`}>
                      TAREA · {task.status}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {task.activityType && (
                        <span className="text-[8px] font-black text-[#DEFF9A] uppercase tracking-widest">{task.activityType}</span>
                      )}
                      {task.weekNumber && (
                        <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest">S{String(task.weekNumber).padStart(2, '0')}</span>
                      )}
                      {task.aiGenerated && (
                        <span className="inline-flex items-center gap-1 text-[8px] font-black text-purple-300 uppercase tracking-widest">
                          <Sparkles size={9} /> IA
                        </span>
                      )}
                    </div>
                    <h4 className="text-white text-lg font-black uppercase tracking-tight group-hover:text-[#DEFF9A] transition-colors">
                      {task.title}
                    </h4>
                    {task.description && (
                      <p className="text-white/40 text-xs font-medium mt-2 leading-relaxed whitespace-pre-wrap">{task.description}</p>
                    )}
                    {task.explanation && (
                      <p className="text-white/30 text-[10px] font-medium mt-2 leading-relaxed whitespace-pre-wrap">{task.explanation}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-white/30 text-[9px] font-bold uppercase tracking-widest">
                      <span className="inline-flex items-center gap-1"><Calendar size={10} /> {formatTaskDeadline(task)}</span>
                      <span>{task.value} pts</span>
                      <span>{task.deliveryPercentage}% entrega</span>
                    </div>
                    <div className="mt-2 text-white/25 text-[9px] font-bold uppercase tracking-widest truncate" title={groupLabel(task.groupId)}>
                      {groupLabel(task.groupId)}
                    </div>
                  </div>

                  <TaskAttachmentList task={task} />
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(task)}
                    className={`inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest ${
                      task.status === 'PENDING' ? 'text-orange-400' : 'text-[#4ADE80]'
                    }`}
                  >
                    <Clock size={12} />
                    {task.status === 'PENDING' ? 'Marcar completada' : 'Reabrir tarea'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    title="Eliminar tarea"
                    className="p-2 rounded-xl text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <TaskDetailModal
          task={selectedTask}
          mode="teacher"
          onClose={() => setSelectedTask(null)}
          onToggleStatus={handleToggleStatus}
          onDelete={(taskId) => { handleDelete(taskId); setSelectedTask(null); }}
          onEdit={async (taskId, patch) => {
            const res = await updateTask(taskId, patch as any);
            if (res.ok && res.task) {
              setTasks((prev) => prev.map((t) => (t.id === taskId ? res.task! : t)));
              return true;
            }
            return false;
          }}
        />
      </div>
    </div>
  );
}
