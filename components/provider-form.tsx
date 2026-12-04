"use client";

import { useActionState, type ReactNode } from "react";
import { manageClinic } from "@/app/provider/actions";

export function ProviderForm({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const [message, action, pending] = useActionState(manageClinic, "");
  return (
    <form
      action={action}
      className="mt-4 grid gap-3 rounded-card border border-border bg-surface p-4 [&_input:not([type=hidden])]:w-full [&_input:not([type=hidden])]:rounded-control [&_input:not([type=hidden])]:border [&_input:not([type=hidden])]:p-2"
    >
      {children}
      <button className="button button-primary" disabled={pending}>
        {pending ? "Saving…" : label}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
