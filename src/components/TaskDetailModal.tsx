import { useEffect, useState } from 'react';
import { X, Calendar, Clock, CheckCircle2, Sparkles, Pencil, Trash2, Save } from 'lucide-react';
import { TaskAttachmentList, formatTaskDeadline } from './TaskAttachments';
import type { Task } from '../services/taskService';

interface Props {
  task: Task | null;
  userEmail?: string;
  mode?: 'student' | 'teacher';
  onClose: () => void;
  // student
  onToggleDelivery?: (task: Task) => void;
  // teacher
  onToggleStatus?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onEdit?: (taskId: string, patch: Partial<Task>) => Promise<boolean> | boolean;
}

export function TaskDetailModal({
  task,
  userEmail,
  mode = 'student',
  onClose,
  onToggleDelivery,
  onToggleStatus,
  onDelete,
  onEdit,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<Task>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setEditing(false);
      setDraft({
        title: task.title,
        description: task.description || '',
        explanation: task.explanation || '',
        value: task.value,
        deliveryPercentage: task.deliveryPercentage,
        dueDate: task.dueDate,
      });
    }
  }, [task]);

  if (!task) return null;

  const isStudent = mode === 'student';
  const delivered = !!task.completions?.some(
    (c) => c.studentEmail === userEmail?.toLowerCase()
  );

  const saveEdit = async () => {
    if (!onEdit) { setEditing(false); return; }
    setSaving(true);
    try {
      const ok = await onEdit(task.id, draft);
      if (ok) setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur p-4 sm:p-8 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="max-w-2xl mx-auto bg-[#0b0f19] border border-white/10 rounded-3xl p-5 sm:p-8 relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white"
          title="Cerrar"
        >
          <X size={16} />
        </button>

        <div className="flex flex-wrap items-center gap-2 mb-2">
          {task.weekNumber && (
            <span className="text-[9px] font-black text-cyan-400 uppercase tracking-widest">
              S{String(task.weekNumber).padStart(2, '0')}
            </span>
          )}
          {task.aiGenerated && (
            <span className="inline-flex items-center gap-1 text-[9px] font-black text-purple-300 uppercase tracking-widest">
              <Sparkles size={9} /> IA
            </span>
          )}
          {task.activityType && (
            <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">
              {task.activityType}
            </span>
          )}
        </div>

        {editing ? (
          <div className="space-y-4">
            <label className="block">
              <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Título</span>
              <input
                value={String(draft.title || '')}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
              />
            </label>
            <label className="block">
              <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Descripción</span>
              <textarea
                value={String(draft.description || '')}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
              />
            </label>
            <label className="block">
              <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Explicación / Instrucciones</span>
              <textarea
                value={String(draft.explanation || '')}
                onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Puntos</span>
                <input
                  type="number"
                  value={Number(draft.value || 0)}
                  onChange={(e) => setDraft({ ...draft, value: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
                />
              </label>
              <label className="block">
                <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">% Entrega</span>
                <input
                  type="number"
                  value={Number(draft.deliveryPercentage || 100)}
                  onChange={(e) => setDraft({ ...draft, deliveryPercentage: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
                />
              </label>
              <label className="block">
                <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Vence</span>
                <input
                  type="datetime-local"
                  value={draft.dueDate ? new Date(draft.dueDate).toISOString().slice(0, 16) : ''}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-[#DEFF9A]/50"
                />
              </label>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={saveEdit}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#DEFF9A] text-[#061a1a] text-[10px] font-black uppercase tracking-widest disabled:opacity-40"
              >
                <Save size={13} /> {saving ? 'Guardando…' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-xl border border-white/10 text-white/60 text-[10px] font-black uppercase tracking-widest"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tighter leading-tight pr-10">
              {task.title}
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-3 text-white/40 text-[10px] font-bold uppercase tracking-widest">
              <span className="inline-flex items-center gap-1">
                <Calendar size={11} /> {formatTaskDeadline(task)}
              </span>
              <span>{task.value} pts</span>
              <span>{task.deliveryPercentage}% entrega</span>
            </div>
            {task.description && (
              <div className="mt-6 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-2">Descripción</p>
                <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{task.description}</p>
              </div>
            )}
            {task.explanation && (
              <div className="mt-4 p-4 rounded-2xl bg-[#DEFF9A]/[0.04] border border-[#DEFF9A]/15">
                <p className="text-[9px] font-black text-[#DEFF9A]/70 uppercase tracking-widest mb-2">Explicación / Instrucciones</p>
                <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{task.explanation}</p>
              </div>
            )}
            <div className="mt-4">
              <TaskAttachmentList task={task} />
            </div>
          </>
        )}

        {!editing && (
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            {task.status === 'PENDING' ? (
              <div className="flex items-center gap-2 text-orange-400">
                <Clock size={13} className="animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest">Pendiente</span>
              </div>
            ) : (
              <span className="text-[#4ADE80] text-[10px] font-black uppercase tracking-widest italic">Completado</span>
            )}

            <div className="flex items-center gap-2">
              {isStudent && userEmail && onToggleDelivery && (
                <button
                  type="button"
                  onClick={() => onToggleDelivery(task)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors border ${
                    delivered
                      ? 'bg-[#4ADE80]/10 border-[#4ADE80]/30 text-[#4ADE80]'
                      : 'bg-[#DEFF9A]/10 border-[#DEFF9A]/30 text-[#DEFF9A] hover:bg-[#DEFF9A]/20'
                  }`}
                >
                  <CheckCircle2 size={13} />
                  {delivered ? 'Entregada' : 'Marcar entregada'}
                </button>
              )}

              {!isStudent && onEdit && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-white/70 text-[10px] font-black uppercase tracking-widest hover:bg-white/5"
                >
                  <Pencil size={13} /> Editar
                </button>
              )}

              {!isStudent && onToggleStatus && (
                <button
                  type="button"
                  onClick={() => onToggleStatus(task)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-[10px] font-black uppercase tracking-widest ${
                    task.status === 'PENDING'
                      ? 'border-orange-400/30 text-orange-400'
                      : 'border-[#4ADE80]/30 text-[#4ADE80]'
                  }`}
                >
                  <Clock size={13} />
                  {task.status === 'PENDING' ? 'Marcar completada' : 'Reabrir tarea'}
                </button>
              )}

              {!isStudent && onDelete && (
                <button
                  type="button"
                  onClick={() => { if (confirm('¿Eliminar esta tarea?')) onDelete(task.id); }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-widest hover:bg-red-500/10"
                >
                  <Trash2 size={13} /> Eliminar
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
