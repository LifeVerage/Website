import type { Metadata } from "next";
import { WealthPlanner, type BudgetItem, type DebtItem, type FinancialProfile, type GoalItem } from "@/components/dashboard/wealth-planner";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Wealth Planner" };

export default async function WealthPlannerPage() {
  const user = await requireProfile("/dashboard/planner");
  const [profile, goals, budget, debts] = await Promise.all([
    db.one<FinancialProfile>(
      "select country, monthly_income, monthly_expenses, total_assets, total_debt, emergency_fund, retirement_savings from user_financial_profiles where user_id = ?",
      [user.id],
    ),
    db.rows<GoalItem>("select id, title, category, target_amount, current_amount, target_date from financial_goals where user_id = ? order by created_at desc", [user.id]),
    db.rows<BudgetItem>("select id, category, kind, monthly_amount from budget_items where user_id = ? order by kind, created_at desc", [user.id]),
    db.rows<DebtItem>("select id, label, balance, apr, minimum_payment from debt_accounts where user_id = ? order by apr desc, balance desc", [user.id]),
  ]);

  const safeProfile: FinancialProfile = profile
    ? {
        country: profile.country === "CA" ? "CA" : "US",
        monthly_income: Number(profile.monthly_income),
        monthly_expenses: Number(profile.monthly_expenses),
        total_assets: Number(profile.total_assets),
        total_debt: Number(profile.total_debt),
        emergency_fund: Number(profile.emergency_fund),
        retirement_savings: Number(profile.retirement_savings),
      }
    : { country: "US", monthly_income: 0, monthly_expenses: 0, total_assets: 0, total_debt: 0, emergency_fund: 0, retirement_savings: 0 };

  return <WealthPlanner initialProfile={safeProfile} initialGoals={goals} initialBudget={budget} initialDebts={debts} />;
}
