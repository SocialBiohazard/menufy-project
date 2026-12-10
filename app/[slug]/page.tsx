import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedRestaurant, getRestaurantForVisualPreview } from "@/lib/menu";
import { MenuTemplate } from "@/components/menu/MenuTemplate";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const canPreview = process.env.NODE_ENV === "development" && query.preview === "1";
  const menu = canPreview
    ? await getRestaurantForVisualPreview(slug)
    : await getPublishedRestaurant(slug);
  if (!menu) return { title: "Menu not found" };
  return {
    title: `${menu.businessName} — Menü`,
    description: menu.businessType ?? undefined,
  };
}

export default async function DinerPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string; layout?: string; style?: string; lang?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const canPreview = process.env.NODE_ENV === "development" && query.preview === "1";
  const menu = canPreview
    ? await getRestaurantForVisualPreview(slug)
    : await getPublishedRestaurant(slug);
  if (!menu) notFound();
  // Development-only: try any layout/style combination on real data.
  const preview = canPreview && (query.layout || query.style || query.lang)
    ? {
        ...menu,
        menuLayout: query.layout ?? menu.menuLayout,
        templateType: query.style ?? menu.templateType,
        defaultLang: query.lang ?? menu.defaultLang,
      }
    : menu;
  return <MenuTemplate menu={preview} />;
}
