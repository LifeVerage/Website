import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { AdminHeader } from "@/components/admin/parts";
import { ResourceDialog } from "@/components/admin/resource-form";
import { ResourceTable } from "@/components/admin/resource-table";
import { Button } from "@/components/ui/button";
import { adminPage } from "@/lib/admin-queries";
import { RESOURCE_COLUMNS, toResource } from "@/lib/queries";

export const metadata: Metadata = { title: "Resources" };

export default async function ResourcesPage() {
  const { db } = await adminPage("/admin/resources");
  const [resources, toolkits] = await Promise.all([
    db.rows<Parameters<typeof toResource>[0]>(`select ${RESOURCE_COLUMNS} from resources order by updated_at desc, title`),
    db.rows<{ id: string; title: string }>("select id, title from toolkits order by title"),
  ]);
  return (
    <>
      <AdminHeader title="Resources" action={toolkits.length ? <ResourceDialog toolkits={toolkits}><Button><Plus /> Add file</Button></ResourceDialog> : undefined}>
        {toolkits.length ? "Every file in every toolkit." : "Create a toolkit first, then add files to it."}
      </AdminHeader>
      <ResourceTable resources={resources.map(toResource)} toolkits={toolkits} />
    </>
  );
}
