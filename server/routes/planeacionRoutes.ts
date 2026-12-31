import { Router, type NextFunction, type Request, type Response } from 'express';
import { prisma } from '../../src/lib/prisma';

const router = Router();

type StaffRole = 'DIRECTOR' | 'DOCENTE';
type AuthContext = {
  userId: string;
  email: string;
  role: StaffRole | 'ALUMNO';
  tokenAuth: boolean;
};

function normalizeSlug(value: string): string {
  return String(value || '').trim().toLowerCase().replace(/[\s_]+/g, '-');
}

function toNum(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : null;
}

async function resolveAuth(req: Request): Promise<AuthContext | null> {
  const session = (req as Request & { auth?: { email: string; role: string | null } }).auth;
  const email = String(session?.email || req.query.email || req.body?.email || '')
    .trim()
    .toLowerCase();
  if (!email) return null;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true },
  });
  if (!user) return null;
  const role = user.role === 'ADMIN' ? 'DIRECTOR' : user.role === 'TEACHER' ? 'DOCENTE' : 'ALUMNO';
  return { userId: user.id, email: user.email, role, tokenAuth: Boolean(session?.email) };
}

async function requirePlanningStaff(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = await resolveAuth(req);
    if (!auth) {
      return res.status(401).json({ success: false, error: 'Se requiere sesión o email de usuario' });
    }
    if (auth.role !== 'DIRECTOR' && auth.role !== 'DOCENTE') {
      return res.status(403).json({ success: false, error: 'Acceso restringido a docentes y directores' });
    }
    (req as Request & { planningAuth?: AuthContext }).planningAuth = auth;
    return next();
  } catch (error) {
    console.error('[planeacion] error de autenticación:', error);
    return res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
}

async function resolveSemester(idOrCodeOrOrder: string) {
  const raw = String(idOrCodeOrOrder || '').trim();
  if (!raw) return null;
  const all = await prisma.programSemester.findMany({ orderBy: { order: 'asc' } });
  const normalized = normalizeSlug(raw);
  const semester =
    all.find((s) => s.id === raw) ||
    all.find((s) => normalizeSlug(s.code) === normalized) ||
    all.find((s) => String(s.order) === String(toNum(raw) ?? raw)) ||
    all.find((s) => normalizeSlug(s.code).endsWith(`-${String(toNum(raw) ?? '').padStart(2, '0')}`));
  if (!semester) return null;

  const levels = await prisma.studyLevel.findMany();
  const studyLevel =
    levels.find((l) => normalizeSlug(l.semester) === normalizeSlug(semester.code)) || null;
  const levelCode = studyLevel?.code || (semester.order === 1 ? 'S01' : `S0${semester.order}`);
  return { semester, studyLevel, levelCode };
}

async function buildWeeks(levelCode: string, studyLevelId: string | null) {
  const [mallaWeeks, studyWeeks] = await Promise.all([
    prisma.mallaWeek.findMany({
      where: { levelCode },
      orderBy: { weekNumber: 'asc' },
      include: {
        lessons: { select: { id: true, order: true, title: true, temaPrincipal: true, duracionMin: true } },
        sessions: { orderBy: { sessionNumber: 'asc' } },
      },
    }),
    studyLevelId
      ? prisma.studyWeek.findMany({
          where: { levelId: studyLevelId },
          orderBy: { weekNumber: 'asc' },
          include: { lessons: { select: { id: true, order: true, title: true, temaPrincipal: true } } },
        })
      : Promise.resolve([]),
  ]);

  const studyByWeek = new Map(studyWeeks.map((w) => [w.weekNumber, w]));
  const weekNumbers = Array.from(
    new Set([...mallaWeeks.map((w) => w.weekNumber), ...studyWeeks.map((w) => w.weekNumber)])
  ).sort((a, b) => a - b);

  return weekNumbers.map((weekNumber) => {
    const malla = mallaWeeks.find((w) => w.weekNumber === weekNumber) || null;
    const study = studyByWeek.get(weekNumber) || null;
    const lessonIds = Array.from(
      new Set([
        ...(malla?.lessonIds || []),
        ...(malla?.lessons.map((l) => l.id) || []),
        ...(study?.lessons.map((l) => l.id) || []),
      ])
    );
    const lessonMap = new Map<string, { id: string; order: number; title: string; temaPrincipal?: string | null; duracionMin?: number | null }>();
    for (const l of malla?.lessons || []) lessonMap.set(l.id, l);
    for (const l of study?.lessons || []) if (!lessonMap.has(l.id)) lessonMap.set(l.id, l);

    return {
      id: malla?.id || study?.id || `week-${weekNumber}`,
      mallaWeekId: malla?.id || null,
      studyWeekId: study?.id || null,
      levelCode,
      weekNumber,
      phase: malla?.phase || study?.phase || null,
      title: malla?.title || study?.ejeTematico || `Semana ${weekNumber}`,
      shortTitle: malla?.shortTitle || null,
      mcer: malla?.mcer || null,
      grammarFocus: malla?.grammarFocus || null,
      isExamWeek: Boolean(malla?.isExamWeek),
      isClosingWeek: Boolean(malla?.isClosingWeek),
      isVacation: Boolean(malla?.isVacation),
      startDate: malla?.startDate ? malla.startDate.toISOString().slice(0, 10) : null,
      endDate: malla?.endDate ? malla.endDate.toISOString().slice(0, 10) : null,
      sessionsCount: malla?.sessionsCount ?? 3,
      examType: malla?.examType || null,
      sessions: (malla?.sessions || []).map((s) => ({
        id: s.id,
        sessionNumber: s.sessionNumber,
        date: s.date ? s.date.toISOString().slice(0, 10) : null,
        durationMinutes: s.durationMinutes,
        type: s.type,
        lessonId: s.lessonId,
        examType: s.examType,
        title: s.title,
        description: s.description,
      })),
      fechas: study?.fechas || '',
      ejeTematico: study?.ejeTematico || malla?.title || '',
      unidadLibro: study?.unidadLibro || '',
      paginas: study?.paginas || '',
      kpi: study?.kpi || '',
      horasJson: study?.horasJson ?? [],
      lessonIds,
      lessons: Array.from(lessonMap.values()),
    };
  });
}

