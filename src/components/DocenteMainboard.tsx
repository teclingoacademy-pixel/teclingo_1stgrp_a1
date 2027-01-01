/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, 
  QrCode, 
  BookOpen, 
  Camera, 
  FileText, 
  Clock, 
  Users, 
  Zap, 
  CheckCircle2, 
  AlertTriangle,
  Upload,
  Calendar,
  Settings as SettingsIcon,
  Mail,
  MessageSquare,
  ChevronRight,
  ChevronDown,
  UserCheck,
  ClipboardList,
  Activity,
  Sun,
  Moon,
  Monitor,
  Languages,
  Award,
  Trophy,
  Star,
  Leaf,
  Medal,
  Sparkles,
  Shield,
  Image,
  GraduationCap,
  HelpCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Sidebar, SidebarItem } from './Sidebar';
import { GlassCard } from './GlassCard';
import { GroupManagement } from './GroupManagement';
import { UserSettings } from './UserSettings';
import { PlanningModule } from './PlanningModule';
import { LibroDigitalPlaneacion } from './LibroDigitalPlaneacion';
import { EvidenceModule } from './EvidenceModule';
import { DocenteEvidencePanel } from './DocenteEvidencePanel';
import { FoliosDocente } from './FoliosDocente';
import { DocenteReconocimiento } from './DocenteReconocimiento';
import { LibroVirtual } from './LibroVirtual';
import { stopAllAudio } from '../utils/workbook/audioSupervisor';
import { AvailabilityModule } from './AvailabilityModule';
import { InstitutionalCalendar } from './InstitutionalCalendar';
import { TeacherSchedules } from './TeacherSchedules';
import { MasterSwitcher, UserRole } from './MasterSwitcher';
import { MessagingModule } from './MessagingModule';
import { AttendanceModule } from './AttendanceModule';
import { WhatsAppButton, WHATSAPP_TEACHER_MESSAGE } from './WhatsAppButton';
import { DocenteAsistenciasOverview } from './DocenteAsistenciasOverview';
import { StudentAcademicActivity } from './StudentAcademicActivity';
import { QRScannerModule } from './QRScannerModule';
import { useAppContext } from '../context/AppContext';
import { GruposInglesDocente } from './GruposInglesDocente';
import { QuickChat } from './QuickChat';
import { MessageNotificationBell } from './MessageNotificationBell';
import { TeacherGrades } from './TeacherGrades';
import { TeacherTasks } from './TeacherTasks';
import { ProfileOnboardingModal, isProfileComplete } from './ProfileOnboardingModal';
import { AISkillsSupport } from './AISkillsSupport';
import { ManualTecLingo } from './ManualTecLingo';
import { ManualAlert } from './ManualAlert';
import { HelpButton } from './HelpButton';
import { ManualTab } from './ManualTab';
import { obtenerPerfilCompleto, listarGruposIngles, obtenerMiembrosDeGrupo } from '../services/identityService';
import type { GrupoIngles, MiembroGrupo } from '../services/identityService';
import {
  obtenerDetalleSemestre,
  obtenerLibroDigital,
  obtenerSemestresPlaneacion,
  obtenerSesionesPlaneacionDelDia,
  obtenerSemanaEfectiva,
  esDiaLectivoTecNM,
  type DetalleSemestre,
  type LibroDigitalResponse,
} from '../services/planeacionApi';
import { defaultRecessForShift } from '../utils/academicSchedule';

interface DocenteMainboardProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
}

interface AlumnoAsistencia {
  id: string;
  name: string;
  present: boolean;
  photo: string;
}

interface GroupData {
  id: string;
  name: string;
  room: string;
  schedule: string;
  timeStart: string;
  timeEnd: string;
  turno: string;
  sessions: Array<{ horaInicio: string; horaFin: string; dias: string; orden: number }>;
  recessStart: string;
  recessEnd: string;
  sessionsPerDay: number | null;
  students: AlumnoAsistencia[];
  grupo_id: string;
  nivel: string;
}

interface PlanningDashboardData {
  detail: DetalleSemestre | null;
  book: LibroDigitalResponse | null;
  error: string | null;
}

