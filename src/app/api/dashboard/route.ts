import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { categories } from "@/lib/categorization";
import { monthSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const month = new URL(request.url).searchParams.get("month") ?? new Date().toISOString().slice(0, 7);
  if (!monthSchema.safeParse(month).success) return NextResponse.json({ error: "Invalid month." }, { status: 400 });
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const [transactions, budgets] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: user.id, spentAt: { gte: start, lt: end } }, orderBy: { spentAt: "desc" } }),
    prisma.budget.findMany({ where: { userId: user.id, month } }),
  ]);
  const budgetByCategory = new Map(budgets.map((budget) => [budget.category, budget.amount]));
  const categoryTotals = categories.map((category) => ({ category, spent: transactions.filter((transaction) => transaction.category === category).reduce((sum, transaction) => sum + transaction.amount, 0), budget: budgetByCategory.get(category) ?? 0 }));
  return NextResponse.json({ month, total: transactions.reduce((sum, transaction) => sum + transaction.amount, 0), transactions, categoryTotals });
}
