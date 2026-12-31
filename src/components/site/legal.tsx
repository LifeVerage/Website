import { PageHeader, Prose } from "./page";

export const LEGAL_UPDATED = "29 December 2026";

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="wrap py-12 sm:py-16">
      <PageHeader title={title}>{intro}</PageHeader>
      <Prose>
        <p className="text-sm">Last updated: {LEGAL_UPDATED}</p>
        {children}
      </Prose>
    </div>
  );
}
