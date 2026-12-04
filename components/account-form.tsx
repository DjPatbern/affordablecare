"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

export function AccountForm() {
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(
        register ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setError(
          typeof result.error === "string" ? result.error : "Please try again.",
        );
        return;
      }
      // Start a fresh request so protected pages read the new session cookie.
      const params = new URLSearchParams(window.location.search);
      const service = params.get("service");
      const slot = params.get("slot");
      if (service && /^[\da-f-]{36}$/i.test(service)) {
        const query = slot ? `?${new URLSearchParams({ slot })}` : "";
        window.location.replace(`/services/${service}${query}`);
        return;
      }
      window.location.replace("/appointments");
    } catch {
      setError("The request failed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <h1 className="section-heading">
        {register ? "Create a patient account" : "Sign in"}
      </h1>
      {register && (
        <label className="grid gap-2">
          Name
          <input
            className="rounded-control border border-border p-3"
            name="name"
            autoComplete="name"
            required
          />
        </label>
      )}
      <label className="grid gap-2">
        Email
        <input
          className="rounded-control border border-border p-3"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>
      <label className="grid gap-2">
        Password
        <input
          className="rounded-control border border-border p-3"
          name="password"
          type="password"
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : undefined}
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        type="submit"
        className="button button-primary"
        disabled={pending}
      >
        {pending ? "Please wait…" : register ? "Create account" : "Sign in"}
      </button>
      <button
        type="button"
        className="button button-secondary"
        disabled={pending}
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register ? "Use an existing account" : "Create a patient account"}
      </button>
      <Link href="/services" className="text-link">
        Browse services
      </Link>
    </form>
  );
}
