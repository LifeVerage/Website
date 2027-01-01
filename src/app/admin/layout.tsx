import type { Metadata } from "next";
import { SectionNav } from "@/components/dashboard/section-nav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | LifeVerage Admin" }, robots: { index: false } };

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/toolkits", label: "Toolkits" },
  { href: "/admin/videos", label: "Videos" },
  { href: "/admin/resources", label: "Resources" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/ai", label: "Marcus AI" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wrap grid gap-8 py-6 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-10 lg:py-12">
      <SectionNav label="Admin" links={LINKS} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
