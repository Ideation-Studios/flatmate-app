import { describe, expect, it } from "vitest";
import { ledger, settle, validateSplit } from "./split";
import type { Expense, Member } from "./types";

const members: Member[] = [
  { id: "a", name: "Arjun", upi: "a@upi" },
  { id: "k", name: "Karthik", upi: "k@upi" },
  { id: "s", name: "Sameer", upi: "s@upi" },
];
const e = (p: Partial<Expense>): Expense => ({
  id: Math.random().toString(36),
  title: "x",
  amount: 0,
  category: "other",
  paidBy: "a",
  split: null,
  date: "2026-12-01",
  ...p,
});

describe("split engine", () => {
  it("splits equally and nets to zero", () => {
    const L = ledger({ members, expenses: [e({ amount: 900, paidBy: "a" })] });
    expect(L.a.net).toBe(600);
    expect(L.k.net).toBe(-300);
    expect(Object.values(L).reduce((s, b) => s + b.net, 0)).toBeCloseTo(0);
  });

  it("respects custom splits", () => {
    const L = ledger({ members, expenses: [e({ amount: 1000, paidBy: "k", split: { a: 600, s: 400 } })] });
    expect(L.k.net).toBe(1000);
    expect(L.a.net).toBe(-600);
    expect(L.s.net).toBe(-400);
  });

  it("settles with the fewest payments", () => {
    const expenses = [e({ amount: 3000, paidBy: "a" }), e({ amount: 600, paidBy: "k" })];
    const T = settle(members, ledger({ members, expenses }));
    const total = T.reduce((s, t) => s + t.amount, 0);
    expect(T.length).toBeLessThanOrEqual(members.length - 1);
    // 3600 spent, 1200 each: Karthik owes 600, Sameer owes 1200, both to Arjun
    expect(total).toBe(1800);
    expect(T.every((t) => t.to.id === "a")).toBe(true);
  });

  it("returns nothing when everyone is square", () => {
    expect(settle(members, ledger({ members, expenses: [] }))).toEqual([]);
  });

  it("validates custom split totals", () => {
    expect(validateSplit(1000, { a: 500, k: 500 })).toBeNull();
    expect(validateSplit(1000, { a: 500 })).not.toBeNull();
  });
});
