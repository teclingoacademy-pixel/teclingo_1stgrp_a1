import { Router, Request, Response } from 'express';
import type { PrismaClient } from '../../src/generated/prisma/client';
import type { Role } from '../../src/generated/prisma/enums';
import { prisma } from '../../src/lib/prisma';
import { createSessionToken, generatePassCode, hashPassCode, isSuperAdminEmail } from './authSession';

interface AuthedRequest extends Request {
  auth?: { email: string; role: string | null };
}

const PASS_ROLES: Role[] = ['STUDENT', 'TEACHER', 'ADMIN'];

function normalizeEmail(value: unknown): string {
  return String(value || '').toLowerCase().trim();
}

function roleToUi(role: Role): string {
  if (role === 'ADMIN') return 'DIRECTOR';
  if (role === 'TEACHER') return 'DOCENTE';
  return 'ALUMNO';
}

function addDays(days: number): Date {
  return new Date(Date.now() + Math.max(1, Math.min(365, days)) * 86400000);
}

function passBaseUrl(req: Request): string {
  const configured = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  return String(req.headers.origin || '').trim().replace(/\/+$/, '');
}

function passStatus(pass: { expiresAt: Date; revokedAt: Date | null; uses: number; maxUses: number }) {
  if (pass.revokedAt) return 'REVOCADO';
  if (pass.uses >= pass.maxUses) return 'AGOTADO';
  if (pass.expiresAt.getTime() <= Date.now()) return 'EXPIRADO';
  return 'ACTIVO';
}

