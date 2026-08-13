import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const count = Math.min(Math.max(Number(new URL(request.url).searchParams.get("months") ?? 6), 2), 12);
  const end = new Date();
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - count + 1, 1));
  const transactions = await prisma.transaction.findMany({ where: { userId: user.id, spentAt: { gte: start, lte: end } }, select: { amount: true, category: true, type: true, spentAt: true } });
  const months = Array.from({ length: count }, (_, index) => { const date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1)); return { month: date.toISOString().slice(0, 7), income: 0, spending: 0, byCategory: {} as Record<string, number> }; });
  for (const transaction of transactions) {
    const month = months.find((entry) => entry.month === transaction.spentAt.toISOString().slice(0, 7));
    if (!month) continue;
    if (transaction.type === "INCOME") month.income += transaction.amount;
    else { month.spending += transaction.amount; month.byCategory[transaction.category] = (month.byCategory[transaction.category] ?? 0) + transaction.amount; }
  }
  return NextResponse.json(months);
}
