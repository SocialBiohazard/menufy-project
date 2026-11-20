ALTER TABLE "Operator" ADD COLUMN "agencyManaged" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "OperatorPasswordLink" (
    "operatorId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OperatorPasswordLink_pkey" PRIMARY KEY ("operatorId"),
    CONSTRAINT "OperatorPasswordLink_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "OperatorPasswordLink_tokenHash_key" ON "OperatorPasswordLink"("tokenHash");
