import "server-only";

import { cookies } from "next/headers";
import {
  isPanelLocale,
  translatePanel,
  type PanelLocale,
} from "@/lib/panel-i18n-shared";

export const PANEL_LOCALE_COOKIE = "menuapp-panel-locale";

export const panelLocaleCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

export async function rememberPanelLocale(locale: unknown) {
  if (isPanelLocale(locale)) (await cookies()).set(PANEL_LOCALE_COOKIE, locale, panelLocaleCookieOptions);
}

export async function getPanelLocale(preferred?: unknown): Promise<PanelLocale> {
  if (isPanelLocale(preferred)) return preferred;
  const value = (await cookies()).get(PANEL_LOCALE_COOKIE)?.value;
  return isPanelLocale(value) ? value : "en";
}

export async function getPanelI18n() {
  const locale = await getPanelLocale();
  return {
    locale,
    t: (key: string) => translatePanel(locale, key),
  };
}