function horaAMinutos(hora: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function diaHorario(date: Date): string {
  return ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'][date.getDay()];
}

export function DocenteMainboard({ currentRole, onRoleChange }: DocenteMainboardProps) {
  const { 
    theme, 
    setTheme, 
    language, 
    setLanguage, 
    t,
    isSidebarCollapsed,
    isSidebarOpen,
    setIsSidebarOpen,
    globalEvents,
    groups: contextGroups,
    userEmail
  } = useAppContext();
  const [currentView, setCurrentView] = useState('dashboard');
const [calendarTarget, setCalendarTarget] = useState<{ eventId?: string; date?: { day: number; month: number; year: number } } | null>(null);
  const [showManualAlert, setShowManualAlert] = useState(false);
  const manualAlertSequenceStarted = useRef(false);
  const showManualAlertIfNeeded = () => {
    if (manualAlertSequenceStarted.current || localStorage.getItem('teclingo_manual_alert_dismissed') === 'true') return;
    manualAlertSequenceStarted.current = true;
    setShowManualAlert(true);
  };
  const [manualSubTarget, setManualSubTarget] = useState<string | undefined>();
  useEffect(() => {
    if (currentView === 'ai-support' && manualSubTarget) setManualSubTarget(undefined);
  }, [currentView, manualSubTarget]);
  const [targetChatId, setTargetChatId] = useState<string | null>(null);

  // FIX 2026-09-30: al cambiar de vista/página se detiene TODO el TTS/audio activo
  // (workbook, tools, voces del backend) para que no siga sonando en la vista nueva.
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [currentView]);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [teacherProfileData, setTeacherProfileData] = useState<Record<string, unknown>>({});
  
  // Custom states for group selection and auto-swapping schedule logic
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [currentGroupIdx, setCurrentGroupIdx] = useState<number>(0);
  const [isGroupDropdownOpen, setIsGroupDropdownOpen] = useState<boolean>(false);
  const [isScheduleMonitor, setIsScheduleMonitor] = useState(true);
  const [demoMinutes, setDemoMinutes] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [showTimeSimulator, setShowTimeSimulator] = useState(false);
  const [simulatedMinutes, setSimulatedMinutes] = useState(0);
  const [showAcademicContext, setShowAcademicContext] = useState(false);

  // Load real groups from API
  useEffect(() => {
    if (!userEmail) return;
    let cancelled = false;
    const loadGroups = async () => {
      setLoadingGroups(true);
      try {
        const apiGrupos = await listarGruposIngles(userEmail);
        if (cancelled) return;
        
        const mappedGroups: GroupData[] = [];
        
        for (const g of apiGrupos) {
          // Load members for each group
          let members: MiembroGrupo[] = [];
          try {
            members = await obtenerMiembrosDeGrupo(userEmail, g.grupo_id);
          } catch {}
          
          if (cancelled) return;
          
          const students: AlumnoAsistencia[] = members.map(m => ({
            id: m.user_id,
            name: m.nombre || m.email,
            present: false,
            photo: m.avatar || ''
          }));
          
          const sesiones = g.sesiones || [];
          const scheduledSessions = sesiones.map((session, index) => ({
            horaInicio: session.horaInicio || '',
            horaFin: session.horaFin || '',
            dias: session.dias || '',
            orden: session.orden || index + 1,
          }));
          const firstSession = scheduledSessions[0];
          const timeStart = firstSession?.horaInicio || '';
          const timeEnd = firstSession?.horaFin || '';
          const shift = String(g.turno || '');
          const defaultBreak = defaultRecessForShift(shift);
          const room = g.room?.trim() || '';
          const schedule = scheduledSessions
            .filter(session => session.horaInicio && session.horaFin)
            .map(session => `${session.horaInicio}–${session.horaFin}`)
            .join(' • ');
          
          mappedGroups.push({
            id: g.code_id || g.grupo_id,
            name: g.nombre || `Grupo ${g.grupo}`,
            room,
            schedule,
            timeStart,
            timeEnd,
            turno: shift,
            sessions: scheduledSessions,
            recessStart: g.recesoInicio || defaultBreak?.recessStart || '',
            recessEnd: g.recesoFin || defaultBreak?.recessEnd || '',
            sessionsPerDay: g.sesionesPorDia ?? null,
            students,
            grupo_id: g.grupo_id,
            nivel: g.nivel,
          });
        }
        
        if (!cancelled) {
          setGroups(mappedGroups);
          setLoadingGroups(false);
        }
      } catch (err) {
        console.warn('[DocenteMainboard] Error loading groups:', err);
        if (!cancelled) setLoadingGroups(false);
      }
    };
    loadGroups();
    return () => { cancelled = true; };
  }, [userEmail]);
  
  const [isScanning, setIsScanning] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedGroupForAttendance, setSelectedGroupForAttendance] = useState<string | null>(null);
  const [isLiveMonitorExpanded, setIsLiveMonitorExpanded] = useState(false);

  const handleNavigateToFullChat = (userId: string) => {
    setTargetChatId(userId);
    setCurrentView('mensajes');
  };

  const handleBellNavigateToChat = (chatId: string) => {
    setTargetChatId(chatId);
    setCurrentView('mensajes');
  };

  // Cargar perfil del docente para verificar si está completo
  useEffect(() => {
    const loadProfile = async () => {
      if (!userEmail) {
        showManualAlertIfNeeded();
        return;
      }
      try {
        const perfil = await obtenerPerfilCompleto({ email: userEmail, rol: 'DOCENTE' });
        if (perfil) {
          const profileFields = {
            name: perfil.nombre || '',
            curp: perfil.curp || '',
            degree: perfil.degree || '',
          };
          setTeacherProfileData(profileFields);
          if (!isProfileComplete('DOCENTE', profileFields)) {
            if (localStorage.getItem('teclingo_onboarding_suppress_DOCENTE') === 'true') {
              showManualAlertIfNeeded();
            } else {
              setTimeout(() => setShowOnboardingModal(true), 800);
            }
          } else {
            showManualAlertIfNeeded();
          }
        } else {
          showManualAlertIfNeeded();
        }
      } catch (err) {
        console.warn('[DocenteMainboard] Error loading profile:', err);
        showManualAlertIfNeeded();
      }
    };
    loadProfile();
  }, [userEmail]);

  const activeGroup = groups[currentGroupIdx];
  const totalStudentsCount = activeGroup ? activeGroup.students.length : 0;
  const institutionalEvents = globalEvents
    .filter(e => e.visibility.includes('GLOBAL') || e.visibility.includes('DOCENTE'))
    .sort((a, b) => new Date(a.year, a.month - 1, a.day).getTime() - new Date(b.year, b.month - 1, b.day).getTime());
  const effectiveWeek = obtenerSemanaEfectiva(now);
  const [planningData, setPlanningData] = useState<PlanningDashboardData>({
    detail: null,
    book: null,
    error: null,
  });
  const [loadingPlanning, setLoadingPlanning] = useState(false);

  useEffect(() => {
    if (!activeGroup || !userEmail || !effectiveWeek) {
      setPlanningData({ detail: null, book: null, error: null });
      setLoadingPlanning(false);
      return;
    }

    let cancelled = false;
    const loadPlanning = async () => {
      setLoadingPlanning(true);
      setPlanningData({ detail: null, book: null, error: null });
      try {
        const semesters = await obtenerSemestresPlaneacion(userEmail);
        const targetLevel = activeGroup.nivel.trim().toUpperCase();
        const semester = semesters.find(item =>
          [item.cefrTag, item.code].some(value => value.trim().toUpperCase() === targetLevel)
        );
        if (!semester) {
          if (!cancelled) {
            setPlanningData({ detail: null, book: null, error: `No hay planeación asociada al nivel ${targetLevel}.` });
          }
          return;
        }

        const detail = await obtenerDetalleSemestre(semester.id, userEmail);
        const week = detail.weeks.find(item => item.weekNumber === effectiveWeek);
        if (!week) {
          if (!cancelled) {
            setPlanningData({ detail, book: null, error: `La semana efectiva ${effectiveWeek} no está disponible en la planeación.` });
          }
          return;
        }

        const weekId = week.studyWeekId || week.mallaWeekId || week.id;
        const book = await obtenerLibroDigital({ semesterId: semester.id, weekId }, userEmail);
        if (!cancelled) setPlanningData({ detail, book, error: null });
      } catch (error) {
        console.error('[DocenteMainboard] Error loading planning:', error);
        if (!cancelled) {
          setPlanningData({ detail: null, book: null, error: 'No se pudo cargar planeación y libro digital.' });
        }
      } finally {
        if (!cancelled) setLoadingPlanning(false);
      }
    };
    void loadPlanning();
    return () => { cancelled = true; };
  }, [activeGroup?.nivel, effectiveWeek, userEmail]);

  const instructionalDay = esDiaLectivoTecNM(now);
  const scheduledToday = Boolean(effectiveWeek && instructionalDay && activeGroup?.sessions.some(session =>
    session.dias.split(',').map(day => day.trim().toUpperCase()).includes(diaHorario(now))
  ));
  const dailyPlanningLessons = activeGroup && scheduledToday
    ? obtenerSesionesPlaneacionDelDia(
        planningData.detail?.lessons || [],
        now,
        activeGroup.sessionsPerDay
      )
    : [];
  const todaysSchedule = scheduledToday ? activeGroup?.sessions
    .filter(session => session.dias.split(',').map(day => day.trim().toUpperCase()).includes(diaHorario(now)))
    .sort((a, b) => a.orden - b.orden) || [] : [];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const currentSchedule = todaysSchedule.find(session => {
    const start = horaAMinutos(session.horaInicio);
    const end = horaAMinutos(session.horaFin);
    return start !== null && end !== null && currentMinutes >= start && currentMinutes < end;
  }) || null;
  const nextSchedule = todaysSchedule.find(session => {
    const start = horaAMinutos(session.horaInicio);
    return start !== null && start > currentMinutes;
  }) || null;
  const recessStartMinutes = activeGroup?.recessStart ? horaAMinutos(activeGroup.recessStart) : null;
  const recessEndMinutes = activeGroup?.recessEnd ? horaAMinutos(activeGroup.recessEnd) : null;
  const isRecess = Boolean(effectiveWeek && instructionalDay && recessStartMinutes !== null && recessEndMinutes !== null &&
    currentMinutes >= recessStartMinutes && currentMinutes < recessEndMinutes);
  const currentScheduleStart = currentSchedule ? horaAMinutos(currentSchedule.horaInicio) : null;
  const currentElapsedMinutes = currentScheduleStart !== null
    ? Math.max(0, Math.min(50, currentMinutes - currentScheduleStart))
    : 0;
  const currentPlanningLesson = currentSchedule && dailyPlanningLessons.length
    ? dailyPlanningLessons[Math.min(Math.max(currentSchedule.orden - 1, 0), dailyPlanningLessons.length - 1)]
    : null;
  const topicLesson = currentPlanningLesson || dailyPlanningLessons[0] || null;
  const topicBookLesson = topicLesson
    ? planningData.book?.lessons.find(lesson => lesson.id === topicLesson.id) || null
    : null;
  const nextPlanningLesson = currentPlanningLesson
    ? planningData.detail?.lessons
      .filter(lesson => lesson.semana === effectiveWeek)
      .sort((a, b) => a.order - b.order)
      .find(lesson => lesson.order > currentPlanningLesson.order) || null
    : nextSchedule && dailyPlanningLessons.length
      ? dailyPlanningLessons[Math.min(Math.max(nextSchedule.orden - 1, 0), dailyPlanningLessons.length - 1)]
      : dailyPlanningLessons[0] || null;
  const nextBookLesson = nextPlanningLesson
    ? planningData.book?.lessons.find(lesson => lesson.id === nextPlanningLesson.id) || null
    : null;

  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(clock);
  }, []);

  const sidebarItems: SidebarItem[] = [
    { id: 'dashboard', label: 'Mi Clase', icon: BarChart3, category: 'Soporte & Global', isPrincipal: true },
    { id: 'mensajes', label: 'Mensajes', icon: MessageSquare, category: 'Soporte & Global' },
    { id: 'settings', label: 'Configuración', icon: SettingsIcon, category: 'Soporte & Global' },
    { id: 'manual', label: 'Manual', icon: BookOpen, category: 'Soporte & Global' },

    { id: 'grupos', label: 'Mis Grupos', icon: Users, category: 'Académico', isPrincipal: true },
    { id: 'grupos-ingles', label: 'Grupos Inglés (CLE)', icon: Languages, category: 'Académico' },
    { id: 'tareas', label: 'Tareas', icon: ClipboardList, category: 'Académico' },
    { id: 'calificaciones', label: 'Calificaciones', icon: ClipboardList, badge: 'PRO', category: 'Académico' },
    { id: 'planeacion', label: 'Planeación', icon: BookOpen, category: 'Académico' },
    { id: 'libro-maestro', label: 'Libro Virtual Maestro', icon: BookOpen, badge: 'MÁSTER', category: 'Académico' },

    { id: 'academic', label: 'Actividad de Mis Grupos', icon: Activity, category: 'Operaciones', isPrincipal: true },
    { id: 'asistencias', label: 'Asistencias', icon: BarChart3, category: 'Operaciones' },
    { id: 'calendario', label: 'Calendario', icon: Calendar, category: 'Operaciones' },
    { id: 'horarios', label: 'Horarios', icon: Clock, category: 'Operaciones' },
    { id: 'disponibilidad', label: 'Asesorías / Slots', icon: Clock, badge: 'SYNC', category: 'Operaciones' },
    { id: 'folios', label: 'Folios', icon: FileText, category: 'Operaciones' },

    { 
      id: 'venus-chat', 
      label: 'Conversación en Inglés', 
      icon: MessageSquare, 
      badge: 'NUEVO', 
      category: 'Monitoreo & Innovación' 
    },
    { 
      id: 'ai-support', 
      label: 'AI Support', 
      icon: Sparkles, 
      badge: 'NUEVO', 
      category: 'Monitoreo & Innovación' 
    },
    { 
      id: 'toefl-prep', 
      label: 'TOEFL PREP', 
      icon: GraduationCap, 
      badge: 'NUEVO', 
      category: 'Monitoreo & Innovación' 
    },
    { id: 'evidencias', label: 'Evidencias', icon: Camera, category: 'Monitoreo & Innovación' },
    { id: 'evidencias-recibidas', label: 'Evidencias Recibidas', icon: Image, badge: 'GRUPOS', category: 'Monitoreo & Innovación' },
    { id: 'reconocimiento', label: 'Reconocimiento / Muro', icon: Award, category: 'Monitoreo & Innovación' },
  ];

  return (
    <div className="lg:grid lg:grid-cols-[auto_1fr] h-screen bg-gradient-to-tr from-[#050506] via-[#18191c] to-[#050506] text-white overflow-hidden relative">
      <Sidebar
        items={sidebarItems}
        currentView={currentView}
        onViewChange={(view) => {
          if (view === 'venus-chat') {
            const email = (userEmail || '').trim();
            const emailParam = email ? '?user=' + encodeURIComponent(email) : '';
            window.open('https://teclingo-chat.vercel.app' + emailParam, '_blank');
            return;
          }
          if (view === 'toefl-prep') {
            window.open('https://toefl-itp-practice-simulator-v1.vercel.app/', '_blank', 'noopener,noreferrer');
            return;
          }
          setCurrentView(view);
        }}
        currentRole={currentRole}
        onRoleChange={onRoleChange}
        userName="Ana López"
        userSub="Senior Teacher"
        userInitials="AL"
        userColor="bg-[#4ADE80]"
        onNavigateToChat={handleBellNavigateToChat}
      />

      <MessageNotificationBell
        onNavigateToChat={handleBellNavigateToChat}
        onNavigateToCalendar={() => setCurrentView('calendario')}
        accentColor="#4ADE80"
      />
      <ManualTab onNavigate={setCurrentView} />

      {/* Main Content Area */}
      <main className={`flex-1 flex flex-col h-screen ${isSidebarOpen ? 'overflow-hidden' : 'overflow-y-auto'} custom-scrollbar pt-20 lg:pt-0 transition-all duration-300`}>
        <div className="p-6 md:p-8 lg:p-12 max-w-[1400px] mx-auto w-full space-y-12">
          
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              {currentView !== 'ai-support' && (
                <div className="mb-3 flex justify-end">
                  <HelpButton
                    funcionId={selectedGroupForAttendance ? 'attendance-registration' : undefined}
                    target={selectedGroupForAttendance ? undefined : currentView}
                    currentRole={currentRole}
                    onGoManual={() => setCurrentView('manual')}
                  />
                </div>
              )}
              {selectedGroupForAttendance ? (
                <AttendanceModule 
                  groupName={selectedGroupForAttendance} 
                  onBack={() => setSelectedGroupForAttendance(null)} 
                />
              ) : currentView === 'dashboard' ? (
                <>
                  {loadingGroups ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <div className="w-12 h-12 border-4 border-[#4ADE80]/30 border-t-[#4ADE80] rounded-full animate-spin mb-4" />
                      <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Cargando tus grupos...</p>
                    </div>
                  ) : groups.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <Users size={48} className="text-white/20 mb-4" />
                      <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">No tienes grupos asignados</p>
                      <p className="text-white/20 text-[9px] font-bold uppercase tracking-widest mt-2">Contacta al administrador para asignarte grupos</p>
                    </div>
                  ) : (
                    <>
                  <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
                    <div>
                        <h2 className="text-[#4ADE80] text-[10px] font-black uppercase tracking-[0.4em] mb-3">Planeación TecNM + Libro Digital</h2>
                        <div className="flex items-center gap-3">
                          <h1 className="text-3xl md:text-4xl font-black text-white bevel-text uppercase tracking-tight">Sesiones Académicas</h1>
                          <button
                            type="button"
                            onClick={() => setShowAcademicContext(value => !value)}
                            aria-label="Ayuda sobre sesiones académicas"
                            aria-expanded={showAcademicContext}
                            className="rounded-full border border-[#4ADE80]/40 p-2 text-[#4ADE80] hover:bg-[#4ADE80]/10"
                          >
                            <HelpCircle size={18} />
                          </button>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full md:w-auto">
                        <WhatsAppButton
                          label="WhatsApp"
                          sublabel="WhatsApp 8461108789"
                          message={WHATSAPP_TEACHER_MESSAGE}
                          iconSize={16}
                          className="px-5 py-3.5"
                        />
                        {globalEvents.some(e => e.visibility.includes('GLOBAL') || e.visibility.includes('DOCENTE')) && (
                          <div className="px-6 py-3 rounded-2xl bg-[#4ADE80]/10 border border-[#4ADE80]/20 flex items-center gap-4 hidden xl:flex">
                             <Calendar size={16} className="text-[#4ADE80]" />
                             <div className="text-left">
                                <p className="text-[#4ADE80] text-[8px] font-black uppercase tracking-widest leading-none">Circular Institucional</p>
                                <p className="text-white text-[10px] font-bold uppercase truncate max-w-[120px]">
                                   {globalEvents.find(e => e.visibility.includes('GLOBAL') || e.visibility.includes('DOCENTE'))?.title}
                                </p>
                             </div>
                          </div>
                        )}
                        <div className="text-left md:text-right w-full md:w-auto">
                        <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-1">Status de Sesión</p>
                        <div className="flex items-center gap-2 text-[#4ADE80] md:justify-end">
                          <div className={`w-2 h-2 rounded-full ${currentSchedule ? 'bg-[#4ADE80] animate-pulse' : 'bg-white/30'}`} />
                          <span className="text-sm font-black uppercase tracking-widest">
                            {!effectiveWeek ? 'Fuera del calendario lectivo' : !activeGroup.schedule ? 'Sin horario configurado' : !instructionalDay ? 'Día inhábil' : isRecess ? 'En receso' : currentSchedule ? 'En sesión' : 'Fuera de horario'}
                          </span>
                        </div>
                    </div>
                  </div>
                </header>
                {showAcademicContext && (
                  <div className="mb-6 rounded-2xl border border-[#4ADE80]/20 bg-[#4ADE80]/[0.05] p-5 text-[10px] leading-relaxed text-white/70">
                    <p>Las sesiones y el tema se leen de la planeación TecNM y el Libro Digital, según la semana efectiva y el calendario institucional.</p>
                    <p className="mt-2">El horario y el aula vienen del grupo. El receso configurado se muestra aquí; una sesión académica equivale a 50 minutos (1 hora) y no acumula tiempo. Un bloque del grupo puede durar más; el progreso se limita a 50 minutos desde su hora real de inicio.</p>
                    <p className="mt-2">El simulador es solo una demostración y nunca modifica el reloj real ni los datos del grupo.</p>
                  </div>
                )}

                {/* Selector de grupo y vista del horario real */}
                <div className="mb-8 flex flex-col xl:flex-row gap-4 items-stretch xl:items-center justify-between">
                  <div className="p-1.5 bg-white/5 border border-white/10 rounded-3xl flex flex-col sm:flex-row gap-2 max-w-2xl w-full xl:w-auto">
                    <button 
                      onClick={() => {
                        setIsScheduleMonitor(true);
                        setIsGroupDropdownOpen(false);
                      }}
                      className={`flex-1 px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${isScheduleMonitor ? 'bg-gradient-to-r from-emerald-500 to-[#4ADE80] text-[#061a1a] shadow-[0_0_20px_rgba(74,222,128,0.25)]' : 'text-white/50 hover:bg-white/5 hover:text-white'}`}
                      id="opt-auto-advance"
                    >
                      <Clock size={12} />
                      Horario real
                    </button>
                    <button 
                      onClick={() => {
                        setIsScheduleMonitor(false);
                      }}
                      className={`flex-1 px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 ${!isScheduleMonitor ? 'bg-gradient-to-r from-cyan-500 to-[#22D3EE] text-[#061a1a] shadow-[0_0_20px_rgba(34,211,238,0.25)]' : 'text-white/50 hover:bg-white/5 hover:text-white'}`}
                      id="opt-manual-select"
                    >
                      <Users size={12} />
                      Selector de grupo
                    </button>
                  </div>

                  {/* PROMINENT SELECTOR DE GRUPOS DISPONIBLES (ONLY IN OPTION 2 / MANUAL SELECTED MODE) */}
                  <AnimatePresence>
                    {!isScheduleMonitor && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        className="relative w-full xl:w-80"
                      >
                        <div className="relative">
                          <button 
                            onClick={() => setIsGroupDropdownOpen(!isGroupDropdownOpen)}
                            className="w-full px-5 py-3.5 bg-black/40 hover:bg-black/60 border-2 border-dashed border-[#22D3EE]/30 rounded-2xl text-left flex items-center justify-between text-white text-[10px] font-black uppercase tracking-wider transition-all group shadow-[0_0_15px_rgba(34,211,238,0.1)] hover:border-[#22D3EE] hover:shadow-[0_0_25px_rgba(34,211,238,0.2)]"
                            id="btn-manual-group-dropdown"
                            title="Haz clic para seleccionar el grupo para la clase de hoy"
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-[#22D3EE] animate-pulse" />
                              <span className="text-white/50 font-bold">GRUPO DISPONIBLE:</span>
                              <span className="truncate max-w-[150px] text-white">
                                {activeGroup ? `${activeGroup.id} - ${activeGroup.name}` : 'SELECCIONAR'}
                              </span>
                            </span>
                            <ChevronDown size={14} className={`text-[#22D3EE] transform transition-transform duration-300 ${isGroupDropdownOpen ? 'rotate-180' : 'rotate-0'}`} />
                          </button>

                          {/* Dropdown Options List */}
                          {isGroupDropdownOpen && (
                            <motion.div 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute z-50 left-0 right-0 mt-2 bg-[#141519]/95 backdrop-blur-xl border border-[#22D3EE]/40 rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] max-h-80 overflow-y-auto custom-scrollbar"
                              id="list-manual-groups"
                            >
                              <div className="p-3 border-b border-white/5 bg-white/[0.02]">
                                <p className="text-[8px] font-black uppercase tracking-[0.25em] text-[#22D3EE] text-center">GRUPOS DISPONIBLES EN SISTEMA</p>
                              </div>
                              <div className="p-1.5 divide-y divide-white/5 font-sans">
                                {groups.map((groupItem, gIdx) => (
                                  <button
                                    key={groupItem.id}
                                    onClick={() => {
                                      setCurrentGroupIdx(gIdx);
                                      setIsGroupDropdownOpen(false);
                                    }}
                                    className={`w-full p-3 text-left rounded-2xl flex items-center justify-between transition-all ${gIdx === currentGroupIdx ? 'bg-[#22D3EE]/15 text-[#22D3EE]' : 'hover:bg-white/5 text-white/50 hover:text-white'}`}
                                  >
                                    <div className="space-y-1 truncate max-w-[190px]">
                                      <div className="flex items-center gap-2">
                                        <span className={`font-mono text-[8px] font-black uppercase px-2 py-0.5 rounded ${gIdx === currentGroupIdx ? 'bg-[#22D3EE] text-[#061a1a]' : 'bg-white/10 text-white/70'}`}>{groupItem.id}</span>
                                        <span className="font-bold text-xs truncate">{groupItem.name}</span>
                                      </div>
                                      <p className="text-[8px] opacity-40 uppercase truncate">
                                        Horario: {groupItem.schedule} • {groupItem.room}
                                      </p>
                                    </div>
                                    <div className="shrink-0 pl-2">
                                      {gIdx === currentGroupIdx ? (
                                        <div className="w-4 h-4 rounded-full bg-[#22D3EE] flex items-center justify-center text-[8px] font-black text-[#010101]">✓</div>
                                      ) : (
                                        <span className="text-[7px] font-black uppercase tracking-wider text-white/30 hover:text-[#22D3EE]">Elegir</span>
                                      )}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8">
                  {/* Clase Actual Card */}
                  <div className="col-span-1 md:col-span-2 lg:col-span-8">
                    <GlassCard accent="green" className="!p-6 md:!p-8 h-full flex flex-col justify-between">
                       <div className="space-y-6 w-full">
                         
                         <div className="flex items-center justify-between border-b border-white/5 pb-4">
                           <span className="text-[8px] md:text-[9px] font-black uppercase tracking-[0.25em] text-white/40">
                             {activeGroup.turno || 'Turno sin configurar'} · {effectiveWeek ? `Semana efectiva ${effectiveWeek} de 16` : 'Sin semana lectiva'}
                           </span>
                           <span className="text-[8px] font-black uppercase tracking-widest text-white/35">
                             {now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })}
                           </span>
                         </div>

                         <div className="flex flex-col lg:flex-row justify-between gap-8">
                           <div className="space-y-6 flex-1">
                               <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                                 <div className="flex items-start sm:items-center gap-4">
                                   <div className="px-5 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-base md:text-lg font-black uppercase tracking-tighter text-[#4ADE80]">
                                       {activeGroup.id}
                                   </div>
                                   <div>
                                       <p className="text-white text-xl md:text-2xl font-black tracking-tight uppercase leading-none">{activeGroup.name}</p>
                                       <div className="flex items-center gap-2 mt-2">
                                         <Clock size={12} className="text-white/30" />
                                         <span className="text-white/40 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em]">
                                           {activeGroup.schedule || 'Sin horario configurado'} · {activeGroup.room || 'Aula sin configurar'}
                                         </span>
                                       </div>
                                       <p className="mt-1 text-[8px] font-bold uppercase tracking-widest text-white/30">
                                         Receso: {activeGroup.recessStart && activeGroup.recessEnd ? `${activeGroup.recessStart}–${activeGroup.recessEnd}` : 'sin configurar'}
                                       </p>
                                   </div>
                                 </div>

                                 {!isScheduleMonitor && (
                                   <button
                                     onClick={() => setIsGroupDropdownOpen(prev => !prev)}
                                     className="px-4 py-2.5 bg-[#22D3EE]/10 hover:bg-[#22D3EE]/20 border border-[#22D3EE]/20 hover:border-[#22D3EE]/40 rounded-xl text-cyan-400 text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 shrink-0 self-start sm:self-center"
                                     id="btn-quick-change-inner"
                                   >
                                     <Users size={11} />
                                     <span>Seleccionar Grupo</span>
                                     <ChevronDown size={11} className={`transform transition-transform ${isGroupDropdownOpen ? 'rotate-180' : ''}`} />
                                   </button>
                                 )}
                               </div>

                               <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                 <p className="text-white/35 text-[8px] font-black uppercase tracking-widest mb-1">Tema del Día · Planeación + Libro Digital</p>
                                 <span className="text-white text-xs md:text-sm font-black uppercase tracking-tight">
                                   {loadingPlanning
                                     ? 'Cargando planeación…'
                                     : planningData.error || topicBookLesson?.temaPrincipal || topicBookLesson?.title ||
                                       topicLesson?.temaPrincipal || topicLesson?.title || '— sin tema planeado para hoy —'}
                                 </span>
                                 {topicBookLesson?.week?.unidadLibro && (
                                   <p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-white/35">
                                     {topicBookLesson.week.unidadLibro} · {topicBookLesson.week.paginas}
                                   </p>
                                 )}
                               </div>

                               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                 <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                     <p className="text-white/35 text-[8px] font-black uppercase tracking-widest mb-1">Sesiones de hoy</p>
                                     <p className="text-xl font-black text-white">
                                       {loadingPlanning ? 'Cargando' : dailyPlanningLessons.length} / {activeGroup.sessionsPerDay || '—'}
                                     </p>
                                 </div>
                                 <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                     <p className="text-white/35 text-[8px] font-black uppercase tracking-widest mb-1">Sesión actual</p>
                                     <p className="text-sm font-black text-white">
                                       {currentSchedule ? `Sesión ${currentSchedule.orden}` : isRecess ? 'Receso' : '—'}
                                     </p>
                                 </div>
                                 <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                                     <p className="text-white/35 text-[8px] font-black uppercase tracking-widest mb-1">Duración académica</p>
                                     <p className="text-sm font-black text-white">50 min = 1 hora</p>
                                 </div>
                               </div>

                               {/* Dynamic custom view based on selected Option logic */}
                               {isScheduleMonitor ? (
                                 <div className="space-y-4 pt-4 border-t border-white/5">
                                   <div className="flex justify-between items-center text-[9px] md:text-[10px] uppercase font-black tracking-widest">
                                     <span className="text-white/50">Progreso real de la sesión académica</span>
                                     <span className="text-[#4ADE80]">
                                       {!effectiveWeek ? 'Fuera del calendario lectivo' : !activeGroup.schedule ? 'Sin horario configurado' : isRecess ? 'En receso' : currentSchedule ? `${currentElapsedMinutes}m / 50m` : 'Fuera de horario'}
                                     </span>
                                   </div>
                                   
                                   {/* Gorgeous physical progress bar */}
                                   <div className="w-full h-3.5 bg-white/5 rounded-full overflow-hidden border border-white/10 p-0.5">
                                     <div 
                                       style={{ width: `${(currentElapsedMinutes / 50) * 100}%` }}
                                       className="h-full bg-gradient-to-r from-emerald-500 to-[#4ADE80] rounded-full transition-all duration-300 shadow-[0_0_15px_rgba(74,222,128,0.4)]" 
                                     />
                                   </div>

                                   <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                     <div>
                                       <p className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Siguiente Clase · Planeación TecNM</p>
                                       <p className="text-[11px] font-black text-white uppercase">
                                         {nextBookLesson?.temaPrincipal || nextBookLesson?.title || nextPlanningLesson?.temaPrincipal || nextPlanningLesson?.title || '— sin siguiente clase en la planeación —'}
                                       </p>
                                       <p className="text-[9px] font-medium text-white/40 mt-1">
                                         {nextSchedule
                                           ? `Horario: ${nextSchedule.horaInicio}–${nextSchedule.horaFin}`
                                           : activeGroup.schedule || 'Sin horario configurado'}
                                       </p>
                                     </div>
                                     <span className="shrink-0 text-[8px] font-black uppercase tracking-wider text-white/40">
                                       Sesiones planeadas: {dailyPlanningLessons.length}
                                     </span>
                                   </div>

                                   <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-4">
                                     <button
                                       type="button"
                                       onClick={() => setShowTimeSimulator(value => !value)}
                                       aria-expanded={showTimeSimulator}
                                       className="text-left text-[8px] font-black text-[#F59E0B] uppercase tracking-widest"
                                     >
                                       Simulador de Tiempo · Demo (no afecta datos reales) {showTimeSimulator ? '−' : '+'}
                                     </button>
                                     {showTimeSimulator && (
                                       <div className="mt-3 flex flex-wrap items-center gap-2">
                                         <button
                                           onClick={() => setDemoMinutes(value => Math.min(value + 10, 50))}
                                           className="px-4 py-2 bg-[#F59E0B]/10 border border-[#F59E0B]/20 rounded-xl text-[8px] font-black uppercase tracking-wider text-amber-300 hover:bg-[#F59E0B] hover:text-black transition-all"
                                         >
                                           Simular +10 minutos
                                         </button>
                                         <button
                                           onClick={() => setDemoMinutes(0)}
                                           className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-[8px] font-black uppercase tracking-wider text-white/60 hover:bg-white/10"
                                         >
                                           Reiniciar demo
                                         </button>
                                         <span className="text-[8px] font-bold uppercase tracking-wider text-white/40">Demo: {demoMinutes}m / 50m</span>
                                       </div>
                                     )}
                                   </div>
                                 </div>
                               ) : (
                                 <div className="space-y-4 pt-4 border-t border-white/5">
                                   <p className="text-[9px] font-black text-[#22D3EE] uppercase tracking-[0.2em] mb-2">Intercambiar Grupo (Asignados a su Gestión)</p>
                                   
                                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                     {groups.map((groupItem, gIdx) => (
                                       <button
                                         key={groupItem.id}
                                         onClick={() => {
                                           setCurrentGroupIdx(gIdx);
                                         }}
                                         className={`p-4 rounded-2xl border transition-all text-left flex items-center justify-between ${gIdx === currentGroupIdx ? 'bg-[#22D3EE]/20 border-[#22D3EE] shadow-[0_0_15px_rgba(34,211,238,0.25)]' : 'bg-black/20 border-white/5 hover:border-white/20'}`}
                                       >
                                         <div>
                                           <span className="text-white text-xs font-black uppercase block">{groupItem.id}</span>
                                           <span className="text-white/40 text-[9px] font-medium uppercase truncate max-w-[140px] block mt-0.5">{groupItem.name}</span>
                                         </div>
                                         <div className="flex items-center gap-2">
                                           <span className="text-[8px] font-mono font-bold text-white/50">{groupItem.timeStart}</span>
                                           {gIdx === currentGroupIdx && (
                                             <div className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
                                           )}
                                         </div>
                                       </button>
                                     ))}
                                   </div>
                                 </div>
                               )}

                           </div>

                           <div className="flex flex-col justify-center gap-3">
                               <button 
                                 onClick={() => setIsScanning(true)}
                                 className={`w-full lg:w-auto text-[#061a1a] rounded-3xl p-6 md:p-8 flex flex-col items-center justify-center gap-4 transition-all group overflow-hidden relative min-h-[140px] ${isScheduleMonitor ? 'bg-[#4ADE80] hover:shadow-[0_0_30px_rgba(74,222,128,0.35)]' : 'bg-[#22D3EE] hover:shadow-[0_0_30px_rgba(34,211,238,0.35)]'}`}
                               >
                                 <QrCode size={40} className="group-hover:scale-110 transition-transform md:size-48" />
                                 <span className="text-[10px] md:text-[12px] font-black uppercase tracking-widest">Pase de Lista (QR)</span>
                                 <div className="absolute top-0 left-0 w-full h-[2px] bg-white opacity-20 animate-scan pointer-events-none" />
                               </button>
                               <button 
                                 onClick={() => setSelectedGroupForAttendance(activeGroup?.grupo_id || activeGroup?.id || null)}
                                 className="w-full lg:w-auto bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-3xl p-4 md:p-5 flex flex-col items-center justify-center gap-2 transition-all"
                               >
                                 <ClipboardList size={24} className="text-white/40" />
                                 <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-white/60">Pase de Lista Manual</span>
                               </button>
                           </div>
                         </div>
                       </div>
                    </GlassCard>
                  </div>

                  {/* Monitor de Asistencia Live */}
                  <div className="col-span-1 md:col-span-2 lg:col-span-4">
                    <GlassCard title="Monitor en Vivo" icon={Users} accent={isScheduleMonitor ? "green" : "cyan"}>
                      <div className="mb-5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[8px] font-black uppercase tracking-widest text-white/30 shrink-0">Grupo:</span>
                          <select
                            value={String(currentGroupIdx)}
                            onChange={(e) => setCurrentGroupIdx(Number(e.target.value))}
                            className="min-w-0 max-w-[240px] flex-1 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-[9px] font-black uppercase tracking-wider text-white outline-none focus:border-[#4ADE80]"
                          >
                            {groups.length === 0 && <option value="0">Sin grupos</option>}
                            {groups.map((groupItem, gIdx) => (
                              <option key={`live-${groupItem.id}`} value={gIdx} className="bg-[#0b1219]">
                                {groupItem.id} — {groupItem.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <span className="text-[8px] font-mono font-black text-white/40 shrink-0">{totalStudentsCount} ALUM.</span>
                      </div>
                      <div className={`grid gap-3 md:gap-4 mb-6 ${isLiveMonitorExpanded ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6' : 'grid-cols-4 sm:grid-cols-4 md:grid-cols-4'}`}>
                          {(isLiveMonitorExpanded ? activeGroup?.students || [] : (activeGroup?.students || []).slice(0, 8)).map((a) => (
                            <div key={a.id} className="relative group">
                              <div className="w-full aspect-square rounded-xl md:rounded-2xl border-2 border-white/5 p-0.5 md:p-1">
                                  {a.photo ? (
                                    <img src={a.photo} className="w-full h-full rounded-lg md:rounded-xl object-cover" alt={a.name} />
                                  ) : (
                                    <div className="w-full h-full rounded-lg md:rounded-xl bg-white/5 flex items-center justify-center text-white/60 text-xs font-black">
                                      {a.name.split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'AL'}
                                    </div>
                                  )}
                              </div>
                              <span className="absolute -bottom-1 -left-1 right-1 bg-black/60 backdrop-blur-md px-1 py-0.5 rounded text-[6px] font-black uppercase text-white/80 truncate">{a.name}</span>
                            </div>
                          ))}
                      </div>
                      {!activeGroup && (
                        <p className="py-8 text-center text-[9px] font-black uppercase tracking-widest text-white/30">No hay grupos disponibles</p>
                      )}
                      <div className="pt-4 border-t border-white/5 flex items-center justify-between gap-3">
                          <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em]">Alumnos vinculados: {totalStudentsCount}</span>
                          <button
                            onClick={() => setIsLiveMonitorExpanded((prev) => !prev)}
                            className="text-[8px] font-black text-[#4ADE80] uppercase tracking-widest hover:underline shrink-0"
                          >
                            {isLiveMonitorExpanded ? 'Ver Menos' : 'Ver Todos'}
                          </button>
                      </div>
                    </GlassCard>
                  </div>

                    {/* Módulo de Evidencia Diaria */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-7">
                      <GlassCard title="Evidencia SMART" icon={Camera} accent="cyan">
                          <div className="flex flex-col sm:flex-row gap-6 md:gap-8 items-center">
                            <div 
                              onClick={() => setIsUploading(true)}
                              className="w-full sm:w-40 h-40 md:w-48 md:h-48 rounded-[2rem] md:rounded-[2.5rem] border-2 border-dashed border-white/10 hover:border-[#22D3EE]/40 hover:bg-[#22D3EE]/5 transition-all flex flex-col items-center justify-center gap-4 cursor-pointer group shrink-0"
                            >
                                <div className="p-3 md:p-4 rounded-xl md:rounded-2xl bg-white/5 group-hover:bg-[#22D3EE]/20 transition-colors">
                                  <Upload size={24} className="text-white/20 group-hover:text-[#22D3EE] md:size-32" />
                                </div>
                                <p className="text-[8px] font-black text-white/20 uppercase tracking-widest text-center px-4 leading-tight group-hover:text-white/40 transition-colors">Capturar Evidencia</p>
                            </div>
                            <div className="space-y-4 text-center sm:text-left">
                                <p className="text-white/60 text-[11px] md:text-xs font-medium leading-relaxed italic">
                                  "Carga imágenes de la sesión del grupo seleccionado. El panel no muestra evidencia como guardada hasta que el envío se complete."
                                </p>
                                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                                  <div className="px-3 py-1.5 rounded-lg bg-[#22D3EE]/10 border border-[#22D3EE]/20 text-[#22D3EE] text-[8px] font-black uppercase tracking-widest">JPG, PNG</div>
                                  <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/20 text-[8px] font-black uppercase tracking-widest">Max 10MB</div>
                                </div>
                            </div>
                          </div>
                      </GlassCard>
                    </div>

                    {/* Avisos Institucionales */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-5">
                      <GlassCard title="Avisos Institucionales" icon={Mail} accent="orange">
                          <div className="p-5 md:p-6 rounded-2xl md:rounded-3xl bg-[#F59E0B]/5 border border-[#F59E0B]/20 relative overflow-hidden group hover:bg-[#F59E0B]/10 transition-all cursor-pointer">
                            <div className="flex items-center gap-4 md:gap-6 mb-4">
                                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-[#F59E0B] shadow-[0_0_20px_#F59E0B40] flex items-center justify-center text-[#061a1a] shrink-0">
                                  <Calendar size={20} className="md:w-6 md:h-6" />
                                </div>
                                <div>
                                  <h4 className="text-white text-md md:text-lg font-black tracking-tight uppercase truncate">Calendario institucional</h4>
                                  <p className="text-[#F59E0B] text-[8px] font-black uppercase tracking-widest mt-0.5">Avisos disponibles</p>
                                </div>
                            </div>
                            <p className="text-white/40 text-[10px] md:text-[11px] leading-relaxed mb-6 line-clamp-2">
                              {institutionalEvents[0]?.title || 'Sin avisos institucionales publicados.'}
                            </p>
                            <button onClick={() => { const evt = institutionalEvents[0]; setCalendarTarget(evt ? { eventId: evt.id, date: { day: evt.day, month: evt.month || 1, year: evt.year || 2026 } } : null); setCurrentView('calendario'); }} className="w-full bg-[#F59E0B]/20 border border-[#F59E0B]/30 text-[#F59E0B] py-3 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-[#F59E0B] hover:text-[#061a1a] transition-all">
                                Ver calendario <ChevronRight size={14} />
                            </button>
                            <div className="absolute top-0 right-0 w-24 h-24 bg-[#F59E0B]/10 blur-[50px] rounded-full -translate-y-1/2 translate-x-1/2" />
                          </div>
                      </GlassCard>
                    </div>
                  </div>
                    </>
                  )}
                </>
              ) : currentView === 'academic' ? (
                <StudentAcademicActivity role="DOCENTE" />
              ) : currentView === 'grupos' ? (
                <GroupManagement onTakeAttendance={(group) => setSelectedGroupForAttendance(group)} />
              ) : currentView === 'grupos-ingles' ? (
                <GruposInglesDocente />
              ) : currentView === 'calificaciones' ? (
                <TeacherGrades />
              ) : currentView === 'tareas' ? (
                <TeacherTasks userEmail={userEmail || undefined} />
              ) : currentView === 'asistencias' ? (
                <DocenteAsistenciasOverview onRegisterAttendance={(grupoId) => setSelectedGroupForAttendance(grupoId)} />
              ) : currentView === 'mensajes' ? (
                <MessagingModule initialChatId={targetChatId || undefined} />
              ) : currentView === 'calendario' ? (
                <InstitutionalCalendar initialEventId={calendarTarget?.eventId} initialDate={calendarTarget?.date} />
              ) : currentView === 'horarios' ? (
                <TeacherSchedules />
              ) : currentView === 'planeacion' ? (
                <PlanningModule />
              ) : currentView === 'libro-maestro' ? (
                <LibroDigitalPlaneacion role="docente" />
              ) : currentView === 'evidencias' ? (
                <EvidenceModule />
              ) : currentView === 'evidencias-recibidas' ? (
                <DocenteEvidencePanel />
              ) : currentView === 'folios' ? (
                <FoliosDocente />
              ) : currentView === 'reconocimiento' ? (
                <DocenteReconocimiento />
              ) : currentView === 'disponibilidad' ? (
                <AvailabilityModule />
              ) : currentView === 'ai-support' ? (
                <AISkillsSupport
                  initialTool={manualSubTarget === 'bridge' ? 'bridge' : undefined}
                  currentRole={currentRole}
                  onGoManual={() => setCurrentView('manual')}
                />
              ) : currentView === 'manual' ? (
                <ManualTecLingo
                  currentRole={(currentRole as any) || "DOCENTE"}
                  onNavigate={(target, subTarget) => {
                    setManualSubTarget(subTarget);
                    setCurrentView(target);
                  }}
                />
              ) : currentView === 'settings' ? (
                <UserSettings role="DOCENTE" />
              ) : (
                <div className="flex flex-col items-center justify-center py-24 px-4 opacity-20 text-center">
                  <p className="text-2xl md:text-4xl font-black tracking-[0.3em] md:tracking-[0.5em] uppercase bevel-text leading-tight">Módulo en Desarrollo</p>
                  <p className="text-[10px] md:text-[12px] mt-4 tracking-widest font-bold">DOCENTE OPERATIVO PROTOCOL</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Full Screen QR Scanner Overlay */}
      <AnimatePresence>
        {isScanning && (
          <QRScannerModule 
            grupoId={activeGroup?.grupo_id || groups[currentGroupIdx]?.grupo_id || ""}
            onClose={() => setIsScanning(false)}
            onScanSuccess={(data) => {
              // Extract student ID from code e.g. ROD-PANC-26-03 or STU-2026-003
              const id = data.split('-').pop()?.replace(/^0+/, '');
              if (id) {
                setGroups(prev => prev.map((g, idx) => {
                  if (idx === currentGroupIdx) {
                    return {
                      ...g,
                      students: g.students.map(s => s.id === id ? { ...s, present: true } : s)
                    };
                  }
                  return g;
                }));
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* QuickChat flotante */}
      <QuickChat onNavigateToFullChat={handleNavigateToFullChat} />

      {/* Modal de Onboarding — Perfil incompleto */}
      <ProfileOnboardingModal
        isOpen={showOnboardingModal}
        onClose={() => {
          setShowOnboardingModal(false);
          showManualAlertIfNeeded();
        }}
        onCompleteProfile={() => {
          setShowOnboardingModal(false);
          setCurrentView('settings');
          showManualAlertIfNeeded();
        }}
        role="DOCENTE"
        profileData={teacherProfileData}
      />
      <ManualAlert
        open={showManualAlert}
        onClose={() => setShowManualAlert(false)}
        onNavigate={(target) => setCurrentView(target)}
      />

      <style>{`
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(400%); }
        }
        .animate-scan {
          animation: scan 3s linear infinite;
        }
      `}</style>
    </div>
  );
}
