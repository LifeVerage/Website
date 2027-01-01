"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/client-api";
import { type CountryCode, formatMoney } from "@/lib/country";

export type FinancialProfile = {
  country: CountryCode;
  monthly_income: number;
  monthly_expenses: number;
  total_assets: number;
  total_debt: number;
  emergency_fund: number;
  retirement_savings: number;
};

export type GoalItem = { id: string; title: string; category: string; target_amount: number; current_amount: number; target_date: string | null };
export type BudgetItem = { id: string; category: string; kind: "income" | "expense" | "saving"; monthly_amount: number };
export type DebtItem = { id: string; label: string; balance: number; apr: number; minimum_payment: number };

export function WealthPlanner({
  initialProfile,
  initialGoals,
  initialBudget,
  initialDebts,
}: {
  initialProfile: FinancialProfile;
  initialGoals: GoalItem[];
  initialBudget: BudgetItem[];
  initialDebts: DebtItem[];
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<FinancialProfile>(initialProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  const [goalForm, setGoalForm] = useState({ title: "", target: "", current: "0" });
  const [budgetForm, setBudgetForm] = useState({ category: "", kind: "expense" as "income" | "expense" | "saving", amount: "" });
  const [debtForm, setDebtForm] = useState({ label: "", balance: "", apr: "", min: "" });
  const [busy, setBusy] = useState(false);

  const fmt = (n: number) => formatMoney(n, profile.country);
  const netWorth = profile.total_assets - profile.total_debt;
  const savingsRate = profile.monthly_income > 0 ? ((profile.monthly_income - profile.monthly_expenses) / profile.monthly_income) * 100 : 0;
  const efMonths = profile.monthly_expenses > 0 ? profile.emergency_fund / profile.monthly_expenses : 0;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await apiRequest("/api/dashboard/planner", { method: "PUT", body: profile });
    setSavingProfile(false);
    if (!res.ok) return void toast.error(res.message);
    toast.success("Financial snapshot saved.");
    router.refresh();
  }

  async function addItem(body: Record<string, unknown>, reset: () => void) {
    setBusy(true);
    const res = await apiRequest("/api/dashboard/planner", { method: "POST", body });
    setBusy(false);
    if (!res.ok) return void toast.error(res.message);
    reset();
    toast.success("Saved.");
    router.refresh();
  }

  async function removeItem(entity: "goal" | "budget" | "debt", id: string) {
    const res = await apiRequest(`/api/dashboard/planner?entity=${entity}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return void toast.error(res.message);
    toast.success("Removed.");
    router.refresh();
  }

  function exportReport() {
    const lines = [
      "Section,Item,Value",
      `Snapshot,Country,${profile.country === "CA" ? "Canada (CAD)" : "USA (USD)"}`,
      `Snapshot,Net Worth,${netWorth}`,
      `Snapshot,Monthly Income,${profile.monthly_income}`,
      `Snapshot,Monthly Expenses,${profile.monthly_expenses}`,
      `Snapshot,Savings Rate %,${savingsRate.toFixed(1)}%`,
      `Snapshot,Emergency Fund,${profile.emergency_fund}`,
      `Snapshot,Retirement Savings,${profile.retirement_savings}`,
      `Snapshot,Total Debt,${profile.total_debt}`,
      ...initialGoals.map((g) => `Goal,"${g.title.replace(/"/g, '""')}",${g.current_amount}/${g.target_amount}`),
      ...initialDebts.map((d) => `Debt,"${d.label.replace(/"/g, '""')}",${d.balance} @ ${d.apr}%`),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-lifeverage-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl">My Wealth Planner</h1>
          <p className="mt-1 text-sm text-muted-foreground">Private to your account. Update your snapshot, goals, monthly budget, and debt payoff list anytime.</p>
        </div>
        <Button type="button" variant="outline" onClick={exportReport}>
          <Download className="size-4" /> Export Personal Report
        </Button>
      </div>

      {/* KPI Strip */}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Net Worth", value: fmt(netWorth) },
          { label: "Savings Rate", value: `${savingsRate.toFixed(1)}%` },
          { label: "Emergency Buffer", value: `${efMonths.toFixed(1)} mo` },
          { label: "Retirement Savings", value: fmt(profile.retirement_savings) },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border bg-card p-5 shadow-card">
            <dt className="text-xs font-medium text-muted-foreground">{k.label}</dt>
            <dd className="nums mt-1.5 font-display text-2xl font-bold">{k.value}</dd>
          </div>
        ))}
      </dl>

      {/* Snapshot Editor */}
      <form onSubmit={saveProfile} className="rounded-xl border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <h2 className="text-xl">Financial Snapshot</h2>
          <div className="inline-flex rounded-md border bg-surface p-0.5 text-xs font-medium">
            {(["US", "CA"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setProfile((p) => ({ ...p, country: c }))}
                className={`rounded px-2.5 py-1 ${profile.country === c ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"}`}
              >
                {c === "US" ? "USA (USD)" : "Canada (CAD)"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["monthly_income", "Monthly take-home income"],
              ["monthly_expenses", "Monthly expenses"],
              ["total_assets", "Total assets"],
              ["total_debt", "Total debt"],
              ["emergency_fund", "Emergency fund"],
              ["retirement_savings", "Retirement savings"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`p-${key}`} className="text-xs">{label}</Label>
              <Input
                id={`p-${key}`}
                type="number"
                min={0}
                step="any"
                value={profile[key]}
                onChange={(e) => setProfile((p) => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))}
                className="nums"
              />
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? <Loader2 className="size-4 animate-spin" /> : null} Save Snapshot
          </Button>
        </div>
      </form>

      {/* Goals */}
      <section className="rounded-xl border bg-card p-6 shadow-card">
        <h2 className="text-xl">Financial Goals</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void addItem(
              { entity: "goal", title: goalForm.title, target_amount: Number(goalForm.target) || 0, current_amount: Number(goalForm.current) || 0 },
              () => setGoalForm({ title: "", target: "", current: "0" }),
            );
          }}
          className="mt-4 grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr_auto]"
        >
          <Input placeholder="Goal (e.g., 6-month emergency fund)" value={goalForm.title} onChange={(e) => setGoalForm((f) => ({ ...f, title: e.target.value }))} required />
          <Input type="number" min={1} placeholder="Target amount" value={goalForm.target} onChange={(e) => setGoalForm((f) => ({ ...f, target: e.target.value }))} required />
          <Input type="number" min={0} placeholder="Saved so far" value={goalForm.current} onChange={(e) => setGoalForm((f) => ({ ...f, current: e.target.value }))} />
          <Button type="submit" disabled={busy}><Plus className="size-4" /> Add</Button>
        </form>
        {initialGoals.length > 0 && (
          <ul className="mt-5 divide-y border-t">
            {initialGoals.map((g) => {
              const pct = g.target_amount > 0 ? Math.min(100, Math.round((g.current_amount / g.target_amount) * 100)) : 0;
              return (
                <li key={g.id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{g.title}</p>
                    <div className="mt-1.5 h-2 w-full max-w-md overflow-hidden rounded-full bg-surface">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="nums mt-1 text-xs text-muted-foreground">{fmt(Number(g.current_amount))} of {fmt(Number(g.target_amount))} ({pct}%)</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${g.title}`} onClick={() => removeItem("goal", g.id)}>
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Budget + Debt */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6 shadow-card">
          <h2 className="text-xl">Monthly Budget Lines</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void addItem(
                { entity: "budget", category: budgetForm.category, kind: budgetForm.kind, monthly_amount: Number(budgetForm.amount) || 0 },
                () => setBudgetForm({ category: "", kind: "expense", amount: "" }),
              );
            }}
            className="mt-4 grid gap-2.5 sm:grid-cols-[1.2fr_auto_1fr_auto]"
          >
            <Input placeholder="Category (e.g., Housing)" value={budgetForm.category} onChange={(e) => setBudgetForm((f) => ({ ...f, category: e.target.value }))} required />
            <select
              aria-label="Budget line type"
              value={budgetForm.kind}
              onChange={(e) => setBudgetForm((f) => ({ ...f, kind: e.target.value as "income" | "expense" | "saving" }))}
              className="rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="saving">Saving</option>
            </select>
            <Input type="number" min={1} placeholder="Monthly" value={budgetForm.amount} onChange={(e) => setBudgetForm((f) => ({ ...f, amount: e.target.value }))} required />
            <Button type="submit" size="icon" disabled={busy} aria-label="Add budget item"><Plus className="size-4" /></Button>
          </form>
          {initialBudget.length > 0 && (
            <ul className="mt-4 divide-y border-t text-sm">
              {initialBudget.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span>{b.category} <span className="text-xs text-muted-foreground">({b.kind})</span></span>
                  <div className="flex items-center gap-2">
                    <span className="nums font-medium">{fmt(Number(b.monthly_amount))}</span>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${b.category}`} onClick={() => removeItem("budget", b.id)}>
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card p-6 shadow-card">
          <h2 className="text-xl">Debt Payoff List</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void addItem(
                { entity: "debt", label: debtForm.label, balance: Number(debtForm.balance) || 0, apr: Number(debtForm.apr) || 0, minimum_payment: Number(debtForm.min) || 0 },
                () => setDebtForm({ label: "", balance: "", apr: "", min: "" }),
              );
            }}
            className="mt-4 grid gap-2.5 sm:grid-cols-2"
          >
            <Input placeholder="Lender / Card" value={debtForm.label} onChange={(e) => setDebtForm((f) => ({ ...f, label: e.target.value }))} required />
            <Input type="number" min={1} placeholder="Balance" value={debtForm.balance} onChange={(e) => setDebtForm((f) => ({ ...f, balance: e.target.value }))} required />
            <Input type="number" min={0} max={100} step="0.1" placeholder="APR %" value={debtForm.apr} onChange={(e) => setDebtForm((f) => ({ ...f, apr: e.target.value }))} required />
            <div className="flex gap-2">
              <Input type="number" min={0} placeholder="Min payment" value={debtForm.min} onChange={(e) => setDebtForm((f) => ({ ...f, min: e.target.value }))} required />
              <Button type="submit" size="icon" disabled={busy} aria-label="Add debt"><Plus className="size-4" /></Button>
            </div>
          </form>
          {initialDebts.length > 0 && (
            <ul className="mt-4 divide-y border-t text-sm">
              {initialDebts.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-medium">{d.label}</p>
                    <p className="nums text-xs text-muted-foreground">{Number(d.apr).toFixed(1)}% APR · Min {fmt(Number(d.minimum_payment))}/mo</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="nums font-semibold">{fmt(Number(d.balance))}</span>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${d.label}`} onClick={() => removeItem("debt", d.id)}>
                      <Trash2 className="size-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
