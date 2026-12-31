import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { AdminHeader } from "@/components/admin/parts";
import { ResourceDialog } from "@/components/admin/resource-form";
import { ResourceTable } from "@/components/admin/resource-table";
import { Button } from "@/components/ui/button";
import { adminClient } from "@/lib/admin-queries";
import type { Resource } from "@/lib/queries";

export const metadata: Metadata = { title: "Resources" };

export default async function ResourcesPage() {
  const { supabase } = await adminClient("/admin/resources");
  const [resources, toolkits] = await Promise.all([
    supabase.from("resources").select("id, toolkit_id, title, description, preview_points, thumbnail_url, file_type, file_size, category, created_at, updated_at").order("updated_at", { ascending: false }),
    supabase.from("toolkits").select("id, title").order("title"),
  ]);
  if (resources.error) throw new Error(resources.error.message);
  return (
    <>
      <AdminHeader title="Resources" action={toolkits.data?.length ? <ResourceDialog toolkits={toolkits.data}><Button><Plus /> Add file</Button></ResourceDialog> : undefined}>
        {toolkits.data?.length ? "Every file in every toolkit." : "Create a toolkit first, then add files to it."}
      </AdminHeader>
      <ResourceTable resources={resources.data as Resource[]} toolkits={toolkits.data ?? []} />
    </>
  );
}
