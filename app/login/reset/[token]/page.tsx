import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/shared/AuthShell";
import { PanelLanguageSwitcher } from "@/components/shared/PanelLanguageSwitcher";
import { PanelI18nProvider } from "@/components/shared/PanelI18nProvider";
import { OperatorResetForm } from "@/components/admin/OperatorSettingsForms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPanelI18n } from "@/lib/panel-i18n";
import { isOperatorEmail } from "@/lib/operator-access";
import { operatorLinkHash, isOperatorLinkToken } from "@/lib/operator-password-link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function OperatorResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { locale, t } = await getPanelI18n();
  const link = isOperatorLinkToken(token) ? await prisma.operatorPasswordLink.findUnique({
    where: { tokenHash: operatorLinkHash(token) },
    include: { operator: { select: { email: true, isActive: true, agencyManaged: true } } },
  }) : null;
  const valid = Boolean(link && link.expiresAt > new Date() &&
    link.operator.isActive && link.operator.agencyManaged && !isOperatorEmail(link.operator.email));

  return (
    <PanelI18nProvider locale={locale}>
      <AuthShell>
        <Card className="auth-card">
          <CardHeader>
            <CardTitle className="auth-title"><h1>{t("Set your operator password")}</h1></CardTitle>
            <CardDescription>{t(valid ? "Choose a new password for your Deniz Ajans account." : "This link is invalid or expired.")}</CardDescription>
            <PanelLanguageSwitcher />
          </CardHeader>
          <CardContent>
            {valid ? <OperatorResetForm token={token} /> : (
              <Link className="font-semibold underline" href="/login">{t("Back to sign in")}</Link>
            )}
          </CardContent>
        </Card>
      </AuthShell>
    </PanelI18nProvider>
  );
}
