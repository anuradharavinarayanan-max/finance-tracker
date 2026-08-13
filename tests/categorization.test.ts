import { describe, expect, it } from "vitest";
import { detectCategory } from "@/lib/categorization";

describe("detectCategory", () => {
  it("prefers a matching multi-word phrase", () => {
    expect(detectCategory("monthly groceries from the market")).toBe("Groceries & Food");
  });

  it("matches keywords at word boundaries", () => {
    expect(detectCategory("payment for airport taxi")).toBe("Travel");
    expect(detectCategory("notebook purchase")).toBe("Shopping");
  });

  it("uses a user rule before built-in rules", () => {
    expect(detectCategory("monthly amazon order", "", [{ phrase: "amazon", category: "Groceries & Food" }])).toBe("Groceries & Food");
  });

  it("falls back safely when no rule matches", () => {
    expect(detectCategory("miscellaneous transfer")).toBe("Shopping");
  });
});
