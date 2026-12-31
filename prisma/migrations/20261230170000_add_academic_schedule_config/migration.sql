ALTER TABLE "DirectorProfile"
ADD COLUMN "academicScheduleConfig" JSONB;

ALTER TABLE "EnglishGroup"
ADD COLUMN "room" TEXT,
ADD COLUMN "recesoInicio" TEXT,
ADD COLUMN "recesoFin" TEXT,
ADD COLUMN "sesionesPorDia" INTEGER;
