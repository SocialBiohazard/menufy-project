import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";

export function PanelShell({
  home, workspace, navigation, actions, children,
}: {
  home: string;
  workspace?: string;
  navigation: React.ReactNode;
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="panel-shell">
      <header className="panel-rail">
        <Link href={home} className="panel-wordmark">
          <span className="panel-mark"><UtensilsCrossed aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block">Deniz Ajans</span>
            {workspace && <span className="panel-workspace" title={workspace}>{workspace}</span>}
          </span>
        </Link>
        {navigation}
        <div className="panel-actions">{actions}</div>
      </header>
      <main className="panel-main">{children}</main>
      <Toaster richColors position="top-center" />
    </div>
  );
}
