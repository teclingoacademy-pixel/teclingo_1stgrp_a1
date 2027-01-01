import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { X, Loader2, CheckCircle2, XCircle, Send, Volume2, Mic, Square, AlertCircle } from 'lucide-react';
import { HelpButton } from './HelpButton';
import { getExamQuestions, gradeExam, type ExamInfo, type ExamQuestion, type GradeResult } from '../services/examService';

interface Props {
  examIdOrCode: string;
  userEmail: string;
  onClose: () => void;
  onComplete?: () => void;
}

type RunnerKind = 'multiple-choice' | 'true-false' | 'fill-blanks' | 'speaking';

function resolveKind(q: ExamQuestion): RunnerKind {
  const raw = String(q.builderType || q.questionType || '').toLowerCase().replace(/_/g, '-');
  if (raw.includes('true-false')) return 'true-false';
  if (raw.includes('fill')) return 'fill-blanks';
  if (raw.includes('speaking') || raw.includes('speak')) return 'speaking';
  if (q.skill === 'SPEAKING' && (!Array.isArray(q.optionsJson) || q.optionsJson.length === 0)) return 'speaking';
  return 'multiple-choice';
}

function maskQuestionText(text: string): string {
  return String(text || '')
    .replace(/\[[^\]]+\]/g, '______')
    .replace(/_{2,}/g, '______');
}

