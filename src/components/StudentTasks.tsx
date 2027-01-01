/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { HelpButton } from './HelpButton';
import {
  ClipboardList,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  Loader2,
  Play,
  Zap,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { TaskAttachmentList, formatTaskDeadline } from './TaskAttachments';
import { ExamRunner } from './ExamRunner';
import { TaskDetailModal } from './TaskDetailModal';
import {
  deliverTask,
  fetchPublishedExams,
  fetchTasks,
  undoTaskDelivery,
  type ExamSummary,
  type Task,
} from '../services/taskService';

interface StudentTasksProps {
  grupoId?: string;
  userEmail?: string;
}

export function StudentTasks({ grupoId, userEmail }: StudentTasksProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlyPending, setOnlyPending] = useState(false);
  const [examId, setExamId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  useEffect(() => {
    loadTasks();
    loadExams();
  }, [grupoId, userEmail]);

  async function loadExams() {
    const list = await fetchPublishedExams({ email: userEmail || undefined, grupoId: grupoId || undefined });
    setExams(list);
  }

  async function loadTasks() {
    setLoading(true);
    setError(null);
    const result = await fetchTasks(grupoId, undefined, userEmail);
    if (result.ok && result.tasks) {
      setTasks(result.tasks);
    } else {
      setError(result.error || 'Error cargando tareas');
    }
    setLoading(false);
  }

  const pendingCount = tasks.filter((t) => t.status === 'PENDING').length;
  const visibleTasks = onlyPending ? tasks.filter((t) => t.status === 'PENDING') : tasks;
  const activeExam = exams.find((e) => e.isCustom) || exams[0] || null;

  async function handleToggleDelivery(task: Task) {
    if (!userEmail) return;
    const delivered = !!task.completions?.some((c) => c.studentEmail === userEmail.toLowerCase());
    const res = delivered ? await undoTaskDelivery(task.id, userEmail) : await deliverTask(task.id, userEmail);
    if (res.ok) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completions: res.task?.completions || [] } : t)));
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-[#DEFF9A]" size={48} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400">
        <p className="text-sm font-black uppercase tracking-widest">Error: {error}</p>
      </div>
    );
  }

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
              {activeExam?.description || 'Tu docente aún no ha activado una evaluación para este periodo.'}
            </p>
            {activeExam && (
              <button
                type="button"
                onClick={() => setExamId(activeExam.id)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-cyan-400 text-[#061a1a] text-[10px] font-black uppercase tracking-widest hover:bg-cyan-300 transition-all"
              >
                <Play size={14} fill="currentColor" /> Iniciar Evaluación
              </button>
            )}
          </div>
        </GlassCard>
      </div>

      {exams.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-white text-xl font-black uppercase tracking-tight flex items-center gap-3">
              <Zap className="text-cyan-400" size={20} /> Evaluaciones Disponibles ({exams.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className={`p-6 rounded-3xl border flex flex-col justify-between gap-5 transition-all ${
                  exam.isCustom
                    ? 'bg-cyan-500/[0.04] border-cyan-500/25 hover:border-cyan-400/50'
                    : 'bg-white/[0.02] border-white/10 hover:border-white/20'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[8px] font-black px-2 py-1 rounded-full border uppercase tracking-widest ${
                      exam.isCustom
                        ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                        : 'bg-[#DEFF9A]/10 text-[#DEFF9A] border-[#DEFF9A]/20'
                    }`}>
                      {exam.isCustom ? 'Examen del Docente' : exam.type}
                    </span>
                    {exam.weekNumber && (
                      <span className="text-[8px] font-black px-2 py-1 rounded-full bg-white/5 text-white/50 border border-white/10 uppercase tracking-widest">
                        Semana {exam.weekNumbers?.length ? exam.weekNumbers.join(', ') : exam.weekNumber}
                      </span>
                    )}
                  </div>
                  <h4 className="text-white text-base font-black uppercase tracking-tight leading-snug">{exam.title}</h4>
                  {exam.description && (
                    <p className="text-white/40 text-xs leading-relaxed line-clamp-3">{exam.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-white/45 text-[10px] font-bold uppercase tracking-wider">
                    <span>{exam.totalQuestions || exam.questionCount || 0} reactivos</span>
                    <span>·</span>
                    <span>{exam.durationMinutes} min</span>
                    <span>·</span>
                    <span>Aprueba {Number(exam.passingScore).toFixed(1)}/10</span>
                  </div>
                  {exam.isCustom && (
                    <p className="text-[10px] font-mono text-cyan-300/60">
                      Destino: {exam.targetGroupLabel && exam.targetGroupLabel !== 'GLOBAL' ? exam.targetGroupLabel : 'Todos los grupos'}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setExamId(exam.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-[#DEFF9A] hover:text-[#061a1a] hover:border-[#DEFF9A] text-white text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  <Play size={12} fill="currentColor" /> Iniciar Examen
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-white text-xl font-black uppercase tracking-tight flex items-center gap-3">
            <ClipboardList className="text-[#DEFF9A]" size={20} /> Listado de Actividades
          </h3>
          <button
            type="button"
            onClick={() => setOnlyPending((v) => !v)}
            className={`px-4 py-2 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${
              onlyPending ? 'bg-orange-500/20 border-orange-500/40 text-orange-300' : 'bg-white/5 border-white/10 text-white/50 hover:text-white'
            }`}
          >
            {onlyPending ? 'Solo pendientes' : 'Todas'}
          </button>
        </div>

        {visibleTasks.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white/[0.02] border border-white/10 text-center">
            <BookOpen className="text-white/20 mx-auto mb-4" size={48} />
            <p className="text-white/40 text-sm font-black uppercase tracking-widest">No hay tareas asignadas</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleTasks.map((task) => (
              <motion.div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                whileHover={{ y: -5 }}
                className="cursor-pointer p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/10 hover:border-[#DEFF9A]/20 transition-all group flex flex-col justify-between h-full"
              >
                <div className="space-y-6">
                  <div className="flex justify-between items-start">
                    <div className={`p-3 rounded-2xl ${task.status === 'COMPLETED' || task.status === 'GRADED' ? 'bg-[#4ADE80]/10 text-[#4ADE80]' : 'bg-white/5 text-white/40'}`}>
                      {task.status === 'COMPLETED' || task.status === 'GRADED' ? <CheckCircle2 size={20} /> : <BookOpen size={20} />}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {task.activityType && (
                        <span className="text-[8px] font-black px-2 py-1 rounded-full border bg-cyan-500/10 text-cyan-400 border-cyan-500/20">
                          {task.activityType}
                        </span>
                      )}
                      <span className="text-[8px] font-black px-2 py-1 rounded-full border bg-orange-500/10 text-orange-400 border-orange-500/20">
                        TAREA
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {task.weekNumber && (
                        <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest">S{String(task.weekNumber).padStart(2, '0')}</span>
                      )}
                      {task.aiGenerated && (
                        <span className="inline-flex items-center gap-1 text-[8px] font-black text-purple-300 uppercase tracking-widest">
                          <Sparkles size={9} /> IA
                        </span>
                      )}
                    </div>
                    <h4 className="text-white text-lg font-black uppercase tracking-tight group-hover:text-[#DEFF9A] transition-colors">{task.title}</h4>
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
                  </div>

                  <TaskAttachmentList task={task} />
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between gap-2">
                  {task.status === 'PENDING' ? (
                    <div className="flex items-center gap-2 text-orange-400">
                      <Clock size={12} className="animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Pendiente</span>
                    </div>
                  ) : (
                    <span className="text-[#4ADE80] text-[10px] font-black uppercase tracking-widest italic">Completado</span>
                  )}
                  {userEmail && (
                    <button
                      type="button"
                      onClick={() => handleToggleDelivery(task)}
                      className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest transition-colors ${
                        task.completions?.some((c) => c.studentEmail === userEmail.toLowerCase())
                          ? 'text-[#4ADE80]'
                          : 'text-white/40 hover:text-[#DEFF9A]'
                      }`}
                    >
                      <CheckCircle2 size={12} />
                      {task.completions?.some((c) => c.studentEmail === userEmail.toLowerCase()) ? 'Entregada' : 'Marcar entregada'}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {examId && (
        <ExamRunner
          examIdOrCode={examId}
          userEmail={userEmail || ''}
          onClose={() => setExamId(null)}
          onComplete={() => { loadTasks(); loadExams(); }}
        />
      )}

      <TaskDetailModal
        task={selectedTask}
        userEmail={userEmail}
        onClose={() => setSelectedTask(null)}
        onToggleDelivery={async (task) => {
          await handleToggleDelivery(task);
          setSelectedTask((prev) =>
            prev && prev.id === task.id
              ? { ...prev, completions: tasks.find((t) => t.id === task.id)?.completions || prev.completions }
              : prev
          );
        }}
      />
    </div>
  );
}
