"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/profile/actions";

export function ProfileForm({
  name,
  phone,
}: {
  name: string;
  phone: string | null;
}) {
  const [message, action, pending] = useActionState(saveProfile, "");
  return (
    <form className="mt-5 grid max-w-md gap-4" action={action}>
      <label className="grid gap-2">
        Name
        <input
          className="rounded-control border p-3"
          name="name"
          defaultValue={name}
          required
          maxLength={100}
        />
      </label>
      <label className="grid gap-2">
        Phone
        <input
          className="rounded-control border p-3"
          name="phone"
          type="tel"
          defaultValue={phone ?? ""}
          maxLength={32}
        />
      </label>
      <button className="button button-primary" disabled={pending}>
        {pending ? "Saving…" : "Save profile"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
