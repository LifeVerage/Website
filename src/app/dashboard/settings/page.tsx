import type { Metadata } from "next";
import { signOut } from "@/app/actions";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { SubmitButton } from "@/components/site/submit-button";
import { SubscriptionPanel } from "@/components/toolkit/subscription-panel";
import { requireProfile } from "@/lib/auth";
import { isSubscriptionCheckConfigured } from "@/lib/env.server";

export const metadata: Metadata = { title: "Settings" };

const NOTICE: Record<string, string> = { connected: "YouTube is connected.", cancelled: "YouTube was not connected.", failed: "YouTube could not be connected. Please try again." };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const profile = await requireProfile("/dashboard/settings");
  const { youtube } = await searchParams;
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Settings</h1>
      <section className="mt-8">
        <h2 className="mb-5 text-xl">Profile</h2>
        <ProfileForm name={profile.full_name ?? ""} email={profile.email} emailUpdates={profile.email_updates} />
      </section>
      {isSubscriptionCheckConfigured && (
        <section className="mt-12 max-w-2xl border-t pt-8">
          <h2 className="mb-3 text-xl">YouTube connection (optional)</h2>
          <SubscriptionPanel returnTo="/dashboard/settings" connectedNotice={youtube ? NOTICE[youtube] : undefined} />
        </section>
      )}
      <section className="mt-12 border-t pt-8">
        <h2 className="mb-4 text-xl">Session</h2>
        <form action={signOut}><SubmitButton variant="outline">Log out</SubmitButton></form>
      </section>
    </>
  );
}
