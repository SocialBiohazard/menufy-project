"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireOperator } from "@/lib/auth";
import { hashPassword, passwordValidationError, verifyPassword } from "@/lib/auth-password";
import { isOperatorEmail } from "@/lib/operator-access";
import { operatorLinkHash, isOperatorLinkToken, OPERATOR_LINK_LIFETIME_MS } from "@/lib/operator-password-link";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/lib/login-rate-limit";
import { prisma } from "@/lib/prisma";

export type OperatorSettingsResult = { error?: string; message?: string; link?: string };

const settingsPath = "/dashboard/settings";
const passwordError = "Use 10 to 128 characters for the new password.";
const expiredLink = "This link is invalid or expired.";
const unavailableAccount = "This staff account is unavailable.";
const staleCredentials = "Account details changed. Try again.";

type Actor = { id: string; email: string };
async function audit(tx: Prisma.TransactionClient, actor: Actor, action: string, entityId: string) {
  await tx.auditLog.create({
    data: { actorType: "OPERATOR", actorId: actor.id, actorEmail: actor.email, action, entityType: "OperatorAccount", entityId },
  });
}

async function authenticate(actor: Actor, value: FormDataEntryValue | null) {
  const key = "operator-settings:" + actor.id;
  if (isLoginBlocked(key) || typeof value !== "string" || value.length > 128) return null;
  const record = await prisma.operator.findUnique({ where: { id: actor.id } });
  if (!record?.isActive || !(await verifyPassword(value, record.passwordHash))) {
    recordLoginFailure(key);
    return null;
  }
  clearLoginFailures(key);
  return record.passwordHash;
}

function nextPassword(form: FormData) {
  const value = form.get("newPassword");
  if (typeof value !== "string" || passwordValidationError(value)) return null;
  return value === form.get("confirmPassword") ? value : null;
}

export async function changeOperatorPassword(_: OperatorSettingsResult, form: FormData): Promise<OperatorSettingsResult> {
  const actor = await requireOperator();
  const password = nextPassword(form);
  if (!password) return { error: passwordError + " Passwords must match." };

  const currentHash = await authenticate(actor, form.get("currentPassword"));
  if (!currentHash) return { error: "Check your current password or try again later." };
  const passwordHash = await hashPassword(password);

  const changed = await prisma.$transaction(async (tx) => {
    const result = await tx.operator.updateMany({
      where: { id: actor.id, passwordHash: currentHash, isActive: true },
      data: { passwordHash },
    });
    if (!result.count) return false;
    await tx.operatorSession.deleteMany({ where: { operatorId: actor.id, id: { not: actor.sessionId } } });
    await tx.operatorPasswordLink.deleteMany({ where: { operatorId: actor.id } });
    await audit(tx, actor, "Password changed", actor.id);
    return true;
  });

  if (!changed) return { error: staleCredentials };
  revalidatePath(settingsPath);
  return { message: "Password changed. Other sessions were signed out." };
}

export async function revokeOtherOperatorSessions(): Promise<OperatorSettingsResult> {
  const actor = await requireOperator();
  await prisma.$transaction(async (tx) => {
    await tx.operatorSession.deleteMany({ where: { operatorId: actor.id, id: { not: actor.sessionId } } });
    await audit(tx, actor, "Other sessions signed out", actor.id);
  });
  revalidatePath(settingsPath);
  return { message: "Other sessions signed out." };
}

