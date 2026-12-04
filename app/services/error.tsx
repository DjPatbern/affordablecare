"use client";

export default function ServicesError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="section-heading">Services are temporarily unavailable</h1>
      <button className="button button-primary mt-4" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
