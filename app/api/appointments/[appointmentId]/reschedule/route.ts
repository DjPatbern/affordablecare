import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const active = ["SCHEDULED", "CONFIRMED"] as const;
class SlotConflict extends Error {}

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/appointments/[appointmentId]/reschedule">,
) {
  const patient = await getCurrentUser();
  if (!patient)
    return Response.json(
      { error: { message: "Sign in to reschedule." } },
      { status: 401 },
    );
  if (patient.role !== "PATIENT")
    return Response.json(
      { error: { message: "Patients can reschedule their own appointments." } },
      { status: 403 },
    );
  const { appointmentId } = await params;
  const body = await request.json().catch(() => null);
  const slotId: unknown = body?.slotId;
  if (
    !uuid.test(appointmentId) ||
    typeof slotId !== "string" ||
    !uuid.test(slotId)
  ) {
    return Response.json(
      { error: { message: "Choose a valid appointment and time." } },
      { status: 400 },
    );
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const current = await tx.appointment.findFirst({
        where: { id: appointmentId, patientId: patient.id },
        include: { slot: true },
      });
      if (!current) return null;
      if (
        current.slot.startsAt <= now ||
        !active.some((status) => status === current.status)
      )
        throw new SlotConflict();
      if (slotId === current.slotId) return { id: current.id };

      const reserved = await tx.availabilitySlot.updateMany({
        where: {
          id: slotId,
          serviceId: current.serviceId,
          status: "OPEN",
          startsAt: { gt: now },
          service: { status: "PUBLISHED", clinic: { status: "PUBLISHED" } },
        },
        data: { status: "BOOKED" },
      });
      if (reserved.count !== 1) throw new SlotConflict();
      const changed = await tx.appointment.updateMany({
        where: {
          id: current.id,
          patientId: patient.id,
          slotId: current.slotId,
          status: { in: [...active] },
        },
        data: { slotId, status: "SCHEDULED" },
      });
      if (changed.count !== 1) throw new SlotConflict();
      await tx.availabilitySlot.updateMany({
        where: { id: current.slotId, status: "BOOKED" },
        data: { status: "OPEN" },
      });
      return { id: current.id };
    });
    if (!result)
      return Response.json(
        { error: { message: "Appointment not found." } },
        { status: 404 },
      );
    return Response.json({ data: result });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : null;
    if (error instanceof SlotConflict || code === "P2002" || code === "P2034") {
      return Response.json(
        {
          error: {
            message:
              "The appointment or selected time is no longer available. Refresh and try again.",
          },
        },
        { status: 409 },
      );
    }
    return Response.json(
      { error: { message: "Unable to reschedule the appointment." } },
      { status: 500 },
    );
  }
}
