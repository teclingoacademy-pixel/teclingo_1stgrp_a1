import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface ManualTabProps {
  onNavigate: (target: string) => void;
}

export function ManualTab({ onNavigate }: ManualTabProps) {
  const [visible, setVisible] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    hideTimer.current = setTimeout(() => setVisible(false), 4000);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const reveal = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    setVisible(false);
    setExpanded(true);
  };

  const handleClick = () => {
    if (!visible && !expanded) {
      reveal();
      return;
    }
    if (hideTimer.current) clearTimeout(hideTimer.current);
    onNavigate('manual');
  };

  const isOpen = visible || expanded;

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') reveal();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setExpanded(false);
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) reveal();
      }}
      onBlur={() => setExpanded(false)}
      aria-label="Abrir Manual"
      aria-expanded={isOpen}
      title="Manual"
      className={`fixed right-0 top-[28%] z-[220] flex h-12 items-center justify-start gap-2 overflow-hidden rounded-l-xl border border-r-0 border-[#FF7A00]/50 bg-[#10100e]/95 px-3 text-[#FF9A3D] shadow-[0_0_18px_rgba(255,122,0,0.2)] transition-[width,transform,opacity,background-color] duration-500 ease-out hover:bg-[#FF7A00]/15 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00E5FF] ${
        isOpen ? 'w-14 md:w-[132px] opacity-100' : 'w-12 opacity-80'
      }`}
    >
      <BookOpen size={19} className="shrink-0" aria-hidden="true" />
      {isOpen && (
        <span className="hidden whitespace-nowrap text-xs font-black uppercase tracking-wider md:inline">
          Manual
        </span>
      )}
    </button>
  );
}
