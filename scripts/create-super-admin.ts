import 'dotenv/config';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = String(process.argv[2] || '').toLowerCase().trim();
  const password = String(process.argv[3] || '');
  if (!email || !password) {
    throw new Error('Uso: npm run admin:create -- correo@empresa.com contraseña');
  }
  const whitelist = (process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (!whitelist.includes(email)) {
    throw new Error('El correo debe estar en SUPER_ADMIN_EMAILS del .env');
  }

  const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
  const user = await prisma.user.upsert({
    where: { email },
    update: { password: passwordHash, role: 'ADMIN', active: true, metodo: 'super_admin' },
    create: { email, name: 'SUPER ADMIN', password: passwordHash, role: 'ADMIN', active: true, metodo: 'super_admin' },
  });
  await prisma.directorProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });
  console.log(`Super admin listo: ${user.email}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
