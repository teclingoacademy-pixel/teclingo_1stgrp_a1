/**
 * LibroDigitalPlaneacion
 * Visualización del Libro Digital (textos base, guiones docentes, teoría,
 * vocabulario, temas y ejemplos de gramática) vinculada a la planeación real.
 * Acceso exclusivo para DOCENTE y DIRECTOR.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  BookMarked,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  GraduationCap,
  Languages,
  Layers,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import {
  obtenerLibroDigital,
  obtenerSemestresPlaneacion,
  obtenerDetalleSemestre,
  type DetalleSemestre,
  type LibroDigitalLesson,
  type LibroDigitalResponse,
  type SemestrePlaneacion,
} from '../services/planeacionApi';

interface LibroDigitalPlaneacionProps {
  role: 'docente' | 'director';
  initialSemesterId?: string;
  initialWeekId?: string;
  initialLessonId?: string;
  compact?: boolean;
}

type ContenidoTab = 'textos' | 'guion' | 'teoria' | 'vocabulario' | 'gramatica';

const TABS: Array<{ id: ContenidoTab; label: string }> = [
  { id: 'textos', label: 'Textos Base' },
  { id: 'guion', label: 'Guion Docente' },
  { id: 'teoria', label: 'Teoría' },
  { id: 'vocabulario', label: 'Vocabulario' },
  { id: 'gramatica', label: 'Gramática' },
];

export function LibroDigitalPlaneacion({
  role,
  initialSemesterId,
  initialWeekId,
  initialLessonId,
  compact = false,
}: LibroDigitalPlaneacionProps) {
  const { userEmail } = useAppContext();
  const [semestres, setSemestres] = useState<SemestrePlaneacion[]>([]);
  const [semestreId, setSemestreId] = useState<string>(initialSemesterId || '');
  const [detalle, setDetalle] = useState<DetalleSemestre | null>(null);
  const [weekId, setWeekId] = useState<string>(initialWeekId || '');
  const [lessonId, setLessonId] = useState<string>(initialLessonId || '');
  const [libro, setLibro] = useState<LibroDigitalResponse | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [tab, setTab] = useState<ContenidoTab>('textos');
  const [loadingSemestres, setLoadingSemestres] = useState(true);
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [loadingLibro, setLoadingLibro] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSemestres = useCallback(async () => {
    setLoadingSemestres(true);
    setError(null);
    try {
      const data = await obtenerSemestresPlaneacion(userEmail);
      setSemestres(data);
      setSemestreId((prev) => prev || initialSemesterId || data[0]?.id || '');
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar la planeación desde PostgreSQL');
    } finally {
      setLoadingSemestres(false);
    }
  }, [userEmail, initialSemesterId]);

  useEffect(() => {
    if (role !== 'docente' && role !== 'director') return;
    loadSemestres();
  }, [loadSemestres, role]);

  useEffect(() => {
    if (!semestreId) {
      setDetalle(null);
      return;
    }
    let cancelled = false;
    setLoadingDetalle(true);
    setError(null);
    obtenerDetalleSemestre(semestreId, userEmail)
      .then((data) => {
        if (cancelled) return;
        setDetalle(data);
        setWeekId(initialWeekId || '');
        setLessonId(initialLessonId || '');
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || 'No se pudo cargar el detalle del semestre');
      })
      .finally(() => {
        if (!cancelled) setLoadingDetalle(false);
      });
    return () => { cancelled = true; };
  }, [semestreId, userEmail, initialWeekId, initialLessonId]);

  useEffect(() => {
    if (!semestreId) return;
    let cancelled = false;
    setLoadingLibro(true);
    obtenerLibroDigital({ semesterId: semestreId, weekId: weekId || null, lessonId: lessonId || null }, userEmail)
      .then((data) => {
        if (cancelled) return;
        setLibro(data);
        setSelectedLessonId((prev) =>
          prev && data.lessons.some((l) => l.id === prev) ? prev : (data.lessons[0]?.id || '')
        );
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || 'No se pudo cargar el Libro Digital');
      })
      .finally(() => {
        if (!cancelled) setLoadingLibro(false);
      });
    return () => { cancelled = true; };
  }, [semestreId, weekId, lessonId, userEmail]);

  const activeLesson: LibroDigitalLesson | null = useMemo(
    () => libro?.lessons.find((l) => l.id === selectedLessonId) || libro?.lessons[0] || null,
    [libro, selectedLessonId]
  );

  const activeWeek = useMemo(
    () => detalle?.weeks.find((w) => (w.mallaWeekId || w.studyWeekId || w.id) === weekId) || null,
    [detalle, weekId]
  );

  if (role !== 'docente' && role !== 'director') {
    return (
      <div className="rounded-3xl border border-orange-500/20 bg-orange-500/5 p-8 text-center space-y-2">
        <ShieldAlert size={26} className="text-orange-400 mx-auto" />
        <p className="text-xs font-black uppercase tracking-widest text-orange-300">
          Acceso restringido al Libro Digital
        </p>
        <p className="text-[11px] text-white/50">
          El Libro Digital completo está disponible únicamente para docentes y directores.
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 text-left ${compact ? 'text-xs' : ''}`}>
      {/* Header */}
      <div className="p-5 md:p-6 rounded-3xl border border-[#DEFF9A]/25 bg-gradient-to-r from-[#DEFF9A]/10 via-black/40 to-black/20 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#DEFF9A]/10 border border-[#DEFF9A]/25 text-[#DEFF9A] font-mono text-[9px] font-black uppercase tracking-widest">
              <BookOpen size={11} /> Libro Digital
            </span>
            <span className="text-white/40 font-mono text-[9px] uppercase tracking-widest">
              Contenido real · PostgreSQL
            </span>
          </div>
          <h3 className="text-lg md:text-2xl font-black uppercase italic tracking-tight text-white">
            Planeación & Material Docente
          </h3>
          <p className="text-[11px] text-white/50 max-w-2xl">
            Textos base, guiones docentes, secciones de teoría, vocabulario y temas de gramática vinculados
            por semestre, semana y lección.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { loadSemestres(); setWeekId(''); setLessonId(''); }}
          className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-mono text-[10px] font-black uppercase tracking-widest flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw size={13} className={loadingSemestres || loadingLibro ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl border border-red-500/30 bg-red-500/10 text-red-300 text-[11px] font-mono flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => { setError(null); loadSemestres(); }} className="underline cursor-pointer">
            Reintentar
          </button>
        </div>
      )}

      {/* Selectores de semestre / semana / lección */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="space-y-1.5 block">
          <span className="text-[9px] font-mono font-black uppercase tracking-widest text-[#DEFF9A]/80 flex items-center gap-1.5">
            <Layers size={11} /> Semestre ({semestres.length})
          </span>
          <select
            value={semestreId}
            onChange={(e) => { setSemestreId(e.target.value); setWeekId(''); setLessonId(''); }}
            disabled={loadingSemestres}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-[#DEFF9A] cursor-pointer"
          >
            {loadingSemestres && <option value="">Cargando semestres...</option>}
            {semestres.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name} ({s.cefrTag})
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="text-[9px] font-mono font-black uppercase tracking-widest text-cyan-400/80 flex items-center gap-1.5">
            <Calendar size={11} /> Semana / Malla ({detalle?.weeks.length || 0})
          </span>
          <select
            value={weekId}
            onChange={(e) => { setWeekId(e.target.value); setLessonId(''); }}
            disabled={loadingDetalle || !detalle?.weeks.length}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-cyan-400 cursor-pointer disabled:opacity-50"
          >
            <option value="">Todas las semanas</option>
            {detalle?.weeks.map((w) => (
              <option key={w.mallaWeekId || w.studyWeekId || w.id} value={w.mallaWeekId || w.studyWeekId || w.id}>
                Semana {String(w.weekNumber).padStart(2, '0')} — {(w.title || w.ejeTematico || '').slice(0, 55)}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 block">
          <span className="text-[9px] font-mono font-black uppercase tracking-widest text-emerald-400/80 flex items-center gap-1.5">
            <BookMarked size={11} /> Lección ({libro?.lessons.length || 0})
          </span>
          <select
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            disabled={!libro?.lessons.length}
            className="w-full bg-black/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white font-mono font-bold focus:outline-none focus:border-emerald-400 cursor-pointer disabled:opacity-50"
          >
            <option value="">Todas las lecciones del filtro</option>
            {libro?.lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id} · {l.title.slice(0, 55)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Indicadores reales */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Semanas', value: detalle?.weeks.length ?? 0, icon: Calendar, color: 'text-cyan-400' },
          { label: 'Lecciones', value: libro?.counts.lessons ?? 0, icon: BookOpen, color: 'text-[#DEFF9A]' },
          { label: 'Textos Base', value: libro?.counts.texts ?? 0, icon: FileText, color: 'text-emerald-400' },
          { label: 'Guiones Docentes', value: libro?.counts.teacherScripts ?? 0, icon: GraduationCap, color: 'text-amber-400' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="p-3.5 rounded-2xl bg-black/40 border border-white/5 flex items-center gap-3">
              <Icon size={16} className={stat.color} />
              <div>
                <span className="block text-lg font-black text-white leading-none font-mono">{stat.value}</span>
                <span className="text-[8.5px] font-mono uppercase tracking-widest text-white/35">{stat.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Habilidades del semestre (SemesterSkill) */}
      {detalle?.skills?.length ? (
        <div className="p-4 rounded-2xl bg-black/30 border border-white/5 space-y-3">
          <span className="text-[9px] font-mono font-black uppercase tracking-widest text-white/40 flex items-center gap-1.5">
            <Target size={11} className="text-[#DEFF9A]" /> Habilidades y acreditación · {detalle.code} ({detalle.cefrTag})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {detalle.skills.map((skill) => (
              <div key={skill.id || skill.skill} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                <p className="text-[10px] font-black uppercase text-white/90 leading-tight">{skill.name}</p>
                <p className="text-[9px] font-mono text-[#DEFF9A]">{skill.kpi}</p>
                {skill.accreditation && <p className="text-[8px] text-white/30 uppercase truncate">{skill.accreditation}</p>}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {activeWeek && (
        <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 flex flex-wrap items-center gap-4 text-[10px] font-mono text-white/60">
          <span className="text-cyan-400 font-black uppercase">Semana {String(activeWeek.weekNumber).padStart(2, '0')}</span>
          {activeWeek.fechas && <span>{activeWeek.fechas}</span>}
          {activeWeek.unidadLibro && <span className="text-white/40">{activeWeek.unidadLibro}</span>}
          {activeWeek.paginas && <span className="text-white/40">{activeWeek.paginas}</span>}
          {activeWeek.kpi && <span className="ml-auto text-[#DEFF9A]">KPI: {activeWeek.kpi}</span>}
        </div>
      )}

      {/* Cargando / vacío / contenido */}
      {(loadingSemestres || loadingDetalle || loadingLibro) && !libro && (
        <div className="p-16 rounded-3xl border border-white/5 bg-black/30 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 size={24} className="text-[#DEFF9A] animate-spin" />
          <p className="text-[10px] font-mono uppercase tracking-widest text-white/40">
            Cargando Libro Digital desde PostgreSQL...
          </p>
        </div>
      )}

      {!loadingSemestres && !loadingDetalle && !loadingLibro && (!libro || libro.lessons.length === 0) && !error && (
        <div className="p-14 rounded-3xl border border-dashed border-white/10 bg-black/30 text-center space-y-2">
          <BookOpen size={24} className="text-white/30 mx-auto" />
          <p className="text-xs font-black uppercase tracking-widest text-white/60">
            Sin contenido publicado para este semestre
          </p>
          <p className="text-[11px] text-white/35 max-w-md mx-auto">
            Las semanas, lecciones y material del Libro Digital se muestran únicamente cuando existen registros
            reales en la base de datos para el periodo seleccionado.
          </p>
        </div>
      )}

      {libro && libro.lessons.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Lista de lecciones */}
          <div className="lg:col-span-4 rounded-3xl bg-black/40 border border-white/5 p-4 space-y-2 max-h-[620px] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-[10px] font-black font-mono uppercase tracking-wider text-[#DEFF9A]">
                Lecciones de la Planeación
              </span>
              <span className="text-[9px] font-mono text-white/35">{libro.lessons.length}</span>
            </div>
            {libro.lessons.map((l) => {
              const isActive = activeLesson?.id === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLessonId(l.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#DEFF9A]/10 border-[#DEFF9A]/40 text-white'
                      : 'bg-white/[0.01] border-white/5 text-white/55 hover:bg-white/5 hover:text-white/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[8.5px] font-mono font-black px-1.5 py-0.5 rounded ${isActive ? 'bg-[#DEFF9A] text-[#061a1a]' : 'bg-white/5 text-white/40'}`}>
                      {l.id}
                    </span>
                    <span className="text-[8px] font-mono text-white/30">
                      T:{l.texts.length} · G:{l.teacherScript ? 1 : 0} · E:{l.exercisesCount}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-black uppercase tracking-tight mt-1.5 leading-snug line-clamp-2">
                    {l.title}
                  </p>
                  <p className="text-[9px] text-white/35 font-mono mt-0.5 truncate">
                    {l.week ? `Semana ${l.week.weekNumber} · ${l.week.cefrTag}` : `Nivel ${l.level}`}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detalle del material */}
          <div className="lg:col-span-8 rounded-3xl bg-black/40 border border-white/5 p-4 md:p-5 space-y-4">
            {activeLesson ? (
              <>
                <div className="space-y-1.5 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-[#DEFF9A]/10 border border-[#DEFF9A]/25 text-[#DEFF9A] text-[9px] font-mono font-black">
                      {activeLesson.id}
                    </span>
                    {activeLesson.week && (
                      <span className="text-[9px] font-mono text-cyan-400 uppercase">
                        Semana {activeLesson.week.weekNumber} · {activeLesson.week.levelCode}
                      </span>
                    )}
                    {activeLesson.duracionMin && (
                      <span className="text-[9px] font-mono text-white/35">{activeLesson.duracionMin} min</span>
                    )}
                  </div>
                  <h4 className="text-base md:text-lg font-black uppercase tracking-tight text-white leading-tight">
                    {activeLesson.title}
                  </h4>
                  {activeLesson.temaPrincipal && (
                    <p className="text-[11px] text-white/50">{activeLesson.temaPrincipal}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 bg-black/50 border border-white/5 p-1 rounded-2xl">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition cursor-pointer ${
                        tab === t.id
                          ? 'bg-[#DEFF9A]/15 text-[#DEFF9A] border border-[#DEFF9A]/25'
                          : 'text-white/40 hover:text-white/70'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="max-h-[460px] overflow-y-auto pr-2 custom-scrollbar space-y-4">
                  {tab === 'textos' && (
                    activeLesson.texts.length ? activeLesson.texts.map((text) => (
                      <div key={text.id} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase text-[#DEFF9A] flex items-center gap-1.5">
                            <FileText size={13} /> {text.title}
                          </span>
                          <span className="text-[9px] font-mono text-white/35">
                            {text.wordCount} palabras · Dificultad {text.difficulty}
                          </span>
                        </div>
                        <p className="text-[12px] text-white/80 leading-relaxed whitespace-pre-wrap">{text.content}</p>
                        {text.translation && (
                          <p className="text-[11px] text-white/45 italic border-t border-white/5 pt-2 whitespace-pre-wrap">
                            {text.translation}
                          </p>
                        )}
                      </div>
                    )) : <EmptyTab label="Esta lección no tiene Texto Base registrado" />
                  )}

                  {tab === 'guion' && (
                    activeLesson.teacherScript ? (
                      <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase text-amber-300 flex items-center gap-1.5">
                            <GraduationCap size={14} /> {activeLesson.teacherScript.title}
                          </span>
                          <span className="text-[9px] font-mono text-white/35">{activeLesson.teacherScript.duration} min</span>
                        </div>
                        <p className="text-[12px] text-white/80 leading-relaxed whitespace-pre-wrap">
                          {activeLesson.teacherScript.content}
                        </p>
                        {activeLesson.teacherScript.contentEn && (
                          <div className="border-t border-amber-500/15 pt-3 space-y-1">
                            <span className="text-[9px] font-mono uppercase tracking-widest text-amber-300/70 flex items-center gap-1">
                              <Languages size={11} /> Versión en inglés
                            </span>
                            <p className="text-[11px] text-white/55 leading-relaxed whitespace-pre-wrap">
                              {activeLesson.teacherScript.contentEn}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : <EmptyTab label="Esta lección no tiene Guion Docente registrado" />
                  )}

                  {tab === 'teoria' && (
                    activeLesson.theorySections.length ? activeLesson.theorySections.map((s) => (
                      <div key={s.id} className="p-4 rounded-2xl bg-cyan-950/15 border border-cyan-500/15 space-y-1.5">
                        <span className="text-[9px] font-mono font-black text-cyan-400 uppercase">
                          Sección {s.order}
                        </span>
                        <h5 className="text-xs font-black uppercase text-white">{s.title}</h5>
                        <p className="text-[11.5px] text-white/70 leading-relaxed">{s.text}</p>
                      </div>
                    )) : <EmptyTab label="Sin secciones de teoría para esta lección" />
                  )}

                  {tab === 'vocabulario' && (
                    activeLesson.quickVocab.length ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeLesson.quickVocab.map((v) => (
                          <div key={v.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3">
                            <span className="text-xs font-black text-white flex items-center gap-1.5">
                              <Volume2 size={11} className="text-[#DEFF9A]/70" /> {v.word}
                            </span>
                            <span className="text-[11px] text-white/45">{v.translation}</span>
                          </div>
                        ))}
                      </div>
                    ) : <EmptyTab label="Sin vocabulario rápido para esta lección" />
                  )}

                  {tab === 'gramatica' && (
                    <div className="space-y-3">
                      {activeLesson.grammarTips.map((tip) => (
                        <div key={tip.id} className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                          <span className="text-xs font-black uppercase text-emerald-300 flex items-center gap-1.5">
                            <Sparkles size={12} /> {tip.title}
                          </span>
                          <p className="text-[11px] text-white/70">{tip.rule}</p>
                          {tip.commonMistake && <p className="text-[10px] text-orange-300/80">Error común: {tip.commonMistake}</p>}
                        </div>
                      ))}
                      {activeLesson.grammarTopics.length ? activeLesson.grammarTopics.map((topic) => (
                        <div key={topic.id} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black uppercase text-white">{topic.title}</span>
                            <span className="text-[9px] font-mono text-[#DEFF9A]">{topic.mcer}</span>
                          </div>
                          <p className="text-[11px] text-white/55">{topic.summary}</p>
                          {topic.examples?.length ? (
                            <div className="space-y-1.5 pt-1">
                              {topic.examples.map((ex) => (
                                <div key={ex.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10.5px]">
                                  <p className="text-white/90 font-semibold">{ex.en}</p>
                                  <p className="text-white/45">{ex.es}</p>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      )) : (
                        <EmptyTab label="Sin temas de gramática vinculados a esta lección" />
                      )}
                    </div>
                  )}
                </div>

                {/* Temario de gramática del catálogo real */}
                {libro.grammarTopics.length > 0 && (
                  <details className="rounded-2xl bg-black/30 border border-white/5 p-3.5">
                    <summary className="text-[10px] font-mono font-black uppercase tracking-widest text-cyan-400 cursor-pointer flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><ChevronDown size={12} /> Catálogo de Gramática ({libro.grammarTopics.length} temas · {libro.counts.grammarExamples} ejemplos)</span>
                    </summary>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 max-h-64 overflow-y-auto custom-scrollbar">
                      {libro.grammarTopics.map((topic) => (
                        <div key={topic.id} className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black text-white/90 uppercase">{topic.title}</span>
                            <span className="text-[8.5px] font-mono text-[#DEFF9A]">{topic.mcer}</span>
                          </div>
                          <p className="text-[9.5px] text-white/40 line-clamp-2">{topic.summary}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}

      {loadingLibro && libro && (
        <p className="text-[10px] font-mono text-[#DEFF9A]/70 flex items-center gap-2">
          <Loader2 size={12} className="animate-spin" /> Actualizando contenido del Libro Digital...
        </p>
      )}
    </div>
  );
}

function EmptyTab({ label }: { label: string }) {
  return (
    <div className="p-10 rounded-2xl border border-dashed border-white/10 text-center">
      <p className="text-[10px] font-mono uppercase tracking-widest text-white/35">{label}</p>
    </div>
  );
}
