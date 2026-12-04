"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarIcon } from "@/components/icons";
import type { AvailabilitySlot } from "@/lib/services";
export function AvailabilityPicker({
  slots,
  timezone,
  serviceId,
  initialSlot,
  appointmentId,
}: {
  slots: AvailabilitySlot[];
  timezone: string;
  serviceId: string;
  initialSlot?: string;
  appointmentId?: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSlot ?? null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const selected = slots.find((slot) => slot.id === selectedId);

  async function book() {
    if (!selected || pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        appointmentId
          ? `/api/appointments/${appointmentId}/reschedule`
          : "/api/appointments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ serviceId, slotId: selected.id }),
        },
      );
      if (response.status === 401) {
        router.push(
          `/login?${new URLSearchParams({ service: serviceId, slot: selected.id })}`,
        );
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        setError(result.error?.message ?? "Booking could not be completed.");
        if (response.status === 409) router.refresh();
        return;
      }
      router.push(appointmentId ? "/appointments" : "/appointments?booked=1");
    } catch {
      setError("The request failed. Check your appointments before retrying.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-forest-950">
          Choose an appointment time
        </h2>
        <span className="text-xs font-bold text-muted">{timezone}</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        Times are shown in the clinic timezone. Selecting a time does not
        reserve it until booking is confirmed.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {slots.map((slot) => (
          <button
            key={slot.id}
            type="button"
            onClick={() => setSelectedId(slot.id)}
            disabled={pending}
            aria-pressed={selectedId === slot.id}
            className={`min-h-16 rounded-control border p-3 text-left transition ${selectedId === slot.id ? "border-forest-800 bg-sage-100 ring-2 ring-forest-800/15" : "border-border bg-white hover:border-forest-700"}`}
          >
            <span className="block text-xs font-bold tracking-wide text-muted uppercase">
              {slot.dateLabel}
            </span>
            <span className="mt-1 block font-extrabold text-forest-950">
              {slot.label}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-card bg-sage-100 p-4">
        {selected ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-3 font-bold text-forest-950">
              <CalendarIcon className="size-5 text-forest-700" />{" "}
              {selected.dateLabel} at {selected.label}
            </p>
            <button
              type="button"
              className="button button-primary"
              onClick={book}
              disabled={pending}
            >
              {pending
                ? "Saving…"
                : appointmentId
                  ? "Confirm new time"
                  : "Confirm appointment"}
            </button>
          </div>
        ) : (
          <p className="text-sm font-semibold text-muted">
            {slots.length
              ? "Select a time to continue."
              : "No upcoming times are available."}
          </p>
        )}
      </div>
      {error && (
        <p className="mt-3" role="alert">
          {error}
        </p>
      )}
      <Link href="/appointments" className="mt-3 text-link">
        My appointments
      </Link>
    </div>
  );
}
