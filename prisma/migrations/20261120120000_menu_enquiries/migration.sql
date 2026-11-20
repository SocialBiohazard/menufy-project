CREATE TABLE "MenuEnquiry" (
    "id" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "business" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MenuEnquiry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MenuEnquiry_fingerprint_key" ON "MenuEnquiry"("fingerprint");
CREATE INDEX "MenuEnquiry_createdAt_idx" ON "MenuEnquiry"("createdAt");
