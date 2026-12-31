import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  MANUAL_FUNCIONES,
  type FuncionManual,
  type RolManual,
} from '../data/manualFunciones';

type CategoriaManual = FuncionManual['categoria'];
type FiltroEstado = 'Todas' | 'Activas' | 'Revisar' | 'Deshabilitadas';

const ROLES: RolManual[] = ['ALUMNO', 'DOCENTE', 'DIRECTOR', 'ADMIN', 'TUTOR'];
const CATEGORIAS: CategoriaManual[] = [
  'Soporte & Global',
  'Académico',
  'Operaciones',
  'Monitoreo & Innovación',
];

interface ManualTecLingoProps {
  onNavigate?: (target: string, subTarget?: string) => void;
  currentRole?: RolManual;
}

export function ManualTecLingo({ onNavigate, currentRole }: ManualTecLingoProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RolManual | 'Todos'>(currentRole ?? 'Todos');
  const [categoryFilter, setCategoryFilter] = useState<CategoriaManual | 'Todas'>('Todas');
  const [stateFilter, setStateFilter] = useState<FiltroEstado>('Todas');
  const [selected, setSelected] = useState<FuncionManual | null>(null);
  const previousFocus = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const dialog = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (currentRole) setRoleFilter(currentRole);
  }, [currentRole]);

  useEffect(() => {
    if (!selected) {
      previousFocus.current?.focus();
      return;
    }
    closeButton.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
      if (event.key === 'Tab') {
        const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if (!buttons?.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const effectiveRole: RolManual | 'Todos' = currentRole ?? roleFilter;
  const filteredFunctions = MANUAL_FUNCIONES.filter((funcion) => {
    const matchesText = !normalizedQuery
      || [funcion.titulo, funcion.descripcion, funcion.id]
        .some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
    const matchesRole = effectiveRole === 'Todos' || funcion.roles.includes(effectiveRole);
    const matchesCategory = categoryFilter === 'Todas' || funcion.categoria === categoryFilter;
    const matchesState = stateFilter === 'Todas'
      || (stateFilter === 'Revisar' && funcion.revisar)
      || (stateFilter === 'Deshabilitadas' && funcion.deshabilitada)
      || (stateFilter === 'Activas' && !funcion.revisar && !funcion.deshabilitada);

    return matchesText && matchesRole && matchesCategory && matchesState;
  });

  const openFunction = (funcion: FuncionManual) => {
    if (funcion.deshabilitada) return;
    if (funcion.accion === 'link') {
      window.open(funcion.target, '_blank', 'noopener,noreferrer');
    } else {
      onNavigate?.(funcion.target, funcion.subTarget);
    }
    setSelected(null);
  };

  const selectClassName = 'rounded-xl border border-white/10 bg-[#07120f] px-3 py-2 text-xs text-white outline-none focus:border-[#DEFF9A]/60';

  return (
    <section className="space-y-6 pb-20 text-white" aria-labelledby="manual-title">
      <header className="space-y-2">
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#DEFF9A]/60">How to</p>
        <h1 id="manual-title" className="text-3xl font-black uppercase tracking-tight text-[#DEFF9A]">
          ManualTecLingo
        </h1>
        <p className="max-w-3xl text-sm text-white/55">
          Busca una función, filtra por rol o categoría y abre su guía o la función correspondiente.
        </p>
      </header>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="relative md:col-span-2">
          <span className="sr-only">Buscar por título, descripción o id</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar título, descripción o id…"
            className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-10 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#DEFF9A]/50"
          />
        </label>

        {currentRole ? (
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
            Rol
            <span className="rounded-xl border border-[#DEFF9A]/30 bg-[#DEFF9A]/10 px-3 py-2 text-xs font-bold text-[#DEFF9A]">
              {currentRole}
            </span>
          </label>
        ) : (
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
            Rol
            <select
              className={selectClassName}
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RolManual | 'Todos')}
            >
              <option value="Todos">Todos los roles</option>
              {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
          Categoría
          <select
            className={selectClassName}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as CategoriaManual | 'Todas')}
          >
            <option value="Todas">Todas las categorías</option>
            {CATEGORIAS.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
          Estado
          <select
            className={selectClassName}
            value={stateFilter}
            onChange={(event) => setStateFilter(event.target.value as FiltroEstado)}
          >
            {(['Todas', 'Activas', 'Revisar', 'Deshabilitadas'] as const).map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </label>
      </div>

      {filteredFunctions.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center text-sm text-white/50">
          No hay funciones para este filtro
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filteredFunctions.map((funcion) => (
            <article
              key={funcion.id}
              className={`flex flex-col rounded-2xl border border-white/10 bg-white/[0.035] p-5 shadow-lg shadow-black/10 ${
                funcion.deshabilitada ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-white">{funcion.titulo}</h2>
                  <p className="mt-1 text-[10px] font-mono text-white/30">{funcion.id}</p>
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    previousFocus.current = event.currentTarget;
                    setSelected(funcion);
                  }}
                  aria-label={`Ayuda sobre ${funcion.titulo}`}
                  title={`Ayuda sobre ${funcion.titulo}`}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DEFF9A]/30 text-[#DEFF9A] transition hover:bg-[#DEFF9A]/10 focus:outline-none focus:ring-2 focus:ring-[#DEFF9A]/60"
                >
                  <span aria-hidden="true">?</span>
                </button>
              </div>

              <p className="mt-4 flex-1 text-sm leading-relaxed text-white/65">{funcion.descripcion}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {funcion.roles.map((role) => (
                  <span key={role} className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[9px] font-bold text-white/60">
                    {role}
                  </span>
                ))}
                <span className="rounded-full border border-[#DEFF9A]/20 bg-[#DEFF9A]/5 px-2 py-1 text-[9px] text-[#DEFF9A]/80">
                  {funcion.categoria}
                </span>
                {funcion.badge && (
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2 py-1 text-[9px] font-bold text-cyan-200">
                    {funcion.badge}
                  </span>
                )}
                {funcion.gating && (
                  <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[9px] text-amber-100">
                    {funcion.gating}
                  </span>
                )}
                {funcion.revisar && (
                  <span className="rounded-full border border-orange-300/30 bg-orange-300/10 px-2 py-1 text-[9px] font-bold text-orange-200">
                    Revisar
                  </span>
                )}
                {funcion.deshabilitada && (
                  <span className="rounded-full border border-red-300/30 bg-red-300/10 px-2 py-1 text-[9px] font-bold text-red-200">
                    Deshabilitada
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={funcion.deshabilitada || (funcion.accion === 'vista' && !onNavigate)}
                onClick={() => openFunction(funcion)}
                className="mt-5 w-full rounded-xl bg-[#DEFF9A] px-4 py-3 text-[10px] font-black uppercase tracking-widest text-[#061a1a] transition hover:bg-[#e8ffba] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Abrir función
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[12000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-help-title"
            aria-describedby="manual-help-description"
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DEFF9A]/20 bg-[#07100e] p-6 shadow-[0_25px_100px_rgba(0,0,0,0.7)] md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.25em] text-[#DEFF9A]/55">Guía de uso</p>
                <h2 id="manual-help-title" className="mt-2 text-2xl font-black text-[#DEFF9A]">{selected.titulo}</h2>
              </div>
              <button
                type="button"
                ref={closeButton}
                onClick={() => setSelected(null)}
                aria-label="Cerrar ayuda"
                className="rounded-full border border-white/10 p-2 text-white/60 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#DEFF9A]/60"
              >
                <X size={18} />
              </button>
            </div>

            <p id="manual-help-description" className="mt-5 whitespace-pre-line text-sm leading-7 text-white/75">{selected.howTo}</p>

            <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Roles</dt>
                <dd className="mt-1 text-xs text-white/75">{selected.roles.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Categoría</dt>
                <dd className="mt-1 text-xs text-white/75">{selected.categoria}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[9px] font-black uppercase tracking-widest text-white/35">Acceso</dt>
                <dd className="mt-1 text-xs text-white/75">{selected.gating || 'Sin gating específico'}</dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={selected.deshabilitada || (selected.accion === 'vista' && !onNavigate)}
              onClick={() => openFunction(selected)}
              className="mt-7 w-full rounded-xl bg-[#DEFF9A] px-4 py-3 text-[10px] font-black uppercase tracking-widest text-[#061a1a] transition hover:bg-[#e8ffba] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Abrir función
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
