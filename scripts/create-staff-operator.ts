import "dotenv/config";

import { hashPassword, passwordValidationError } from "../lib/auth-password";
import { isOperatorEmail } from "../lib/operator-access";
import { prisma } from "../lib/prisma";

// Creates (or resets the password of) an agency staff admin: full dashboard access,
// but cannot manage other admins. Same account type as Settings > "Create setup link".
// Pass the password via OPERATOR_PASSWORD so it never appears in shell history:
// OPERATOR_PASSWORD="..." npx tsx scripts/create-staff-operator.ts staff@example.com
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const password = process.env.OPERATOR_PASSWORD;
  if (!email || !password) {
    console.error("Usage: set OPERATOR_PASSWORD, then run npx tsx scripts/create-staff-operator.ts <email>");
    process.exitCode = 1;
    return;
  }
  if (isOperatorEmail(email)) {
    console.error("That email is an agency owner; use create-operator instead.");
    process.exitCode = 1;
    return;
  }
  const validationError = passwordValidationError(password);
  if (validationError) {
    console.error(validationError);
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(password);
  const operator = await prisma.operator.upsert({
    where: { email },
    create: { email, passwordHash, agencyManaged: true },
    update: { passwordHash, agencyManaged: true, isActive: true, sessions: { deleteMany: {} } },
    select: { email: true },
  });
  console.log(`Staff admin ready: ${operator.email}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
