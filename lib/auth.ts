import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasOperatorAccess, isOperatorEmail } from "@/lib/operator-access";

export const SESSION_COOKIE = "menuapp_session";
const SESSION_DAYS = 30;

function sessionHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionCookieOptions(expires?: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(expires ? { expires } : {}),
  };
}

export async function createOperatorSession(operatorId: string, passwordHash: string): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    // Serialize session creation with password changes and suspension.
    const [operator] = await tx.$queryRaw<Array<{
      email: string; isActive: boolean; agencyManaged: boolean; passwordHash: string;
    }>>`SELECT "email", "isActive", "agencyManaged", "passwordHash" FROM "Operator" WHERE "id" = ${operatorId} FOR UPDATE`;
    if (!operator || !hasOperatorAccess(operator) || operator.passwordHash !== passwordHash) return false;
    await tx.operatorSession.create({ data: { operatorId, tokenHash: sessionHash(token), expiresAt } });
    return true;
  });
  if (!created) return false;

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return true;
}

export async function deleteOperatorSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.operatorSession
      .deleteMany({ where: { tokenHash: sessionHash(token) } })
      .catch(() => undefined);
  }
  cookieStore.set(SESSION_COOKIE, "", {
    ...sessionCookieOptions(new Date(0)),
    maxAge: 0,
  });
}

/** Current explicitly allowlisted, active operator, or null. */
export async function getOperator() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.operatorSession.findUnique({
    where: { tokenHash: sessionHash(token) },
    include: { operator: true },
  });

  if (
    !session ||
    session.expiresAt <= new Date() ||
    !hasOperatorAccess(session.operator)
  ) {
    return null;
  }

  return {
    id: session.operator.id,
    email: session.operator.email,
    isOwner: isOperatorEmail(session.operator.email),
    sessionId: session.id,
  };
}

/** Require an explicitly allowlisted operator; redirect to sign-in otherwise. */
export async function requireOperator() {
  const operator = await getOperator();
  if (!operator) redirect("/login");
  return operator;
}