async function loadGrammarCatalog() {
  return prisma.grammarTopic.findMany({
    where: { active: true },
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    include: { examples: { orderBy: { order: 'asc' } } },
  });
}

function matchGrammarTopics(
  text: string,
  catalog: Awaited<ReturnType<typeof loadGrammarCatalog>>,
  rawSlugs: string[] = []
): Array<{ id: string; title: string; titleEn: string; mcer: string; category: string; summary: string; examples: unknown[] }> {
  const normalized = new Set(rawSlugs.map(normalizeSlug).filter(Boolean));
  const haystack = normalizeSlug(text);
  const matched = catalog.filter((topic) => {
    if (normalized.has(normalizeSlug(topic.id))) return true;
    const title = normalizeSlug(topic.title);
    if (title && haystack.includes(title)) return true;
    const words = normalizeSlug(topic.titleEn).split('-').filter((w) => w.length > 3);
    return words.length > 0 && words.every((w) => haystack.includes(w));
  });
  return matched.map((t) => ({
    id: t.id,
    title: t.title,
    titleEn: t.titleEn,
    mcer: t.mcer,
    category: t.category,
    summary: t.summary,
    examples: t.examples,
  }));
}

async function resolveStudent(studentId: string) {
  const raw = String(studentId || '').trim();
  if (!raw) return null;
  const byIdOrEmail = await prisma.user.findFirst({
    where: { OR: [{ id: raw }, { email: raw.toLowerCase() }] },
    select: {
      id: true, email: true, name: true, role: true,
      studentProfile: { select: { studentId: true, numeroControl: true, semestre: true, carrera: true } },
      groupMembers: { select: { groupId: true, rolEnGrupo: true, group: { select: { id: true, nombre: true, grupo: true, nivel: true } } } },
    },
  });
  if (byIdOrEmail) return byIdOrEmail;
  return prisma.user.findFirst({
    where: {
      OR: [
        { studentProfile: { studentId: raw } },
        { studentProfile: { numeroControl: raw } },
      ],
    },
    select: {
      id: true, email: true, name: true, role: true,
      studentProfile: { select: { studentId: true, numeroControl: true, semestre: true, carrera: true } },
      groupMembers: { select: { groupId: true, rolEnGrupo: true, group: { select: { id: true, nombre: true, grupo: true, nivel: true } } } },
    },
  });
}

