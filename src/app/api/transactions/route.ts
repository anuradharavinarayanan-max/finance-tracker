import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { detectCategory, type Category } from "@/lib/categorization";
import { transactionSchema } from "@/lib/validation";
import { advanceRecurrence, materializeRecurringTransactions } from "@/lib/recurring";

function serializeTransaction(transaction: { id: string; amount: number; bank: string; reason: string; category: string; type: string; spentAt: Date; recurrence: string; recurrenceUntil: Date | null; createdAt: Date }) {
  return { ...transaction, date: transaction.spentAt.toISOString() };
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const from = params.get("from");
  const to = params.get("to");
  const where = {
    userId: user.id,
    type: params.get("type") === "INCOME" ? "INCOME" : params.get("type") === "EXPENSE" ? "EXPENSE" : undefined,
    category: params.get("category") || undefined,
    bank: params.get("bank") ? { contains: params.get("bank")!, mode: "insensitive" as const } : undefined,
    reason: params.get("q") ? { contains: params.get("q")!, mode: "insensitive" as const } : undefined,
    amount: params.get("min") || params.get("max") ? { gte: Number(params.get("min") ?? 0), lte: Number(params.get("max") ?? Number.MAX_SAFE_INTEGER) } : undefined,
    spentAt: from || to ? { gte: from ? new Date(`${from}T00:00:00.000Z`) : undefined, lte: to ? new Date(`${to}T23:59:59.999Z`) : undefined } : undefined,
  };
  try {
    await materializeRecurringTransactions(user.id);
    const transactions = await prisma.transaction.findMany({ where, orderBy: { spentAt: "desc" } });
    return NextResponse.json(transactions.map(serializeTransaction));
  } catch {
    return NextResponse.json({ error: "Unable to load transactions." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = transactionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter valid transaction details." }, { status: 400 });
  try {
    const customRules = await prisma.categoryRule.findMany({ where: { userId: user.id }, select: { phrase: true, category: true } });
    const category = parsed.data.type === "INCOME" ? "Income" : parsed.data.category ?? detectCategory(parsed.data.reason, parsed.data.bank, customRules.map((rule) => ({ ...rule, category: rule.category as Category })));
    const spentAt = parsed.data.spentAt ?? new Date();
    let transaction = await prisma.transaction.create({ data: { amount: parsed.data.amount, bank: parsed.data.bank, reason: parsed.data.reason, spentAt, type: parsed.data.type, category, recurrence: parsed.data.recurrence, recurrenceUntil: parsed.data.recurrenceUntil, userId: user.id } });
    if (parsed.data.recurrence !== "NONE") {
      const schedule = await prisma.recurringTransaction.create({ data: { amount: parsed.data.amount, bank: parsed.data.bank, reason: parsed.data.reason, category, type: parsed.data.type, frequency: parsed.data.recurrence, nextRunAt: advanceRecurrence(spentAt, parsed.data.recurrence), endAt: parsed.data.recurrenceUntil, userId: user.id } });
      transaction = await prisma.transaction.update({ where: { id: transaction.id }, data: { recurringTransactionId: schedule.id } });
    }
    if (parsed.data.rememberCategory && parsed.data.type === "EXPENSE" && parsed.data.category) await prisma.categoryRule.upsert({ where: { userId_phrase: { userId: user.id, phrase: parsed.data.reason.toLowerCase() } }, update: { category: parsed.data.category }, create: { userId: user.id, phrase: parsed.data.reason.toLowerCase(), category: parsed.data.category } });
    return NextResponse.json(serializeTransaction(transaction), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save the transaction." }, { status: 503 });
  }
}