function speechTargetFor(q: ExamQuestion): string {
  const txt = String(q.questionText || '');
  const quoted = txt.match(/["“]([^"”]{2,})["”]/);
  if (quoted) return quoted[1];
  return txt.replace(/^(read aloud|repeat after me|repeat|say|pronounce)\s*:?\s*/i, '').trim() || txt;
}

export function ExamRunner({ examIdOrCode, userEmail, onClose, onComplete }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exam, setExam] = useState<ExamInfo | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmPartial, setConfirmPartial] = useState(false);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [listeningFor, setListeningFor] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getExamQuestions(examIdOrCode);
        if (!alive) return;
        setExam(data.exam);
        setQuestions(data.questions.map((q) => {
          const kind = resolveKind(q);
          const opts = Array.isArray(q.optionsJson) ? [...q.optionsJson] : [];
          // Nunca barajar Verdadero/Falso ni reactivos de exámenes custom (orden intencional del docente)
          if (kind === 'multiple-choice' && !data.exam.isCustom && opts.length > 1) {
            return { ...q, optionsJson: opts.sort(() => Math.random() - 0.5) };
          }
          return { ...q, optionsJson: opts };
        }));
        setAnswers({});
        setResult(null);
        setConfirmPartial(false);
      } catch (e: any) {
        if (alive) setError(e?.message || 'Error cargando examen');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [examIdOrCode]);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SR));
    return () => {
      try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    };
  }, []);

  const answeredCount = useMemo(
    () => questions.filter((q) => String(answers[q.id] ?? '').trim() !== '').length,
    [questions, answers],
  );

  const setAnswer = (qid: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
    setConfirmPartial(false);
  };

  const speak = (text: string) => {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch { /* noop */ }
  };

  const startDictation = (qid: string) => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError('Tu navegador no soporta dictado por voz. Escribe tu respuesta en el campo de texto.');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      setListeningFor(qid);
      let finalTranscript = answers[qid] ? `${answers[qid]} ` : '';
      rec.onresult = (ev: any) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) finalTranscript += `${t} `;
          else interim += t;
        }
        setAnswer(qid, `${finalTranscript}${interim}`.trim());
      };
      rec.onerror = (ev: any) => {
        setListeningFor(null);
        if (ev?.error !== 'aborted') {
          setError(`No se pudo capturar audio (${ev?.error || 'error de micrófono'}). Puedes escribir tu respuesta abajo.`);
        }
      };
      rec.onend = () => setListeningFor(null);
      rec.start();
    } catch {
      setListeningFor(null);
      setError('No se pudo iniciar el micrófono. Puedes escribir tu respuesta abajo.');
    }
  };

  const submit = async (force = false) => {
    if (!userEmail) { setError('Sin email de sesión. Inicia sesión para guardar tu calificación.'); return; }
    if (!force && answeredCount < questions.length) {
      setConfirmPartial(true);
      return;
    }
    setConfirmPartial(false);
    setSubmitting(true);
    setError(null);
    try {
      const res = await gradeExam(examIdOrCode, userEmail, answers);
      setResult(res);
      onComplete?.();
    } catch (e: any) {
      setError(e?.message || 'Error al calificar');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur flex items-center justify-center">
        <Loader2 className="animate-spin text-[#DEFF9A]" size={48} />
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur flex items-center justify-center p-4">
        <div className="bg-[#0b0f19] border border-red-500/30 rounded-2xl p-6 max-w-md text-center space-y-4">
          <p className="text-red-400 text-sm font-bold">{error}</p>
          <button onClick={onClose} className="px-4 py-2 rounded-lg bg-white/10 text-white text-xs font-black uppercase">Cerrar</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur p-2 sm:p-6 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto bg-[#0b0f19] border border-white/10 rounded-3xl p-4 sm:p-8 relative"
      >
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <HelpButton target="examen" />
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white"
            title="Cerrar"
          >
            <X size={16} />
          </button>
        </div>
        {exam && (
          <div className="mb-6 pr-24">
            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
              {exam.isCustom ? 'Evaluación Personalizada' : 'Evaluación'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tighter mt-1">{exam.title}</h2>
            <p className="text-white/40 text-xs mt-1">
              {questions.length} preguntas · {exam.durationMinutes} min · Aprueba con {exam.passingScore}/10
              {!result && ` · Respondidas ${answeredCount}/${questions.length}`}
            </p>
          </div>
        )}

        {result ? (
          <div className="space-y-6">
            <div className={`p-6 rounded-2xl border ${result.passed ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
              <div className="flex items-center gap-3 mb-2">
                {result.passed ? <CheckCircle2 className="text-green-400" size={24} /> : <XCircle className="text-red-400" size={24} />}
                <span className="text-2xl font-black text-white uppercase tracking-tight">
                  {result.passed ? 'Aprobado' : 'No aprobado'}
                </span>
              </div>
              <p className="text-white/70 text-sm">
                Calificación: <span className="font-black text-white text-lg">{result.score.toFixed(2)}</span> / 10
                {' · '}
                {result.correct}/{result.total} correctas ({result.percentage.toFixed(1)}%)
              </p>
              {typeof result.earnedPoints === 'number' && typeof result.totalPoints === 'number' && (
                <p className="text-white/50 text-xs mt-1 font-mono">
                  Puntos obtenidos: {result.earnedPoints} de {result.totalPoints} pts
                </p>
              )}
            </div>
            <div className="space-y-2">
              {result.details.map((d, i) => (
                <div key={d.id} className={`p-3 rounded-xl border ${d.correct ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <span className="text-white/60 text-xs font-mono">#{i + 1}</span>
                      {d.questionText && <p className="text-white/85 text-xs font-semibold leading-snug">{d.questionText}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      {typeof d.points === 'number' && (
                        <span className="text-[10px] font-mono text-white/50">
                          {d.earnedPoints ?? (d.correct ? d.points : 0)}/{d.points} pts
                        </span>
                      )}
                      <span className={`text-xs font-bold ${d.correct ? 'text-green-400' : 'text-red-400'}`}>
                        {d.correct ? 'Correcta' : 'Incorrecta'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[11px] text-white/60 space-y-0.5">
                    <p><span className="text-white/40">Tu respuesta:</span> {d.got?.trim() ? d.got : <em className="text-white/30">(sin respuesta)</em>}</p>
                    {!d.correct && (
                      <p><span className="text-white/40">Respuesta esperada:</span> <span className="text-white/85">{d.expected}</span></p>
                    )}
                    {typeof d.keywordScore === 'number' && (
                      <p className="text-[10px] font-mono text-cyan-300/70">Coincidencia de palabras clave: {d.keywordScore}% (mínimo {d.precisionThreshold ?? 80}%)</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-[#DEFF9A] text-[#061a1a] text-xs font-black uppercase tracking-widest hover:bg-[#DEFF9A]/90"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const kind = resolveKind(q);
                const options = Array.isArray(q.optionsJson) ? q.optionsJson : [];
                const showOptions = (kind === 'multiple-choice' || kind === 'true-false' || options.length > 0) && kind !== 'fill-blanks' && kind !== 'speaking';
                const tfOptions = options.length >= 2 ? options : ['Verdadero', 'Falso'];
                return (
                  <div key={q.id} className="p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-2">
                        <span className="text-[#DEFF9A] text-xs font-black">#{idx + 1}</span>
                        <p className="text-white text-sm font-bold leading-relaxed">
                          {kind === 'fill-blanks' ? maskQuestionText(q.questionText) : q.questionText}
                        </p>
                      </div>
                      <span className="shrink-0 text-[9px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/50 border border-white/10">
                        {q.points} pts
                      </span>
                    </div>
                    {q.instruction && kind !== 'multiple-choice' && <p className="text-white/40 text-xs mb-3">{q.instruction}</p>}

                    {showOptions ? (
                      <div className="space-y-2">
                        {(kind === 'true-false' ? tfOptions : options).map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAnswer(q.id, opt)}
                              className={`w-full text-left px-4 py-2.5 rounded-xl border transition-all text-sm ${
                                selected
                                  ? 'bg-[#DEFF9A]/15 border-[#DEFF9A]/40 text-[#DEFF9A] font-bold'
                                  : 'bg-black/30 border-white/10 text-white/70 hover:border-white/20'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : kind === 'speaking' ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => speak(speechTargetFor(q))}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase tracking-wider hover:bg-cyan-500/20"
                          >
                            <Volume2 size={13} /> Escuchar modelo
                          </button>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => startDictation(q.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[10px] font-black uppercase tracking-wider ${
                                listeningFor === q.id
                                  ? 'bg-red-500/20 border-red-500/40 text-red-300'
                                  : 'bg-purple-500/10 border-purple-500/30 text-purple-300 hover:bg-purple-500/20'
                              }`}
                            >
                              {listeningFor === q.id ? <Square size={12} /> : <Mic size={13} />}
                              {listeningFor === q.id ? 'Detener dictado' : 'Hablar (micrófono)'}
                            </button>
                          )}
                        </div>
                        <label className="block text-[10px] font-mono text-white/40 uppercase tracking-wider">
                          Tu respuesta oral (transcripción de voz o escrita en inglés):
                        </label>
                        <textarea
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          rows={2}
                          placeholder="Presiona 'Hablar' y pronuncia en inglés, o escribe lo que dirías..."
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#DEFF9A]/50"
                        />
                      </div>
                    ) : (
                      <div>
                        <input
                          type="text"
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          placeholder="Escribe la palabra o frase que completa la oración..."
                          autoComplete="off"
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#DEFF9A]/50"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {confirmPartial && (
              <div className="mt-5 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-amber-200 text-xs">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>Te faltan <strong>{questions.length - answeredCount}</strong> reactivo(s) por responder. Los reactivos sin responder se contarán como incorrectos.</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmPartial(false)}
                    className="px-3 py-2 rounded-xl bg-white/10 text-white text-[10px] font-black uppercase"
                  >
                    Seguir respondiendo
                  </button>
                  <button
                    type="button"
                    onClick={() => submit(true)}
                    className="px-3 py-2 rounded-xl bg-amber-400 text-black text-[10px] font-black uppercase"
                  >
                    Enviar de todos modos
                  </button>
                </div>
              </div>
            )}

            {error && <p className="text-red-400 text-xs mt-4">{error}</p>}
            <button
              type="button"
              onClick={() => submit(false)}
              disabled={submitting || questions.length === 0 || answeredCount === 0}
              className="w-full mt-6 py-3 rounded-2xl bg-cyan-400 text-[#061a1a] text-xs font-black uppercase tracking-widest hover:bg-cyan-300 disabled:opacity-40 inline-flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
              {submitting ? 'Calificando…' : `Enviar respuestas (${answeredCount}/${questions.length})`}
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
