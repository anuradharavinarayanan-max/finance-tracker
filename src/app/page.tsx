"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { categories, type Category } from "@/lib/categorization";

type Transaction = { id: string; amount: number; bank: string; reason: string; category: Category | "Income"; type: "EXPENSE" | "INCOME"; date: string; recurrence: string };
type Report = { month: string; income: number; spending: number; byCategory: Record<string, number> };
type Budget = { id: string; category: Category; month: string; amount: number };
const categoryColors: Record<Category, string> = { Shopping: "#e89955", Investment: "#7097d3", Savings: "#73a97c", "Bills & Rent": "#c96858", "Groceries & Food": "#c8a452", Travel: "#8c76bb" };

function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(amount);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function Icon({ name }: { name: "grid" | "arrow" | "chart" | "settings" | "plus" | "search" | "dots" }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 3-4 3 2 5-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2v2.4h-.2a1.7 1.7 0 0 0-1.5 1Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    dots: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
  };
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function Home() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [amount, setAmount] = useState("");
  const [bank, setBank] = useState("");
  const [reason, setReason] = useState("");
  const [spentAt, setSpentAt] = useState(new Date().toISOString().slice(0, 10));
  const [transactionType, setTransactionType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [categoryOverride, setCategoryOverride] = useState<Category | "">("");
  const [rememberCategory, setRememberCategory] = useState(false);
  const [recurrence, setRecurrence] = useState("NONE");
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterBank, setFilterBank] = useState("");
  const [filterType, setFilterType] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reports, setReports] = useState<Report[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [budgetCategory, setBudgetCategory] = useState<Category>("Shopping");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/transactions")
      .then(async (response) => {
        if (response.status === 401) { router.replace("/login"); return []; }
        if (!response.ok) throw new Error("Unable to load transactions.");
        return response.json() as Promise<Transaction[]>;
      })
      .then(setTransactions)
      .catch((loadError: Error) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    fetch(`/api/budgets?month=${selectedMonth}`)
      .then(async (response) => {
        if (!response.ok) return [];
        return response.json() as Promise<Budget[]>;
      })
      .then(setBudgets)
      .catch(() => setBudgets([]));
  }, [selectedMonth]);

  useEffect(() => {
    fetch("/api/reports?months=6").then((response) => response.ok ? response.json() as Promise<Report[]> : []).then(setReports).catch(() => setReports([]));
  }, [transactions]);

  const monthTransactions = useMemo(() => transactions.filter((item) => item.date.slice(0, 7) === selectedMonth), [transactions, selectedMonth]);
  const expenseTransactions = useMemo(() => monthTransactions.filter((item) => item.type === "EXPENSE"), [monthTransactions]);
  const totals = useMemo(() => {
    const total = expenseTransactions.reduce((sum, item) => sum + item.amount, 0);
    const income = monthTransactions.filter((item) => item.type === "INCOME").reduce((sum, item) => sum + item.amount, 0);
    const invested = expenseTransactions.filter((item) => item.category === "Investment" || item.category === "Savings").reduce((sum, item) => sum + item.amount, 0);
    return { total, income, invested, count: monthTransactions.length };
  }, [expenseTransactions, monthTransactions]);

  const breakdown = useMemo(() => categories.map((name) => ({ name, color: categoryColors[name], total: expenseTransactions.filter((item) => item.category === name).reduce((sum, item) => sum + item.amount, 0), budget: budgets.find((budget) => budget.category === name)?.amount ?? 0 })).filter((item) => item.total > 0 || item.budget > 0), [expenseTransactions, budgets]);
  const largestCategory = useMemo(() => [...breakdown].sort((a, b) => b.total - a.total)[0]?.name ?? "—", [breakdown]);
  const filtered = monthTransactions.filter((item) => {
    const matchesText = `${item.bank} ${item.reason} ${item.category}`.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !filterCategory || item.category === filterCategory;
    const matchesBank = !filterBank || item.bank === filterBank;
    const matchesType = !filterType || item.type === filterType;
    const matchesMin = !minAmount || item.amount >= Number(minAmount);
    const matchesMax = !maxAmount || item.amount <= Number(maxAmount);
    return matchesText && matchesCategory && matchesBank && matchesType && matchesMin && matchesMax;
  });
  const banks = [...new Set(transactions.map((item) => item.bank))].sort();
  const pieStops = useMemo(() => {
    const total = breakdown.reduce((sum, item) => sum + item.total, 0);
    return breakdown.reduce<{ cursor: number; stops: string[] }>((accumulator, item) => { const end = accumulator.cursor + (total ? (item.total / total) * 360 : 0); return { cursor: end, stops: [...accumulator.stops, `${item.color} ${accumulator.cursor}deg ${end}deg`] }; }, { cursor: 0, stops: [] }).stops.join(", ");
  }, [breakdown]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch(editingId ? `/api/transactions/${editingId}` : "/api/transactions", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount, bank, reason, spentAt, type: transactionType, category: categoryOverride || undefined, rememberCategory, recurrence }) });
      const result = await response.json() as Transaction | { error: string };
      if (!response.ok) throw new Error("error" in result ? result.error : "Unable to save the transaction.");
      const transaction = result as Transaction;
      setTransactions((current) => editingId ? current.map((item) => item.id === transaction.id ? transaction : item) : [transaction, ...current]);
      setEditingId(null);
      setAmount(""); setBank(""); setReason(""); setSpentAt(new Date().toISOString().slice(0, 10)); setTransactionType("EXPENSE"); setCategoryOverride(""); setRememberCategory(false); setRecurrence("NONE");
      setNotice(`Added to ${transaction.category}`);
      window.setTimeout(() => setNotice(""), 2800);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save the transaction.");
    } finally {
      setSaving(false);
    }
  }

  async function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/budgets", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category: budgetCategory, month: selectedMonth, amount: budgetAmount }) });
    if (!response.ok) { setError("Unable to save budget."); return; }
    const saved = await response.json() as Budget;
    setBudgets((current) => [...current.filter((budget) => budget.category !== saved.category), saved]);
    setBudgetAmount(""); setNotice(`${saved.category} budget saved`);
  }

  function startEdit(transaction: Transaction) {
    setEditingId(transaction.id); setAmount(String(transaction.amount)); setBank(transaction.bank); setReason(transaction.reason); setSpentAt(transaction.date.slice(0, 10)); setTransactionType(transaction.type); setCategoryOverride(transaction.type === "EXPENSE" ? transaction.category as Category : ""); setRecurrence(transaction.recurrence); document.getElementById("amount")?.focus();
  }

  async function deleteTransaction(id: string) {
    if (!window.confirm("Delete this transaction?")) return;
    const response = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (!response.ok) { setError("Unable to delete transaction."); return; }
    setTransactions((current) => current.filter((item) => item.id !== id));
  }

  return <div className="shell" style={{ display: "grid", gridTemplateColumns: "248px 1fr" }}>
    <aside className="sidebar" style={{ padding: "30px 20px", minHeight: "100vh", position: "sticky", top: 0, alignSelf: "start" }}>
      <div className="brand-mark" style={{ display: "flex", alignItems: "center", gap: 11, padding: "0 12px", marginBottom: 68 }}><div style={{ background: "#d8ebda", color: "#183b2d", width: 34, height: 34, borderRadius: 11, display: "grid", placeItems: "center", fontWeight: 800 }}>A</div><strong style={{ fontSize: 17, letterSpacing: "-.04em" }}>AnuSpends</strong></div>
      <nav className="nav-links" aria-label="Main navigation"><p className="mono" style={{ color: "#91b49a", fontSize: 10, letterSpacing: ".13em", padding: "0 12px", marginBottom: 13 }}>WORKSPACE</p>{[["grid", "Overview"], ["arrow", "Transactions"], ["chart", "Insights"]].map(([icon, label], index) => <button key={label} style={{ width: "100%", border: 0, background: index === 0 ? "#28543e" : "transparent", color: index === 0 ? "#f2fff1" : "#a9c4ad", display: "flex", alignItems: "center", gap: 13, textAlign: "left", padding: "12px", borderRadius: 9, marginBottom: 5, fontSize: 13 }}><Icon name={icon as "grid"} />{label}</button>)}</nav>
      <div className="nav-links" style={{ position: "absolute", bottom: 28, left: 20, right: 20 }}><button style={{ border: 0, background: "transparent", color: "#a9c4ad", display: "flex", alignItems: "center", gap: 13, padding: "12px", fontSize: 13 }}><Icon name="settings" />Settings</button><div style={{ height: 1, background: "#315a44", margin: "14px 12px 18px" }} /><div style={{ display: "flex", gap: 10, alignItems: "center", padding: "0 12px" }}><div style={{ width: 30, height: 30, borderRadius: "50%", background: "#e6ba93", display: "grid", placeItems: "center", color: "#633d27", fontSize: 12, fontWeight: 800 }}>AS</div><div><div style={{ fontSize: 12, fontWeight: 700 }}>Anu Sharma</div><div style={{ fontSize: 10, color: "#91b49a", marginTop: 3 }}>Personal workspace</div></div></div></div>
    </aside>

    <main className="page" style={{ maxWidth: 1440, width: "100%", margin: "0 auto", padding: "42px 5vw 80px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 48, gap: 20 }}><div><p className="mono" style={{ color: "var(--green)", fontSize: 11, letterSpacing: ".12em", margin: "0 0 14px" }}>MONTHLY VIEW · {selectedMonth} <input aria-label="Select month" type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "4px 7px", color: "var(--green)", background: "white", fontSize: 10 }} /></p><h1 className="display" style={{ margin: 0 }}>Good morning, Anu<span style={{ color: "var(--orange)" }}>.</span></h1><p style={{ color: "var(--muted)", fontSize: 14, margin: "15px 0 0" }}>Here&apos;s your financial picture at a glance.</p></div><button aria-label="Add a transaction" onClick={() => document.getElementById("amount")?.focus()} style={{ flexShrink: 0, border: 0, borderRadius: 8, background: "var(--green)", color: "white", display: "flex", gap: 8, alignItems: "center", padding: "12px 17px", fontSize: 13, fontWeight: 700 }}><Icon name="plus" /> Add spend</button></header>
      {loading && <p role="status" style={{ color: "var(--muted)", fontSize: 12 }}>Loading your transactions…</p>}
      {error && <p role="alert" style={{ color: "var(--red)", background: "#fff0ed", border: "1px solid #f2c9c1", borderRadius: 8, padding: "11px 14px", fontSize: 12, margin: "-24px 0 24px" }}>{error} Check that PostgreSQL is running and DATABASE_URL is configured.</p>}

      <section className="stats" style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr 1fr", gap: 12, marginBottom: 36 }}><div style={{ padding: 24, borderRadius: 12, background: "var(--green)", color: "white", minHeight: 150 }}><p className="mono" style={{ opacity: .7, fontSize: 10, letterSpacing: ".1em", margin: 0 }}>TOTAL SPEND · JUNE</p><div style={{ fontSize: 34, letterSpacing: "-.06em", fontWeight: 800, marginTop: 25 }}>₹{formatAmount(totals.total)}</div><p style={{ fontSize: 11, opacity: .7, margin: "7px 0 0" }}>across {totals.count} transactions</p></div><div style={{ padding: 24, borderRadius: 12, background: "#e8f1e5", minHeight: 150 }}><p className="mono" style={{ color: "var(--muted)", fontSize: 10, letterSpacing: ".1em", margin: 0 }}>TOTAL INCOME</p><div style={{ fontSize: 30, letterSpacing: "-.06em", fontWeight: 800, marginTop: 25 }}>₹{formatAmount(totals.income)}</div><p style={{ color: "var(--green)", fontSize: 11, margin: "7px 0 0" }}>building your future</p></div><div style={{ padding: 24, borderRadius: 12, background: "#f3e9dc", minHeight: 150 }}><p className="mono" style={{ color: "var(--muted)", fontSize: 10, letterSpacing: ".1em", margin: 0 }}>LARGEST CATEGORY</p><div style={{ fontSize: 24, letterSpacing: "-.05em", fontWeight: 800, marginTop: 27 }}>{largestCategory}</div><p style={{ color: "#a16c3d", fontSize: 11, margin: "9px 0 0" }}>this month</p></div></section>

      <section className="summary-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, marginBottom: 42 }}><div><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Monthly picture</h2><span className="mono" style={{ fontSize: 10, color: "var(--muted)" }}>{selectedMonth}</span></div><div style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 24, display: "flex", alignItems: "center", gap: 24 }}><div aria-label="Spending by category pie chart" role="img" style={{ width: 150, height: 150, borderRadius: "50%", background: pieStops ? `conic-gradient(${pieStops})` : "#edf0ea", position: "relative", flexShrink: 0 }}><div style={{ position: "absolute", inset: 37, borderRadius: "50%", background: "white", display: "grid", placeItems: "center", textAlign: "center" }}><span><strong style={{ display: "block", fontSize: 18 }}>₹{formatAmount(totals.total)}</strong><small style={{ color: "var(--muted)", fontSize: 9 }}>spent</small></span></div></div><div style={{ display: "grid", gap: 10 }}>{breakdown.slice(0, 6).map((item) => <span key={item.name} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}><i style={{ width: 8, height: 8, borderRadius: "50%", background: item.color }} />{item.name}<span className="mono" style={{ marginLeft: "auto", color: "var(--muted)", fontSize: 10 }}>₹{formatAmount(item.total)}</span></span>)}</div></div></div><div><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Set category budget</h2><span className="mono" style={{ fontSize: 10, color: "var(--muted)" }}>PER MONTH</span></div><form onSubmit={saveBudget} style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 22 }}><label style={{ display: "block", fontSize: 11, color: "var(--muted)" }}>Category<select value={budgetCategory} onChange={(event) => setBudgetCategory(event.target.value as Category)} style={inputStyle}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label style={{ display: "block", fontSize: 11, color: "var(--muted)", marginTop: 14 }}>Budget amount<input required type="number" min="0" value={budgetAmount} onChange={(event) => setBudgetAmount(event.target.value)} placeholder="₹ 0" style={inputStyle} /></label><button type="submit" style={{ border: 0, borderRadius: 7, background: "var(--green)", color: "white", padding: "10px 15px", fontWeight: 800, fontSize: 12, marginTop: 16 }}>Save budget for {selectedMonth}</button></form></div></section>

      <section className="summary-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: 40, marginBottom: 42 }}><div><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Where your money goes</h2><span className="mono" style={{ fontSize: 10, color: "var(--muted)" }}>BY CATEGORY</span></div><div style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 22 }}>{breakdown.map((item) => <div key={item.name} style={{ marginBottom: 18 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 8 }}><span style={{ display: "flex", alignItems: "center", gap: 8 }}><i style={{ width: 8, height: 8, borderRadius: "50%", background: item.color }} />{item.name}</span><span className="mono" style={{ color: "var(--muted)", fontSize: 11 }}>₹{formatAmount(item.total)}</span></div><div style={{ height: 5, background: "#edf0ea", borderRadius: 5 }}><div style={{ width: `${Math.max((item.total / totals.total) * 100, 4)}%`, height: "100%", borderRadius: 5, background: item.color }} /></div>{item.budget > 0 && <p style={{ color: item.total > item.budget ? "var(--red)" : item.name === "Investment" || item.name === "Savings" ? "var(--muted)" : "var(--green)", fontSize: 10, margin: "7px 0 0", fontWeight: 700 }}>{item.total > item.budget ? `Over budget by ₹${formatAmount(item.total - item.budget)}` : item.name === "Investment" || item.name === "Savings" ? `Budget: ₹${formatAmount(item.budget)}` : `Nice work — ₹${formatAmount(item.budget - item.total)} left`}</p>}</div>)}</div></div>
        <div><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20 }}><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Add a transaction</h2><span className="mono" style={{ fontSize: 10, color: "var(--muted)" }}>AUTO-CATEGORISED</span></div><form onSubmit={submit} style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 22 }}><div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13 }}><label style={{ fontSize: 11, color: "var(--muted)" }}>Amount<input id="amount" required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹ 0" style={inputStyle} /></label><label style={{ fontSize: 11, color: "var(--muted)" }}>Bank name<input required value={bank} onChange={(e) => setBank(e.target.value)} placeholder="e.g. HDFC Bank" style={inputStyle} /></label></div><div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13, marginTop: 15 }}><label style={{ fontSize: 11, color: "var(--muted)" }}>Type<select value={transactionType} onChange={(event) => setTransactionType(event.target.value as "EXPENSE" | "INCOME")} style={inputStyle}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label>{transactionType === "EXPENSE" ? <label style={{ fontSize: 11, color: "var(--muted)" }}>Category override<select value={categoryOverride} onChange={(event) => setCategoryOverride(event.target.value as Category | "")} style={inputStyle}><option value="">Auto-categorise</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label> : <div />}</div><label style={{ display: "block", fontSize: 11, color: "var(--muted)", marginTop: 15 }}>Reason for spending<input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. dinner with friends" style={inputStyle} /></label><label style={{ display: "block", fontSize: 11, color: "var(--muted)", marginTop: 15 }}>Date of spend<input required type="date" value={spentAt} onChange={(event) => setSpentAt(event.target.value)} style={inputStyle} /></label><div className="form-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 13, marginTop: 15 }}><label style={{ fontSize: 11, color: "var(--muted)" }}>Repeat<select value={recurrence} onChange={(event) => setRecurrence(event.target.value)} style={inputStyle}><option value="NONE">Does not repeat</option><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option></select></label>{transactionType === "EXPENSE" ? <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--muted)", paddingTop: 20 }}><input type="checkbox" checked={rememberCategory} onChange={(event) => setRememberCategory(event.target.checked)} /> Remember category</label> : <div />}</div><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 18 }}><span style={{ fontSize: 11, color: "var(--muted)" }}>We&apos;ll categorise it for you.</span><button type="submit" disabled={saving} style={{ border: 0, borderRadius: 7, background: saving ? "#d7c1ad" : "#e89955", color: "#402511", padding: "10px 15px", fontWeight: 800, fontSize: 12 }}>{saving ? "Saving…" : editingId ? "Update transaction" : "Save transaction"}</button></div>{notice && <p role="status" style={{ color: "var(--green)", fontSize: 12, margin: "14px 0 0", fontWeight: 700 }}>{notice} ✓</p>}</form></div></section>

      <section style={{ marginBottom: 42 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 18 }}><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Spending trend</h2><span className="mono" style={{ fontSize: 10, color: "var(--muted)" }}>LAST 6 MONTHS</span></div><div style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: "18px 22px", display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12, alignItems: "end" }}>{reports.map((report) => { const max = Math.max(...reports.map((entry) => entry.spending), 1); return <button key={report.month} onClick={() => setSelectedMonth(report.month)} style={{ border: 0, background: "transparent", padding: 0, color: "var(--ink)" }}><div style={{ height: 90, display: "flex", alignItems: "end", justifyContent: "center" }}><div title={`₹${formatAmount(report.spending)}`} style={{ width: "55%", height: `${Math.max((report.spending / max) * 100, 4)}%`, background: report.month === selectedMonth ? "var(--green)" : "#b8d5be", borderRadius: "5px 5px 2px 2px" }} /></div><span className="mono" style={{ fontSize: 9, color: "var(--muted)" }}>{report.month.slice(5)}</span></button>; })}</div></section>

      <section><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, gap: 16 }}><div><h2 style={{ fontSize: 17, letterSpacing: "-.04em", margin: 0 }}>Recent transactions</h2><p style={{ fontSize: 12, color: "var(--muted)", margin: "6px 0 0" }}>Your latest spending activity</p></div><label style={{ position: "relative" }}><span className="hide-mobile" style={{ position: "absolute", left: 12, top: 10, color: "var(--muted)" }}><Icon name="search" /></span><input aria-label="Search transactions" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" style={{ ...inputStyle, margin: 0, width: 165, paddingLeft: 39, background: "transparent" }} /></label></div><div className="form-grid" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, marginBottom: 14 }}><select aria-label="Filter category" value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)} style={inputStyle}><option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><select aria-label="Filter bank" value={filterBank} onChange={(event) => setFilterBank(event.target.value)} style={inputStyle}><option value="">All banks</option>{banks.map((bank) => <option key={bank}>{bank}</option>)}</select><select aria-label="Filter type" value={filterType} onChange={(event) => setFilterType(event.target.value)} style={inputStyle}><option value="">Income & expenses</option><option value="EXPENSE">Expenses</option><option value="INCOME">Income</option></select><input aria-label="Minimum amount" type="number" min="0" placeholder="Min ₹" value={minAmount} onChange={(event) => setMinAmount(event.target.value)} style={inputStyle} /><input aria-label="Maximum amount" type="number" min="0" placeholder="Max ₹" value={maxAmount} onChange={(event) => setMaxAmount(event.target.value)} style={inputStyle} /></div><div style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden" }}><div className="table-head" style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr 1fr 35px", padding: "12px 20px", background: "#fafbf8", borderBottom: "1px solid var(--line)", color: "var(--muted)", fontSize: 10, letterSpacing: ".08em" }}><span>DESCRIPTION</span><span className="hide-mobile">CATEGORY</span><span>AMOUNT</span><span /></div>{filtered.map((item) => <div className="transaction-row" key={item.id} style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr 1fr 35px", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid var(--line)", fontSize: 12 }}><div><div style={{ fontWeight: 700 }}>{item.reason}</div><div style={{ color: "var(--muted)", fontSize: 11, marginTop: 4 }}>{item.bank} · {formatDate(item.date)}</div></div><div className="hide-mobile"><span style={{ background: `${categoryColors[item.category as Category] ?? "#73a97c"}22`, color: "var(--ink)", borderRadius: 20, padding: "5px 9px", fontSize: 10 }}>{item.category}</span></div><div className="mono" style={{ fontSize: 12, fontWeight: 500 }}>₹{formatAmount(item.amount)}</div><span style={{ display: "flex", gap: 4 }}><button aria-label={`Edit ${item.reason}`} onClick={() => startEdit(item)} style={{ border: 0, background: "transparent", color: "var(--green)", fontSize: 11 }}>Edit</button><button aria-label={`Delete ${item.reason}`} onClick={() => deleteTransaction(item.id)} style={{ border: 0, background: "transparent", color: "var(--red)", fontSize: 11 }}>Delete</button></span></div>)}{filtered.length === 0 && <p style={{ padding: 28, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>No transactions found.</p>}</div></section>
    </main>
  </div>;
}

const inputStyle: React.CSSProperties = { display: "block", width: "100%", marginTop: 7, padding: "11px 12px", border: "1px solid var(--line)", borderRadius: 7, outline: "none", color: "var(--ink)", fontSize: 12, background: "#fcfdfb" };
