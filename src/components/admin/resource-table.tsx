import { Plus } from "lucide-react";
import type { Resource } from "@/lib/queries";
import { FILE_LABEL } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/format";
import { DownloadButton } from "@/components/toolkit/resource-row";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DeleteButton } from "./form";
import { ResourceDialog } from "./resource-form";

export function ResourceTable({ heading, resources, toolkits, toolkitId }: { heading?: string; resources: Resource[]; toolkits: { id: string; title: string }[]; toolkitId?: string }) {
  return (
    <>
      {heading && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl">{heading}</h2>
          <ResourceDialog toolkits={toolkits} toolkitId={toolkitId}><Button size="sm"><Plus /> Add file</Button></ResourceDialog>
        </div>
      )}
      {resources.length === 0 ? <p className="text-sm text-muted-foreground">No files here yet.</p> : (
        <Table>
          <TableHeader><TableRow><TableHead>File</TableHead>{!toolkitId && <TableHead>Toolkit</TableHead>}<TableHead>Category</TableHead><TableHead>Updated</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {resources.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="min-w-48 whitespace-normal"><span className="font-medium">{r.title}</span><span className="nums block text-xs text-muted-foreground">{FILE_LABEL[r.file_type]}, {formatBytes(r.file_size)}</span></TableCell>
                {!toolkitId && <TableCell>{toolkits.find((t) => t.id === r.toolkit_id)?.title}</TableCell>}
                <TableCell>{r.category}</TableCell>
                <TableCell className="nums">{formatDate(r.updated_at)}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <DownloadButton id={r.id} title={r.title} size="sm" variant="outline" />
                    <ResourceDialog resource={r} toolkits={toolkits}><Button variant="outline" size="sm" aria-label={`Edit ${r.title}`}>Edit</Button></ResourceDialog>
                    <DeleteButton path={`/api/admin/resources/${r.id}`} what={r.title} warning="The file and its download history are deleted." />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}
