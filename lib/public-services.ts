import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Service } from "@/lib/services";

const published = {
  status: "PUBLISHED",
  clinic: { status: "PUBLISHED" },
} as const;

export async function loadServices(
  id?: string,
  clinicId?: string,
): Promise<Service[]> {
  await connection();
  const records = await prisma.service.findMany({
    where: { ...published, id, clinicId },
    include: {
      clinic: true,
      availability: {
        where: { status: "OPEN", startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 20,
      },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return records.map(({ clinic, availability, ...service }) => ({
    ...service,
    category: service.category
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/^./, (letter) => letter.toUpperCase()),
    longDescription: service.description,
    clinic: {
      id: clinic.id,
      name: clinic.name,
      location: [clinic.city, clinic.region].filter(Boolean).join(", "),
      address: clinic.addressLine1,
      timezone: clinic.timezone,
    },
    availability: availability.map(({ id, startsAt }) => ({
      id,
      startsAt: startsAt.toISOString(),
      dateLabel: new Intl.DateTimeFormat("en-NG", {
        timeZone: clinic.timezone,
        dateStyle: "medium",
      }).format(startsAt),
      label: new Intl.DateTimeFormat("en-NG", {
        timeZone: clinic.timezone,
        timeStyle: "short",
      }).format(startsAt),
    })),
  }));
}
