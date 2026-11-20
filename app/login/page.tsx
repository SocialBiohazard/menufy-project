import { localOperatorAlias } from "@/lib/operator-access";
import { LoginForm } from "@/components/admin/LoginForm";
import { getOperator } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PanelI18nProvider } from "@/components/shared/PanelI18nProvider";
import { getPanelLocale } from "@/lib/panel-i18n";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; lang?: string }>;
}) {
  if (await getOperator()) redirect("/dashboard");
  const { error, lang } = await searchParams;
  const locale = await getPanelLocale(lang);
  const initialError = error === "unauthorized"
    ? "This account is not authorized to access the operator dashboard."
    : null;

  return <PanelI18nProvider locale={locale}><LoginForm initialError={initialError} allowUsername={Boolean(localOperatorAlias())} /></PanelI18nProvider>;
}
