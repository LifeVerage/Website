export type AuditRow = { id: number; action: string; entity: string; details: Record<string, { from: unknown; to: unknown }>; created_at: string; actor: { full_name: string | null; email: string } | null };

const ENTITY: Record<string, string> = { youtube_videos: "video", toolkits: "toolkit", resources: "resource", learning_quizzes: "quiz", access_grants: "toolkit access", profiles: "user" };
const VERB: Record<string, string> = { insert: "added a", update: "changed a", delete: "deleted a" };
const show = (value: unknown) => {
  const text = value === null || value === undefined || value === "" ? "empty" : typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
};

export function AuditList({ rows }: { rows: AuditRow[] }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No admin changes have been made yet.</p>;
  return (
    <ul className="border-t text-sm">
      {rows.map((row) => {
        const name = row.details.title?.to ?? row.details.title?.from;
        const changes = Object.entries(row.details).filter(([key]) => !["id", "user_id", "toolkit_id", "actor_id"].includes(key));
        return (
          <li key={row.id} className="border-b py-3">
            <div className="flex flex-wrap justify-between gap-x-6">
              <p><strong className="font-medium">{row.actor?.full_name || row.actor?.email || "Deleted account"}</strong> {VERB[row.action] ?? row.action} {ENTITY[row.entity] ?? row.entity}{name ? `: ${show(name)}` : ""}</p>
              <time dateTime={row.created_at} className="nums text-muted-foreground">{new Date(row.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}</time>
            </div>
            {row.action === "update" && changes.length > 0 && (
              <p className="mt-1 break-words text-muted-foreground">{changes.map(([key, c]) => `${key.replaceAll("_", " ")}: ${show(c.from)} → ${show(c.to)}`).join("; ")}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
