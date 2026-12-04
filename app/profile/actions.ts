"use server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function saveProfile(_previous: string, form: FormData) {
  const user = await getCurrentUser();
  if (!user) return "Sign in to edit your profile.";
  const name = form.get("name");
  const phone = form.get("phone");
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.length > 100 ||
    typeof phone !== "string" ||
    phone.length > 32
  )
    return "Enter a valid name and phone number.";
  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { name: name.trim(), phone: phone.trim() || null },
    });
    revalidatePath("/profile");
    return "Profile saved.";
  } catch {
    return "Unable to save your profile.";
  }
}
