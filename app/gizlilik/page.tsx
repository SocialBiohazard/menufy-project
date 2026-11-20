import type { Metadata } from "next";
import "../agency.css";
import Link from "next/link";
import { AgencyLanguageNav } from "@/components/agency/AgencyLanguageNav";
import { agencyCopy } from "@/lib/agency-copy";
import { agencyAlternates, agencyHref, agencyLanguage, type AgencySearch } from "@/lib/agency";
import { isRtl } from "@/lib/i18n";

export async function generateMetadata({ searchParams }: { searchParams: AgencySearch }): Promise<Metadata> {
  const lang = agencyLanguage((await searchParams).lang);
  return { title: agencyCopy[lang].privacy + " | Deniz Ajans", alternates: agencyAlternates("/gizlilik", lang) };
}

export default async function EnquiryPrivacyPage({ searchParams }: { searchParams: AgencySearch }) {
  const lang = agencyLanguage((await searchParams).lang);
  const copy = agencyCopy[lang];

  return (
    <main className="agency agency-privacy" lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <div className="agency-section">
        <div className="agency-privacy-top">
          <Link href={agencyHref("/", lang) + "#basvuru"}>{copy.back}</Link>
          <AgencyLanguageNav key={lang} path="/gizlilik" lang={lang} label={copy.language} />
        </div>
        <h1>{copy.privacy}</h1>
        <p>{copy.privacyIntro}</p>
        <h2>{copy.privacyUse}</h2>
        <p>{copy.privacyUseText}</p>
        <h2>{copy.privacyShare}</h2>
        <p>{copy.privacyShareText}</p>
      </div>
    </main>
  );
}
