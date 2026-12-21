CREATE TABLE "StudentGradeRecord" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "studentUserId" TEXT,
    "studentEmail" TEXT NOT NULL,
    "studentName" TEXT,
    "period" TEXT NOT NULL DEFAULT 'CURRENT',
    "speaking" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "listening" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reading" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "writing" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "grammar" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "finalScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "attendancePct" INTEGER NOT NULL DEFAULT 0,
    "progressPct" INTEGER NOT NULL DEFAULT 0,
    "riskStatus" TEXT NOT NULL DEFAULT 'SAFE',
    "aiBreakdown" JSONB,
    "source" TEXT NOT NULL DEFAULT 'AI',
    "consolidatedBy" TEXT,
    "consolidatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentGradeRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StudentGradeRecord_groupId_studentEmail_period_key" ON "StudentGradeRecord"("groupId", "studentEmail", "period");
CREATE INDEX "StudentGradeRecord_groupId_period_idx" ON "StudentGradeRecord"("groupId", "period");
CREATE INDEX "StudentGradeRecord_studentEmail_idx" ON "StudentGradeRecord"("studentEmail");

ALTER TABLE "StudentGradeRecord" ADD CONSTRAINT "StudentGradeRecord_groupId_fkey"
  FOREIGN KEY ("groupId") REFERENCES "EnglishGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StudentGradeRecord" ADD CONSTRAINT "StudentGradeRecord_studentUserId_fkey"
  FOREIGN KEY ("studentUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
