import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ManualTabProps {
  onNavigate: (view: string) => void;
}

export function ManualTab({ onNavigate }: ManualTabProps) {
  const [visible, setVisible] = useState(true); // muestra el tab al cargar
  const [interacted, setInteracted] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    // Auto-ocultar después de 2.5s si el usuario no interactuó
    timerRef.current = window.setTimeout(() => {
      if (!interacted) setVisible(false);
    }, 2500);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [interacted]);

  const showTab = () => {
    setInteracted(true);
    setVisible(true);
  };

  const handleOpenManual = () => {
    setInteracted(true);
    setVisible(false);
    onNavigate('manual');
  };

  return (
    <>
      {/* Asa/borde invisible para volver a mostrar el tab cuando está oculto */}
      {!visible && (
        <button
          type="button"
          aria-label="Mostrar acceso al Manual"
          title="Mostrar Manual"
          onClick={showTab}
          onMouseEnter={showTab}
          onFocus={showTab}
          className="fixed right-0 top-1/2 z-[12000] h-24 w-2 -translate-y-1/2 rounded-l-full bg-[#FF7A00]/25 hover:bg-[#FF7A00]/50 focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/70 transition-colors"
        />
      )}

      {/* Tab visible (se oculta por completo cuando visible=false) */}
      <div
        className={`fixed right-0 top-1/2 z-[12000] -translate-y-1/2 transition-all duration-300 ${
          visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleOpenManual}
          aria-label="Abrir Manual"
          title="Manual"
          className="flex items-center gap-2 rounded-l-2xl border border-r-0 border-[#FF7A00]/50 bg-[#0a1410]/95 px-3 py-3 text-[#FF7A00] shadow-[0_0_25px_rgba(255,122,0,0.15)] backdrop-blur-sm transition hover:border-[#FF7A00] hover:bg-[#FF7A00]/10 focus:outline-none focus:ring-2 focus:ring-[#FF7A00]/70"
        >
          <BookOpen size={18} aria-hidden="true" />
          <span className="hidden text-[10px] font-black uppercase tracking-widest sm:inline">Manual</span>
        </button>
      </div>
    </>
  );
}
