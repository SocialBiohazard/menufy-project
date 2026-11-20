"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

type EnquiryResult = { status: "idle" | "error" | "success"; errorCode?: "invalid" | "unavailable" };

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  business: z.string().trim().min(2).max(160),
  email: z.string().trim().max(254).pipe(z.email()).transform((value) => value.toLowerCase()),
  message: z.string().trim().max(1200),
  consent: z.literal("on"),
});

export async function submitMenuEnquiry(_previous: EnquiryResult, form: FormData): Promise<EnquiryResult> {
  if (form.get("website")) return { status: "success" };

  const parsed = schema.safeParse({
    name: form.get("name"),
    business: form.get("business"),
    email: form.get("email"),
    message: form.get("message") ?? "",
    consent: form.get("consent"),
  });

  if (!parsed.success) {
    return { status: "error", errorCode: "invalid" };
  }

  const { name, business, email, message } = parsed.data;
  const day = new Date().toISOString().slice(0, 10);
  const fingerprint = createHash("sha256").update(JSON.stringify([day, name, business, email, message])).digest("hex");

  try {
    await prisma.menuEnquiry.createMany({
      data: [{ fingerprint, name, business, email, message: message || null }],
      skipDuplicates: true,
    });
  } catch {
    console.error("Menu enquiry could not be saved");
    return { status: "error", errorCode: "unavailable" };
  }

  return { status: "success" };
}
