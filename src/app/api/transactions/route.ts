import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { detectCategory } from "@/lib/categorization";

const transactionSchema = z.object({
  amount: z.coerce.number().int().positive(),
  bank: z.string().trim().min(1).max(80),
  reason: z.string().trim().min(1).max(240),
});

function serializeTransaction(transaction: { id: string; amount: number; bank: string; reason: string; category: string; createdAt: Date }) {
  return { ...transaction, date: transaction.createdAt.toISOString() };
}

export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(transactions.map(serializeTransaction));
  } catch {
    return NextResponse.json({ error: "Unable to load transactions." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const parsed = transactionSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter a positive amount, bank name, and reason." }, { status: 400 });

  try {
    const transaction = await prisma.transaction.create({
      data: { ...parsed.data, category: detectCategory(parsed.data.reason, parsed.data.bank) },
    });
    return NextResponse.json(serializeTransaction(transaction), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to save the transaction." }, { status: 503 });
  }
}
