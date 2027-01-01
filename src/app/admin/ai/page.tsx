import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Marcus AI" };

type Conv = { id: string; country: string; question: string; provider: string; created_at: string };

export default async function AdminAiPage() {
  await requireAdmin();
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const rows = await db.rows<Conv>("select id, country, question, provider, created_at from ai_conversations order by created_at desc limit 100");
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">Marcus AI Assistant</h1>
          <p className="mt-1 text-sm text-muted-foreground">Educational AI assistant usage and provider status.</p>
        </div>
        <Badge variant={hasOpenAi ? "default" : "secondary"}>
          {hasOpenAi ? "OpenAI API Connected" : "Verified Knowledge Base Mode (add OPENAI_API_KEY for LLM)"}
        </Badge>
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No Ask Marcus conversations yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="max-w-md truncate font-medium">{r.question}</TableCell>
                  <TableCell><Badge variant="secondary">{r.country}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.provider}</TableCell>
                  <TableCell className="nums text-muted-foreground">{formatDate(r.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
