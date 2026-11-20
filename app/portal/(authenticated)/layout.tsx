import { requireCustomerUser } from "@/lib/customer-auth";
import { PortalPrimaryNav } from "@/components/customer/PortalPrimaryNav";
import { PanelI18nProvider } from "@/components/shared/PanelI18nProvider";
import { PanelLanguageSwitcher } from "@/components/shared/PanelLanguageSwitcher";
import { PanelShell } from "@/components/shared/PanelShell";
import { CustomerSignOutButton } from "@/components/customer/CustomerSignOutButton";
import { getPanelLocale } from "@/lib/panel-i18n";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomerUser();
  const locale = await getPanelLocale();

  return (
    <PanelI18nProvider locale={locale}>
      <PanelShell
        home="/portal"
        workspace={user.account.name}
        navigation={<PortalPrimaryNav showSetup={user.memberships.some((entry) => entry.role !== "VIEWER")} />}
        actions={
          <>
            <PanelLanguageSwitcher compact />
            <CustomerSignOutButton />
          </>
        }
      >
        {children}
      </PanelShell>
    </PanelI18nProvider>
  );
}
