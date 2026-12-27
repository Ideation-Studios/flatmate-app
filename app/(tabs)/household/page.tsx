"use client";

import { useState } from "react";
import { ArrowLeftRight, ArrowRight, BedDouble, Bell, Check, Plus, Share2, Trash2, Users } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Sheet } from "@/components/Sheet";
import { AddExpenseSheet } from "@/components/household/AddExpenseSheet";
import { SummarySheet } from "@/components/household/SummarySheet";
import { VacancySheet } from "@/components/household/VacancySheet";
import { AVATAR_COLORS, CATEGORIES } from "@/lib/categories";
import { inr, monthName, shortDate, waLink } from "@/lib/format";
import { ledger, settle, totalsByCategory } from "@/lib/split";
import type { ExpenseCategory, Member } from "@/lib/types";
import styles from "./household.module.css";

type Open = null | "add" | "summary" | "vacancy" | { remind: Member; amount: number };

export default function HouseholdPage() {
  const { household: h, togglePaid, deleteExpense, toast } = useApp();
  const [open, setOpen] = useState<Open>(null);

  const L = ledger(h);
  const transfers = settle(h.members, L);
  const total = h.expenses.reduce((s, e) => s + e.amount, 0);
  const owing = h.members.filter((m) => Math.round(L[m.id].net) < 0);
  const paidCount = owing.filter((m) => h.paid[m.id]).length;
  const byCat = totalsByCategory(h.expenses);
  const cats = (Object.keys(byCat) as ExpenseCategory[]).sort((a, b) => byCat[b] - byCat[a]);
  const color = (id: string) => AVATAR_COLORS[Math.max(0, h.members.findIndex((m) => m.id === id)) % AVATAR_COLORS.length];
  const name = (id: string) => h.members.find((m) => m.id === id)?.name ?? "Someone";
  const close = () => setOpen(null);
  const remindText = (m: Member, amount: number) => `Hi ${m.name}, your share for this month is ${inr(amount)} and still pending. Details are in FlatMate.`;

  return (
    <main className="view w-lg">
      <div className={styles.cols}>
        <div className={styles.head}>
          <h1>
            Your <em>home</em>
          </h1>
          <p className="sub">
            {h.name} · {h.members.length} flatmates · {h.area}
          </p>

          <section className={styles.hero} aria-label="This month">
            <div className={styles.m}>
              Spent in {monthName()} · {h.expenses.length} expenses
            </div>
            <div className={styles.big}>{inr(total)}</div>
            {total > 0 && (
              <div className={styles.bars} aria-hidden>
                {cats.map((k) => (
                  <span key={k} style={{ width: `${(byCat[k] / total) * 100}%`, background: CATEGORIES[k].color }} />
                ))}
              </div>
            )}
            <p className={styles.heroNote}>
              {transfers.length
                ? `Settle in ${transfers.length} payment${transfers.length === 1 ? "" : "s"} and everyone is square.`
                : "Everyone is square this month."}
            </p>
            <button className="btn light block" onClick={() => setOpen("summary")}>
              <Share2 size={18} aria-hidden />
              Send month-end summary
            </button>
          </section>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.ring} style={{ ["--p" as string]: owing.length ? (paidCount / owing.length) * 100 : 100 }}>
                <Check size={18} aria-hidden />
              </span>
              <b>
                {paidCount} of {owing.length}
              </b>
              <small>paid up</small>
            </div>
            <div className={styles.stat}>
              <span className={styles.icon}>
                <Users size={18} aria-hidden />
              </span>
              <b>{inr(h.members.length ? total / h.members.length : 0)}</b>
              <small>each</small>
            </div>
            <div className={styles.stat}>
              <span className={styles.icon}>
                <ArrowLeftRight size={18} aria-hidden />
              </span>
              <b>{transfers.length}</b>
              <small>to settle</small>
            </div>
          </div>

          {total > 0 && (
            <div className={styles.legend}>
              {cats.map((k) => (
                <div key={k}>
                  <i style={{ background: CATEGORIES[k].color }} />
                  {CATEGORIES[k].label}
                  <span>{inr(byCat[k])}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.side}>
          <h2 className="h2">Balances</h2>
          <div className="group">
            {h.members.map((m) => {
              const b = L[m.id];
              const n = Math.round(b.net);
              const owes = n < 0;
              const done = !owes || !!h.paid[m.id];
              return (
                <div key={m.id} className={styles.member}>
                  <div className="avatar" style={{ background: color(m.id) }}>{m.name[0]}</div>
                  <div>
                    <div className={styles.name}>{m.name}</div>
                    <div className={styles.detail}>
                      Paid {inr(b.paid)} · Share {inr(b.share)}
                    </div>
                  </div>
                  <div className={`${styles.net} ${n >= 0 ? styles.pos : styles.neg}`}>
                    {inr(Math.abs(n))}
                    <small>{n >= 0 ? "gets back" : "owes"}</small>
                  </div>
                  {owes && (
                    <div className={styles.toggles}>
                      <button className={`${styles.pill} ${done ? styles.on : styles.pend}`} aria-pressed={done} onClick={() => togglePaid(m.id)}>
                        {done && <Check size={14} aria-hidden />}
                        {done ? "Paid" : "Pending"}
                      </button>
                      {!done && (
                        <button className={styles.pill} onClick={() => setOpen({ remind: m, amount: -n })}>
                          <Bell size={14} aria-hidden />
                          Remind
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <h2 className="h2">{transfers.length ? `Settle up in ${transfers.length} payment${transfers.length === 1 ? "" : "s"}` : "Settle up"}</h2>
          <div className="group">
            {transfers.length ? (
              transfers.map((t) => (
                <div key={t.from.id + t.to.id} className={styles.transfer}>
                  <span className={styles.who}>
                    {t.from.name}
                    <ArrowRight size={16} aria-label="pays" />
                    {t.to.name}
                  </span>
                  <span className={styles.amt}>{inr(t.amount)}</span>
                </div>
              ))
            ) : (
              <div className={styles.transfer}>Everyone is square this month.</div>
            )}
          </div>

          <button className="btn alt block" style={{ marginTop: 14 }} onClick={() => setOpen("vacancy")}>
            <BedDouble size={18} aria-hidden />
            Someone moving out? Post the vacancy
          </button>
        </div>

        <div className={styles.list}>
          <h2 className="h2">Expenses</h2>
          <div className="group">
            {h.expenses.length ? (
              [...h.expenses]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((e) => {
                  const C = CATEGORIES[e.category];
                  return (
                    <div key={e.id} className={styles.expense}>
                      <div className={styles.ic} style={{ color: C.color }}>
                        <C.icon size={18} aria-hidden />
                      </div>
                      <div className={styles.text}>
                        <b>{e.title}</b>
                        <span>
                          {name(e.paidBy)} paid · {shortDate(e.date)} · {e.split ? `split ${Object.keys(e.split).length} ways` : "split equally"}
                        </span>
                      </div>
                      <span className={styles.a}>{inr(e.amount)}</span>
                      <button
                        className={styles.del}
                        aria-label={`Delete ${e.title}`}
                        onClick={() => {
                          const gone = deleteExpense(e.id);
                          if (gone) toast(`Deleted ${gone.title}.`);
                        }}
                      >
                        <Trash2 size={17} aria-hidden />
                      </button>
                    </div>
                  );
                })
            ) : (
              <div className="blank">
                <b>No expenses yet</b>Start with this month&apos;s rent.
              </div>
            )}
          </div>

          <div className={styles.fab}>
            <button className="btn block" onClick={() => setOpen("add")}>
              <Plus size={18} aria-hidden />
              Add expense
            </button>
          </div>
        </div>
      </div>

      <AddExpenseSheet open={open === "add"} onClose={close} />
      <SummarySheet open={open === "summary"} onClose={close} />
      <VacancySheet open={open === "vacancy"} onClose={close} />
      <Sheet open={typeof open === "object" && open !== null} onClose={close} label="Send a reminder">
        {typeof open === "object" && open !== null && (
          <>
            <h1 style={{ fontSize: 24 }}>Remind {open.remind.name}</h1>
            <div className="pre">{remindText(open.remind, open.amount)}</div>
            <div className="btns">
              <button className="btn alt" onClick={close}>Close</button>
              <a className="btn wa" href={waLink(remindText(open.remind, open.amount))} target="_blank" rel="noopener noreferrer">
                Send
              </a>
            </div>
          </>
        )}
      </Sheet>
    </main>
  );
}
