"use client";

import Link from "next/link";
import { ClipboardCheck, LayoutDashboard, Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

const items = [
  {
    href: "/portal",
    label: "Overview",
    icon: LayoutDashboard,
    active: (pathname: string) =>
      pathname === "/portal" || pathname.startsWith("/portal/restaurants"),
  },
  {
    href: "/portal/welcome",
    label: "Setup guide",
    icon: ClipboardCheck,
    active: (pathname: string) => pathname === "/portal/welcome",
  },
  {
    href: "/portal/account",
    label: "Account",
    icon: Settings,
    active: (pathname: string) => pathname === "/portal/account",
  },
];

export function PortalPrimaryNav({ showSetup }: { showSetup: boolean }) {
  const pathname = usePathname();
  const { t } = usePanelI18n();

  return (
    <nav
      aria-label="Customer portal navigation"
      className="panel-nav"
    >
      {items
        .filter((item) => showSetup || item.href !== "/portal/welcome")
        .map((item) => {
        const Icon = item.icon;
        const isActive = item.active(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className="panel-nav-link"
          >
            <Icon className="size-4" />
            {t(item.label)}
          </Link>
        );
        })}
    </nav>
  );
}
