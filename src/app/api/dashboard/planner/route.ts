import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, assertSameOrigin, rateLimit, readJson, requireUser, route } from "@/lib/api";
import { db } from "@/lib/db";

const moneyNum = z.number().finite().min(0).max(1e10);

const profileSchema = z.object({
  country: z.enum(["US", "CA"]).default("US"),
  monthly_income: moneyNum,
  monthly_expenses: moneyNum,
  total_assets: moneyNum,
  total_debt: moneyNum,
  emergency_fund: moneyNum,
  retirement_savings: moneyNum,
});

const itemSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("goal"),
    title: z.string().trim().min(1).max(120),
    category: z.string().trim().min(1).max(40).default("Savings"),
    target_amount: moneyNum,
    current_amount: moneyNum.default(0),
    target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  }),
  z.object({
    entity: z.literal("budget"),
    category: z.string().trim().min(1).max(60),
    kind: z.enum(["income", "expense", "saving"]),
    monthly_amount: moneyNum,
  }),
  z.object({
    entity: z.literal("debt"),
    label: z.string().trim().min(1).max(100),
    balance: moneyNum,
    apr: z.number().finite().min(0).max(100),
    minimum_payment: moneyNum,
  }),
]);

export const GET = route(async () => {
  const user = await requireUser();
  const [profile, goals, budget, debts] = await Promise.all([
    db.one("select country, monthly_income, monthly_expenses, total_assets, total_debt, emergency_fund, retirement_savings from user_financial_profiles where user_id = ?", [user.id]),
    db.rows("select id, title, category, target_amount, current_amount, target_date from financial_goals where user_id = ? order by created_at desc", [user.id]),
    db.rows("select id, category, kind, monthly_amount from budget_items where user_id = ? order by kind, created_at desc", [user.id]),
    db.rows("select id, label, balance, apr, minimum_payment from debt_accounts where user_id = ? order by apr desc, balance desc", [user.id]),
  ]);
  return NextResponse.json({
    profile: profile ?? { country: "US", monthly_income: 0, monthly_expenses: 0, total_assets: 0, total_debt: 0, emergency_fund: 0, retirement_savings: 0 },
    goals,
    budget,
    debts,
  });
});

export const PUT = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  await rateLimit(`planner:${user.id}`, 40, 600);
  const p = await readJson(request, profileSchema);
  await db.run(
    `insert into user_financial_profiles (user_id, country, monthly_income, monthly_expenses, total_assets, total_debt, emergency_fund, retirement_savings)
     values (?, ?, ?, ?, ?, ?, ?, ?)
     on duplicate key update country = values(country), monthly_income = values(monthly_income), monthly_expenses = values(monthly_expenses),
       total_assets = values(total_assets), total_debt = values(total_debt), emergency_fund = values(emergency_fund), retirement_savings = values(retirement_savings)`,
    [user.id, p.country, p.monthly_income, p.monthly_expenses, p.total_assets, p.total_debt, p.emergency_fund, p.retirement_savings],
  );
  return NextResponse.json({ saved: true });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  await rateLimit(`planner-item:${user.id}`, 40, 600);
  const item = await readJson(request, itemSchema);
  const id = randomUUID();
  if (item.entity === "goal") {
    await db.run(
      "insert into financial_goals (id, user_id, title, category, target_amount, current_amount, target_date) values (?, ?, ?, ?, ?, ?, ?)",
      [id, user.id, item.title, item.category, item.target_amount, item.current_amount, item.target_date ?? null],
    );
  } else if (item.entity === "budget") {
    await db.run("insert into budget_items (id, user_id, category, kind, monthly_amount) values (?, ?, ?, ?, ?)", [
      id, user.id, item.category, item.kind, item.monthly_amount,
    ]);
  } else {
    await db.run("insert into debt_accounts (id, user_id, label, balance, apr, minimum_payment) values (?, ?, ?, ?, ?, ?)", [
      id, user.id, item.label, item.balance, item.apr, item.minimum_payment,
    ]);
  }
  return NextResponse.json({ id }, { status: 201 });
});

export const DELETE = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const params = new URL(request.url).searchParams;
  const entity = params.get("entity");
  const id = params.get("id");
  if (!id || !z.uuid().safeParse(id).success) throw new ApiError(400, "invalid_id", "Invalid item ID.");
  if (entity === "goal") await db.run("delete from financial_goals where id = ? and user_id = ?", [id, user.id]);
  else if (entity === "budget") await db.run("delete from budget_items where id = ? and user_id = ?", [id, user.id]);
  else if (entity === "debt") await db.run("delete from debt_accounts where id = ? and user_id = ?", [id, user.id]);
  else throw new ApiError(400, "invalid_entity", "Unknown entity.");
  return NextResponse.json({ deleted: true });
});
