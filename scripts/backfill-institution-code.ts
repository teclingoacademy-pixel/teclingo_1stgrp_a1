/**
 * backfill-institution-code.ts
 * Asigna institutionCode + directorEmail a los StudentProfile/TeacherProfile
 * que quedaron huérfanos por el bug del registro con Google.
 */
import { prisma } from '../src/lib/prisma';

async function main() {
  const directors = await prisma.directorProfile.findMany({
    include: { user: { select: { email: true } } },
  });
  const validDirectors = directors.filter(d => d.institutionCode);

  if (!validDirectors.length) {
    console.error('No hay directores con institutionCode. Abortando.');
    return;
  }

  let studentCount = 0;
  let teacherCount = 0;

  // Si el vínculo ya conserva directorEmail, restaura el código de ese director.
  // Solo se usa el director único como fallback para perfiles huérfanos.
  const orphanFallback = validDirectors.length === 1 ? validDirectors[0] : null;

  const studentProfiles = await prisma.studentProfile.findMany({
    where: { OR: [{ institutionCode: null }, { institutionCode: '' }] },
  });
  for (const profile of studentProfiles) {
    const linked = profile.directorEmail
      ? validDirectors.find(d => d.user.email.toLowerCase() === profile.directorEmail!.toLowerCase())
      : orphanFallback;
    if (!linked?.institutionCode) continue;
    await prisma.studentProfile.update({
      where: { id: profile.id },
      data: { institutionCode: linked.institutionCode, directorEmail: linked.user.email },
    });
    studentCount++;
  }

  const teacherProfiles = await prisma.teacherProfile.findMany({
    where: { OR: [{ institutionCode: null }, { institutionCode: '' }] },
  });
  for (const profile of teacherProfiles) {
    const linked = profile.directorEmail
      ? validDirectors.find(d => d.user.email.toLowerCase() === profile.directorEmail!.toLowerCase())
      : orphanFallback;
    if (!linked?.institutionCode) continue;
    await prisma.teacherProfile.update({
      where: { id: profile.id },
      data: { institutionCode: linked.institutionCode, directorEmail: linked.user.email },
    });
    teacherCount++;
  }

  console.log(`StudentProfile actualizados: ${studentCount}`);
  console.log(`TeacherProfile actualizados: ${teacherCount}`);

  console.log('Backfill completo');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());