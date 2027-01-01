import { requireAdminApi, route } from "@/lib/api";
import { db } from "@/lib/db";

const csvCell = (value: string | number | boolean | null | undefined) => {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const GET = route(async (request) => {
  await requireAdminApi(request);
  const rows = await db.rows<{
    full_name: string;
    email: string;
    phone: string;
    toolkit_title: string | null;
    youtube_subscribed: number | boolean;
    youtube_verified_at: string | null;
    last_download_at: string | null;
    created_at: string;
  }>(
    `select l.full_name, l.email, l.phone, t.title as toolkit_title, l.youtube_subscribed, l.youtube_verified_at, l.last_download_at, l.created_at
     from toolkit_leads l
     left join toolkits t on t.id = l.toolkit_id
     order by l.created_at desc`,
  );

  const header = ["Name", "Email", "Phone", "Toolkit", "YouTube Subscribed", "Verified At", "Last Download", "Submitted At"];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((r) =>
      [r.full_name, r.email, r.phone, r.toolkit_title ?? "", r.youtube_subscribed ? "Yes" : "No", r.youtube_verified_at ?? "", r.last_download_at ?? "", r.created_at]
        .map(csvCell)
        .join(","),
    ),
  ];

  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="lifeverage-leads.csv"',
      "cache-control": "private, no-store",
    },
  });
});
