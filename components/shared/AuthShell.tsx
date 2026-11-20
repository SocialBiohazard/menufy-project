import { UtensilsCrossed } from "lucide-react";
import { Spotlight } from "@/components/ui/spotlight";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-shell">
      <div className="auth-art" aria-hidden="true">
        <Spotlight className="auth-spotlight" fill="#b7d7aa" />
        <div className="auth-art-mat">
          <div className="auth-menu-print">
            <UtensilsCrossed />
            <span>Deniz Ajans</span>
            <div className="auth-menu-lines"><i /><i /><i /></div>
          </div>
        </div>
      </div>
      <div className="auth-content">{children}</div>
    </main>
  );
}
