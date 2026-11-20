import { LANGS, type Lang } from "./i18n";

export const agencyOrigin = "https://deniz-ajans.com";
export type AgencySearch = Promise<{ lang?: string | string[] }>;

export function agencyLanguage(value: unknown): Lang {
  return typeof value === "string" && LANGS.includes(value as Lang) ? value as Lang : "tr";
}

export function agencyHref(path: string, lang: Lang) {
  return path + (lang === "tr" ? "" : "?lang=" + lang);
}

export function agencyAlternates(path: string, lang: Lang) {
  return {
    canonical: agencyOrigin + agencyHref(path, lang),
    languages: {
      ...Object.fromEntries(LANGS.map((code) => [code === "zh" ? "zh-Hans" : code, agencyOrigin + agencyHref(path, code)])),
      "x-default": agencyOrigin + path,
    },
  };
}
