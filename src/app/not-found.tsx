import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="wrap py-20 sm:py-28">
      <PageHeader title="This page is not here">The link may be old, or the toolkit may have been unpublished.</PageHeader>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/toolkits">Browse toolkits</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/calculators">Open calculators</Link></Button>
      </div>
    </div>
  );
}
