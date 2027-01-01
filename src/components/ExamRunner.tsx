import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X, Loader2, CheckCircle2, XCircle, Play, Send } from 'lucide-react';
import { HelpButton } from './HelpButton';
import { getExamQuestions, gradeExam, type ExamInfo, type ExamQuestion, type GradeResult } from '../services/examService';

interface Props {
  examIdOrCode: string;
  userEmail: string;
  onClose: () => void;
  onComplete?: () => void;
}

export function ExamRunner({ examIdOrCode, userEmail, onClose, onComplete }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exam, setExam] = useState<ExamInfo | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GradeResult | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const data = await getExamQuestions(examIdOrCode);
        if (!alive) return;
        setExam(data.exam);
        setQuestions(data.questions.map((q) => ({ ...q, optionsJson: Array.isArray(q.optionsJson) ? [...q.optionsJson].sort(() => Math.random() - 0.5) : q.optionsJson })));
      } catch (e: any) {
        if (alive) setError(e?.message || 'Error cargando examen');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [examIdOrCode]);

  const setAnswer = (qid: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  };

  const submit = async () => {
    if (!userEmail) { setError('Sin email de sesión'); return; }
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
        <div className="bg-[#0b0f19] border border-red-500/30 rounded-2xl p-6 max-w-md text-center">
          <p className="text-red-400 text-sm font-bold mb-4">{error}</p>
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
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white"
            title="Cerrar"
          >
            <X size={16} />
          </button>
        </div>
        {exam && (
          <div className="mb-6">
            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">Evaluación</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tighter mt-1">{exam.title}</h2>
            <p className="text-white/40 text-xs mt-1">
              {questions.length} preguntas · {exam.durationMinutes} min · Aprueba con {exam.passingScore}/10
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
                Calificación: <span className="font-black text-white">{result.score.toFixed(2)}</span> / 10
                {' · '}
                {result.correct}/{result.total} correctas ({result.percentage.toFixed(1)}%)
              </p>
            </div>
            <div className="space-y-2">
              {result.details.map((d, i) => (
                <div key={d.id} className={`flex items-center justify-between p-3 rounded-xl border ${d.correct ? 'border-green-500/20 bg-green-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                  <span className="text-white/60 text-xs font-mono">#{i + 1}</span>
                  <span className={`text-xs font-bold ${d.correct ? 'text-green-400' : 'text-red-400'}`}>
                    {d.correct ? 'Correcta' : `Incorrecta (esperada: ${d.expected})`}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-2xl bg-[#DEFF9A] text-[#061a1a] text-xs font-black uppercase tracking-widest hover:bg-[#DEFF9A]/90"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-2xl border border-white/10 bg-white/[0.02]">
                  <div className="flex items-start gap-2 mb-3">
                    <span className="text-[#DEFF9A] text-xs font-black">#{idx + 1}</span>
                    <p className="text-white text-sm font-bold">{q.questionText}</p>
                  </div>
                  {q.instruction && <p className="text-white/40 text-xs mb-2">{q.instruction}</p>}
                  <div className="space-y-2">
                    {(Array.isArray(q.optionsJson) ? q.optionsJson : []).map((opt) => {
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
                </div>
              ))}
            </div>
            {error && <p className="text-red-400 text-xs mt-4">{error}</p>}
            <button
              onClick={submit}
              disabled={submitting || Object.keys(answers).length === 0}
              className="w-full mt-6 py-3 rounded-2xl bg-cyan-400 text-[#061a1a] text-xs font-black uppercase tracking-widest hover:bg-cyan-300 disabled:opacity-40 inline-flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
              {submitting ? 'Calificando…' : 'Enviar respuestas'}
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