async function buildStudentPlanningContext(studentId: string) {
  const student = await resolveStudent(studentId);
  if (!student) return null;

  const [semesters, studyLevels] = await Promise.all([
    prisma.programSemester.findMany({ orderBy: { order: 'asc' }, include: { skills: { orderBy: { order: 'asc' } } } }),
    prisma.studyLevel.findMany(),
  ]);
  const primaryLevel = studyLevels[0] || null;
  const primarySemester =
    semesters.find((s) => normalizeSlug(s.code) === normalizeSlug(primaryLevel?.semester || '')) ||
    semesters[0] ||
    null;
  const weeks = primaryLevel
    ? await buildWeeks(primaryLevel.code, primaryLevel.id)
    : [];

  const [userProgress, submissions, examResults, gradeRecords] = await Promise.all([
    prisma.userProgress.findMany({
      where: { userId: student.id },
      orderBy: { completedAt: 'asc' },
      include: { lesson: { select: { id: true, title: true, order: true, semana: true, weekId: true } } },
    }),
    prisma.submission.findMany({
      where: { userId: student.id },
      orderBy: { createdAt: 'desc' },
      include: { exercise: { select: { id: true, lessonId: true, skill: true, points: true, questionType: true, active: true } } },
    }),
    prisma.examResult.findMany({
      where: { userId: student.id },
      orderBy: { completedAt: 'desc' },
      include: {
        exam: {
          select: {
            id: true, code: true, title: true, type: true, weekNumber: true,
            coverageFrom: true, coverageTo: true, passingScore: true,
            questions: { select: { exerciseId: true, skill: true, order: true, exercise: { select: { lessonId: true } } } },
          },
        },
      },
    }),
    prisma.studentGradeRecord.findMany({
      where: { OR: [{ studentUserId: student.id }, { studentEmail: student.email.toLowerCase() }] },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  const lessonIds = Array.from(
    new Set([
      ...weeks.flatMap((w) => w.lessonIds),
      ...userProgress.map((p) => p.lessonId),
      ...submissions.map((s) => s.exercise.lessonId),
      ...examResults.flatMap((r) => r.exam.questions.map((q) => q.exercise.lessonId)),
    ])
  );
  const lessons = lessonIds.length
    ? await prisma.lesson.findMany({
        where: { id: { in: lessonIds } },
        orderBy: { order: 'asc' },
        select: {
          id: true, title: true, order: true, level: true, semana: true, weekId: true,
          temaPrincipal: true, duracionMin: true,
          week: { select: { id: true, weekNumber: true, ejeTematico: true, unidadLibro: true } },
        },
      })
    : [];

  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const weekByLesson = new Map<string, { weekNumber: number; mallaWeekId: string | null; studyWeekId: string | null }>();
  for (const week of weeks) {
    for (const lessonId of week.lessonIds) {
      weekByLesson.set(lessonId, {
        weekNumber: week.weekNumber,
        mallaWeekId: week.mallaWeekId,
        studyWeekId: week.studyWeekId,
      });
    }
  }

  const resolvedSemesterId = primarySemester?.id || null;
  const resolvedLevelCode = primaryLevel?.code || null;

  const progresoPorSemana = weeks.map((week) => {
    const weekProgress = userProgress.filter((p) => week.lessonIds.includes(p.lessonId));
    const weekSubmissions = submissions.filter((s) => week.lessonIds.includes(s.exercise.lessonId));
    const weekExams = examResults.filter((r) => r.exam.weekNumber === week.weekNumber);
    return {
      semesterId: resolvedSemesterId,
      levelCode: resolvedLevelCode,
      weekNumber: week.weekNumber,
      mallaWeekId: week.mallaWeekId,
      studyWeekId: week.studyWeekId,
      title: week.title,
      ejeTematico: week.ejeTematico,
      lessonIds: week.lessonIds,
      lessonsCompleted: weekProgress.filter((p) => p.completed).length,
      progressEntries: weekProgress.length,
      submissions: weekSubmissions.length,
      correctSubmissions: weekSubmissions.filter((s) => s.isCorrect).length,
      examResults: weekExams.map((r) => ({
        id: r.id, examId: r.examId, examCode: r.exam.code, score: r.score,
        percentage: r.percentage, passed: r.passed,
      })),
    };
  });

  const bySkill = ['GRAMMAR', 'READING', 'LISTENING', 'SPEAKING', 'VOCABULARY', 'WRITING'].reduce(
    (acc, skill) => {
      const items = submissions.filter((s) => s.exercise.skill === skill);
      acc[skill] = {
        attempts: items.length,
        correct: items.filter((s) => s.isCorrect).length,
        accuracyPct: items.length ? Math.round((items.filter((s) => s.isCorrect).length / items.length) * 100) : 0,
        score10: items.length
          ? Number(((items.filter((s) => s.isCorrect).length / items.length) * 10).toFixed(1))
          : 0,
      };
      return acc;
    },
    {} as Record<string, { attempts: number; correct: number; accuracyPct: number; score10: number }>
  );

  return {
    student: {
      id: student.id,
      email: student.email,
      name: student.name,
      role: student.role,
      studentProfile: student.studentProfile,
      groups: student.groupMembers.map((m) => ({ id: m.groupId, role: m.rolEnGrupo, nombre: m.group.nombre, grupo: m.group.grupo, nivel: m.group.nivel })),
    },
    planeacion: {
      semesterId: resolvedSemesterId,
      code: primarySemester?.code || null,
      name: primarySemester?.name || null,
      cefrTag: primarySemester?.cefrTag || null,
      levelCode: resolvedLevelCode,
      semesters: semesters.map((s) => ({
        id: s.id, code: s.code, name: s.name, order: s.order, cefrTag: s.cefrTag,
        skills: s.skills.map((k) => ({ id: k.id, skill: k.skill, name: k.name, kpi: k.kpi })),
      })),
      weeks,
      lessons: lessons.map((l) => ({
        ...l,
        semesterId: resolvedSemesterId,
        weekNumber: weekByLesson.get(l.id)?.weekNumber ?? l.week?.weekNumber ?? null,
        mallaWeekId: weekByLesson.get(l.id)?.mallaWeekId ?? null,
        studyWeekId: weekByLesson.get(l.id)?.studyWeekId ?? null,
      })),
    },
    progreso: {
      userProgress: userProgress.map((p) => ({
        id: p.id, lessonId: p.lessonId, completed: p.completed, score: p.score,
        completedAt: p.completedAt, lessonTitle: p.lesson.title,
        weekId: p.lesson.weekId, weekNumber: lessonById.get(p.lessonId)?.week?.weekNumber ?? null,
        semesterId: resolvedSemesterId,
      })),
      submissions: submissions.map((s) => ({
        id: s.id, exerciseId: s.exerciseId, lessonId: s.exercise.lessonId,
        skill: s.exercise.skill, points: s.exercise.points, isCorrect: s.isCorrect,
        timeSpentSec: s.timeSpentSec, createdAt: s.createdAt,
        semesterId: resolvedSemesterId,
        weekNumber: weekByLesson.get(s.exercise.lessonId)?.weekNumber ?? null,
      })),
      examResults: examResults.map((r) => ({
        id: r.id, examId: r.examId, examCode: r.exam.code, title: r.exam.title,
        type: r.exam.type, weekNumber: r.exam.weekNumber, score: r.score,
        percentage: r.percentage, passed: r.passed, completedAt: r.completedAt,
        lessonIds: Array.from(new Set(r.exam.questions.map((q) => q.exercise.lessonId))),
      })),
      gradeRecords,
    },
    resumen: {
      totalLessons: lessons.length,
      completedLessons: userProgress.filter((p) => p.completed).length,
      progressEntries: userProgress.length,
      totalSubmissions: submissions.length,
      correctSubmissions: submissions.filter((s) => s.isCorrect).length,
      accuracyPct: submissions.length
        ? Math.round((submissions.filter((s) => s.isCorrect).length / submissions.length) * 100)
        : 0,
      examResultsCount: examResults.length,
      bySkill,
      porSemana: progresoPorSemana,
      aiContext: {
        semesterId: resolvedSemesterId,
        semesterCode: primarySemester?.code || null,
        levelCode: resolvedLevelCode,
        weekNumbers: weeks.map((w) => w.weekNumber),
        lessonIds,
        studentId: student.id,
        studentEmail: student.email,
      },
    },
  };
}

// GET /api/planeacion/semestres — docente/director
router.get('/planeacion/semestres', requirePlanningStaff, async (_req, res) => {
  try {
    const [semesters, studyLevels, mallaWeeks, studyWeeks, lessons] = await Promise.all([
      prisma.programSemester.findMany({ orderBy: { order: 'asc' }, include: { skills: { orderBy: { order: 'asc' } } } }),
      prisma.studyLevel.findMany(),
      prisma.mallaWeek.findMany({ orderBy: { weekNumber: 'asc' } }),
      prisma.studyWeek.findMany({ orderBy: { weekNumber: 'asc' } }),
      prisma.lesson.findMany({ select: { id: true, weekId: true } }),
    ]);
    const lessonSet = new Set(lessons.map((l) => l.id));

    const data = semesters.map((semester) => {
      const studyLevel = studyLevels.find((l) => normalizeSlug(l.semester) === normalizeSlug(semester.code)) || null;
      const levelCode = studyLevel?.code || (semester.order === 1 ? 'S01' : `S0${semester.order}`);
      const weeks = buildWeeksSync(
        mallaWeeks.filter((w) => w.levelCode === levelCode),
        studyWeeks.filter((w) => w.levelId === studyLevel?.id)
      );
      const lessonIds = Array.from(new Set(weeks.flatMap((w) => w.lessonIds)));
      return {
        id: semester.id,
        code: semester.code,
        name: semester.name,
        order: semester.order,
        cefrTag: semester.cefrTag,
        levelCode,
        calendar: {
          mcerLevel: semester.mcerLevel,
          totalHours: semester.totalHours,
          sessionsPerWeek: semester.sessionsPerWeek,
          hoursPerSession: semester.hoursPerSession,
          startDate: semester.startDate ? semester.startDate.toISOString().slice(0, 10) : null,
          endDate: semester.endDate ? semester.endDate.toISOString().slice(0, 10) : null,
          vacationStart: semester.vacationStart ? semester.vacationStart.toISOString().slice(0, 10) : null,
          vacationEnd: semester.vacationEnd ? semester.vacationEnd.toISOString().slice(0, 10) : null,
          calendarRef: semester.calendarRef,
          effectiveWeeks: weeks.filter((w) => !w.isVacation && w.phase !== 'LEGACY').length,
          vacationWeeks: weeks.filter((w) => w.isVacation).length,
        },
        skills: semester.skills,
        weeks,
        counts: {
          skills: semester.skills.length,
          weeks: weeks.filter((w) => !w.isVacation && w.phase !== 'LEGACY').length,
          vacationWeeks: weeks.filter((w) => w.isVacation).length,
          lessons: lessonIds.filter((id) => lessonSet.has(id)).length,
        },
      };
    });

    res.json({
      success: true,
      data,
      counts: {
        semesters: data.length,
        skills: data.reduce((acc, s) => acc + s.counts.skills, 0),
        weeks: data.reduce((acc, s) => acc + s.counts.weeks, 0),
      },
    });
  } catch (error) {
    console.error('[planeacion/semestres] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

function buildWeeksSync(
  mallaWeeks: Array<{ id: string; weekNumber: number; phase: string | null; lessonIds: string[]; isExamWeek: boolean; isClosingWeek: boolean; title: string | null; shortTitle: string | null; mcer: string | null; grammarFocus: string | null; levelCode: string; startDate: Date | null; endDate: Date | null; isVacation: boolean; sessionsCount: number; examType: string | null }>,
  studyWeeks: Array<{ id: string; weekNumber: number; phase: string | null; fechas: string; ejeTematico: string; unidadLibro: string; paginas: string; kpi: string; horasJson: unknown }>
) {
  const numbers = Array.from(new Set([...mallaWeeks, ...studyWeeks].map((w) => w.weekNumber))).sort((a, b) => a - b);
  return numbers.map((weekNumber) => {
    const malla = mallaWeeks.find((w) => w.weekNumber === weekNumber) || null;
    const study = studyWeeks.find((w) => w.weekNumber === weekNumber) || null;
    const lessonIds = Array.from(new Set(malla?.lessonIds || []));
    return {
      id: malla?.id || study?.id || `week-${weekNumber}`,
      mallaWeekId: malla?.id || null,
      studyWeekId: study?.id || null,
      weekNumber,
      title: malla?.title || study?.ejeTematico || `Semana ${weekNumber}`,
      shortTitle: malla?.shortTitle || null,
      phase: malla?.phase || study?.phase || null,
      mcer: malla?.mcer || null,
      grammarFocus: malla?.grammarFocus || null,
      isExamWeek: Boolean(malla?.isExamWeek),
      isClosingWeek: Boolean(malla?.isClosingWeek),
      isVacation: Boolean(malla?.isVacation),
      startDate: malla?.startDate ? malla.startDate.toISOString().slice(0, 10) : null,
      endDate: malla?.endDate ? malla.endDate.toISOString().slice(0, 10) : null,
      sessionsCount: malla?.sessionsCount ?? 3,
      examType: malla?.examType || null,
      fechas: study?.fechas || '',
      ejeTematico: study?.ejeTematico || malla?.title || '',
      unidadLibro: study?.unidadLibro || '',
      paginas: study?.paginas || '',
      kpi: study?.kpi || '',
      horasJson: study?.horasJson ?? [],
      lessonIds,
    };
  });
}

// GET /api/planeacion/semestre/:id — docente/director
router.get('/planeacion/semestre/:id', requirePlanningStaff, async (req, res) => {
  try {
    const ctx = await resolveSemester(req.params.id);
    if (!ctx) return res.status(404).json({ success: false, error: 'Semestre no encontrado' });
    const { semester, studyLevel, levelCode } = ctx;
    const [skills, weeks, grammarCatalog] = await Promise.all([
      prisma.semesterSkill.findMany({ where: { semesterCode: semester.code }, orderBy: { order: 'asc' } }),
      buildWeeks(levelCode, studyLevel?.id || null),
      loadGrammarCatalog(),
    ]);

    const lessonIds = Array.from(new Set(weeks.flatMap((w) => w.lessonIds)));
    const [lessons, teacherScriptsCount] = await Promise.all([
      lessonIds.length
        ? prisma.lesson.findMany({
            where: { id: { in: lessonIds } },
            orderBy: { order: 'asc' },
            select: {
              id: true, order: true, title: true, level: true, semana: true, sesion: true,
              temaPrincipal: true, duracionMin: true, weekId: true,
              _count: { select: { texts: true, theorySections: true, quickVocab: true, exercises: true } },
            },
          })
        : Promise.resolve([] as Array<{
            id: string; order: number; title: string; level: string; semana: number | null;
            sesion: string | null; temaPrincipal: string | null; duracionMin: number | null;
            weekId: string | null;
            _count: { texts: number; theorySections: number; quickVocab: number; exercises: number };
          }>),
      lessonIds.length
        ? prisma.teacherScript.count({ where: { lessonId: { in: lessonIds } } })
        : Promise.resolve(0),
    ]);

    const weekNumbers = weeks.map((w) => w.weekNumber);
    const topics = matchGrammarTopics(
      weeks.map((w) => `${w.title} ${w.grammarFocus || ''}`).join(' '),
      grammarCatalog
    );

    res.json({
      success: true,
      data: {
        id: semester.id,
        code: semester.code,
        name: semester.name,
        order: semester.order,
        cefrTag: semester.cefrTag,
        levelCode,
        studyLevelId: studyLevel?.id || null,
        calendar: {
          mcerLevel: semester.mcerLevel,
          totalHours: semester.totalHours,
          sessionsPerWeek: semester.sessionsPerWeek,
          hoursPerSession: semester.hoursPerSession,
          startDate: semester.startDate ? semester.startDate.toISOString().slice(0, 10) : null,
          endDate: semester.endDate ? semester.endDate.toISOString().slice(0, 10) : null,
          vacationStart: semester.vacationStart ? semester.vacationStart.toISOString().slice(0, 10) : null,
          vacationEnd: semester.vacationEnd ? semester.vacationEnd.toISOString().slice(0, 10) : null,
          calendarRef: semester.calendarRef,
          effectiveWeeks: weeks.filter((w) => !w.isVacation && w.phase !== 'LEGACY').length,
          vacationWeeks: weeks.filter((w) => w.isVacation).length,
          totalSessions: weeks.reduce((acc, w) => acc + w.sessions.length, 0),
          scheduledHours: weeks.reduce((acc, w) => acc + w.sessions.reduce((s, x) => s + x.durationMinutes, 0), 0) / 60,
          exams: weeks.flatMap((w) => w.sessions.filter((s) => s.type === 'exam').map((s) => ({ weekNumber: w.weekNumber, sessionNumber: s.sessionNumber, examType: s.examType, date: s.date, title: s.title }))),
        },
        skills,
        weeks,
        lessons,
        grammarTopics: topics,
        counts: {
          skills: skills.length,
          weeks: weeks.filter((w) => !w.isVacation && w.phase !== 'LEGACY').length,
          vacationWeeks: weeks.filter((w) => w.isVacation).length,
          lessons: lessons.length,
          textBases: lessons.reduce((acc, l) => acc + l._count.texts, 0),
          teacherScripts: teacherScriptsCount,
          theorySections: lessons.reduce((acc, l) => acc + l._count.theorySections, 0),
          quickVocab: lessons.reduce((acc, l) => acc + l._count.quickVocab, 0),
          exercises: lessons.reduce((acc, l) => acc + l._count.exercises, 0),
        },
        weekNumbers,
      },
    });
  } catch (error) {
    console.error('[planeacion/semestre/:id] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// GET /api/libro-digital?semesterId=...&weekId=...&lessonId=... — docente/director
router.get('/libro-digital', requirePlanningStaff, async (req, res) => {
  try {
    const semesterParam = String(req.query.semesterId || '').trim();
    const weekParam = String(req.query.weekId || '').trim();
    const lessonParam = String(req.query.lessonId || '').trim();

    let targetLessonIds: string[] = [];
    let semesterCtx: Awaited<ReturnType<typeof resolveSemester>> = null;
    let selectedWeek: Awaited<ReturnType<typeof buildWeeks>>[number] | null = null;

    if (semesterParam) {
      semesterCtx = await resolveSemester(semesterParam);
      if (!semesterCtx) return res.status(404).json({ success: false, error: 'Semestre no encontrado' });
    }

    if (lessonParam) {
      targetLessonIds = [lessonParam];
    } else if (weekParam) {
      const [mallaWeek, studyWeek] = await Promise.all([
        prisma.mallaWeek.findUnique({ where: { id: weekParam } }).catch(() => null),
        prisma.studyWeek.findUnique({ where: { id: weekParam }, include: { lessons: { select: { id: true } } } }).catch(() => null),
      ]);
      const numericWeek = toNum(weekParam);
      const levelCode = semesterCtx?.levelCode || mallaWeek?.levelCode || 'S01';
      const studyLevelId = semesterCtx?.studyLevel?.id || studyWeek?.levelId || null;
      const weeks = await buildWeeks(levelCode, studyLevelId);
      selectedWeek = weeks.find((w) =>
        w.mallaWeekId === weekParam || w.studyWeekId === weekParam ||
        (numericWeek !== null && w.weekNumber === numericWeek)
      ) || null;
      targetLessonIds = Array.from(new Set([
        ...(mallaWeek?.lessonIds || []),
        ...(studyWeek?.lessons.map((l) => l.id) || []),
        ...(selectedWeek?.lessonIds || []),
      ]));
    } else if (semesterCtx) {
      const weeks = await buildWeeks(semesterCtx.levelCode, semesterCtx.studyLevel?.id || null);
      targetLessonIds = Array.from(new Set(weeks.flatMap((w) => w.lessonIds)));
    } else {
      const allLessons = await prisma.lesson.findMany({ select: { id: true }, orderBy: { order: 'asc' } });
      targetLessonIds = allLessons.map((l) => l.id);
    }

    const [lessons, grammarCatalog] = await Promise.all([
      targetLessonIds.length
        ? prisma.lesson.findMany({
            where: { id: { in: targetLessonIds } },
            orderBy: { order: 'asc' },
            include: {
              texts: { where: { active: true }, orderBy: { updatedAt: 'desc' } },
              teacherScript: true,
              theorySections: { orderBy: { order: 'asc' } },
              quickVocab: { orderBy: { order: 'asc' } },
              grammarTips: true,
              curriculum: true,
              knowledgeMap: true,
              week: { include: { level: true } },
              mallaWeeks: { select: { id: true, weekNumber: true, levelCode: true, title: true, grammarFocus: true } },
              _count: { select: { exercises: true } },
            },
          })
        : Promise.resolve([]),
      loadGrammarCatalog(),
    ]);

    const formattedLessons = lessons.map((lesson) => {
      const focusText = [
        lesson.temaPrincipal || '',
        lesson.title,
        lesson.week?.ejeTematico || '',
        ...lesson.mallaWeeks.map((w) => `${w.title || ''} ${w.grammarFocus || ''}`),
      ].join(' ');
      const topics = matchGrammarTopics(
        focusText,
        grammarCatalog,
        lesson.knowledgeMap?.grammarTopics || []
      );
      return {
        id: lesson.id,
        order: lesson.order,
        level: lesson.level,
        title: lesson.title,
        description: lesson.description,
        semana: lesson.semana,
        sesion: lesson.sesion,
        temaPrincipal: lesson.temaPrincipal,
        duracionMin: lesson.duracionMin,
        weekId: lesson.weekId,
        semesterId: semesterCtx?.semester.id || null,
        week: lesson.week
          ? {
              id: lesson.week.id,
              weekNumber: lesson.week.weekNumber,
              phase: lesson.week.phase,
              fechas: lesson.week.fechas,
              ejeTematico: lesson.week.ejeTematico,
              unidadLibro: lesson.week.unidadLibro,
              paginas: lesson.week.paginas,
              kpi: lesson.week.kpi,
              horasJson: lesson.week.horasJson,
              levelCode: lesson.week.level.code,
              cefrTag: lesson.week.level.cefrTag,
            }
          : null,
        mallaWeeks: lesson.mallaWeeks,
        texts: lesson.texts,
        teacherScript: lesson.teacherScript,
        theorySections: lesson.theorySections,
        quickVocab: lesson.quickVocab,
        grammarTips: lesson.grammarTips,
        curriculum: lesson.curriculum,
        grammarTopics: topics,
        knowledgeMap: lesson.knowledgeMap
          ? { raw: lesson.knowledgeMap.grammarTopics, vocabTopics: lesson.knowledgeMap.vocabTopics }
          : null,
        exercisesCount: lesson._count.exercises,
      };
    });

    res.json({
      success: true,
      data: {
        filters: { semesterId: semesterParam || null, weekId: weekParam || null, lessonId: lessonParam || null },
        semester: semesterCtx
          ? { id: semesterCtx.semester.id, code: semesterCtx.semester.code, name: semesterCtx.semester.name, cefrTag: semesterCtx.semester.cefrTag, levelCode: semesterCtx.levelCode }
          : null,
        week: selectedWeek,
        lessons: formattedLessons,
        grammarTopics: grammarCatalog,
        counts: {
          lessons: formattedLessons.length,
          texts: formattedLessons.reduce((acc, l) => acc + l.texts.length, 0),
          teacherScripts: formattedLessons.filter((l) => l.teacherScript).length,
          theorySections: formattedLessons.reduce((acc, l) => acc + l.theorySections.length, 0),
          quickVocab: formattedLessons.reduce((acc, l) => acc + l.quickVocab.length, 0),
          grammarTopics: grammarCatalog.length,
          grammarExamples: grammarCatalog.reduce((acc, t) => acc + t.examples.length, 0),
        },
      },
    });
  } catch (error) {
    console.error('[libro-digital] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// GET /api/calificaciones/planeacion/:studentId — docente/director (o alumno sobre sí mismo)
router.get('/calificaciones/planeacion/:studentId', async (req, res) => {
  try {
    const auth = await resolveAuth(req);
    if (!auth) return res.status(401).json({ success: false, error: 'Se requiere sesión o email de usuario' });
    const rawStudent = String(req.params.studentId || '').trim();

    if (auth.role === 'ALUMNO') {
      const student = await resolveStudent(rawStudent);
      if (!student || student.id !== auth.userId) {
        return res.status(403).json({ success: false, error: 'Un alumno solo puede consultar su propio progreso' });
      }
      const context = await buildStudentPlanningContext(student.id);
      if (!context) return res.status(404).json({ success: false, error: 'Alumno no encontrado' });
      return res.json({
        success: true,
        data: {
          ...context,
          planeacion: {
            semesterId: context.planeacion.semesterId,
            code: context.planeacion.code,
            name: context.planeacion.name,
            cefrTag: context.planeacion.cefrTag,
            levelCode: context.planeacion.levelCode,
            weeks: context.planeacion.weeks.map((w) => ({ weekNumber: w.weekNumber, title: w.title, lessonIds: w.lessonIds })),
            lessons: context.planeacion.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order, weekNumber: l.weekNumber })),
          },
        },
      });
    }

    const context = await buildStudentPlanningContext(rawStudent);
    if (!context) return res.status(404).json({ success: false, error: 'Alumno no encontrado' });
    res.json({ success: true, data: context });
  } catch (error) {
    console.error('[calificaciones/planeacion/:studentId] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// POST /api/calificaciones/planeacion/evaluar — calcula calificación alineada a la planeación
router.post('/calificaciones/planeacion/evaluar', requirePlanningStaff, async (req, res) => {
  try {
    const { studentId, groupId, period, persist } = req.body || {};
    if (!studentId) return res.status(400).json({ success: false, error: 'studentId requerido' });
    const context = await buildStudentPlanningContext(String(studentId));
    if (!context) return res.status(404).json({ success: false, error: 'Alumno no encontrado' });

    const { bySkill, totalSubmissions, correctSubmissions, progressEntries, totalLessons } = context.resumen;
    const skillKeys = ['speaking', 'listening', 'reading', 'writing', 'grammar'] as const;
    const scores = {
      speaking: bySkill.SPEAKING?.score10 || 0,
      listening: bySkill.LISTENING?.score10 || 0,
      reading: bySkill.READING?.score10 || 0,
      writing: bySkill.WRITING?.score10 || 0,
      grammar: bySkill.GRAMMAR?.score10 || 0,
    };
    const examsAvg = context.progreso.examResults.length
      ? Number((context.progreso.examResults.reduce((acc, r) => acc + (r.percentage / 10), 0) / context.progreso.examResults.length).toFixed(1))
      : null;
    const skillAvg = skillKeys.reduce((acc, k) => acc + scores[k], 0) / skillKeys.length;
    const finalScore = Number((examsAvg === null ? skillAvg : skillAvg * 0.7 + examsAvg * 0.3).toFixed(2));
    const progressPct = totalLessons ? Math.round((progressEntries / totalLessons) * 100) : 0;
    const riskStatus = finalScore < 6.5 ? 'CRITICAL' : finalScore < 7.6 ? 'WARNING' : 'SAFE';

    const aiBreakdown = {
      planeacion: {
        semesterId: context.planeacion.semesterId,
        semesterCode: context.planeacion.code,
        cefrTag: context.planeacion.cefrTag,
        levelCode: context.planeacion.levelCode,
        weekNumbers: context.planeacion.weeks.map((w) => w.weekNumber),
        lessonIds: context.resumen.aiContext.lessonIds,
      },
      metrics: {
        totalSubmissions,
        correctSubmissions,
        accuracyPct: context.resumen.accuracyPct,
        progressEntries,
        totalLessons,
        progressPct,
        examResultsCount: context.progreso.examResults.length,
      },
      detalle: Object.fromEntries(
        skillKeys.map((k) => [k, `${scores[k]}/10 según ${bySkill[k.toUpperCase()]?.attempts || 0} submissions vinculados a la planeación.`])
      ),
    };

    let saved = false;
    let gradeRecord = null;
    const effectiveGroupId = String(groupId || context.student.groups[0]?.id || '').trim();
    if (persist !== false && effectiveGroupId) {
      const group = await prisma.englishGroup.findUnique({ where: { id: effectiveGroupId } });
      if (group) {
        const per = String(period || 'CURRENT');
        const existing = await prisma.studentGradeRecord.findUnique({
          where: { groupId_studentEmail_period: { groupId: group.id, studentEmail: context.student.email, period: per } },
        });
        const diffs: Record<string, { antes: number | null; despues: number | null }> = {};
        for (const [key, value] of Object.entries({ ...scores, finalScore, progressPct })) {
          const prev = (existing as any)?.[key] ?? null;
          if (prev === null || Math.abs(Number(prev) - Number(value)) >= 0.05) {
            diffs[key] = { antes: prev === null ? null : Number(prev), despues: Number(value) };
          }
        }
        const changed = Object.keys(diffs).length > 0;

        gradeRecord = await prisma.studentGradeRecord.upsert({
          where: { groupId_studentEmail_period: { groupId: group.id, studentEmail: context.student.email, period: per } },
          update: {
            studentUserId: context.student.id,
            studentName: context.student.name,
            speaking: scores.speaking, listening: scores.listening, reading: scores.reading,
            writing: scores.writing, grammar: scores.grammar, finalScore,
            progressPct, riskStatus, aiBreakdown, source: 'AI',
            lastEvaluatedAt: new Date(),
            lastEvaluationBy: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
            lastEvaluationDiffs: changed ? diffs : undefined,
            aiAudit: {
              mode: 'planificacion',
              generatedAt: new Date().toISOString(),
              by: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
              diffs: changed ? diffs : [],
              note: changed ? 'Recálculo con planeación oficial y progreso real.' : 'Sin cambios respecto a la evaluación anterior.',
              previousFinalScore: (existing as any)?.finalScore ?? null,
              aiBreakdown,
              explanation: changed
                ? 'La evaluación se recalcularon sin caché usando la planeación oficial y el progreso real del alumno.'
                : 'No se registraron cambios desde la última evaluación; se reutilizó la propuesta y la auditoría previa.',
              missingEvidence: [],
            },
            consolidatedBy: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
            consolidatedAt: changed ? new Date() : (existing as any)?.consolidatedAt || new Date(),
          },
          create: {
            groupId: group.id,
            studentUserId: context.student.id,
            studentEmail: context.student.email,
            studentName: context.student.name,
            period: per,
            speaking: scores.speaking, listening: scores.listening, reading: scores.reading,
            writing: scores.writing, grammar: scores.grammar, finalScore,
            progressPct, riskStatus, aiBreakdown, source: 'AI',
            lastEvaluatedAt: new Date(),
            lastEvaluationBy: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
            lastEvaluationDiffs: diffs,
            aiAudit: {
              mode: 'planificacion',
              generatedAt: new Date().toISOString(),
              by: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
              diffs,
              note: 'Evaluación inicial alineada a la planeación.',
              aiBreakdown,
              explanation: 'Evaluación inicial generada desde la planeación oficial y el progreso real.',
              missingEvidence: [],
            },
            consolidatedBy: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null,
          },
        });
        saved = true;

        if (!changed) {
          const snapshot = gradeRecord as any;
          gradeRecord = { ...snapshot, finalScore: Number(snapshot.finalScore), aiBreakdown: snapshot.aiBreakdown ?? aiBreakdown, aiAudit: snapshot.aiAudit ?? undefined };
        }
        if (!changed) {
          gradeRecord = await prisma.studentGradeRecord.update({
            where: { id: gradeRecord.id },
            data: { aiBreakdown, aiAudit: { mode: 'planificacion', generatedAt: new Date().toISOString(), by: (req as Request & { planningAuth?: AuthContext }).planningAuth?.email || null, note: 'Sin cambios; auditoría reutilizada.', aiBreakdown, missingEvidence: [] } },
          }).catch(() => gradeRecord);
        }
      }
    }

    res.json({
      ok: true,
      success: true,
      data: {
        student: context.student,
        evaluation: { scores, finalScore, progressPct, riskStatus, aiBreakdown },
saved,
        changed,
        lastEvaluatedAt: (gradeRecord as any)?.lastEvaluatedAt ?? null,
        gradeRecord,
      },
    });
  } catch (error) {
    console.error('[calificaciones/planeacion/evaluar] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// POST /api/calificaciones/examen/evaluar — evalúa el último ExamResult del alumno con contexto de planeación
router.post('/calificaciones/examen/evaluar', requirePlanningStaff, async (req, res) => {
  try {
    const { examResultId, studentId, email, groupId, persist } = req.body || {};
    if (!examResultId && !studentId && !email) {
      return res.status(400).json({ success: false, error: 'examResultId, studentId o email requeridos' });
    }

    const target = examResultId
      ? await prisma.examResult.findUnique({
          where: { id: String(examResultId) },
          include: { exam: { include: { questions: { include: { exercise: { select: { id: true, lessonId: true, skill: true, points: true } } } } } } },
        })
      : null;

    if (!target) {
      const resolved = await resolveStudent(studentId || String(email || ''));
      if (!resolved) return res.status(404).json({ success: false, error: 'Alumno no encontrado' });
      const latest = await prisma.examResult.findFirst({
        where: { userId: resolved.id },
        orderBy: { completedAt: 'desc' },
        include: { exam: { include: { questions: { include: { exercise: { select: { id: true, lessonId: true, skill: true, points: true } } } } } } },
      });
      if (!latest) return res.status(404).json({ success: false, error: 'El alumno no tiene resultados de examen' });
      return evaluateExamResult(latest, groupId, persist === false ? false : true, req);
    }

    return evaluateExamResult(target, groupId, persist === false ? false : true, req);
  } catch (error) {
    console.error('[calificaciones/examen/evaluar] error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

async function evaluateExamResult(
  examResult: any,
  groupId: string | undefined,
  persist: boolean,
  req: Request,
) {
  const context = await buildStudentPlanningContext(examResult.userId);
  if (!context) return { ok: false, error: 'Alumno no encontrado' };

  const exam = examResult.exam;
  const examLessonIds = Array.from(new Set((exam.questions || []).map((q: any) => q.exercise.lessonId)));
  const inContext = examLessonIds.length
    ? context.planeacion.lessons.some((l: any) => examLessonIds.includes(l.id))
    : false;

  const { bySkill, totalSubmissions, correctSubmissions, progressEntries, totalLessons } = context.resumen;
  const skillKeys = ['speaking', 'listening', 'reading', 'writing', 'grammar'] as const;
  const scores = {
    speaking: bySkill.SPEAKING?.score10 || 0,
    listening: bySkill.LISTENING?.score10 || 0,
    reading: bySkill.READING?.score10 || 0,
    writing: bySkill.WRITING?.score10 || 0,
    grammar: bySkill.GRAMMAR?.score10 || 0,
  };
  const examPct = Number(examResult.percentage || 0);
  const skillAvg = skillKeys.reduce((acc, k) => acc + scores[k], 0) / skillKeys.length;
  const finalScore = Number((skillAvg * 0.65 + (examPct / 10) * 0.35).toFixed(2));
  const progressPct = totalLessons ? Math.round((progressEntries / totalLessons) * 100) : 0;
  const riskStatus = finalScore < 6.5 ? 'CRITICAL' : finalScore < 7.6 ? 'WARNING' : 'SAFE';

  const aiBreakdown = {
    planeacion: {
      semesterId: context.planeacion.semesterId,
      semesterCode: context.planeacion.code,
      cefrTag: context.planeacion.cefrTag,
      levelCode: context.planeacion.levelCode,
      weekNumbers: context.planeacion.weeks.map((w: any) => w.weekNumber),
      lessonIds: context.resumen.aiContext.lessonIds,
      examLessonIds,
    },
    metrics: {
      totalSubmissions,
      correctSubmissions,
      accuracyPct: context.resumen.accuracyPct,
      progressEntries,
      totalLessons,
      progressPct,
      examId: exam.id,
      examCode: exam.code,
      examScore: examResult.score,
      examPercentage: examPct,
      examPassed: examResult.passed,
      examInPlaneacion: inContext,
    },
    detalle: Object.fromEntries(
      skillKeys.map((k) => [k, `${scores[k]}/10 según ${bySkill[k.toUpperCase()]?.attempts || 0} submissions vinculados a la planeación.`])
    ),
  };

  const aiAudit = {
    mode: 'evaluacion_examen',
    generatedAt: new Date().toISOString(),
    by: (req as any).planningAuth?.email || null,
    examId: exam.id,
    examResultId: examResult.id,
    aiScore: finalScore,
    aiPercentage: Number(((finalScore / 10) * 100).toFixed(1)),
    passed: finalScore >= 6.5,
    aiBreakdown,
    explanation: `El examen "${exam.title}" se evaluó con contexto de planeación (${context.planeacion.code || 'semestre'}). El resultado del alumno (${examPct}%) se combinó con ${skillAvg.toFixed(1)}/10 de desempeño en habilidad para producir una calificación de ${finalScore}/10.`,
    evidence: {
      examScore: examResult.score,
      examPercentage: examPct,
      examPassed: examResult.passed,
      skillScores: scores,
      submissions: { total: totalSubmissions, correct: correctSubmissions },
      progress: { entries: progressEntries, totalLessons, progressPct },
      inPlaneacion: inContext,
    },
    whatIsMissing: inContext
      ? []
      : ['El examen no está vinculado a las lecciones de la planeación actual; la calificación usa solo desempeño por habilidad.'],
    diffs: [] as Record<string, { antes: number | null; despues: number | null }>,
  };

  const effectiveGroupId = String(groupId || context.student.groups[0]?.id || '').trim();
  let saved = false;
  let changed = false;
  let examResultOut: any = null;

  if (persist && effectiveGroupId) {
    const group = await prisma.englishGroup.findUnique({ where: { id: effectiveGroupId } });
    if (group) {
      const per = 'CURRENT';
      const existing = await prisma.studentGradeRecord.findUnique({
        where: { groupId_studentEmail_period: { groupId: group.id, studentEmail: context.student.email, period: per } },
      });
      const diffs: Record<string, { antes: number | null; despues: number | null }> = {};
      for (const [key, value] of Object.entries({ ...scores, finalScore, progressPct })) {
        const prev = (existing as any)?.[key] ?? null;
        if (prev === null || Math.abs(Number(prev) - Number(value)) >= 0.05) {
          diffs[key] = { antes: prev === null ? null : Number(prev), despues: Number(value) };
        }
      }
      changed = Object.keys(diffs).length > 0;

      aiAudit.diffs = Object.values(diffs);
      examResultOut = await prisma.studentGradeRecord.upsert({
        where: { groupId_studentEmail_period: { groupId: group.id, studentEmail: context.student.email, period: per } },
        update: {
          studentUserId: context.student.id,
          studentName: context.student.name,
          speaking: scores.speaking, listening: scores.listening, reading: scores.reading,
          writing: scores.writing, grammar: scores.grammar, finalScore,
          progressPct, riskStatus, aiBreakdown, source: 'AI',
          lastEvaluatedAt: new Date(),
          lastEvaluationBy: (req as any).planningAuth?.email || null,
          lastEvaluationDiffs: changed ? diffs : undefined,
          aiAudit,
          consolidatedBy: (req as any).planningAuth?.email || null,
          consolidatedAt: changed ? new Date() : (existing as any)?.consolidatedAt || new Date(),
        },
        create: {
          groupId: group.id,
          studentUserId: context.student.id,
          studentEmail: context.student.email,
          studentName: context.student.name,
          period: per,
          speaking: scores.speaking, listening: scores.listening, reading: scores.reading,
          writing: scores.writing, grammar: scores.grammar, finalScore,
          progressPct, riskStatus, aiBreakdown, source: 'AI',
          lastEvaluatedAt: new Date(),
          lastEvaluationBy: (req as any).planningAuth?.email || null,
          lastEvaluationDiffs: diffs,
          aiAudit,
          consolidatedBy: (req as any).planningAuth?.email || null,
        },
      });
      saved = true;
      if (!changed) {
        examResultOut = { ...examResultOut, finalScore, aiAudit: { ...aiAudit, note: 'Sin cambios respecto a la última evaluación; se reutilizó la propuesta y auditoría previa.' } };
      }
    }
  }

  return {
    ok: true,
    success: true,
    data: {
      examResultId: examResult.id,
      exam: { id: exam.id, title: exam.title, code: exam.code },
      student: context.student,
      evaluation: { scores, finalScore, percentage: examPct, passed: finalScore >= 6.5, riskStatus, aiBreakdown },
      saved,
      changed,
      examResult: examResultOut || null,
      audit: aiAudit,
    },
  };
}

export default router;