export function createPassRouter(prisma: PrismaClient): Router {
  const router = Router();

  router.get('/passes/status', async (req: Request, res: Response) => {
    const email = normalizeEmail(req.query.email);
    if (!email) return res.json({ ok: true, isSuperAdmin: false, hasActivePass: false });
    const isSuperAdmin = isSuperAdminEmail(email);
    if (isSuperAdmin) {
      return res.json({ ok: true, isSuperAdmin: true, hasActivePass: true });
    }
    const grant = await prisma.passGrant.findFirst({
      where: { email, revokedAt: null, accessExpiresAt: { gt: new Date() } },
      orderBy: { accessExpiresAt: 'desc' },
    });
    res.json({
      ok: true,
      isSuperAdmin: false,
      hasActivePass: Boolean(grant),
      accessExpiresAt: grant?.accessExpiresAt || null,
    });
  });

  router.post('/passes/validate', async (req: Request, res: Response) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ ok: false, error: 'Código requerido' });
    const pass = await prisma.accessPass.findUnique({ where: { codeHash: hashPassCode(code) } });
    if (!pass) return res.status(404).json({ ok: false, error: 'Código no válido' });
    const status = passStatus(pass);
    if (status !== 'ACTIVO') return res.status(410).json({ ok: false, error: `Pase ${status.toLowerCase()}` });
    res.json({
      ok: true,
      role: pass.roleGranted,
      roleUi: roleToUi(pass.roleGranted),
      durationDays: pass.durationDays,
      expiresAt: pass.expiresAt,
      usesLeft: pass.maxUses - pass.uses,
      label: pass.label,
    });
  });

  router.post('/passes/redeem', async (req: Request, res: Response) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const email = normalizeEmail(req.body?.email);
    const name = String(req.body?.name || '').trim();
    if (!code || !email) return res.status(400).json({ ok: false, error: 'Código y email son obligatorios' });
    if (isSuperAdminEmail(email)) return res.status(403).json({ ok: false, error: 'Esta cuenta no puede usar pases' });

    const pass = await prisma.accessPass.findUnique({ where: { codeHash: hashPassCode(code) } });
    if (!pass) return res.status(404).json({ ok: false, error: 'Código no válido' });
    const status = passStatus(pass);
    if (status !== 'ACTIVO') return res.status(410).json({ ok: false, error: `Pase ${status.toLowerCase()}` });

    const claimed = await prisma.accessPass.updateMany({
      where: { id: pass.id, revokedAt: null, uses: { lt: pass.maxUses }, expiresAt: { gt: new Date() } },
      data: { uses: { increment: 1 } },
    });
    if (claimed.count === 0) return res.status(409).json({ ok: false, error: 'El pase ya no tiene usos disponibles' });

    const existing = await prisma.user.findUnique({ where: { email } });
    const user = existing
      ? await prisma.user.update({
          where: { email },
          data: { role: pass.roleGranted, name: name || existing.name, active: true, lastAccess: new Date() },
        })
      : await prisma.user.create({
          data: {
            email,
            name: name || email.split('@')[0]!.toUpperCase(),
            role: pass.roleGranted,
            password: null,
            metodo: 'pass',
            lastAccess: new Date(),
          },
        });

    if (pass.roleGranted === 'ADMIN') {
      await prisma.directorProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      });
    } else if (pass.roleGranted === 'TEACHER') {
      const teacher = await prisma.teacherProfile.findUnique({ where: { userId: user.id } });
      await prisma.teacherProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: {
          userId: user.id,
          idEmpleado: teacher?.idEmpleado || `DOC-${String(user.id.length).padStart(3, '0')}`,
        },
      });
    } else {
      await prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      });
    }

    await prisma.passGrant.upsert({
      where: { passId_email: { passId: pass.id, email } },
      update: { accessExpiresAt: pass.expiresAt, revokedAt: null, redeemedAt: new Date(), userId: user.id },
      create: { passId: pass.id, email, userId: user.id, accessExpiresAt: pass.expiresAt },
    });

    await prisma.userActivity.create({
      data: {
        userId: user.id,
        eventType: existing ? 'pass_renewed' : 'pass_redeemed',
        eventData: { passId: pass.id, role: pass.roleGranted, campaign: pass.label },
      },
    });

    const token = createSessionToken(email, pass.roleGranted, true);
    res.json({
      ok: true,
      code: 'pass_redeemed',
      token,
      isSuperAdmin: false,
      perfil: {
        id: user.id,
        email: user.email,
        name: user.name,
        rol: pass.roleGranted,
        rolUi: roleToUi(pass.roleGranted),
        access_expires_at: pass.expiresAt,
      },
    });
  });

  router.use('/passes/admin', (req: AuthedRequest, res: Response, next) => {
    if (!isSuperAdminEmail(req.auth?.email)) {
      return res.status(403).json({ ok: false, error: 'Solo super administradores' });
    }
    next();
  });

  router.get('/passes/admin', async (_req: Request, res: Response) => {
    const passes = await prisma.accessPass.findMany({
      orderBy: { createdAt: 'desc' },
      include: { grants: { select: { email: true, redeemedAt: true, accessExpiresAt: true } } },
    });
    res.json({
      ok: true,
      data: passes.map((pass) => ({
        id: pass.id,
        label: pass.label,
        role: pass.roleGranted,
        roleUi: roleToUi(pass.roleGranted),
        durationDays: pass.durationDays,
        maxUses: pass.maxUses,
        uses: pass.uses,
        expiresAt: pass.expiresAt,
        revokedAt: pass.revokedAt,
        status: passStatus(pass),
        createdByEmail: pass.createdByEmail,
        createdAt: pass.createdAt,
        grants: pass.grants,
      })),
    });
  });

  router.post('/passes/admin', async (req: AuthedRequest, res: Response) => {
    const role = String(req.body?.role || 'STUDENT').toUpperCase() as Role;
    const durationDays = Number(req.body?.durationDays || 7);
    const maxUses = Number(req.body?.maxUses || 1);
    const label = String(req.body?.label || '').trim().slice(0, 120) || null;
    if (!PASS_ROLES.includes(role)) return res.status(400).json({ ok: false, error: 'Rol no permitido' });
    if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
      return res.status(400).json({ ok: false, error: 'Los días deben estar entre 1 y 365' });
    }
    if (!Number.isInteger(maxUses) || maxUses < 1 || maxUses > 1000) {
      return res.status(400).json({ ok: false, error: 'Los usos deben estar entre 1 y 1000' });
    }

    const code = generatePassCode();
    const pass = await prisma.accessPass.create({
      data: {
        codeHash: hashPassCode(code),
        label,
        roleGranted: role,
        durationDays,
        maxUses,
        expiresAt: addDays(durationDays),
        createdByEmail: req.auth!.email,
      },
    });

    const adminUser = await prisma.user.findUnique({
      where: { email: req.auth!.email },
      select: { id: true },
    });
    if (adminUser) {
      await prisma.userActivity.create({
        data: {
          userId: adminUser.id,
          eventType: 'pass_created',
          eventData: { passId: pass.id, role, durationDays, maxUses, label },
        },
      });
    }

    res.status(201).json({
      ok: true,
      pass: {
        id: pass.id,
        code,
        link: `${passBaseUrl(req)}/?pass=${encodeURIComponent(code)}`,
        role,
        roleUi: roleToUi(role),
        durationDays,
        maxUses,
        expiresAt: pass.expiresAt,
        label: pass.label,
      },
    });
  });

  router.post('/passes/admin/:id/revoke', async (req: Request, res: Response) => {
    const pass = await prisma.accessPass.update({
      where: { id: String(req.params.id) },
      data: { revokedAt: new Date() },
    });
    await prisma.passGrant.updateMany({
      where: { passId: pass.id },
      data: { revokedAt: new Date() },
    });
    res.json({ ok: true, status: 'REVOCADO' });
  });

  router.post('/passes/admin/:id/extend', async (req: Request, res: Response) => {
    const days = Number(req.body?.days || 7);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({ ok: false, error: 'Días inválidos' });
    }
    const current = await prisma.accessPass.findUnique({ where: { id: String(req.params.id) } });
    if (!current) return res.status(404).json({ ok: false, error: 'Pase no encontrado' });
    const base = current.expiresAt.getTime() > Date.now() ? current.expiresAt : new Date();
    const expiresAt = new Date(base.getTime() + days * 86400000);
    await prisma.accessPass.update({ where: { id: current.id }, data: { expiresAt, revokedAt: null } });
    await prisma.passGrant.updateMany({
      where: { passId: current.id },
      data: { accessExpiresAt: expiresAt, revokedAt: null },
    });
    res.json({ ok: true, expiresAt });
  });

  return router;
}
