import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { detectCategory } from "@/lib/categorization";
import { transactionSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const parsed = transactionSchema.partial().safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter valid transaction details." }, { status: 400 });
  const current = await prisma.transaction.findFirst({ where: { id, userId: user.id } });
  if (!current) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  const next = { ...parsed.data };
  delete next.rememberCategory;
  const category = parsed.data.type === "INCOME" ? "Income" : parsed.data.category ?? (parsed.data.reason || parsed.data.bank ? detectCategory(parsed.data.reason ?? current.reason, parsed.data.bank ?? current.bank) : current.category);
  const transaction = await prisma.transaction.update({ where: { id }, data: { ...next, category } });
  return NextResponse.json(transaction);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const deleted = await prisma.transaction.deleteMany({ where: { id, userId: user.id } });
  if (!deleted.count) return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
