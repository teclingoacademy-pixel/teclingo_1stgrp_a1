import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';

interface ManualAlertProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (target: string) => void;
}

const STORAGE_KEY = 'teclingo_manual_alert_dismissed';

export function ManualAlert({ open, onClose, onNavigate }: ManualAlertProps) {
  const [doNotShowAgain, setDoNotShowAgain] = useState(false);

  if (!open) return null;

  const close = () => {
    if (doNotShowAgain) {
      localStorage.setItem(STORAGE_KEY, 'true');
    }
    onClose();
  };

  const navigateToManual = () => {
    close();
    onNavigate('manual');
  };

  return (
    <div
      className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="manual-alert-title"
        aria-describedby="manual-alert-description"
        className="w-full max-w-lg rounded-3xl border border-[#FF7A00]/40 bg-[#07100e] p-6 shadow-[0_0_45px_rgba(255,122,0,0.16)] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#FF7A00]/30 bg-[#FF7A00]/10 text-[#FF7A00]">
              <BookOpen size={22} />
            </span>
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#00E5FF]/70">Guía rápida</p>
              <h2 id="manual-alert-title" className="mt-1 text-xl font-black uppercase text-[#FF7A00]">
                ManualTecLingo
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar aviso del Manual"
            className="rounded-full border border-white/10 p-2 text-white/55 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/70"
          >
            <X size={17} />
          </button>
        </div>

        <p id="manual-alert-description" className="mt-5 text-sm leading-6 text-white/70">
          Explora las funciones disponibles para tu perfil, consulta cómo se usan y abre cada módulo desde una sola página.
        </p>

        <label className="mt-5 flex cursor-pointer items-center gap-3 text-xs text-[#00E5FF]">
          <input
            type="checkbox"
            checked={doNotShowAgain}
            onChange={(event) => {
              const checked = event.target.checked;
              setDoNotShowAgain(checked);
              if (checked) {
                localStorage.setItem(STORAGE_KEY, 'true');
              } else {
                localStorage.removeItem(STORAGE_KEY);
              }
            }}
            className="h-4 w-4 accent-[#FF7A00] focus:ring-[#00E5FF]"
          />
          No volver a mostrar
        </label>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={close}
            className="rounded-xl border border-white/15 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white/65 transition hover:border-white/30 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/70"
          >
            Más tarde
          </button>
          <button
            type="button"
            onClick={navigateToManual}
            className="rounded-xl bg-[#FF7A00] px-5 py-3 text-[10px] font-black uppercase tracking-widest text-[#160b02] shadow-[0_0_20px_rgba(255,122,0,0.25)] transition hover:bg-[#ff9633] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/80"
          >
            Ver Manual
          </button>
        </div>
      </section>
    </div>
  );
}
