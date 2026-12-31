/**
 * Modal de "Evaluar" con pestañas Propuesta / Auditoría y override manual.
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight, CheckCircle2, AlertTriangle, Lock, SlidersHorizontal, History } from 'lucide-react';

export interface EvaluacionModalProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  studentId: string;
  loading?: boolean;
  changed: boolean;
  lastEvaluatedAt: string | null;
  previousFinalScore: number | null;
  proposedFinalScore: number;
  scores: Record<string, number>;
  breakdown: Record<string, unknown>;
  audit: Record<string, unknown> | null;
  source: 'AI' | 'HUMAN_OVERRIDE' | 'MIXED';
  onOverrideConfirm?: (finalScore: number) => Promise<boolean> | boolean;
}

const SKILL_LABELS: Record<string, string> = {
  speaking: 'Speaking',
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  grammar: 'Grammar',
};

function fmtDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
}

export function EvaluacionModal({
  open, onClose, studentName, studentId, loading, changed, lastEvaluatedAt,
  previousFinalScore, proposedFinalScore, scores, breakdown, audit, source,
  onOverrideConfirm,
}: EvaluacionModalProps) {
  const [tab, setTab] = useState<'propuesta' | 'auditoria'>('propuesta');
  const [overrideScore, setOverrideScore] = useState<string>('');
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOverride, setSavedOverride] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setTab('propuesta');
      setOverrideOpen(false);
      setError(null);
      setSaving(false);
      setSavedOverride(null);
      setConfirmOpen(false);
    }
  }, [open]);

  if (!open) return null;

  const requestedScore = Number(overrideScore);
  const overrideValid = overrideScore !== '' && Number.isFinite(requestedScore) && requestedScore >= 0 && requestedScore <= 10;
  const diff = savedOverride === null ? null : Math.round((savedOverride - proposedFinalScore) * 10) / 10;

  const handleSaveOverride = async () => {
    if (!onOverrideConfirm || !overrideValid) return;
    setSaving(true);
    setError(null);
    try {
      const ok = await onOverrideConfirm(Math.round(requestedScore * 10) / 10);
      if (!ok) {
        setSaving(false);
        return;
      }
      setSavedOverride(Math.round(requestedScore * 10) / 10);
      setOverrideOpen(false);
      setConfirmOpen(false);
      setSaving(false);
    } catch (err: any) {
      setError(err?.message || 'No se pudo guardar el ajuste.');
      setSaving(false);
    }
  };

  const breakdownDetails = (breakdown as any)?.detalle as Record<string, string> | undefined;
  const metrics = (breakdown as any)?.metrics as Record<string, unknown> | undefined;
  const planeacion = (breakdown as any)?.planeacion as Record<string, unknown> | undefined;
  const auditExplanation = (audit as any)?.explanation as string | undefined;
  const auditEvidence = (audit as any)?.evidence as Record<string, unknown> | undefined;
  const auditMissing = ((audit as any)?.whatIsMissing as string[] | undefined) || [];
  const auditDiffs = ((audit as any)?.diffs as Array<{ antes: number | null; despues: number | null }> | undefined) || [];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#020204]/85 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[2rem] border border-white/10 bg-[#0d0f13] shadow-[0_0_80px_rgba(0,0,0,0.9)] text-left custom-scrollbar"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/5 bg-[#0d0f13]/95 px-6 py-5 backdrop-blur-md">
            <div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[8px] font-mono font-black uppercase tracking-widest text-emerald-400">
                  Evaluación por planeación
                </span>
                {savedOverride !== null && (
                  <span className="rounded-md bg-amber-400/10 px-2 py-0.5 text-[8px] font-mono font-black uppercase tracking-widest text-amber-300">
                    Ajuste manual del docente
                  </span>
                )}
              </div>
              <h3 className="text-lg font-black uppercase tracking-tight text-white">{studentName}</h3>
              <p className="font-mono text-[9px] uppercase tracking-widest text-white/30">{studentId}</p>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-white/50 transition-all hover:bg-white/10 hover:text-white"
            >
              <X size={15} />
            </button>
          </div>

          {/* Status strip */}
          <div className="flex flex-wrap items-center gap-3 border-b border-white/5 px-6 py-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${
              changed
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-white/5 text-white/50'
            }`}>
              {changed ? <CheckCircle2 size={11} /> : <History size={11} />}
              {changed ? 'Cambios detectados y guardados' : 'Sin cambios respecto a la última evaluación'}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-white/30">
              Última evaluación: {fmtDate(lastEvaluatedAt)}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-white/30">
              Fuente: <span className="font-black text-white/60">{source}</span>
            </span>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-white/5 px-6">
            {(['propuesta', 'auditoria'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative px-4 py-3 font-mono text-[9px] font-black uppercase tracking-widest transition-all ${
                  tab === t ? 'text-emerald-300' : 'text-white/30 hover:text-white/60'
                }`}
              >
                {t === 'propuesta' ? 'Propuesta' : 'Auditoría'}
                {tab === t && <span className="absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-emerald-400" />}
              </button>
            ))}
          </div>

          <div className="space-y-6 p-6 md:p-8">
            {loading ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/40">Recalculando sin caché…</p>
              </div>
            ) : tab === 'propuesta' ? (
              <>
                {/* Nota final + anterior vs nueva */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 text-center">
                    <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-widest text-white/30">Nota anterior</p>
                    <p className="font-mono text-xl font-black text-white/70">{previousFinalScore === null ? '—' : previousFinalScore.toFixed(1)}</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                    <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-widest text-emerald-400/70">Nota propuesta</p>
                    <p className="font-mono text-xl font-black text-emerald-300">
                      {savedOverride !== null ? savedOverride.toFixed(1) : proposedFinalScore.toFixed(1)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4 text-center">
                    <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-widest text-white/30">Diferencia</p>
                    <p className={`font-mono text-xl font-black ${diff === null ? 'text-white/20' : diff === 0 ? 'text-white/50' : diff > 0 ? 'text-amber-300' : 'text-cyan-300'}`}>
                      {diff === null ? '—' : diff > 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
                    </p>
                  </div>
                </div>

                {savedOverride !== null && (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4">
                    <SlidersHorizontal size={16} className="mt-0.5 shrink-0 text-amber-300" />
                    <div className="text-[11px] leading-relaxed text-white/70">
                      <p className="font-black uppercase tracking-wider text-amber-200">Ajuste manual aplicado</p>
                      <p>
                        El docente ajustó la nota propuesta antes de guardar. Se guardó con <span className="font-mono text-amber-200">source=HUMAN_OVERRIDE</span>;
                        el desglose de la propuesta y la auditoría se conservan como referencia.
                      </p>
                    </div>
                  </div>
                )}

                {/* Desglose por habilidad */}
                <div>
                  <h4 className="mb-3 font-mono text-[9px] font-black uppercase tracking-widest text-white/40">Desglose por habilidad</h4>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {Object.entries(scores).map(([skill, value]) => (
                      <div key={skill} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                        <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-wider text-white/30">{SKILL_LABELS[skill] || skill}</p>
                        <p className="font-mono text-lg font-black text-white">{Number(value).toFixed(1)}<span className="text-xs text-white/30">/10</span></p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Nota de contexto */}
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                  <p className="mb-2 font-mono text-[8px] font-black uppercase tracking-widest text-white/30">Contexto usado</p>
                  <p className="text-[11px] leading-relaxed text-white/60">
                    Planeación: <span className="font-mono font-bold text-white/80">{String(planeacion?.semesterCode || '—')}</span>
                    {planeacion?.cefrTag ? ` · ${planeacion.cefrTag}` : ''} · Semanas:{' '}
                    <span className="font-mono font-bold text-white/80">{Array.isArray(planeacion?.weekNumbers) ? (planeacion.weekNumbers as unknown[]).join(', ') : '—'}</span>
                    {metrics ? ` · Progreso ${Number(metrics.progressPct ?? 0)}% · ${Number(metrics.correctSubmissions ?? 0)}/${Number(metrics.totalSubmissions ?? 0)} aciertos · ${Number(metrics.examResultsCount ?? 0)} exámenes` : ''}
                  </p>
                </div>

                {/* Override manual */}
                {onOverrideConfirm && (
                  <div className="rounded-2xl border border-white/10 bg-[#0a0c0f] p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <Lock size={14} className="text-amber-300" />
                      <h4 className="font-mono text-[9px] font-black uppercase tracking-widest text-white/50">Override manual del docente (opcional)</h4>
                    </div>
                    <p className="mb-3 text-[11px] leading-relaxed text-white/50">
                      Ajusta la nota propuesta antes de guardar. El ajuste se registra con <span className="font-mono text-amber-200">source=HUMAN_OVERRIDE</span> y mantiene la propuesta de IA y la auditoría como referencia. El docente conserva el control final.
                    </p>
                    {!overrideOpen ? (
                      <button
                        onClick={() => setOverrideOpen(true)}
                        className="rounded-xl border border-amber-400/25 bg-amber-400/5 px-4 py-2.5 font-mono text-[9px] font-black uppercase tracking-widest text-amber-200 transition-all hover:bg-amber-400/10"
                      >
                        Ajustar nota
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.1}
                            value={overrideScore}
                            onChange={(e) => setOverrideScore(e.target.value)}
                            placeholder={`Nota propuesta: ${proposedFinalScore.toFixed(1)}`}
                            className="w-full rounded-xl border border-amber-400/20 bg-black/60 px-4 py-2.5 font-mono text-sm font-black text-amber-200 focus:border-amber-400/60 focus:outline-none sm:w-40"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => setConfirmOpen(true)}
                              disabled={!overrideValid || saving}
                              className="flex-1 rounded-xl bg-amber-300 px-4 py-2.5 font-mono text-[9px] font-black uppercase tracking-widest text-black transition-all hover:bg-amber-200 disabled:opacity-40"
                            >
                              Confirmar ajuste
                            </button>
                            <button
                              onClick={() => { setOverrideOpen(false); setOverrideScore(''); setError(null); }}
                              className="rounded-xl border border-white/10 px-4 py-2.5 font-mono text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                        {error && <p className="font-mono text-[10px] text-red-400">{error}</p>}
                      </div>
                    )}
                  </div>
                )}

                {/* Confirmación de ajuste */}
                <AnimatePresence>
                  {confirmOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4"
                    >
                      <p className="mb-1 font-mono text-[10px] font-black uppercase tracking-widest text-amber-200">Confirmar ajuste</p>
                      <p className="mb-3 text-[11px] leading-relaxed text-white/60">
                        ¿Guardar <span className="font-mono font-black text-amber-200">{requestedScore.toFixed(1)}</span> como nota definitiva
                        {previousFinalScore !== null ? ` (antes: ${previousFinalScore.toFixed(1)})` : ''} con fuente HUMAN_OVERRIDE?
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={handleSaveOverride}
                          disabled={saving}
                          className="flex-1 rounded-xl bg-amber-300 px-4 py-2.5 font-mono text-[9px] font-black uppercase tracking-widest text-black disabled:opacity-50"
                        >
                          {saving ? 'Guardando…' : 'Sí, guardar ajuste'}
                        </button>
                        <button
                          onClick={() => setConfirmOpen(false)}
                          className="rounded-xl border border-white/10 px-4 py-2.5 font-mono text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-white"
                        >
                          Cancelar
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                  <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-widest text-white/30">Explicación del motor</p>
                  <p className="text-[11px] leading-relaxed text-white/60">
                    {auditExplanation || 'Se recalcularon las notas sin caché usando la planeación oficial y el progreso real del alumno.'}
                  </p>
                </div>

                {auditEvidence && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ['Puntaje examen', auditEvidence.examScore != null ? `${Number(auditEvidence.examScore).toFixed(1)}` : '—'],
                      ['Porcentaje examen', auditEvidence.examPercentage != null ? `${Number(auditEvidence.examPercentage).toFixed(1)}%` : '—'],
                      ['Aciertos', auditEvidence.submissions ? `${Number((auditEvidence.submissions as any).correct ?? 0)}/${Number((auditEvidence.submissions as any).total ?? 0)}` : '—'],
                      ['Progreso', auditEvidence.progress ? `${Number((auditEvidence.progress as any).entries ?? 0)} / ${Number((auditEvidence.progress as any).totalLessons ?? 0)} lecciones` : '—'],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                        <p className="mb-1 font-mono text-[8px] font-black uppercase tracking-wider text-white/30">{label}</p>
                        <p className="font-mono text-[11px] font-black text-white/80">{value}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <h4 className="mb-3 font-mono text-[9px] font-black uppercase tracking-widest text-white/40">Cambios respecto a la evaluación anterior</h4>
                  {auditDiffs.length === 0 ? (
                    <p className="text-[11px] text-white/40">Sin cambios numéricos respecto a la última evaluación guardada.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse font-mono text-[10px]">
                        <thead>
                          <tr className="border-b border-white/5 text-left text-[8px] uppercase tracking-widest text-white/30">
                            <th className="py-2 font-black">Campo</th>
                            <th className="py-2 text-center font-black">Antes</th>
                            <th className="py-2 text-center font-black">Después</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditDiffs.map((d, i) => (
                            <tr key={i} className="border-b border-white/[0.03]">
                              <td className="py-2 text-white/60">{String(d.antes === null ? 'nuevo' : 'cambio')}</td>
                              <td className="py-2 text-center text-white/40">{d.antes === null ? '—' : Number(d.antes).toFixed(1)}</td>
                              <td className="py-2 text-center font-black text-emerald-300">{d.despues == null ? '—' : Number(d.despues).toFixed(1)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="mb-3 font-mono text-[9px] font-black uppercase tracking-widest text-white/40">Qué falta</h4>
                  {auditMissing.length === 0 ? (
                    <p className="flex items-center gap-2 text-[11px] text-emerald-300/80">
                      <CheckCircle2 size={13} />
                      No hay vacíos de evidencia identificados para esta evaluación.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {auditMissing.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-[11px] text-amber-200/80">
                          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-start gap-2 rounded-2xl border border-white/5 bg-white/[0.01] p-3">
                  <ChevronRight size={14} className="mt-0.5 shrink-0 text-white/20" />
                  <p className="text-[10px] leading-relaxed text-white/30">
                    La evaluación se guarda con fuente AI. El docente puede ajustar la nota desde la pestaña Propuesta; el ajuste se registra con fuente HUMAN_OVERRIDE y conserva esta auditoría como referencia.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-white/5 bg-[#0d0f13]/95 px-6 py-4 backdrop-blur-md sm:flex-row sm:justify-end">
            <button
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 font-mono text-[10px] font-black uppercase tracking-widest text-white/50 transition-all hover:text-white"
            >
              Cerrar
            </button>
            <button
              onClick={() => setTab(tab === 'propuesta' ? 'auditoria' : 'propuesta')}
              className="rounded-xl bg-emerald-400 px-5 py-3 font-mono text-[10px] font-black uppercase tracking-widest text-black transition-all hover:bg-emerald-300"
            >
              {tab === 'propuesta' ? 'Ver Auditoría' : 'Ver Propuesta'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}