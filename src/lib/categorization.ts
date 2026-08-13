export const categories = [
  "Shopping",
  "Investment",
  "Savings",
  "Bills & Rent",
  "Groceries & Food",
  "Travel",
] as const;

export type Category = (typeof categories)[number];

const rules: Record<Category, { phrases: string[]; words: string[] }> = {
  Shopping: {
    phrases: ["online shopping", "shopping spree", "new shoes", "new clothes"],
    words: ["amazon", "flipkart", "myntra", "mall", "clothes", "clothing", "shoes", "purchase", "shopping", "store", "electronics", "laptop", "phone"],
  },
  Investment: {
    phrases: ["mutual fund", "mutual funds", "stock market", "recurring deposit", "fixed deposit", "monthly sip"],
    words: ["invest", "investment", "investing", "stock", "stocks", "shares", "equity", "sip", "crypto", "nps", "etf", "fund", "fd"],
  },
  Savings: {
    phrases: ["emergency fund", "savings account", "money saved", "save money"],
    words: ["save", "saved", "savings", "deposit", "reserve", "emergency"],
  },
  "Bills & Rent": {
    phrases: ["house rent", "monthly rent", "credit card bill", "electricity bill", "utility bill"],
    words: ["rent", "bill", "bills", "utility", "electricity", "electric", "water", "internet", "wifi", "phone", "mobile", "insurance", "recharge", "subscription", "netflix", "spotify", "maintenance", "emi", "loan"],
  },
  "Groceries & Food": {
    phrases: ["grocery shopping", "food delivery", "dinner with", "lunch with", "monthly groceries"],
    words: ["grocery", "groceries", "food", "restaurant", "dinner", "lunch", "breakfast", "snack", "coffee", "cafe", "swiggy", "zomato", "blinkit", "zepto", "milk", "vegetables", "fruit", "fruits", "meal"],
  },
  Travel: {
    phrases: ["flight ticket", "train ticket", "hotel booking", "cab ride", "uber ride", "office commute"],
    words: ["travel", "flight", "airport", "uber", "ola", "taxi", "cab", "train", "metro", "bus", "hotel", "trip", "fuel", "petrol", "diesel", "parking", "toll", "commute"],
  },
};

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function includesWord(text: string, word: string) {
  return new RegExp(`(^|\\s)${word.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}(?=\\s|$)`, "i").test(text);
}

export function detectCategory(reason: string, bank = "", customRules: { phrase: string; category: Category }[] = []): Category {
  const text = normalize(`${reason} ${bank}`);
  const customMatch = customRules.find((rule) => text.includes(normalize(rule.phrase)));
  if (customMatch) return customMatch.category;
  const scores = new Map<Category, number>(categories.map((category) => [category, 0]));

  for (const category of categories) {
    const rule = rules[category];
    for (const phrase of rule.phrases) if (text.includes(normalize(phrase))) scores.set(category, (scores.get(category) ?? 0) + 4);
    for (const word of rule.words) if (includesWord(text, normalize(word))) scores.set(category, (scores.get(category) ?? 0) + 1);
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  return ranked[0][1] > 0 ? ranked[0][0] : "Shopping";
}
