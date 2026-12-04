import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageContainer } from "@/components/ui/page-container";
import { ProviderForm } from "@/components/provider-form";

export const metadata = {
  title: "Clinic dashboard",
  description: "Manage clinic services and availability.",
  robots: { index: false },
};

type Fields = {
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  priceMinor: number | null;
  currency: string | null;
  status: string;
};

function ServiceFields({ service }: { service?: Fields }) {
  return (
    <>
      <label>
        Service name
        <input
          name="name"
          defaultValue={service?.name}
          required
          maxLength={100}
        />
      </label>
      <label>
        Category
        <input
          name="category"
          defaultValue={service?.category}
          required
          maxLength={60}
        />
      </label>
      <label>
        Description
        <textarea
          className="block w-full rounded-control border p-2"
          name="description"
          defaultValue={service?.description}
          required
          maxLength={2000}
        />
      </label>
      <label>
        Duration in minutes
        <input
          name="duration"
          type="number"
          min={5}
          max={480}
          defaultValue={service?.durationMinutes ?? 30}
          required
        />
      </label>
      <label>
        Price in minor units (optional)
        <input
          name="price"
          type="number"
          min={0}
          defaultValue={service?.priceMinor ?? ""}
        />
      </label>
      <label>
        Currency code
        <input
          name="currency"
          maxLength={3}
          defaultValue={service?.currency ?? ""}
        />
      </label>
      <label>
        Visibility{" "}
        <select
          name="status"
          className="rounded-control border p-2"
          defaultValue={service?.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT"}
        >
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
        </select>
      </label>
    </>
  );
}

async function ClinicDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/provider/sign-in");
  if (user.role !== "PROVIDER")
    return <p>Sign in with a provider account to manage clinics.</p>;
  const clinics = await prisma.clinic.findMany({
    where: { memberships: { some: { userId: user.id } } },
    include: {
      services: {
        orderBy: { name: "asc" },
        include: {
          availability: {
            where: { startsAt: { gt: new Date() }, status: { not: "BLOCKED" } },
            orderBy: { startsAt: "asc" },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <h1 className="section-heading">Clinic dashboard</h1>
      <Link className="text-link" href="/appointments">
        Clinic appointments
      </Link>
      <details className="mt-6" open={clinics.length === 0}>
        <summary>Add a clinic</summary>
        <ProviderForm label="Create clinic draft">
          <input name="operation" type="hidden" value="clinic-create" />
          <p>Add only clinics you are authorized to represent.</p>
          <label>
            Clinic name
            <input name="name" required maxLength={150} />
          </label>
          <label>
            Street address
            <input name="address" required maxLength={150} />
          </label>
          <label>
            City
            <input name="city" required maxLength={150} />
          </label>
          <label>
            Country
            <input name="country" required maxLength={150} />
          </label>
          <label>
            Time zone
            <input
              name="timezone"
              placeholder="Africa/Lagos"
              required
              maxLength={150}
            />
          </label>
          <label>
            Description (optional)
            <textarea
              name="description"
              maxLength={2000}
              className="block w-full rounded-control border p-2"
            />
          </label>
        </ProviderForm>
      </details>
      {clinics.map((clinic) => (
        <section key={clinic.id} className="mt-8">
          <h2 className="text-2xl font-bold">{clinic.name}</h2>
          <p>
            {clinic.timezone} · {clinic.status.toLowerCase()}
          </p>
          {clinic.status === "DRAFT" && (
            <ProviderForm label="Publish clinic">
              <input name="operation" type="hidden" value="clinic-publish" />
              <input name="clinicId" type="hidden" value={clinic.id} />
              <p>Publish this clinic before publishing its services.</p>
            </ProviderForm>
          )}
          <details className="mt-4">
            <summary>Create a service</summary>
            <ProviderForm label="Create service">
              <input name="operation" type="hidden" value="service" />
              <input name="clinicId" type="hidden" value={clinic.id} />
              <ServiceFields />
            </ProviderForm>
          </details>
          {clinic.services.map((service) => (
            <details
              className="mt-4 rounded-card border border-border p-4"
              key={service.id}
            >
              <summary>
                {service.name} · {service.status}
              </summary>
              <ProviderForm label="Save service">
                <input name="operation" type="hidden" value="service" />
                <input name="clinicId" type="hidden" value={clinic.id} />
                <input name="serviceId" type="hidden" value={service.id} />
                <ServiceFields service={service} />
              </ProviderForm>
              <ProviderForm label="Add availability">
                <input name="operation" type="hidden" value="slot" />
                <input name="clinicId" type="hidden" value={clinic.id} />
                <input name="serviceId" type="hidden" value={service.id} />
                <label>
                  Start time including UTC offset
                  <input
                    name="startsAt"
                    placeholder="YYYY-MM-DDTHH:mm+01:00"
                    required
                  />
                </label>
              </ProviderForm>
              <h3 className="mt-4 font-bold">Upcoming availability</h3>
              {service.availability.length === 0 && <p>No upcoming slots.</p>}
              <ul className="mt-3 grid gap-4">
                {service.availability.map((slot) => (
                  <li key={slot.id}>
                    <p>
                      {new Intl.DateTimeFormat("en", {
                        timeZone: clinic.timezone,
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(slot.startsAt)}{" "}
                      · {slot.status.toLowerCase()}
                    </p>
                    {slot.status === "OPEN" && (
                      <details>
                        <summary>Manage open slot</summary>
                        <ProviderForm label="Save new time">
                          <input
                            name="operation"
                            type="hidden"
                            value="slot-edit"
                          />
                          <input
                            name="clinicId"
                            type="hidden"
                            value={clinic.id}
                          />
                          <input
                            name="serviceId"
                            type="hidden"
                            value={service.id}
                          />
                          <input name="slotId" type="hidden" value={slot.id} />
                          <label>
                            New start time including UTC offset
                            <input
                              name="startsAt"
                              placeholder="YYYY-MM-DDTHH:mm+01:00"
                              required
                            />
                          </label>
                        </ProviderForm>
                        <ProviderForm label="Remove availability">
                          <input
                            name="operation"
                            type="hidden"
                            value="slot-remove"
                          />
                          <input
                            name="clinicId"
                            type="hidden"
                            value={clinic.id}
                          />
                          <input
                            name="serviceId"
                            type="hidden"
                            value={service.id}
                          />
                          <input name="slotId" type="hidden" value={slot.id} />
                          <p>Remove this time from the public booking page.</p>
                        </ProviderForm>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </section>
      ))}
    </>
  );
}

export default function ProviderPage() {
  return (
    <main className="section-space">
      <PageContainer>
        <Suspense fallback={<p>Loading clinics…</p>}>
          <ClinicDashboard />
        </Suspense>
      </PageContainer>
    </main>
  );
}
