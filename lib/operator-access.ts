const normalizeEmail = (value: string) => value.trim().toLowerCase();

export function configuredOperatorEmails(
  value = process.env.OPERATOR_EMAILS ?? "",
): string[] {
  return [...new Set(value.split(",").map(normalizeEmail).filter(Boolean))];
}

export function isOperatorEmail(
  email: string | null | undefined,
  configured = process.env.OPERATOR_EMAILS ?? "",
): boolean {
  if (!email) return false;
  return configuredOperatorEmails(configured).includes(normalizeEmail(email));
}

export function hasOperatorAccess(operator: { email: string; isActive: boolean; agencyManaged: boolean }) {
  return operator.isActive && (operator.agencyManaged || isOperatorEmail(operator.email));
}

export function localOperatorAlias() {
  if (process.env.NODE_ENV !== "development") return null;

  const username = process.env.LOCAL_OPERATOR_USERNAME?.trim().toLowerCase();
  const email = process.env.LOCAL_OPERATOR_EMAIL?.trim().toLowerCase();
  if (!username || !email || !isOperatorEmail(email)) return null;

  try {
    const { hostname } = new URL(process.env.DATABASE_URL ?? "");
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
      ? { username, email }
      : null;
  } catch {
    return null;
  }
}
