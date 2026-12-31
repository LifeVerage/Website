"use client";

import { useEffect } from "react";
import { PageHeader } from "@/components/site/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap py-20 sm:py-28">
      <PageHeader title="This page did not load">The problem is on our side and your progress is safe. Please try again in a moment.</PageHeader>
      <Button size="lg" className="mt-8" onClick={reset}>Try again</Button>
      {error.digest && <p className="mt-6 text-sm text-muted-foreground">Reference: {error.digest}</p>}
    </div>
  );
}
