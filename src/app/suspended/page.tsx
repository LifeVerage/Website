import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/page";
import { SubmitButton } from "@/components/site/submit-button";
import { signOut } from "../actions";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };

export default function SuspendedPage() {
  return (
    <div className="wrap py-20 sm:py-28">
      <PageHeader title="This account is suspended">
        You cannot open toolkits or save progress with this account. If you think this is a mistake, please <Link href="/contact" className="link">contact us</Link>.
      </PageHeader>
      <form action={signOut} className="mt-8"><SubmitButton variant="outline" size="lg">Log out</SubmitButton></form>
    </div>
  );
}
