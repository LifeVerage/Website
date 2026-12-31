import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { PageHeader } from "@/components/site/page";
import { Button } from "@/components/ui/button";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Contact", description: "How to reach LifeVerage.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  const { contactEmail, channelUrl } = publicEnv;
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title="Contact">
        Found a mistake in a file, or have a question about your account or data? Please tell us the toolkit and what you expected to see. Never send account numbers, passwords or other financial details.
      </PageHeader>
      <div className="mt-8 flex flex-wrap gap-3">
        {contactEmail && <Button asChild size="lg"><a href={`mailto:${contactEmail}`}><Mail /> {contactEmail}</a></Button>}
        {channelUrl && <Button asChild size="lg" variant="outline"><a href={channelUrl} target="_blank" rel="noopener noreferrer">Comment on YouTube</a></Button>}
        {!contactEmail && !channelUrl && <p className="text-muted-foreground">Contact details will be added here shortly.</p>}
      </div>
    </div>
  );
}
