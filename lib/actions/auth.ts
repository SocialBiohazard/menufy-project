"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createOperatorSession,
  deleteOperatorSession,
} from "@/lib/auth";
import { verifyPassword } from "@/lib/auth-password";
import {
  clearLoginFailures,
  isLoginBlocked,
  recordLoginFailure,
} from "@/lib/login-rate-limit";
import { hasOperatorAccess, localOperatorAlias } from "@/lib/operator-access";
import { rememberPanelLocale } from "@/lib/panel-i18n";
import { prisma } from "@/lib/prisma";

export type LoginState = { error: string | null };

const loginSchema = z.object({
  email: z.string().trim().min(1).max(254).toLowerCase(),
  password: z.string().min(1).max(128),
});

export async function loginOperator(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Invalid email or password" };

  const alias = localOperatorAlias();
  const email = alias && parsed.data.email === alias.username ? alias.email : parsed.data.email;
  if (!z.email().safeParse(email).success) return { error: "Invalid email or password" };
  const rateLimitKey = `operator:${email}`;
  if (isLoginBlocked(rateLimitKey)) {
    return { error: "Too many attempts. Try again in 15 minutes." };
  }

  const operator = await prisma.operator.findUnique({ where: { email } });
  const valid =
    operator && hasOperatorAccess(operator) &&
    (await verifyPassword(parsed.data.password, operator.passwordHash));

  if (!valid || !operator) {
    recordLoginFailure(rateLimitKey);
    return { error: "Invalid email or password" };
  }

  clearLoginFailures(rateLimitKey);
  await prisma.operatorSession.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  });
  if (!await createOperatorSession(operator.id, operator.passwordHash)) return { error: "Invalid email or password" };
  await rememberPanelLocale(formData.get("locale"));
  redirect("/dashboard");
}

export async function logoutOperator(): Promise<void> {
  await deleteOperatorSession();
  redirect("/login");
}
