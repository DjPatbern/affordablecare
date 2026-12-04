import type { Metadata } from "next";
import { AccountForm } from "@/components/account-form";
import { PageContainer } from "@/components/ui/page-container";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to manage AffordableCare appointments.",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <main className="section-space">
      <PageContainer>
        <section className="mx-auto max-w-xl rounded-feature border border-border bg-surface p-6 sm:p-10">
          <AccountForm />
        </section>
      </PageContainer>
    </main>
  );
}
