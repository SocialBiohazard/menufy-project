"use server";

import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/activity";
import { requireRestaurantAccess } from "@/lib/authorization";
import {
  IMPORT_LANGS,
  MAX_IMPORT_BYTES,
  parseMenuFile,
  type ImportLang,
  type ParsedMenu,
} from "@/lib/menu-import";
import { prisma } from "@/lib/prisma";

export type ImportMode = "append" | "replace";

type PreviewResult =
  | { ok: true; menu: ParsedMenu }
  | { ok: false; error: string };

type ImportResult =
  | { ok: true; categories: number; items: number }
  | { ok: false; error: string };

const LANG_SUFFIX: Record<ImportLang, string> = {
  en: "En", ar: "Ar", ru: "Ru", de: "De", fr: "Fr", es: "Es", it: "It", pl: "Pl", zh: "Zh",
};

async function readMenu(formData: FormData): Promise<PreviewResult> {
  const file = formData.get("file");
  const pasted = formData.get("text");
  try {
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_IMPORT_BYTES) {
        return { ok: false, error: "The file is too large (max 2 MB)" };
      }
      return {
        ok: true,
        menu: parseMenuFile(file.name, Buffer.from(await file.arrayBuffer())),
      };
    }
    if (typeof pasted === "string" && pasted.trim()) {
      if (pasted.length > MAX_IMPORT_BYTES) {
        return { ok: false, error: "The text is too long" };
      }
      return { ok: true, menu: parseMenuFile("pasted.csv", Buffer.from(pasted, "utf8")) };
    }
    return { ok: false, error: "Choose a file or paste the table first" };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error && /xlsx|xls|worksheet/i.test(error.message)
          ? error.message
          : "The file could not be read. Use .xlsx or .csv",
    };
  }
}

function translations(prefix: "name" | "description", values: Partial<Record<ImportLang, string>>) {
  const data: Record<string, string> = {};
  for (const lang of IMPORT_LANGS) {
    const value = values[lang]?.trim();
    if (value) data[`${prefix}${LANG_SUFFIX[lang]}`] = value.slice(0, 2000);
  }
  return data;
}

export async function previewMenuImport(
  restaurantId: string,
  formData: FormData,
): Promise<PreviewResult> {
  await requireRestaurantAccess(restaurantId, "EDITOR");
  return readMenu(formData);
}

export async function importMenu(
  restaurantId: string,
  formData: FormData,
  mode: ImportMode,
): Promise<ImportResult> {
  const actor = await requireRestaurantAccess(restaurantId, "EDITOR");
  const parsed = await readMenu(formData);
  if (!parsed.ok) return parsed;
  const { menu } = parsed;
  if (menu.itemCount === 0) {
    return { ok: false, error: "No menu items were found in the file" };
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    select: { slug: true },
  });
  if (!restaurant) return { ok: false, error: "Restaurant not found" };

  await prisma.$transaction(
    async (tx) => {
      if (mode === "replace") {
        // Images stay in storage: the published menu snapshot may still use them.
        await tx.category.deleteMany({ where: { restaurantId } });
      }

      const existing =
        mode === "append"
          ? await tx.category.findMany({
              where: { restaurantId },
              select: { id: true, name: true, sortOrder: true },
            })
          : [];
      let nextCategoryOrder =
        Math.max(-1, ...existing.map((category) => category.sortOrder)) + 1;

      for (const category of menu.categories) {
        const match = existing.find(
          (candidate) =>
            candidate.name.trim().toLocaleLowerCase("tr") ===
            category.name.trim().toLocaleLowerCase("tr"),
        );
        let categoryId = match?.id;
        if (!categoryId) {
          const created = await tx.category.create({
            data: {
              restaurantId,
              name: category.name.slice(0, 200),
              ...translations("name", category.names),
              sortOrder: nextCategoryOrder,
            },
            select: { id: true },
          });
          nextCategoryOrder += 1;
          categoryId = created.id;
        }

        const max = await tx.item.aggregate({
          where: { categoryId },
          _max: { sortOrder: true },
        });
        let nextItemOrder = (max._max.sortOrder ?? -1) + 1;

        await tx.item.createMany({
          data: category.items.map((item) => ({
            categoryId: categoryId as string,
            name: item.name.slice(0, 200),
            ...translations("name", item.names),
            description: item.description ? item.description.slice(0, 2000) : null,
            ...translations("description", item.descriptions),
            price: item.price,
            portionAmount: item.portionAmount,
            portionUnit: item.portionUnit,
            isNew: item.isNew,
            isFeatured: item.isFeatured,
            isAvailable: item.isAvailable,
            hasAlcohol: item.hasAlcohol,
            hasPork: item.hasPork,
            sortOrder: nextItemOrder++,
          })),
        });
      }

      await tx.restaurant.update({
        where: { id: restaurantId },
        data: { draftUpdatedAt: new Date() },
      });
    },
    { timeout: 60_000 },
  );

  revalidatePath(`/dashboard/restaurants/${restaurantId}/menu`);
  revalidatePath(`/portal/restaurants/${restaurantId}/menu`);
  revalidatePath(`/${restaurant.slug}`);
  await recordAudit({
    actor,
    restaurantId,
    action: "IMPORT",
    entityType: "Menu",
    entityId: restaurantId,
    changes: {
      mode,
      categories: menu.categories.length,
      items: menu.itemCount,
    },
  });

  return { ok: true, categories: menu.categories.length, items: menu.itemCount };
}
