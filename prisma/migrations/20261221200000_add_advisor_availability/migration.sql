CREATE TABLE "AdvisorAvailability" (
    "id" TEXT NOT NULL,
    "docenteEmail" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "hora" TEXT NOT NULL,
    "plataforma" TEXT NOT NULL DEFAULT 'GOOGLE_MEET',
    "lugar" TEXT NOT NULL DEFAULT '',
    "duracionMinutos" INTEGER NOT NULL DEFAULT 45,
    "maxAlumnosPorSlot" INTEGER NOT NULL DEFAULT 1,
    "anticipacionHorasMin" INTEGER NOT NULL DEFAULT 24,
    "estado" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdvisorAvailability_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdvisorAvailability_docenteEmail_estado_idx" ON "AdvisorAvailability"("docenteEmail", "estado");
CREATE INDEX "AdvisorAvailability_docenteEmail_dia_idx" ON "AdvisorAvailability"("docenteEmail", "dia");
