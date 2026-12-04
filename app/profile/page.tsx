import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
import { PageContainer } from "@/components/ui/page-container";

export const metadata = {
  title: "Profile",
  description: "Manage your contact details.",
  robots: { index: false },
};

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <>
      <p className="mt-3">{user.email}</p>
      <ProfileForm name={user.name} phone={user.phone} />
    </>
  );
}

export default function ProfilePage() {
  return (
    <main className="section-space">
      <PageContainer>
        <h1 className="section-heading">Your profile</h1>
        <Suspense fallback={<p>Loading profile…</p>}>
          <Profile />
        </Suspense>
      </PageContainer>
    </main>
  );
}
