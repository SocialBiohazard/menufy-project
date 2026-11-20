import { requireOperator } from "@/lib/auth";
import { OperatorPrimaryNav } from "@/components/admin/OperatorPrimaryNav";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { PanelI18nProvider } from "@/components/shared/PanelI18nProvider";
import { PanelLanguageSwitcher } from "@/components/shared/PanelLanguageSwitcher";
import { PanelShell } from "@/components/shared/PanelShell";
import { getPanelI18n } from "@/lib/panel-i18n";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireOperator();
  const { locale, t } = await getPanelI18n();

  return (
    <PanelI18nProvider locale={locale}>
      <PanelShell
        home="/dashboard"
        workspace={t("Operator dashboard")}
        navigation={<OperatorPrimaryNav />}
        actions={
          <>
            <span className="panel-person" title={user.email}>{user.email}</span>
            <PanelLanguageSwitcher compact />
            <SignOutButton />
          </>
        }
      >
        {children}
      </PanelShell>
    </PanelI18nProvider>
  );
}
