import { useEffect } from 'react';
import { X } from 'lucide-react';
import { MANUAL_FUNCIONES, type RolManual } from '../data/manualFunciones';

interface HelpModalProps {
  open: boolean;
  funcionId?: string;
  target?: string;
  currentRole: RolManual;
  onClose: () => void;
  onGoManual: () => void;
}

const AI_TOOL_GUIDES = [
  ['Monitor de 5 Skills', 'Consulta el avance en Writing, Listening, Reading, Grammar y Speaking.'],
  ['The Bridge', 'Practica pronunciación y recibe análisis fonético con IA Ms. Emily.'],
  ['AR Portal', 'Explora escenarios interactivos de práctica inmersiva, sujeto al gating de progreso.'],
  ['Test Maker', 'Genera y completa evaluaciones adaptativas con retroalimentación.'],
  ['AI Tutor', 'Consulta dudas de inglés con apoyo pedagógico personalizado.'],
  ['Listening Lab', 'Practica comprensión auditiva con audios y ejercicios.'],
  ['Grammar Fixer', 'Revisa textos y retos de gramática con sugerencias de IA.'],
];

export function HelpModal({
  open,
  funcionId,
  target,
  currentRole,
  onClose,
  onGoManual,
}: HelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const funcion = funcionId
    ? MANUAL_FUNCIONES.find((entry) => entry.id === funcionId && entry.roles.includes(currentRole))
    : MANUAL_FUNCIONES.find((entry) =>
        entry.target === target
        && entry.roles.includes(currentRole)
        && !entry.subTarget
      );

  const handleGoManual = () => {
    onClose();
    onGoManual();
  };

  return (
    <div
      className="fixed inset-0 z-[15000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
        className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#00E5FF]/30 bg-[#07100e] p-6 shadow-[0_0_45px_rgba(0,229,255,0.12)] md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#00E5FF]/65">Ayuda</p>
            <h2 id="help-modal-title" className="mt-2 text-2xl font-black text-[#00E5FF]">
              {funcion?.titulo ?? 'Guía de esta función'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ayuda"
            className="rounded-full border border-white/10 p-2 text-white/60 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/70"
          >
            <X size={18} />
          </button>
        </div>

        {funcion ? (
          <>
            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-white/75">{funcion.howTo}</p>
            {funcion.id === 'ai-support' && (
              <ul className="mt-4 space-y-2 rounded-2xl border border-[#00E5FF]/10 bg-[#00E5FF]/[0.03] p-4">
                {AI_TOOL_GUIDES.map(([title, description]) => (
                  <li key={title} className="text-xs leading-relaxed text-white/65">
                    <span className="font-bold text-[#00E5FF]">{title}:</span> {description}
                  </li>
                ))}
              </ul>
            )}
            <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Roles</dt>
                <dd className="mt-1 text-xs text-white/75">{funcion.roles.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Categoría</dt>
                <dd className="mt-1 text-xs text-white/75">{funcion.categoria}</dd>
              </div>
              {(funcion.gating || funcion.badge) && (
                <div className="sm:col-span-2">
                  <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Acceso / distintivo</dt>
                  <dd className="mt-1 text-xs text-white/75">
                    {[funcion.gating, funcion.badge && `Badge ${funcion.badge}`].filter(Boolean).join(' · ')}
                  </dd>
                </div>
              )}
            </dl>
          </>
        ) : (
          <p className="mt-5 text-sm leading-7 text-white/70">
            Esta función no tiene guía aún. Consulta el Manual.
          </p>
        )}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleGoManual}
            className="rounded-xl border border-[#00E5FF]/40 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-[#00E5FF] transition hover:bg-[#00E5FF]/10 focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/70"
          >
            Ir al Manual
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#00E5FF] px-5 py-3 text-[10px] font-black uppercase tracking-widest text-[#041013] transition hover:bg-cyan-200 focus:outline-none focus:ring-2 focus:ring-white/70"
          >
            Cerrar
          </button>
        </div>
      </section>
    </div>
  );
}
