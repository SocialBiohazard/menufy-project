import type { MetadataRoute } from "next";
import { agencyHref, agencyOrigin } from "@/lib/agency";
import { LANGS } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/gizlilik"].flatMap((path) => LANGS.map((lang) => ({ url: agencyOrigin + agencyHref(path, lang) })));
}
