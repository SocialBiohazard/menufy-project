import "dotenv/config";
import { prisma } from "../lib/prisma";

// Development-only: copies a PUBLISHED public menu (e.g. inci-restaurant) into
// the LOCAL database as a draft restaurant "<slug>-demo", with photos pointing
// at the live site, so new layouts can be previewed on real content.
// Usage: npx tsx scripts/seed-demo-from-live.ts inci-restaurant
async function main() {
  if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "")) {
    throw new Error("Refusing to run against a non-local database.");
  }
  const sourceSlug = process.argv[2] ?? "inci-restaurant";
  const origin = "https://deniz-ajans.com";
  const text = await fetch(`${origin}/${sourceSlug}`, { headers: { RSC: "1" } }).then((r) => r.text());

  const extract = (key: string) => {
    const at = text.indexOf(`"${key}":`);
    if (at < 0) return undefined;
    const start = at + key.length + 3;
    const open = text[start];
    if (open !== "[" && open !== "{") return undefined;
    const close = open === "[" ? "]" : "}";
    let depth = 0, inString = false, escaped = false;
    for (let k = start; k < text.length; k++) {
      const c = text[k];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
        continue;
      }
      if (c === '"') inString = true;
      else if (c === open) depth++;
      else if (c === close && --depth === 0) return JSON.parse(text.slice(start, k + 1));
    }
  };
  const string = (key: string) => {
    const match = text.match(new RegExp(`"${key}":"((?:[^"\\\\]|\\\\.)*)"`));
    return match ? JSON.parse(`"${match[1]}"`) : null;
  };

  type Raw = Record<string, unknown> & { items?: Raw[] };
  const categories = extract("categories") as Raw[];
  const absolute = (url: unknown) =>
    typeof url === "string" && url ? (url.startsWith("/media/") ? origin + url : url) : null;

  const slug = `${sourceSlug}-demo`;
  await prisma.restaurant.deleteMany({ where: { slug } });
  const langs = ["En", "Ar", "Ru", "De", "Fr", "Es", "It", "Pl", "Zh"];
  const tr = (row: Raw, field: string) =>
    Object.fromEntries(langs.map((l) => [`${field}${l}`, (row[`${field}${l}`] as string) ?? null]));

  const restaurant = await prisma.restaurant.create({
    data: {
      slug,
      businessName: string("businessName") ?? "Demo",
      businessType: string("businessType"),
      templateType: "terracotta",
      enabledLangs: ["tr", "en", "ar", "ru", "de"],
      defaultLang: "tr",
      currencyCode: "TRY",
      logo: absolute(string("logo")),
      coverImage: absolute(string("coverImage")),
      categories: {
        create: categories.map((category, ci) => ({
          name: category.name as string,
          ...tr(category, "name"),
          imageUrl: absolute(category.imageUrl),
          sortOrder: ci,
          items: {
            create: (category.items ?? []).map((item, ii) => ({
              name: item.name as string,
              ...tr(item, "name"),
              description: (item.description as string) ?? null,
              ...tr(item, "description"),
              price: Number(item.price),
              imageUrl: absolute(item.imageUrl),
              isFeatured: !!item.isFeatured,
              isNew: !!item.isNew,
              isAvailable: item.isAvailable !== false,
              portionAmount: (item.portionAmount as number) ?? null,
              portionUnit: (item.portionUnit as never) ?? null,
              sortOrder: ii,
            })),
          },
        })),
      },
    },
    select: { slug: true },
  });
  console.log(`Local demo ready: /${restaurant.slug}?preview=1 (${categories.length} sections)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
