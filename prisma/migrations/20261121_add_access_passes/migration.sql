CREATE TABLE "AccessPass" (
    "id" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "label" TEXT,
    "roleGranted" "Role" NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "maxUses" INTEGER NOT NULL,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdByEmail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccessPass_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PassGrant" (
    "id" TEXT NOT NULL,
    "passId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "userId" TEXT,
    "accessExpiresAt" TIMESTAMP(3) NOT NULL,
    "redeemedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "PassGrant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AccessPass_codeHash_key" ON "AccessPass"("codeHash");
CREATE INDEX "AccessPass_createdByEmail_idx" ON "AccessPass"("createdByEmail");
CREATE INDEX "AccessPass_expiresAt_idx" ON "AccessPass"("expiresAt");
CREATE UNIQUE INDEX "PassGrant_passId_email_key" ON "PassGrant"("passId", "email");
CREATE INDEX "PassGrant_email_idx" ON "PassGrant"("email");

ALTER TABLE "PassGrant" ADD CONSTRAINT "PassGrant_passId_fkey" FOREIGN KEY ("passId") REFERENCES "AccessPass"("id") ON DELETE CASCADE ON UPDATE CASCADE;
