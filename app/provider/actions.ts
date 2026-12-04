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
  const access = { memberships: { some: { userId: user.id } } };
  const operation = field("operation");
  if (operation !== "clinic-create" && !uuid.test(clinicId))
    return "Choose a clinic.";
  try {
    if (operation === "clinic-create") {
      const name = field("name");
      const addressLine1 = field("address");
      const city = field("city");
      const country = field("country");
      const timezone = field("timezone");
      const description = field("description");
      if (
        [name, addressLine1, city, country, timezone].some(
          (value) => !value || value.length > 150,
        ) ||
        description.length > 2000
      )
        return "Enter the clinic name, address, city, country, and time zone.";
      try {
        new Intl.DateTimeFormat("en", { timeZone: timezone });
      } catch {
        return "Use an IANA time zone such as Africa/Lagos.";
      }
      if (!/^(?:UTC|[A-Za-z_]+\/[A-Za-z0-9_+\-/]+)$/.test(timezone))
        return "Use an IANA time zone such as Africa/Lagos.";
      await prisma.clinic.create({
        data: {
          name,
          addressLine1,
          city,
          country,
          timezone,
          description: description || null,
          slug: crypto.randomUUID(),
          memberships: { create: { userId: user.id } },
        },
      });
    } else if (operation === "clinic-publish") {
      const updated = await prisma.clinic.updateMany({
        where: { id: clinicId, status: "DRAFT", ...access },
        data: { status: "PUBLISHED" },
      });
      if (!updated.count) return "Choose a draft clinic you manage.";
    } else if (operation === "service") {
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
    } else if (["slot", "slot-edit", "slot-remove"].includes(operation)) {
      const serviceId = field("serviceId");
      const slotId = field("slotId");
      if (!uuid.test(serviceId) || (operation !== "slot" && !uuid.test(slotId)))
        return "Choose a service and an eligible slot.";
      const rawStart = field("startsAt");
      const startsAt = new Date(rawStart);
      if (
        operation !== "slot-remove" &&
        (!/(?:Z|[+-]\d\d:\d\d)$/i.test(rawStart) ||
          !Number.isFinite(+startsAt) ||
          +startsAt <= Date.now())
      )
        return "Enter a future time with a UTC offset.";
      const saved = await prisma.$transaction(
        async (tx) => {
          const service = await tx.service.findFirst({
            where: { id: serviceId, clinicId, clinic: access },
            select: { durationMinutes: true },
          });
          if (!service) return false;
          const currentSlot = {
            id: slotId,
            serviceId,
            status: "OPEN" as const,
            startsAt: { gt: new Date() },
          };
          if (operation === "slot-remove") {
            const removed = await tx.availabilitySlot.updateMany({
              where: currentSlot,
              data: { status: "BLOCKED" },
            });
            return removed.count === 1;
          }
          const existingSlot =
            operation === "slot-edit"
              ? await tx.availabilitySlot.findFirst({ where: currentSlot })
              : null;
          if (operation === "slot-edit" && !existingSlot) return false;
          const duration = existingSlot
            ? +existingSlot.endsAt - +existingSlot.startsAt
            : service.durationMinutes * 60_000;
          const endsAt = new Date(+startsAt + duration);
          const overlap = await tx.availabilitySlot.findFirst({
            where: {
              serviceId,
              status: { not: "BLOCKED" },
              ...(existingSlot ? { id: { not: existingSlot.id } } : {}),
              startsAt: { lt: endsAt },
              endsAt: { gt: startsAt },
            },
            select: { id: true },
          });
          if (overlap) return false;
          // Keep the old time for appointment history and reject stale bookings.
          if (existingSlot) {
            const replaced = await tx.availabilitySlot.updateMany({
              where: currentSlot,
              data: { status: "BLOCKED" },
            });
            if (replaced.count !== 1) return false;
          }
          await tx.availabilitySlot.create({
            data: { serviceId, startsAt, endsAt, createdById: user.id },
          });
          return true;
        },
        { isolationLevel: "Serializable" },
      );
      if (!saved)
        return "Choose an open future slot and a time that does not overlap existing availability.";
    } else {
      return "Choose a supported action.";
    }
    revalidatePath("/provider");
    return "Saved.";
  } catch {
    return "Unable to save. Refresh and try again.";
  }
}
