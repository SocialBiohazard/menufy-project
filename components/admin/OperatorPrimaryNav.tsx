"use client";

import Link from "next/link";
import { Building2, Inbox, Settings, Store } from "lucide-react";
import { usePathname } from "next/navigation";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

const items = [
  {
    href: "/dashboard",
    label: "Restaurants",
    icon: Store,
    active: (pathname: string) =>
      pathname === "/dashboard" || pathname.startsWith("/dashboard/restaurants"),
  },
  {
    href: "/dashboard/customers",
    label: "Customers",
    icon: Building2,
    active: (pathname: string) => pathname.startsWith("/dashboard/customers"),
  },
  {
    href: "/dashboard/enquiries",
    label: "Menu enquiries",
    icon: Inbox,
    active: (pathname: string) => pathname === "/dashboard/enquiries",
  },
  {
    href: "/dashboard/settings",
    label: "Agency settings",
    icon: Settings,
    active: (pathname: string) => pathname === "/dashboard/settings",
  },
];

export function OperatorPrimaryNav() {
  const pathname = usePathname();
  const { t } = usePanelI18n();

  return (
    <nav
      aria-label="Operator navigation"
      className="panel-nav"
    >
      {items.map((item) => {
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