export async function manageOperator(_: OperatorSettingsResult, form: FormData): Promise<OperatorSettingsResult> {
  const actor = await requireOperator();
  if (!actor.isOwner) return { error: "Only agency owners can manage staff accounts." };
  const operation = z.enum(["invite", "reset", "suspend", "restore"]).safeParse(form.get("operation"));
  const email = z.string().trim().toLowerCase().pipe(z.email()).safeParse(form.get("email"));
  if (!operation.success || !email.success || email.data === actor.email || isOperatorEmail(email.data)) {
    return { error: "Enter a valid staff email." };
  }

  const currentHash = await authenticate(actor, form.get("currentPassword"));
  if (!currentHash) return { error: "Check your current password or try again later." };
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + OPERATOR_LINK_LIFETIME_MS);

  try {
    const result = await prisma.$transaction(async (tx): Promise<OperatorSettingsResult> => {
      const [owner] = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Operator" WHERE "id" = ${actor.id} AND "isActive" AND "passwordHash" = ${currentHash} FOR UPDATE
      `;
      if (!owner) return { error: staleCredentials };
      const currentSession = await tx.operatorSession.findFirst({ where: { id: actor.sessionId, expiresAt: { gt: new Date() } } });
      if (!currentSession) return { error: staleCredentials };

      if (operation.data === "invite") {
        const staff = await tx.operator.create({ data: { email: email.data, agencyManaged: true, passwordHash: "" } });
        await tx.operatorPasswordLink.create({ data: { operatorId: staff.id, expiresAt, tokenHash: operatorLinkHash(token) } });
        await audit(tx, actor, "Staff invited", staff.id);
        return { message: "Setup link created.", link: "/login/reset/" + token };
      }

      const [staff] = await tx.$queryRaw<Array<{ id: string; isActive: boolean }>>`
        SELECT "id", "isActive" FROM "Operator" WHERE "email" = ${email.data} AND "agencyManaged" FOR UPDATE
      `;
      if (!staff) return { error: unavailableAccount };

      if (operation.data === "reset") {
        if (!staff.isActive) return { error: unavailableAccount };
        const tokenHash = operatorLinkHash(token);
        await tx.operatorPasswordLink.upsert({
          where: { operatorId: staff.id }, create: { operatorId: staff.id, expiresAt, tokenHash }, update: { expiresAt, tokenHash },
        });
        await audit(tx, actor, "Recovery link issued", staff.id);
        return { message: "Recovery link created.", link: "/login/reset/" + token };
      }

      const isActive = operation.data === "restore";
      if (staff.isActive === isActive) return { error: staleCredentials };
      await tx.operator.update({ where: { id: staff.id }, data: { isActive } });
      if (!isActive) {
        await tx.operatorSession.deleteMany({ where: { operatorId: staff.id } });
        await tx.operatorPasswordLink.deleteMany({ where: { operatorId: staff.id } });
      }
      await audit(tx, actor, isActive ? "Staff access restored" : "Staff access suspended", staff.id);
      return { message: isActive ? "Staff access restored." : "Staff access suspended." };
    });
    if (!result.error) revalidatePath(settingsPath);
    return result;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "An operator already uses this email." };
    }
    throw error;
  }
}

export async function redeemOperatorPasswordLink(_: OperatorSettingsResult, form: FormData): Promise<OperatorSettingsResult> {
  const token = form.get("token");
  if (!isOperatorLinkToken(token)) return { error: expiredLink };
  const password = nextPassword(form);
  if (!password) return { error: passwordError + " Passwords must match." };
  const tokenHash = operatorLinkHash(token);
  const link = await prisma.operatorPasswordLink.findUnique({ where: { tokenHash } });
  if (!link || link.expiresAt <= new Date()) return { error: expiredLink };
  const passwordHash = await hashPassword(password);

  const redeemed = await prisma.$transaction(async (tx) => {
    const [staff] = await tx.$queryRaw<Array<Actor>>`
      SELECT "id", "email" FROM "Operator" WHERE "id" = ${link.operatorId} AND "isActive" AND "agencyManaged" FOR UPDATE
    `;
    if (!staff || isOperatorEmail(staff.email)) return false;
    const consumed = await tx.operatorPasswordLink.deleteMany({
      where: { operatorId: staff.id, tokenHash, expiresAt: { gt: new Date() } },
    });
    if (!consumed.count) return false;
    await tx.operator.update({ where: { id: staff.id }, data: { passwordHash } });
    await tx.operatorSession.deleteMany({ where: { operatorId: staff.id } });
    await audit(tx, staff, "Password set from recovery link", staff.id);
    return true;
  });
  return redeemed ? { message: "Password saved. Sign in with your new password." } : { error: expiredLink };
}
