import Link from "next/link";
import { Languages } from "lucide-react";
import { LANGS, LANGUAGE_NAMES, type Lang } from "@/lib/i18n";
import { agencyHref } from "@/lib/agency";

export function AgencyLanguageNav({ path, lang, label }: { path: string; lang: Lang; label: string }) {
  return (
    <details className="agency-languages">
      <summary aria-label={label + " – " + LANGUAGE_NAMES[lang]}>
        <Languages size={17} aria-hidden="true" />
        <span lang={lang}>{LANGUAGE_NAMES[lang]}</span>
      </summary>
      <ul>
        {LANGS.map((code) => (
          <li key={code}>
            <Link lang={code} hrefLang={code} aria-current={lang === code ? "page" : undefined}
              href={agencyHref(path, code)} prefetch={false}>
              {LANGUAGE_NAMES[code]}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
