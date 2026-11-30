"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/auth";
import { addressSchema } from "@/lib/validation";

export async function addAddress(formData: FormData) {
  const profile = await requireCustomer();
  const parsed = addressSchema.safeParse({
    label: formData.get("label"),
    address: formData.get("address"),
    region: formData.get("region"),
    city: formData.get("city"),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid address" };

  await prisma.$transaction(async (tx) => {
    if (parsed.data.isDefault) {
      await tx.address.updateMany({ where: { profileId: profile.id }, data: { isDefault: false } });
    }
    await tx.address.create({
      data: { ...parsed.data, profileId: profile.id },
    });
  });
  revalidatePath("/account/addresses");
  return { ok: true };
}
