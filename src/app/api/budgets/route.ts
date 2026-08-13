import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { budgetSchema, monthSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const month = new URL(request.url).searchParams.get("month") ?? new Date().toISOString().slice(0, 7);
  if (!monthSchema.safeParse(month).success) return NextResponse.json({ error: "Invalid month." }, { status: 400 });
  const budgets = await prisma.budget.findMany({ where: { userId: user.id, month }, orderBy: { category: "asc" } });
  return NextResponse.json(budgets);
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = budgetSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid category, month, and non-negative budget." }, { status: 400 });
  const budget = await prisma.budget.upsert({ where: { userId_category_month: { userId: user.id, category: parsed.data.category, month: parsed.data.month } }, update: { amount: parsed.data.amount }, create: { ...parsed.data, userId: user.id } });
  return NextResponse.json(budget);
}
