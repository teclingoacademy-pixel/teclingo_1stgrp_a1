-- AlterTable
ALTER TABLE "Task" ADD COLUMN "value" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN "deliveryPercentage" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN "explanation" TEXT,
ADD COLUMN "activityType" TEXT,
ADD COLUMN "weekNumber" INTEGER,
ADD COLUMN "semesterCode" TEXT,
ADD COLUMN "moduleCode" TEXT,
ADD COLUMN "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "aiPrompt" TEXT,
ADD COLUMN "aiResponse" TEXT;

-- CreateTable
CREATE TABLE "TaskCompletion" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "studentEmail" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TaskCompletion_taskId_studentEmail_key" ON "TaskCompletion"("taskId", "studentEmail");

-- CreateIndex
CREATE INDEX "TaskCompletion_studentEmail_idx" ON "TaskCompletion"("studentEmail");

-- AddForeignKey
ALTER TABLE "TaskCompletion" ADD CONSTRAINT "TaskCompletion_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;
