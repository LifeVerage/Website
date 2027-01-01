"use client";

import { useState } from "react";
import { Bookmark, Check, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/client-api";
import type { CountryCode } from "@/lib/country";

type Props = {
  slug: string;
  label: string;
  country: CountryCode;
  inputs: Record<string, string | number>;
  outputs: Record<string, string | number>;
};

export function CalculatorActions({ slug, label, country, inputs, outputs }: Props) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function downloadCsv() {
    const esc = (v: string | number) => {
      const s = String(v);
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows: [string, string, string | number][] = [
      ["Section", "Item", "Value"],
      ["Meta", "Calculator", label],
      ["Meta", "Country", country === "CA" ? "Canada (CAD)" : "United States (USD)"],
      ["Meta", "Generated", new Date().toISOString().slice(0, 10)],
      ...Object.entries(inputs).map(([k, v]): [string, string, string | number] => ["Input", k, v]),
      ...Object.entries(outputs).map(([k, v]): [string, string, string | number] => ["Result", k, v]),
      ["Disclaimer", "Note", "Educational estimate from LifeVerage (lifeverage.world). Not financial or tax advice."],
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lifeverage-${slug}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded.");
  }

  async function saveCalculation() {
    setSaving(true);
    const res = await apiRequest<{ id: string }>("/api/calculations", {
      method: "POST",
      body: { calculator_slug: slug, country, label, inputs, outputs },
    });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.status === 401 ? "Sign in at /sign-in to save calculations to My LifeVerage Dashboard." : res.message);
      return;
    }
    setSaved(true);
    toast.success("Saved to My LifeVerage Dashboard.");
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t pt-5">
      <Button type="button" variant="outline" size="sm" onClick={downloadCsv}>
        <Download className="size-4" /> Download CSV Report
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={saveCalculation} disabled={saving}>
        {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4 text-success" /> : <Bookmark className="size-4" />}
        {saved ? "Saved to Dashboard" : "Save Calculation"}
      </Button>
    </div>
  );
}
