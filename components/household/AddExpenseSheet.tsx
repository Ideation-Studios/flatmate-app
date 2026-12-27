"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Sheet } from "@/components/Sheet";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/categories";
import { localISO } from "@/lib/format";
import { validateSplit } from "@/lib/split";
import type { ExpenseCategory } from "@/lib/types";

export function AddExpenseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { household, addExpense, toast } = useApp();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("rent");
  const [paidBy, setPaidBy] = useState(household.members[0]?.id ?? "");
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const reset = () => {
    setTitle("");
    setAmount("");
    setCategory("rent");
    setMode("equal");
    setCustom({});
    setError("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = parseFloat(amount);
    if (!title.trim()) return setError("Add a short description.");
    if (!(a > 0)) return setError("Enter an amount above zero.");
    let split: Record<string, number> | null = null;
    if (mode === "custom") {
      split = {};
      for (const m of household.members) {
        const v = parseFloat(custom[m.id] ?? "") || 0;
        if (v > 0) split[m.id] = v;
      }
      const err = validateSplit(a, split);
      if (err) return setError(err);
    }
    addExpense({ title: title.trim(), amount: a, category, paidBy, split, date: localISO() });
    toast("Expense added and split.");
    reset();
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} label="Add expense">
      <h1 style={{ fontSize: 24 }}>Add expense</h1>
      <form onSubmit={submit} noValidate>
        <label className="field-label" htmlFor="exp-title">Description</label>
        <input className="input" id="exp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. TNEB bill" maxLength={40} autoComplete="off" />

        <label className="field-label" htmlFor="exp-amount">Amount (₹)</label>
        <input className="input" id="exp-amount" type="number" inputMode="decimal" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />

        <span className="field-label">Category</span>
        <div className="chips" role="group" aria-label="Category">
          {CATEGORY_KEYS.map((k) => (
            <button type="button" key={k} aria-pressed={category === k} onClick={() => setCategory(k)}>
              {CATEGORIES[k].label}
            </button>
          ))}
        </div>

        <label className="field-label" htmlFor="exp-paid">Paid by</label>
        <select className="input" id="exp-paid" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {household.members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <span className="field-label">Split</span>
        <div className="chips" role="group" aria-label="Split">
          <button type="button" aria-pressed={mode === "equal"} onClick={() => setMode("equal")}>Equally</button>
          <button type="button" aria-pressed={mode === "custom"} onClick={() => setMode("custom")}>By amount</button>
        </div>
        {mode === "custom" &&
          household.members.map((m) => (
            <div key={m.id} style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 8, alignItems: "center", marginTop: 8, fontSize: 14 }}>
              <label htmlFor={`share-${m.id}`}>{m.name}</label>
              <input className="input" id={`share-${m.id}`} type="number" inputMode="decimal" min={0} placeholder="0" value={custom[m.id] ?? ""} onChange={(e) => setCustom({ ...custom, [m.id]: e.target.value })} />
            </div>
          ))}

        <div className="error" role="alert">{error}</div>
        <div className="btns">
          <button type="button" className="btn alt" onClick={onClose}>Cancel</button>
          <button className="btn">Save</button>
        </div>
      </form>
    </Sheet>
  );
}
