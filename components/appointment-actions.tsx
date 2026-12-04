"use client";

import { useActionState, useState } from "react";
import { updateProviderAppointment } from "@/app/appointments/actions";
import { useRouter } from "next/navigation";

export function ProviderAppointmentAction({
  id,
  upcoming,
}: {
  id: string;
  upcoming: boolean;
}) {
  const [message, action, pending] = useActionState(
    updateProviderAppointment,
    "",
  );
  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input type="hidden" name="id" value={id} />
      {upcoming ? (
        <button
          className="button button-secondary"
          name="status"
          value="CONFIRMED"
          disabled={pending}
        >
          Confirm
        </button>
      ) : (
        <>
          <button
            className="button button-secondary"
            name="status"
            value="COMPLETED"
            disabled={pending}
          >
            Mark completed
          </button>
          <button
            className="button button-secondary"
            name="status"
            value="NO_SHOW"
            disabled={pending}
          >
            Mark no-show
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </form>
  );
}

export function AppointmentAction({ id }: { id?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (id && !window.confirm("Cancel this appointment?")) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(
        id ? `/api/appointments/${id}` : "/api/auth/logout",
        {
          method: id ? "PATCH" : "POST",
        },
      );
      if (!response.ok) {
        const result = await response.json();
        setError(
          result.error?.message ?? "The request failed. Please try again.",
        );
        return;
      }
      if (!id) router.replace("/login");
      router.refresh();
    } catch {
      setError("The request failed. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <button
        className="button button-secondary"
        onClick={submit}
        disabled={pending}
      >
        {pending ? "Please wait…" : id ? "Cancel appointment" : "Sign out"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
