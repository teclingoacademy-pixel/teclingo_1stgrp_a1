/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { HelpButton } from './HelpButton';
import {
  Lock,
  Unlock,
  Users,
  Search,
  CheckCircle2,
  Sliders,
  Shield,
  Activity,
  AlertCircle,
  Clock,
  UserCheck,
  BookOpen,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AccessLevel,
  AccessLogEntry,
  AccessState,
  AccessSummary,
  AccessUser,
  bulkAccess,
  fetchAccessLevels,
  fetchAccessLogs,
  fetchAccessState,
  fetchAccessSummary,
  fetchAccessUsers,
  toggleAccess,
} from '../services/accessControlService';

type RoleFilter = 'TODOS' | 'ALUMNO' | 'DOCENTE' | 'DIRECTOR';

export function AccessControlModule() {
  const [levels, setLevels] = useState<AccessLevel[]>([]);
  const [levelCode, setLevelCode] = useState<string>('');
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('TODOS');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [state, setState] = useState<AccessState | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [logs, setLogs] = useState<AccessLogEntry[]>([]);
  const [summary, setSummary] = useState<AccessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ show: boolean; msg: string; type: 'success' | 'warn' }>({
    show: false,
    msg: '',
    type: 'success',
  });

  const activeLevel = useMemo(() => levels.find((l) => l.code === levelCode) || null, [levels, levelCode]);
  const weeks = activeLevel?.weeks ?? [];
  const activeUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || users[0] || null,
    [users, selectedUserId],
  );
  const userAccess = state?.weeks ?? {};

  const selectedWeekIndex = weeks.findIndex((w) => w.weekNumber === selectedWeek);
  const nextWeek = selectedWeekIndex >= 0 ? weeks[selectedWeekIndex + 1] || null : null;
  const isSelectedWeekActive = !!userAccess[String(selectedWeek)];
  const isNextWeekActive = nextWeek ? !!userAccess[String(nextWeek.weekNumber)] : false;

  const triggerNotification = useCallback((msg: string, type: 'success' | 'warn' = 'success') => {
    setNotification({ show: true, msg, type });
    setTimeout(() => setNotification((prev) => ({ ...prev, show: false })), 3000);
  }, []);

  const loadSidePanels = useCallback(async () => {
    try {
      const [logsRes, summaryRes] = await Promise.all([fetchAccessLogs({ limit: 8 }), fetchAccessSummary()]);
      setLogs(logsRes.logs);
      setSummary(summaryRes);
    } catch {
      /* paneles secundarios: un fallo no rompe la consola */
    }
  }, []);

  const loadState = useCallback(async (userId: string, code: string) => {
    if (!userId || !code) {
      setState(null);
      return;
    }
    const res = await fetchAccessState(userId, code);
    setState(res);
  }, []);

  // Carga inicial: niveles + paneles laterales.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchAccessLevels();
        if (cancelled) return;
        setLevels(res.levels);
        const firstCode = res.levels[0]?.code || 'S01';
        setLevelCode(firstCode);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'No se pudieron cargar los niveles desde PostgreSQL');
      } finally {
        if (!cancelled) setLoading(false);
      }
      loadSidePanels();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSidePanels]);

  // Al cambiar de nivel: recargar usuarios y resetear semana.
  useEffect(() => {
    if (!levelCode) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAccessUsers({ levelCode });
        if (cancelled) return;
        setUsers(res.users);
        setSelectedUserId((prev) => (prev && res.users.some((u) => u.id === prev) ? prev : res.users[0]?.id || ''));
        setSelectedWeek(1);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'No se pudo cargar el listado de usuarios');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [levelCode]);

  // Al cambiar de usuario/nivel: cargar su estado de acceso.
  useEffect(() => {
    if (!selectedUserId || !levelCode) return;
    loadState(selectedUserId, levelCode).catch((e: any) =>
      setError(e?.message || 'No se pudo cargar el estado de acceso'),
    );
  }, [selectedUserId, levelCode, loadState]);

  const refreshAfterWrite = useCallback(async () => {
    if (!activeUser) return;
    const [usersRes] = await Promise.all([
      fetchAccessUsers({ levelCode }).catch(() => null),
      loadSidePanels(),
    ]);
    if (usersRes) setUsers(usersRes.users);
  }, [activeUser, levelCode, loadSidePanels]);

  const handleToggleWeek = async (weekNumber: number) => {
    if (!activeUser || busy) return;
    const target = weeks.find((w) => w.weekNumber === weekNumber);
    if (!target) return;
    const currentlyUnlocked = !!userAccess[String(weekNumber)];
    setBusy(true);
    try {
      const res = await toggleAccess({
        userId: activeUser.id,
        levelCode,
        weekNumber,
        unlocked: !currentlyUnlocked,
      });
      setState(res);
      await refreshAfterWrite();
      triggerNotification(
        `Acceso a Semana ${weekNumber} ${!currentlyUnlocked ? 'habilitado' : 'deshabilitado'} con éxito.`,
      );
    } catch (e: any) {
      triggerNotification(e?.message || 'No se pudo actualizar el acceso', 'warn');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAll = async (unlocked: boolean) => {
    if (!activeUser || busy) return;
    setBusy(true);
    try {
      const res = await bulkAccess({ userId: activeUser.id, levelCode, unlocked });
      setState(res);
      await refreshAfterWrite();
      triggerNotification(`${unlocked ? 'Acceso total concedido' : 'Acceso total revocado'} para todas las semanas.`);
    } catch (e: any) {
      triggerNotification(e?.message || 'No se pudo actualizar el acceso masivo', 'warn');
    } finally {
      setBusy(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'TODOS' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.controlNumber.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, searchTerm, roleFilter]);

  const reload = () => {
    setError(null);
    setLoading(true);
    fetchAccessLevels()
      .then((res) => {
        setLevels(res.levels);
        if (!res.levels.some((l) => l.code === levelCode)) setLevelCode(res.levels[0]?.code || 'S01');
      })
      .catch((e: any) => setError(e?.message || 'No se pudieron cargar los niveles'))
      .finally(() => setLoading(false));
    loadSidePanels();
  };

  const unlockedCountFor = (u: AccessUser) =>
    u.id === activeUser?.id ? state?.unlockedWeeks.length ?? u.unlockedCount : u.unlockedCount;

  return (
    <div className="space-y-8 text-left">
      {/* Header section with brand */}
      <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-red-950/20 via-[#1a1111]/30 to-transparent border border-red-500/25 shadow-xl flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div className="space-y-1.5 text-left">
          <div className="flex items-center gap-2">
            <span className="bg-red-500/10 text-red-400 font-mono text-[9px] font-black px-2.5 py-1 rounded border border-red-500/20 uppercase tracking-widest flex items-center gap-1">
              <Shield size={11} /> Control de Accesos
            </span>
            <span className="text-white/40 text-[10px] font-mono">• SEGURIDAD Y PERMISOS IA</span>
          </div>
          <h2 className="text-xl md:text-3xl font-black text-white uppercase italic tracking-tight">
            Restricciones & Accesos Curriculares
          </h2>
          {/* Help */}
          <HelpButton target="control-accesos" />
          <p className="text-xs text-white/50 max-w-2xl leading-relaxed">
            Consola directiva que regula los niveles de libre navegación de la Planeación de los Alumnos y Docentes.
            Habilita o restringe el acceso al siguiente nivel de su Workbook o planeación educativa de manera
            personalizada. Fuente de verdad: PostgreSQL.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 w-full xl:w-auto">
          <label className="space-y-1 block w-full sm:w-48">
            <span className="text-[9px] font-mono font-black uppercase tracking-widest text-[#DEFF9A]/70">
              Nivel / Semestre
            </span>
            <select
              value={levelCode}
              onChange={(e) => setLevelCode(e.target.value)}
              disabled={loading || levels.length === 0}
              className="w-full bg-[#080d12] border border-white/10 text-white text-xs font-black uppercase tracking-wider rounded-xl py-3 px-4 outline-none cursor-pointer focus:border-[#DEFF9A]/40"
            >
              {levels.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} · {l.name} ({l.cefrTag}) — {l.weeks.length} sem
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={reload}
            className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-mono text-[10px] font-black uppercase tracking-widest flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Actualizar
          </button>
        </div>
      </div>

      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-8 right-8 z-[200] max-w-sm px-5 py-4 rounded-2xl bg-[#091515] border border-emerald-500/40 text-white shadow-[0_15px_30px_rgba(0,0,0,0.5)] flex items-center gap-3"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                notification.type === 'warn' ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {notification.type === 'warn' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            </div>
            <div className="text-left">
              <span
                className={`text-[10px] font-mono uppercase tracking-widest font-black block ${
                  notification.type === 'warn' ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {notification.type === 'warn' ? 'No se pudo aplicar' : 'Operación Exitosa'}
              </span>
              <p className="text-xs font-bold text-white/80 mt-0.5 leading-normal">{notification.msg}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/10 text-red-300 text-[11px] font-mono flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={reload} className="underline cursor-pointer">
            Reintentar
          </button>
        </div>
      )}

      {loading && levels.length === 0 ? (
        <div className="p-16 rounded-3xl border border-white/5 bg-black/30 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 size={24} className="text-[#DEFF9A] animate-spin" />
          <p className="text-[10px] font-mono uppercase tracking-widest text-white/40">
            Cargando usuarios y planeación desde PostgreSQL...
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left column: User Selector List */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-black/40 border border-white/5 rounded-3xl p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-widest text-[#DEFF9A] flex items-center gap-2">
                <Users size={14} /> Seleccionar Usuario ({filteredUsers.length})
              </h3>

              {/* Search Input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" size={15} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nombre, matrícula o rol..."
                  className="w-full bg-white/[0.02] border border-white/5 text-xs text-white rounded-xl py-3 pl-10 pr-4 outline-none focus:border-[#DEFF9A]/30 focus:bg-white/[0.04] transition-all font-medium placeholder:text-white/20"
                />
              </div>

              {/* Role filter */}
              <div className="grid grid-cols-4 gap-1.5">
                {(['TODOS', 'ALUMNO', 'DOCENTE', 'DIRECTOR'] as RoleFilter[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`py-2 rounded-xl text-[8.5px] font-mono font-black uppercase tracking-wider transition-all border ${
                      roleFilter === r
                        ? 'bg-[#DEFF9A] border-[#DEFF9A] text-black'
                        : 'bg-white/[0.01] border-white/5 text-white/40 hover:bg-white/5'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              {/* List of filtered users */}
              <div className="space-y-2 max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => {
                    const isSelected = user.id === activeUser?.id;
                    const unlockedCount = unlockedCountFor(user);

                    return (
                      <button
                        key={user.id}
                        onClick={() => {
                          setSelectedUserId(user.id);
                          setSelectedWeek(weeks[0]?.weekNumber ?? 1);
                        }}
                        className={`w-full text-left p-3.5 rounded-2xl flex items-center justify-between border transition-all ${
                          isSelected
                            ? 'bg-[#DEFF9A]/5 border-[#DEFF9A]/20 text-white shadow-[0_5px_15px_rgba(0,0,0,0.2)]'
                            : 'bg-white/[0.01] border-white/5 text-white/60 hover:bg-white/[0.03] hover:border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/10"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold uppercase shrink-0">
                              {user.name.slice(0, 2)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className={`text-xs font-black truncate ${isSelected ? 'text-[#DEFF9A]' : 'text-white'}`}>
                              {user.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              {user.controlNumber && (
                                <span className="text-[9px] font-mono text-white/30 uppercase font-black">
                                  {user.controlNumber}
                                </span>
                              )}
                              <span
                                className={`text-[8px] font-sans font-bold px-1.5 py-0.5 rounded leading-none ${
                                  user.role === 'DOCENTE'
                                    ? 'bg-indigo-500/10 text-indigo-400'
                                    : user.role === 'DIRECTOR'
                                      ? 'bg-amber-500/10 text-amber-400'
                                      : 'bg-cyan-500/10 text-cyan-400'
                                }`}
                              >
                                {user.role}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-mono font-bold text-white/40 block">Semanas Libres</span>
                          <span className="text-xs font-black text-[#DEFF9A] block mt-0.5">
                            {unlockedCount} / {user.totalWeeks}
                          </span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-white/30 text-xs">
                    Ningún usuario coincide con la búsqueda
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats module */}
            <div className="bg-black/30 border border-white/5 rounded-3xl p-5 space-y-4">
              <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                <Activity size={12} /> Resumen Operativo
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/[0.01] border border-white/5 p-4 rounded-2xl text-left">
                  <span className="text-[9px] font-mono text-white/40 uppercase font-bold tracking-wider">
                    Último Desbloqueo
                  </span>
                  <p className="text-xs font-black text-[#DEFF9A] mt-1 truncate">
                    {summary?.lastUnlock?.userName || '—'}
                  </p>
                  <span className="text-[9px] text-white/20 font-mono">
                    {summary?.lastUnlock ? `Semana ${summary.lastUnlock.weekNumber}` : 'Sin registros'}
                  </span>
                </div>
                <div className="bg-white/[0.01] border border-white/5 p-4 rounded-2xl text-left">
                  <span className="text-[9px] font-mono text-white/40 uppercase font-bold tracking-wider">
                    Modificaciones
                  </span>
                  <p className="text-xs font-black text-[#DEFF9A] mt-1">
                    {summary ? `${summary.modificationsThisWeek} Cambios` : '—'}
                  </p>
                  <span className="text-[9px] text-white/20 font-mono">Últimos 7 días</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Level dropdown menu and next-level switch toggles */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-black/40 border border-white/5 rounded-3xl p-6 md:p-8 space-y-8">
              {activeUser ? (
                <>
                  {/* Selected User Header Card */}
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-left">
                      {activeUser.avatar ? (
                        <img
                          src={activeUser.avatar}
                          alt={activeUser.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover shrink-0 border-2 border-[#DEFF9A]/20"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-sm font-black border border-white/10 shrink-0">
                          {activeUser.name.slice(0, 2)}
                        </div>
                      )}
                      <div>
                        <span className="text-[9px] font-mono text-[#DEFF9A] font-black uppercase tracking-widest block">
                          Usuario Bajo Inspección:
                        </span>
                        <h3 className="text-base font-black text-white uppercase tracking-tight mt-0.5">
                          {activeUser.name}
                        </h3>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-white/40 flex-wrap">
                          <span className="font-mono font-bold">{activeUser.email}</span>
                          <span>•</span>
                          <span className="font-sans font-bold">{activeUser.role}</span>
                          {activeUser.nivel && (
                            <>
                              <span>•</span>
                              <span className="font-sans font-bold">{activeUser.nivel}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Master Control Toggles */}
                    <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                      <button
                        onClick={() => handleToggleAll(true)}
                        disabled={busy}
                        className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20 hover:bg-[#DEFF9A]/20 text-[#DEFF9A] text-[9.5px] font-mono font-black uppercase tracking-wider transition-all disabled:opacity-40"
                      >
                        Permitir Todo
                      </button>
                      <button
                        onClick={() => handleToggleAll(false)}
                        disabled={busy}
                        className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 text-[9.5px] font-mono font-black uppercase tracking-wider transition-all disabled:opacity-40"
                      >
                        Bloquear Todo
                      </button>
                    </div>
                  </div>

                  {/* Selector: TOTAL DE LOS NIVELES DE LA PLANEACIÓN */}
                  <div className="space-y-4 text-left">
                    <div>
                      <label className="text-[10px] font-mono font-black uppercase tracking-widest text-[#DEFF9A]/60 block mb-2">
                        Menú de Semanas de la Planeación ({levelCode} · {weeks.length} semanas):
                      </label>

                      <div className="relative">
                        <select
                          value={selectedWeek}
                          onChange={(e) => setSelectedWeek(Number(e.target.value))}
                          className="w-full bg-[#080d12] border border-white/10 text-white font-sans text-xs md:text-sm font-black uppercase tracking-wider rounded-2xl py-4.5 px-5 outline-none appearance-none cursor-pointer focus:border-[#DEFF9A]/40 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.3)]"
                        >
                          {weeks.map((level) => {
                            const isActive = !!userAccess[String(level.weekNumber)];
                            return (
                              <option key={level.weekNumber} value={level.weekNumber} className="bg-[#080d12] text-white">
                                Semana {String(level.weekNumber).padStart(2, '0')} —{' '}
                                {level.ejeTematico || level.unidadLibro || ''} [{isActive ? 'HABILITADO' : 'BLOQUEADO'}]
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {/* Grid of quick choices */}
                    <div className="space-y-2 text-left">
                      <span className="text-[9.5px] font-mono font-bold text-white/30 uppercase tracking-widest">
                        Atajos rápidos de Mapeo Curricular ({weeks.length} Semanas):
                      </span>
                      <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 pt-1">
                        {weeks.map((level) => {
                          const isSelected = level.weekNumber === selectedWeek;
                          const isActive = !!userAccess[String(level.weekNumber)];
                          return (
                            <button
                              key={level.weekNumber}
                              onClick={() => setSelectedWeek(level.weekNumber)}
                              className={`py-2 rounded-xl text-[10px] font-mono font-black transition-all relative overflow-hidden flex flex-col items-center justify-center border ${
                                isSelected
                                  ? 'bg-[#DEFF9A] border-[#DEFF9A] text-black shadow-[0_0_15px_rgba(222,255,154,0.3)]'
                                  : isActive
                                    ? 'bg-[#DEFF9A]/10 border-[#DEFF9A]/15 text-[#DEFF9A] hover:bg-[#DEFF9A]/20'
                                    : 'bg-white/[0.01] border-white/5 text-white/20 hover:bg-white/5'
                              }`}
                            >
                              <span>{level.weekNumber}</span>
                              <div
                                className={`w-1 h-1 rounded-full absolute bottom-1 ${
                                  isSelected ? 'bg-black' : isActive ? 'bg-[#DEFF9A]' : 'bg-transparent'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Custom Interactive Module for Access Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {/* Card A: Selected week details */}
                    <div className="bg-[#080d1c]/80 border border-white/5 rounded-2xl p-5 flex flex-col justify-between text-left space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-black uppercase text-[#DEFF9A] tracking-wider flex items-center gap-1">
                            <BookOpen size={12} /> Semana Seleccionada
                          </span>
                          <span
                            className={`text-[8px] font-mono font-black px-1.5 py-0.5 rounded ${
                              isSelectedWeekActive ? 'bg-[#DEFF9A]/10 text-[#DEFF9A]' : 'bg-red-500/10 text-red-400'
                            }`}
                          >
                            {isSelectedWeekActive ? 'HABILITADO' : 'PENDIENTE'}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-black text-white uppercase tracking-tight">
                            Semana {String(selectedWeek).padStart(2, '0')}
                            {weeks.find((w) => w.weekNumber === selectedWeek)?.unidadLibro
                              ? ` · ${weeks.find((w) => w.weekNumber === selectedWeek)?.unidadLibro}`
                              : ''}
                          </h4>
                          <p className="text-[11px] text-white/50 leading-relaxed mt-1">
                            {weeks.find((w) => w.weekNumber === selectedWeek)?.ejeTematico || 'Sin eje temático registrado'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/5 space-y-1 bg-black/10 p-2.5 rounded-xl">
                        <span className="text-[8px] font-mono text-white/30 uppercase tracking-widest font-bold">
                          KPI Evaluativo:
                        </span>
                        <p className="text-[10.5px] font-semibold text-white/80">
                          {weeks.find((w) => w.weekNumber === selectedWeek)?.kpi || 'Sin KPI registrado'}
                        </p>
                      </div>

                      <button
                        onClick={() => handleToggleWeek(selectedWeek)}
                        disabled={busy}
                        className={`w-full py-3 px-4 rounded-xl font-mono text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 border transition-all disabled:opacity-40 ${
                          isSelectedWeekActive
                            ? 'bg-red-500/10 border-red-500/25 hover:bg-red-500/20 text-red-400'
                            : 'bg-[#DEFF9A]/10 border-[#DEFF9A]/15 hover:bg-[#DEFF9A]/20 text-[#DEFF9A]'
                        }`}
                      >
                        {isSelectedWeekActive ? <Lock size={13} /> : <Unlock size={13} />}
                        {isSelectedWeekActive ? 'Bloquear Esta Semana' : 'Desbloquear Esta Semana'}
                      </button>
                    </div>

                    {/* Card B: Next week progressive access controller */}
                    <div className="bg-[#0b1218] border border-[#DEFF9A]/15 rounded-2xl p-5 flex flex-col justify-between text-left space-y-4 shadow-[0_15px_30px_rgba(0,0,0,0.4)] relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#DEFF9A]/2 rounded-full filter blur-[40px] pointer-events-none" />

                      <div className="space-y-2.5 relative z-10">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono font-black uppercase text-[#DEFF9A] tracking-wider flex items-center gap-1.5">
                            <Sliders size={12} className="text-[#DEFF9A]" /> Control del Siguiente Nivel
                          </span>
                          {nextWeek && (
                            <span
                              className={`text-[8px] font-mono font-black px-1.5 py-0.5 rounded ${
                                isNextWeekActive ? 'bg-[#DEFF9A]/10 text-[#DEFF9A]' : 'bg-white/5 text-white/30'
                              }`}
                            >
                              SEMANA {nextWeek.weekNumber}
                            </span>
                          )}
                        </div>

                        {nextWeek ? (
                          <div>
                            <h4 className="text-xs font-black text-white uppercase tracking-tight">
                              {nextWeek.unidadLibro || `Semana ${nextWeek.weekNumber}`}
                            </h4>
                            <p className="text-[11px] text-white/50 leading-relaxed mt-1">
                              Eje: {nextWeek.ejeTematico || 'Sin eje temático registrado'}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <h4 className="text-xs font-black text-white/30 uppercase tracking-tight">
                              Límite Curricular
                            </h4>
                            <p className="text-[11px] text-white/30 leading-relaxed mt-1">
                              Se ha alcanzado la semana final ({weeks.length}) de la planeación autorizada. No hay
                              semana siguiente adicional.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-xs text-left leading-relaxed text-white/60 relative z-10">
                        El sistema bloqueará o liberará el acceso a la semana siguiente. El estudiante verá reflejado
                        el cambio en su Mapa de Progreso de manera inmediata.
                      </div>

                      {nextWeek ? (
                        <button
                          onClick={() => handleToggleWeek(nextWeek.weekNumber)}
                          disabled={busy}
                          className={`w-full py-4 px-5 rounded-xl font-mono text-[10.5px] font-black uppercase tracking-widest flex items-center justify-center gap-2.5 transition-all shadow-md relative z-10 disabled:opacity-40 ${
                            isNextWeekActive
                              ? 'bg-red-500 hover:bg-red-600 text-white'
                              : 'bg-[#DEFF9A] hover:bg-[#cbf572] text-black shadow-[0_5px_15px_rgba(222,255,154,0.15)]'
                          }`}
                        >
                          {isNextWeekActive ? <Lock size={14} /> : <Unlock size={14} />}
                          {isNextWeekActive
                            ? 'DESACTIVAR ACCESO A LA SIGTE SEMANA'
                            : 'ACTIVAR ACCESO A LA SIGTE SEMANA'}
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full py-4 px-5 rounded-xl bg-white/5 border border-white/5 text-white/20 text-[10.5px] font-mono font-black uppercase tracking-widest cursor-not-allowed select-none flex items-center justify-center gap-2"
                        >
                          <Lock size={14} /> No Disponible
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Audits Logs list */}
                  <div className="pt-4 border-t border-white/5 space-y-3.5 text-left">
                    <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-white/40 flex items-center gap-2">
                      <Clock size={12} /> Registro de Cambios De Acceso Recientes
                    </h4>
                    <div className="space-y-2">
                      {logs.length === 0 ? (
                        <p className="text-[11px] text-white/30 font-mono py-3">
                          Sin cambios registrados aún.
                        </p>
                      ) : (
                        logs.map((log) => (
                          <div
                            key={log.id}
                            className="flex justify-between items-center text-xs p-3 rounded-xl bg-white/[0.01] border border-white/5 gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  log.action === 'ACTIVADO' ? 'bg-[#DEFF9A]' : 'bg-red-500'
                                }`}
                              />
                              <p className="font-bold text-white/80 truncate">
                                Se {log.action.toLowerCase()} el acceso a Semana {log.weekNumber} ({log.levelCode}) para{' '}
                                <span className="text-[#DEFF9A] font-black">{log.userName}</span>
                              </p>
                            </div>
                            <span className="text-[10px] font-mono text-white/30 shrink-0">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 opacity-40">
                  <UserCheck size={48} className="mb-3" />
                  <p className="text-xs font-mono uppercase tracking-widest text-white/60">
                    Selecciona un usuario para gestionar su acceso
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
