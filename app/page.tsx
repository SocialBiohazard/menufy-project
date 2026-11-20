import type { Metadata } from "next";
import "./agency.css";
import Image from "next/image";
import Link from "next/link";
import { Globe2, QrCode, SlidersHorizontal, Waves } from "lucide-react";
import { MenuDemo } from "@/components/agency/MenuDemo";
import { EnquiryForm } from "@/components/agency/EnquiryForm";
import { Spotlight } from "@/components/ui/spotlight";
import { AgencyLanguageNav } from "@/components/agency/AgencyLanguageNav";
import { agencyCopy } from "@/lib/agency-copy";
import { agencyAlternates, agencyHref, agencyLanguage, agencyOrigin, type AgencySearch } from "@/lib/agency";
import { isRtl } from "@/lib/i18n";

export async function generateMetadata({ searchParams }: { searchParams: AgencySearch }): Promise<Metadata> {
  const lang = agencyLanguage((await searchParams).lang);
  const copy = agencyCopy[lang];
  const title = "Deniz Ajans | " + copy.tagline;
  const alternates = agencyAlternates("/", lang);
  return {
    title,
    description: copy.intro,
    alternates,
    openGraph: {
      title, description: copy.intro, url: alternates.canonical, siteName: "Deniz Ajans", type: "website",
      images: [{ url: agencyOrigin + "/agency/bosphorus-terrace.webp", alt: copy.tagline }],
    },
  };
}

export default async function Home({ searchParams }: { searchParams: AgencySearch }) {
  const lang = agencyLanguage((await searchParams).lang);
  const copy = agencyCopy[lang];
  const steps = [
    { icon: QrCode, title: copy.prep, text: copy.prepText },
    { icon: Globe2, title: copy.launch, text: copy.launchText },
    { icon: SlidersHorizontal, title: copy.update, text: copy.updateText },
  ];
  const questions = [
    { title: copy.faq1, text: copy.faqAnswer1 },
    { title: copy.faq2, text: copy.faqAnswer2 },
    { title: copy.faq3, text: copy.faqAnswer3 },
  ];
  return (
    <div className="agency" lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <a className="agency-skip" href="#icerik">{copy.skip}</a>
      <section className="agency-cover" aria-labelledby="agency-title">
        <Image className="agency-cover-image" src="/agency/bosphorus-terrace.webp" alt="" fill preload sizes="100vw" />
        <header className="agency-top">
          <Link className="agency-brand" href={agencyHref("/", lang)}>
            <Waves aria-hidden="true" /><span>Deniz Ajans</span>
          </Link>
          <nav aria-label={copy.navigation}>
            <a href="#ornek">{copy.example}</a>
            <a href="#surec">{copy.processNav}</a>
            <Link href={"/login?lang=" + lang}>{copy.operator}</Link>
            <AgencyLanguageNav key={lang} path="/" lang={lang} label={copy.language} />
          </nav>
        </header>
        <div className="agency-cover-content" id="icerik" tabIndex={-1}>
          <p className="agency-cover-label">{copy.tagline}</p>
          <h1 id="agency-title">{copy.headline}</h1>
          <p className="agency-lead">{copy.intro}</p>
          <a className="hover-border-gradient" href="#basvuru">
            <span className="hover-border-gradient-edge" aria-hidden="true" />
            <span className="hover-border-gradient-content">{copy.request}</span>
          </a>
        </div>
      </section>

      <main className="agency-main">
        <section className="agency-section agency-showcase" id="ornek" aria-labelledby="demo-title">
          <div className="agency-showcase-copy">
            <h2 id="demo-title">{copy.demoHeading}</h2>
            <p>{copy.demoDescription}</p>
            <p className="agency-demo-hint">{copy.demoHint}</p>
          </div>
          <MenuDemo copy={copy} lang={lang} />
        </section>

        <section className="agency-section agency-process" id="surec" aria-labelledby="process-title">
          <h2 id="process-title">{copy.processHeading}</h2>
          <ol>
            {steps.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="agency-section agency-faq" aria-labelledby="faq-title">
          <h2 id="faq-title">{copy.faq}</h2>
          <div>
            {questions.map(({ title, text }) => (
              <details key={title}><summary>{title}</summary><p>{text}</p></details>
            ))}
          </div>
        </section>

        <section className="agency-enquiry" id="basvuru" aria-labelledby="enquiry-title">
          <Spotlight fill="#dca162" className="agency-enquiry-light" />
          <div className="agency-section agency-enquiry-grid">
            <div>
              <h2 id="enquiry-title">{copy.contact}</h2>
              <p>{copy.contactText}</p>
            </div>
            <EnquiryForm copy={copy} privacyHref={agencyHref("/gizlilik", lang)} />
          </div>
        </section>
      </main>

      <footer className="agency-footer">
        <Link className="agency-brand" href={agencyHref("/", lang)}><Waves aria-hidden="true" />Deniz Ajans</Link>
        <nav aria-label={copy.footer}>
          <Link href={agencyHref("/gizlilik", lang)}>{copy.privacy}</Link>
          <Link href={"/portal/login?lang=" + lang}>{copy.portal}</Link>
          <Link href={"/login?lang=" + lang}>{copy.operator}</Link>
        </nav>
      </footer>
    </div>
  );
}
