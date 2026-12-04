import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageContainer } from "@/components/ui/page-container";
import {
  AppointmentAction,
  ProviderAppointmentAction,
} from "@/components/appointment-actions";

export const metadata = {
  title: "Appointments",
  description: "View and manage your AffordableCare appointments.",
  robots: { index: false },
};

async function AppointmentList({ searchParams }: PageProps<"/appointments">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const provider = user.role === "PROVIDER";
  const { booked, status, date } = await searchParams;
  const validStatus =
    status === "SCHEDULED" ||
    status === "CONFIRMED" ||
    status === "COMPLETED" ||
    status === "CANCELLED" ||
    status === "NO_SHOW"
      ? status
      : undefined;
  const day =
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T00:00:00Z`)
      : null;
  const appointments = await prisma.appointment.findMany({
    where: provider
      ? {
          status: validStatus,
          ...(day && Number.isFinite(+day)
            ? {
                slot: {
                  startsAt: { gte: day, lt: new Date(+day + 86_400_000) },
                },
              }
            : {}),
          service: { clinic: { memberships: { some: { userId: user.id } } } },
        }
      : { patientId: user.id },
    include: { service: { include: { clinic: true } }, slot: true },
    orderBy: [{ slot: { startsAt: "desc" } }, { id: "asc" }],
    take: 100,
  });
  return (
    <>
      <h1 className="section-heading">
        {provider ? "Clinic appointments" : "My appointments"}
      </h1>
      <p className="mt-3 mb-5">Signed in as {user.name}</p>
      <AppointmentAction />
      <Link className="text-link" href={provider ? "/provider" : "/profile"}>
        {provider ? "Manage clinic services" : "Edit profile"}
      </Link>
      {provider && (
        <form
          className="mt-4 flex flex-wrap items-end gap-3"
          action="/appointments"
        >
          <label className="grid gap-2">
            Appointment status
            <select
              name="status"
              defaultValue={validStatus ?? ""}
              className="rounded-control border border-border bg-surface p-3"
            >
              <option value="">All statuses</option>
              {[
                "SCHEDULED",
                "CONFIRMED",
                "COMPLETED",
                "CANCELLED",
                "NO_SHOW",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            Date (UTC)
            <input
              name="date"
              type="date"
              defaultValue={typeof date === "string" ? date : ""}
              className="rounded-control border p-3"
            />
          </label>
          <button className="button button-secondary">Apply</button>
        </form>
      )}
      {booked === "1" && (
        <p className="mt-4" role="status">
          Booking confirmed.
        </p>
      )}
      {!appointments.length && <p className="mt-6">No appointments to show.</p>}
      <ul className="mt-6 grid gap-4">
        {appointments.map((item) => (
          <li
            key={item.id}
            className="rounded-card border border-border bg-surface p-5"
          >
            <h2 className="text-xl font-bold">{item.service.name}</h2>
            <p>{item.service.clinic.name}</p>
            <p>
              {new Intl.DateTimeFormat("en-NG", {
                timeZone: item.service.clinic.timezone,
                dateStyle: "medium",
                timeStyle: "short",
              }).format(item.slot.startsAt)}{" "}
              ({item.service.clinic.timezone})
            </p>
            <p className="mb-3">{item.status.replaceAll("_", " ")}</p>
            {provider &&
              (item.status === "SCHEDULED" ||
                (item.status === "CONFIRMED" &&
                  item.slot.startsAt <= new Date())) && (
                <ProviderAppointmentAction
                  id={item.id}
                  upcoming={item.slot.startsAt > new Date()}
                />
              )}
            {!provider &&
              item.slot.startsAt > new Date() &&
              ["SCHEDULED", "CONFIRMED"].includes(item.status) && (
                <>
                  <p className="mb-3 text-sm">
                    You can cancel or reschedule before the appointment starts.
                  </p>
                  <Link
                    className="text-link"
                    href={`/services/${item.serviceId}?reschedule=${item.id}`}
                  >
                    Reschedule
                  </Link>
                  <AppointmentAction id={item.id} />
                </>
              )}
          </li>
        ))}
      </ul>
      <Link className="mt-6 text-link" href="/services">
        Browse services
      </Link>
    </>
  );
}

export default function AppointmentsPage(props: PageProps<"/appointments">) {
  return (
    <main className="section-space">
      <PageContainer>
        <Suspense fallback={<p>Loading appointments…</p>}>
          <AppointmentList {...props} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
