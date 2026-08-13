import { describe, expect, it } from "vitest";
import { transactionSchema } from "@/lib/validation";

describe("transactionSchema", () => {
  it("accepts valid income and recurrence data", () => {
    const result = transactionSchema.safeParse({ amount: "25000", bank: "HDFC", reason: "Salary", type: "INCOME", recurrence: "MONTHLY" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.amount).toBe(25000);
  });

  it("rejects invalid amounts and recurrence values", () => {
    expect(transactionSchema.safeParse({ amount: 0, bank: "HDFC", reason: "Test" }).success).toBe(false);
    expect(transactionSchema.safeParse({ amount: 100, bank: "HDFC", reason: "Test", recurrence: "DAILY" }).success).toBe(false);
  });
});
