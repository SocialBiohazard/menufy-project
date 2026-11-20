import type { MetadataRoute } from "next";
import { agencyOrigin } from "@/lib/agency";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/login", "/portal", "/portal-preview", "/activate", "/api", "/*?preview=1"],
    },
    sitemap: agencyOrigin + "/sitemap.xml",
  };
}
