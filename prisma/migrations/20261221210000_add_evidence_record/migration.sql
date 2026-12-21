CREATE TABLE "EvidenceRecord" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL DEFAULT '',
    "tipo" TEXT NOT NULL DEFAULT 'docente_clase',
    "grupoId" TEXT NOT NULL DEFAULT '',
    "fecha" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileId" TEXT NOT NULL DEFAULT '',
    "mimeType" TEXT NOT NULL DEFAULT 'image/jpeg',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EvidenceRecord_grupoId_fecha_idx" ON "EvidenceRecord"("grupoId", "fecha");
CREATE INDEX "EvidenceRecord_email_idx" ON "EvidenceRecord"("email");
