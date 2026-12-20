CREATE TABLE IF NOT EXISTS "Achievement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "iconName" TEXT,
    "category" TEXT NOT NULL DEFAULT 'STUDENT',
    "value" TEXT,
    "accent" TEXT NOT NULL DEFAULT 'green',
    "isLeader" BOOLEAN NOT NULL DEFAULT false,
    "studentName" TEXT,
    "grantedByEmail" TEXT,
    "revokedAt" TIMESTAMP(3),
    "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "icon" TEXT;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "iconName" TEXT;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'STUDENT';
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "value" TEXT;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "accent" TEXT NOT NULL DEFAULT 'green';
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "isLeader" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "studentName" TEXT;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "grantedByEmail" TEXT;
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "revokedAt" TIMESTAMP(3);
ALTER TABLE "Achievement" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX IF NOT EXISTS "Achievement_userId_idx" ON "Achievement"("userId");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'Achievement_userId_fkey'
    ) THEN
        ALTER TABLE "Achievement"
        ADD CONSTRAINT "Achievement_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
