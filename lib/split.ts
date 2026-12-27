import type { Expense, Household, Member, Transfer } from "./types";

export type Balance = { paid: number; share: number; net: number };

/** How much each member owes for one expense. */
export function sharesFor(expense: Expense, members: Member[]): Record<string, number> {
  if (expense.split) return expense.split;
  const per = members.length ? expense.amount / members.length : 0;
  return Object.fromEntries(members.map((m) => [m.id, per]));
}

/** Paid, share and net balance per member. Positive net means they get money back. */
export function ledger(h: Pick<Household, "members" | "expenses">): Record<string, Balance> {
  const out: Record<string, Balance> = {};
  for (const m of h.members) out[m.id] = { paid: 0, share: 0, net: 0 };
  for (const e of h.expenses) {
    if (out[e.paidBy]) out[e.paidBy].paid += e.amount;
    const shares = sharesFor(e, h.members);
    for (const [id, v] of Object.entries(shares)) if (out[id]) out[id].share += v;
  }
  for (const id in out) out[id].net = out[id].paid - out[id].share;
  return out;
}

/**
 * Fewest-payments settlement: largest debtor pays largest creditor until
 * everyone is square. Amounts are rounded to whole rupees.
 */
export function settle(members: Member[], balances: Record<string, Balance>): Transfer[] {
  const creditors: [Member, number][] = [];
  const debtors: [Member, number][] = [];
  for (const m of members) {
    const n = Math.round(balances[m.id]?.net ?? 0);
    if (n > 0) creditors.push([m, n]);
    else if (n < 0) debtors.push([m, -n]);
  }
  creditors.sort((a, b) => b[1] - a[1]);
  debtors.sort((a, b) => b[1] - a[1]);
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const v = Math.min(debtors[i][1], creditors[j][1]);
    if (v > 0) out.push({ from: debtors[i][0], to: creditors[j][0], amount: v });
    debtors[i][1] -= v;
    creditors[j][1] -= v;
    if (debtors[i][1] === 0) i++;
    if (creditors[j][1] === 0) j++;
  }
  return out;
}

export function totalsByCategory(expenses: Expense[]): Record<string, number> {
  const t: Record<string, number> = {};
  for (const e of expenses) t[e.category] = (t[e.category] ?? 0) + e.amount;
  return t;
}

/** Average per-head monthly cost for a category, used on vacancy listings. */
export function perHead(h: Pick<Household, "members" | "expenses">, category: Expense["category"]): number {
  if (!h.members.length) return 0;
  const sum = h.expenses.filter((e) => e.category === category).reduce((s, e) => s + e.amount, 0);
  return sum / h.members.length;
}

/** Validates a custom split against the bill amount (within 50 paise). */
export function validateSplit(amount: number, split: Record<string, number>): string | null {
  const sum = Object.values(split).reduce((s, v) => s + v, 0);
  if (Math.abs(sum - amount) > 0.5) return `Shares add up to ${Math.round(sum)}, the bill is ${Math.round(amount)}.`;
  return null;
}
