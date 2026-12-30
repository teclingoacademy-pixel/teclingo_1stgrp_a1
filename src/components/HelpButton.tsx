import { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { HelpModal } from './HelpModal';
import { useAppContext } from '../context/AppContext';
import type { RolManual } from '../data/manualFunciones';

export interface HelpButtonProps {
  funcionId?: string;
  target?: string;
  currentRole?: RolManual;
  onGoManual?: () => void;
}

const ROLE_MAP: Record<string, RolManual> = {
  DIRECTOR: 'DIRECTOR',
  DOCENTE: 'DOCENTE',
  ALUMNO: 'ALUMNO',
  ADMIN: 'ADMIN',
  TUTOR: 'TUTOR',
};

export function HelpButton({ funcionId, target, currentRole, onGoManual }: HelpButtonProps) {
  const [open, setOpen] = useState(false);
  const ctx: any = useAppContext?.() || {};

  const role: RolManual =
    currentRole ||
    ROLE_MAP[String(ctx.currentRole || 'ALUMNO').toUpperCase()] ||
    'ALUMNO';

  const goManual =
    onGoManual ||
    (() => {
      if (typeof ctx.setCurrentView === 'function') ctx.setCurrentView('manual');
    });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ayuda"
        title="¿Qué hace esta página?"
        className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full border border-[#00E5FF]/35 bg-[#00E5FF]/[0.06] px-2 py-2 text-[#00E5FF] transition hover:border-[#00E5FF]/70 hover:bg-[#00E5FF]/[0.12] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/70 sm:gap-1.5 sm:px-3"
      >
        <CircleHelp size={15} aria-hidden="true" />
        <span className="hidden text-[9px] font-black uppercase tracking-widest sm:inline">Ayuda</span>
      </button>
      <HelpModal
        open={open}
        funcionId={funcionId}
        target={target}
        currentRole={role}
        onClose={() => setOpen(false)}
        onGoManual={goManual}
      />
    </>
  );
}
