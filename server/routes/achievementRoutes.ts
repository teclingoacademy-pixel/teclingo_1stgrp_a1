import { Router, Request, Response } from 'express';
import { prisma } from '../../src/lib/prisma';

const router = Router();

async function getRoleByEmail(email: string) {
  if (!email) return null;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    select: { id: true, email: true, role: true },
  });
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    roleEs: user.role === 'ADMIN' ? 'DIRECTOR' : user.role === 'TEACHER' ? 'DOCENTE' : 'ALUMNO',
  };
}

async function getInstitutionCodeByEmail(email: string): Promise<string | null> {
  if (!email) return null;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    include: { directorProfile: true, teacherProfile: true, studentProfile: true },
  });
  if (!user) return null;
  return (
    user.directorProfile?.institutionCode ||
    user.teacherProfile?.institutionCode ||
    user.studentProfile?.institutionCode ||
    null
  );
}

function mapAchievement(record: any) {
  return {
    id: record.id,
    category: record.category || 'STUDENT',
    title: record.title,
    description: record.description || '',
    value: record.value || '',
    iconName: record.iconName || record.icon || 'Award',
    accent: record.accent || 'green',
    isLeader: Boolean(record.isLeader),
    studentName: record.studentName || record.user?.name || record.user?.email || '',
    studentEmail: record.user?.email || '',
    grantedByEmail: record.grantedByEmail || '',
    createdAt: record.unlockedAt ? new Date(record.unlockedAt).toISOString() : '',
    revokedAt: record.revokedAt ? new Date(record.revokedAt).toISOString() : null,
  };
}

router.get('/achievements', async (req: Request, res: Response) => {
  try {
    const email = String(req.query.email || '').toLowerCase().trim();
    const all = req.query.all === '1' || req.query.all === 'true';
    const where: any = { revokedAt: null };

    if (!all) {
      if (!email) return res.status(400).json({ success: false, error: 'email requerido' });
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (!user) return res.json({ success: true, data: [] });
      where.userId = user.id;
    }

    const records = await prisma.achievement.findMany({
      where,
      include: { user: { select: { email: true, name: true } } },
      orderBy: { unlockedAt: 'desc' },
    });

    res.json({ success: true, data: records.map(mapAchievement) });
  } catch (error) {
    console.error('[achievements/get] Error:', error);
    res.status(500).json({ success: false, error: 'Error interno' });
  }
});

router.post('/achievements', async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const studentEmail = String(body.studentEmail || '').toLowerCase().trim();
    const grantedByEmail = String(body.grantedByEmail || '').toLowerCase().trim();

    if (!studentEmail || !body.title) {
      return res.status(400).json({ success: false, error: 'studentEmail y title requeridos' });
    }

    const granter = await getRoleByEmail(grantedByEmail);
    if (!granter || (granter.roleEs !== 'DOCENTE' && granter.roleEs !== 'DIRECTOR')) {
      return res.status(403).json({ success: false, error: 'solo_docente_o_director_puede_otorgar' });
    }

    const student = await prisma.user.findUnique({
      where: { email: studentEmail },
      select: { id: true, email: true, name: true },
    });
    if (!student) return res.status(404).json({ success: false, error: 'estudiante_no_encontrado' });

    const record = await prisma.achievement.create({
      data: {
        userId: student.id,
        title: String(body.title).toUpperCase(),
        description: String(body.description || ''),
        value: String(body.value || 'SABER PRO').toUpperCase(),
        iconName: String(body.iconName || 'Award'),
        category: String(body.category || 'STUDENT'),
        accent: String(body.accent || 'green'),
        isLeader: Boolean(body.isLeader),
        studentName: student.name || student.email,
        grantedByEmail: granter.email,
      },
      include: { user: { select: { email: true, name: true } } },
    });

    // Publicar felicitación en el calendario institucional (visible para el alumno)
    try {
      const inst = (await getInstitutionCodeByEmail(granter.email)) || (await getInstitutionCodeByEmail(student.email));
      if (inst) {
        const now = new Date();
        const studentLabel = student.name || student.email;
        await prisma.calendarEvent.create({
          data: {
            day: now.getDate(),
            month: now.getMonth() + 1,
            year: now.getFullYear(),
            title: `FELICITACIÓN: ${String(body.title).toUpperCase()}`,
            type: 'TECLINGO',
            description: `Reconocimiento otorgado a ${studentLabel}: ${String(body.description || '')}`.slice(0, 500),
            time: '',
            visibility: 'ALUMNO,DOCENTE',
            createdBy: granter.email,
            institutionCode: inst,
          },
        });
      }
    } catch (calErr) {
      console.warn('[achievements/create] No se pudo publicar en calendario:', calErr);
    }

    res.json({ success: true, data: mapAchievement(record) });
  } catch (error) {
    console.error('[achievements/create] Error:', error);
    res.status(500).json({ success: false, error: 'Error interno' });
  }
});

router.delete('/achievements/:id', async (req: Request, res: Response) => {
  try {
    const grantedByEmail = String((req.body || {}).grantedByEmail || '').toLowerCase().trim();
    const granter = await getRoleByEmail(grantedByEmail);
    if (!granter || (granter.roleEs !== 'DOCENTE' && granter.roleEs !== 'DIRECTOR')) {
      return res.status(403).json({ success: false, error: 'solo_docente_o_director_puede_revocar' });
    }

    await prisma.achievement.update({
      where: { id: req.params.id },
      data: { revokedAt: new Date() },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('[achievements/revoke] Error:', error);
    res.status(500).json({ success: false, error: 'Error interno' });
  }
});

export default router;
