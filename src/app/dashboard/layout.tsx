import type { Metadata } from "next";
import { SectionNav } from "@/components/dashboard/section-nav";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | LifeVerage" }, robots: { index: false } };

const LINKS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/planner", label: "Wealth Planner" },
  { href: "/dashboard/calculations", label: "Saved Calcs" },
  { href: "/dashboard/toolkits", label: "My Toolkits" },
  { href: "/dashboard/downloads", label: "My Downloads" },
  { href: "/dashboard/learning", label: "My Learning" },
  { href: "/dashboard/settings", label: "Settings" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireProfile("/dashboard");
  return (
    <div className="wrap grid gap-8 py-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-12 lg:py-14">
      <SectionNav label="Dashboard" links={LINKS} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
