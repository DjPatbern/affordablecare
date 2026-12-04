import { Suspense, cache } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { loadServices } from "@/lib/public-services";
import { publicPageMetadata } from "@/lib/page-metadata";
import { PageContainer } from "@/components/ui/page-container";
import { ServiceCard } from "@/components/service-card";

const getClinic = cache(async (id: string) => {
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return null;
  await connection();
  return prisma.clinic.findFirst({ where: { id, status: "PUBLISHED" } });
});

export async function generateMetadata({
  params,
}: PageProps<"/clinics/[clinicId]">) {
  const clinic = await getClinic((await params).clinicId);
  return clinic
    ? publicPageMetadata(
        clinic.name,
        clinic.description ?? `Browse services from ${clinic.name}.`,
      )
    : { title: "Clinic not found", robots: { index: false } };
}

async function ClinicDetails({ params }: PageProps<"/clinics/[clinicId]">) {
  const clinic = await getClinic((await params).clinicId);
  if (!clinic) notFound();
  const services = await loadServices(undefined, clinic.id);
  return (
    <>
      <h1 className="section-heading">{clinic.name}</h1>
      <p className="section-copy">{clinic.description}</p>
      <p className="mt-4">
        {[clinic.addressLine1, clinic.city, clinic.region, clinic.country]
          .filter(Boolean)
          .join(", ")}
      </p>
      {clinic.phone && <p>Phone: {clinic.phone}</p>}
      <h2 className="mt-8 text-2xl font-bold">Clinic services</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {services.length ? (
          services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))
        ) : (
          <p>No services are currently listed.</p>
        )}
      </div>
    </>
  );
}

export default function ClinicPage(props: PageProps<"/clinics/[clinicId]">) {
  return (
    <main className="section-space">
      <PageContainer>
        <Suspense fallback={<p>Loading clinic…</p>}>
          <ClinicDetails {...props} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
