"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export async function manageClinic(_previous: string, form: FormData) {
  const user = await getCurrentUser();
  if (user?.role !== "PROVIDER") return "Provider access is required.";
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const clinicId = field("clinicId");
  if (!uuid.test(clinicId)) return "Choose a clinic.";
  const access = { memberships: { some: { userId: user.id } } };
  const operation = field("operation");
  try {
    if (operation === "service") {
      const name = field("name");
      const category = field("category");
      const description = field("description");
      const durationMinutes = Number(field("duration"));
      const currency = field("currency").toUpperCase();
      const cents = field("price");
      const priceMinor = cents ? Number(cents) : null;
      const serviceId = field("serviceId");
      if (
        !name ||
        name.length > 100 ||
        !category ||
        category.length > 60 ||
        !description ||
        description.length > 2000 ||
        !Number.isInteger(durationMinutes) ||
        durationMinutes < 5 ||
        durationMinutes > 480 ||
        (priceMinor !== null &&
          (!/^\d+$/.test(cents) ||
            priceMinor > 2147483647 ||
            !/^[A-Z]{3}$/.test(currency)))
      ) {
        return "Enter a name, category, description, duration, and valid optional price and currency.";
      }
      const publish = field("status") === "PUBLISHED";
      const clinic = await prisma.clinic.findFirst({
        where: { id: clinicId, ...access },
        select: { status: true },
      });
      if (!clinic) return "Clinic access is required.";
      if (publish && clinic.status !== "PUBLISHED")
        return "The clinic must be published first.";
      const data = {
        name,
        category,
        description,
        durationMinutes,
        priceMinor,
        currency: priceMinor === null ? null : currency,
        status: publish ? ("PUBLISHED" as const) : ("DRAFT" as const),
      };
      if (serviceId) {
        if (!uuid.test(serviceId)) return "Choose a service.";
        const updated = await prisma.service.updateMany({
          where: { id: serviceId, clinicId, clinic: access },
          data,
        });
        if (!updated.count) return "Service not found.";
      } else {
        await prisma.service.create({
          data: { ...data, clinicId, slug: crypto.randomUUID() },
        });
      }
    } else if (operation === "slot") {
      const serviceId = field("serviceId");
      const rawStart = field("startsAt");
      const startsAt = new Date(rawStart);
      if (
        !uuid.test(serviceId) ||
        !/(?:Z|[+-]\d\d:\d\d)$/i.test(rawStart) ||
        !Number.isFinite(+startsAt) ||
        +startsAt <= Date.now()
      )
        return "Enter a future time with a UTC offset.";
      const created = await prisma.$transaction(
        async (tx) => {
          const service = await tx.service.findFirst({
            where: { id: serviceId, clinicId, clinic: access },
            select: { durationMinutes: true },
          });
          if (!service) return false;
          const endsAt = new Date(+startsAt + service.durationMinutes * 60_000);
          const overlap = await tx.availabilitySlot.findFirst({
            where: {
              serviceId,
              startsAt: { lt: endsAt },
              endsAt: { gt: startsAt },
            },
            select: { id: true },
          });
          if (overlap) return false;
          await tx.availabilitySlot.create({
            data: { serviceId, startsAt, endsAt, createdById: user.id },
          });
          return true;
        },
        { isolationLevel: "Serializable" },
      );
      if (!created)
        return "The service is unavailable or the time overlaps an existing slot.";
    } else {
      return "Choose a supported action.";
    }
    revalidatePath("/provider");
    return "Saved.";
  } catch {
    return "Unable to save. Refresh and try again.";
  }
}
