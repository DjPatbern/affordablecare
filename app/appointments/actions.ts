"use server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateProviderAppointment(
  _previous: string,
  form: FormData,
) {
  const user = await getCurrentUser();
  if (user?.role !== "PROVIDER") return "Provider access is required.";
  const id = form.get("id");
  const status = form.get("status");
  if (
    typeof id !== "string" ||
    !/^[\da-f-]{36}$/i.test(id) ||
    (status !== "CONFIRMED" && status !== "COMPLETED" && status !== "NO_SHOW")
  )
    return "Choose a valid status.";
  try {
    const now = new Date();
    const updated = await prisma.appointment.updateMany({
      where: {
        id,
        service: { clinic: { memberships: { some: { userId: user.id } } } },
        status:
          status === "CONFIRMED"
            ? "SCHEDULED"
            : { in: ["SCHEDULED", "CONFIRMED"] },
        slot:
          status === "CONFIRMED"
            ? { startsAt: { gt: now } }
            : { startsAt: { lte: now } },
      },
      data: { status },
    });
    if (updated.count !== 1)
      return "This appointment cannot be updated to that status.";
    revalidatePath("/appointments");
    return "Status updated.";
  } catch {
    return "Unable to update the appointment.";
  }
}
