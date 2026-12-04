import Link from "next/link";
import { connection } from "next/server";
import { SearchIcon } from "@/components/icons";
import { ServiceCard } from "@/components/service-card";
import { PageContainer } from "@/components/ui/page-container";
import { loadServices } from "@/lib/public-services";
import { publicPageMetadata } from "@/lib/page-metadata";

export const metadata = publicPageMetadata(
  "Find healthcare services",
  "Browse published clinic services by category and location.",
);

const pageSize = 10;

export default async function ServicesPage({
  searchParams,
}: PageProps<"/services">) {
  const params = await searchParams;
  await connection();
  const services = await loadServices().catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "P2021") {
      console.warn("The service directory database schema is unavailable.");
      return null;
    }
    throw error;
  });
  if (services === null) {
    return (
      <main className="section-space bg-canvas">
        <PageContainer>
          <h1 className="section-heading">
            Services are temporarily unavailable
          </h1>
          <p className="section-copy">Please try again later.</p>
          <Link href="/" className="text-link">
            Return home
          </Link>
        </PageContainer>
      </main>
    );
  }
  const search = typeof params.query === "string" ? params.query.trim() : "";
  const query = search.toLowerCase();
  const category = typeof params.category === "string" ? params.category : "";
  const location = typeof params.location === "string" ? params.location : "";
  const filteredServices = services.filter(
    (service) =>
      (!query ||
        `${service.name} ${service.description} ${service.clinic.name}`
          .toLowerCase()
          .includes(query)) &&
      (!category || service.category === category) &&
      (!location || service.clinic.location.includes(location)),
  );
  const total = filteredServices.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage =
    typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(requestedPage)
    ? Math.min(pageCount, Math.max(1, requestedPage))
    : 1;
  const offset = (page - 1) * pageSize;
  const pageServices = filteredServices.slice(offset, offset + pageSize);

  function pageHref(target: number) {
    const filters = new URLSearchParams();
    if (search) filters.set("query", search);
    if (category) filters.set("category", category);
    if (location) filters.set("location", location);
    filters.set("page", String(target));
    return `/services?${filters}#service-results`;
  }

  return (
    <main className="section-space bg-canvas">
      <PageContainer>
        <div className="max-w-3xl">
          <p className="section-kicker">Healthcare directory</p>
          <h1 className="section-heading">Find care that works for you.</h1>
          <p className="section-copy">
            Compare participating clinics, supplied prices, visit duration, and
            upcoming appointment times.
          </p>
        </div>
        <form
          action="/services"
          className="mt-10 grid gap-4 rounded-feature border border-border bg-surface p-5 shadow-soft lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-end"
          aria-label="Filter healthcare services"
        >
          <label className="grid gap-2 text-sm font-bold text-forest-950">
            <span>Search services</span>
            <span className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" />
              <input
                name="query"
                defaultValue={
                  typeof params.query === "string" ? params.query : ""
                }
                placeholder="e.g. consultation"
                className="min-h-12 w-full rounded-control border border-border bg-white pr-3 pl-11 text-base outline-none focus:border-forest-700"
              />
            </span>
          </label>
          <label className="grid gap-2 text-sm font-bold text-forest-950">
            <span>Category</span>
            <select
              name="category"
              defaultValue={category}
              className="min-h-12 rounded-control border border-border bg-white px-3 text-base outline-none focus:border-forest-700"
            >
              <option value="">All categories</option>
              {[...new Set(services.map((service) => service.category))]
                .sort()
                .map((value) => (
                  <option key={value}>{value}</option>
                ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-bold text-forest-950">
            <span>Location</span>
            <select
              name="location"
              defaultValue={location}
              className="min-h-12 rounded-control border border-border bg-white px-3 text-base outline-none focus:border-forest-700"
            >
              <option value="">All locations</option>
              {[...new Set(services.map((service) => service.clinic.location))]
                .sort()
                .map((value) => (
                  <option key={value}>{value}</option>
                ))}
            </select>
          </label>
          <button type="submit" className="button button-primary">
            Apply filters
          </button>
        </form>
        <div
          id="service-results"
          className="mt-8 flex flex-wrap items-center justify-between gap-4"
        >
          <p className="font-bold text-forest-950" aria-live="polite">
            {total > 0
              ? `Showing ${offset + 1}–${offset + pageServices.length} of ${total} ${total === 1 ? "service" : "services"}`
              : "0 services found"}
          </p>
          {(query || category || location) && (
            <Link href="/services" className="text-link text-sm">
              Clear all filters
            </Link>
          )}
        </div>
        {pageServices.length > 0 ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {pageServices.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-feature border border-dashed border-border bg-surface px-6 py-16 text-center">
            <h2 className="font-display text-3xl text-forest-950">
              No matching services yet.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-muted">
              Try another category or location, or clear the filters to see
              every published service.
            </p>
            <Link href="/services" className="button button-primary mt-6">
              Reset filters
            </Link>
          </div>
        )}
        {pageCount > 1 && (
          <nav
            aria-label="Service results pages"
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            {page > 1 && (
              <Link
                href={pageHref(page - 1)}
                className="button button-secondary"
              >
                Previous
              </Link>
            )}
            <p className="text-sm font-bold text-forest-950">
              Page {page} of {pageCount}
            </p>
            {page < pageCount && (
              <Link
                href={pageHref(page + 1)}
                className="button button-secondary"
              >
                Next
              </Link>
            )}
          </nav>
        )}
      </PageContainer>
    </main>
  );
}
