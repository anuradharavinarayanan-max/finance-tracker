import { z } from "zod";

export const mobileSchema = z.string().trim().regex(/^\+?[1-9]\d{9,14}$/, "Enter a valid mobile number with country code.");
export const otpSchema = z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits.");
export const categorySchema = z.enum(["Shopping", "Investment", "Savings", "Bills & Rent", "Groceries & Food", "Travel"]);
export const transactionTypeSchema = z.enum(["EXPENSE", "INCOME"]);
export const recurrenceSchema = z.enum(["NONE", "WEEKLY", "MONTHLY", "YEARLY"]);
export const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, "Month must use YYYY-MM format.");
export const budgetSchema = z.object({ category: categorySchema, month: monthSchema, amount: z.coerce.number().int().nonnegative() });
export const transactionSchema = z.object({ amount: z.coerce.number().int().positive(), bank: z.string().trim().min(1).max(80), reason: z.string().trim().min(1).max(240), spentAt: z.coerce.date().optional(), type: transactionTypeSchema.default("EXPENSE"), category: categorySchema.optional(), recurrence: recurrenceSchema.default("NONE"), recurrenceUntil: z.coerce.date().optional(), rememberCategory: z.boolean().default(false) });

export function normalizeMobile(value: string) {
  const compact = value.trim().replace(/[\s()-]/g, "");
  return compact.startsWith("+") ? compact : `+${compact}`;
}
