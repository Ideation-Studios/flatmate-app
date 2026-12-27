"use client";

import { Copy, MessageCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Sheet } from "@/components/Sheet";
import { inr, monthYear, upiLink, waLink } from "@/lib/format";
import { ledger, settle } from "@/lib/split";
import type { Household } from "@/lib/types";

export function summaryText(h: Household): string {
  const L = ledger(h);
  const transfers = settle(h.members, L);
  const total = h.expenses.reduce((s, e) => s + e.amount, 0);
  let t = `${h.name} expenses, ${monthYear()}\nTotal spent: ${inr(total)}\n\n`;
  for (const m of h.members) t += `${m.name}: paid ${inr(L[m.id].paid)}, share ${inr(L[m.id].share)}\n`;
  t += "\nTo settle:\n";
  for (const x of transfers) {
    const done = h.paid[x.from.id];
    t += `${x.from.name} pays ${x.to.name} ${inr(x.amount)}${done ? " (paid)" : ""}\n`;
    if (!done) t += `UPI: ${upiLink(x.to.upi, x.to.name, x.amount)}\n`;
  }
  const pending = [...new Set(transfers.filter((x) => !h.paid[x.from.id]).map((x) => x.from.name))];
  t += pending.length ? `\nYet to pay: ${pending.join(", ")}` : "\nEveryone has paid.";
  return t + "\n\nSent from FlatMate";
}

export function SummarySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { household, toast } = useApp();
  const text = summaryText(household);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied. Paste it in your flat group.");
    } catch {
      toast("Select the text above to copy it.");
    }
  };

  return (
    <Sheet open={open} onClose={onClose} label="Month-end summary">
      <h1 style={{ fontSize: 24 }}>Month-end summary</h1>
      <p className="sub">For your flat&apos;s WhatsApp group. Everyone gets a UPI link for their share.</p>
      <div className="pre">{text}</div>
      <div className="btns">
        <button className="btn alt" onClick={copy}>
          <Copy size={18} aria-hidden />
          Copy
        </button>
        <a className="btn wa" href={waLink(text)} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={18} aria-hidden />
          WhatsApp
        </a>
      </div>
    </Sheet>
  );
}
