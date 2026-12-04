import type { Metadata } from "next";
import { AccountForm } from "@/components/account-form";
import { PageContainer } from "@/components/ui/page-container";

export const metadata: Metadata = {
  title: "Provider sign in",
  description: "Sign in or create a provider account to set up your clinic.",
  robots: { index: false },
};

export default function ProviderSignInPage() {
  return (
    <main className="section-space">
      <PageContainer>
        <section className="mx-auto max-w-xl rounded-feature border border-border bg-surface p-6 sm:p-10">
          <AccountForm provider />
        </section>
      </PageContainer>
    </main>
  );
}
