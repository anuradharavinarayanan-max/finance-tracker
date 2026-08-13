import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { detectCategory } from "@/lib/categorization";
import { transactionSchema } from "@/lib/validation";

function serializeTransaction(transaction: { id: string; amount: number; bank: string; reason: string; category: string; spentAt: Date; createdAt: Date }) {
  return { ...transaction, date: transaction.spentAt.toISOString() };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const transactions = await prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { spentAt: "desc" } });
    return NextResponse.json(transactions.map(serializeTransaction));
  } catch {
    return NextResponse.json({ error: "Unable to load transactions." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = transactionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter a positive amount, bank name, reason, and valid date." }, { status: 400 });
  try {
    const transaction = await prisma.transaction.create({ data: { ...parsed.data, userId: user.id, category: detectCategory(parsed.data.reason, parsed.data.bank) } });
    return NextResponse.json(serializeTransaction(transaction), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save the transaction." }, { status: 503 });
  }
}
