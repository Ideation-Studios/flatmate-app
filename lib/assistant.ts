// The FlatMate assistant: what the app tells Claude about the user, and the
// checks the server runs on each request. Pure functions, tested in
// lib/assistant.test.ts. The route handler is app/api/assistant/route.ts.
import { inr, localISO } from "./format";
import { HABITS, habitLabel, rankCandidates } from "./matching";
import { availabilityLabel, roomTypeLabel } from "./room";
import { ledger, settle } from "./split";
import type { Candidate, Habits, Household, MyRoom, Profile, Role } from "./types";

export type ChatTurn = { role: "user" | "assistant"; text: string };

export const ASSISTANT_LIMITS = { turns: 30, chars: 2000, context: 24000 };

export type AssistantData = {
  profile: Profile;
  role: Role;
  room: MyRoom;
  /** Candidates with distances already measured from the searched area. */
  candidates: Candidate[];
  matches: Candidate[];
  household: Household;
};

const habitsText = (h: Habits) => HABITS.map((x) => habitLabel(x.key, h[x.key])).join(", ");

/** A plain-text snapshot of the user's own app data, sent with each question. */
export function buildContext(d: AssistantData, today = new Date()): string {
  const { profile: me, role, room, household: h } = d;
  const lines: string[] = [`Today: ${localISO(today)}`, ""];

  lines.push("ABOUT THE USER");
  lines.push(`Name: ${me.name}. ${me.headline}.`);
  lines.push(role === "seeker" ? "Looking for: a room in a shared flat." : "Has: a room to fill, looking for a flatmate.");
  lines.push(`Area: ${me.area}, within ${me.radiusKm} km.`);
  if (role === "seeker") lines.push(`Budget: ${inr(me.budget)} a month.`);
  lines.push(`Habits: ${habitsText(me.habits)}.`);
  if (role === "lister") {
    lines.push(
      `Their room: ${roomTypeLabel(room.roomType)}, ${room.furnishing}, rent ${inr(room.rent)}, deposit ${inr(room.deposit)}, ` +
        `${room.flatmatesNow} other${room.flatmatesNow === 1 ? "" : "s"} living there, available ${availabilityLabel(room.available).toLowerCase()}. ` +
        `House rules: ${room.houseRules.length ? room.houseRules.join(", ") : "none set"}.`,
    );
  }

  const ranked = rankCandidates(me, role, d.candidates, room.rent).slice(0, 8);
  lines.push("", role === "seeker" ? "ROOMS IN DISCOVER, BEST MATCH FIRST" : "PEOPLE IN DISCOVER, BEST MATCH FIRST");
  if (ranked.length === 0) lines.push("None within the search distance.");
  ranked.forEach(({ candidate: c, score, reasons }, i) => {
    const liked = c.item.likedYou ? " Already liked the user." : "";
    if (c.kind === "listing") {
      const l = c.item;
      lines.push(
        `${i + 1}. ${l.title}, ${l.area}, ${l.distanceKm} km from ${me.area}. Rent ${inr(l.rent)}, deposit ${inr(l.deposit)}, ${l.furnishing}. ` +
          `Flatmates: ${l.flatmates.join(", ")} (${l.flatmatesNote}). Habits: ${habitsText(l.habits)}. ` +
          `Monthly per head: power ${inr(l.costsPerHead.eb)}, wifi ${inr(l.costsPerHead.wifi)}, groceries ${inr(l.costsPerHead.groceries)}. ` +
          `Match ${score}% (${reasons.join("; ")}).${liked}`,
      );
    } else {
      const s = c.item;
      lines.push(
        `${i + 1}. ${s.name}, ${s.age}, ${s.job}, from ${s.from}. Budget ${inr(s.budget)}, moving ${s.moveIn}, ${s.distanceKm} km away. ` +
          `Habits: ${habitsText(s.habits)}. Says: "${s.prompt.answer}". Match ${score}% (${reasons.join("; ")}).${liked}`,
      );
    }
  });

  lines.push("", "MATCHES (both liked each other, chat on WhatsApp)");
  lines.push(d.matches.length ? d.matches.map((m) => (m.kind === "listing" ? m.item.title : m.item.name)).join("; ") : "None yet.");

  const L = ledger(h);
  const name = (id: string) => h.members.find((m) => m.id === id)?.name ?? "Someone";
  const total = h.expenses.reduce((s, e) => s + e.amount, 0);
  lines.push("", `HOUSEHOLD: ${h.name}, ${h.area}. Members: ${h.members.map((m) => m.name).join(", ")}.`);
  lines.push(`This month's expenses, ${inr(total)} in total:`);
  for (const e of h.expenses) {
    const split = e.split ? `custom split (${Object.entries(e.split).map(([id, a]) => `${name(id)} ${inr(a)}`).join(", ")})` : "split equally";
    lines.push(`- ${e.date}: ${e.title}, ${inr(e.amount)}, ${e.category}, paid by ${name(e.paidBy)}, ${split}`);
  }
  lines.push("Balances (positive means they are owed money):");
  for (const m of h.members) {
    const b = L[m.id];
    lines.push(`- ${m.name}: paid ${inr(b.paid)}, share ${inr(b.share)}, net ${b.net >= 0 ? "+" : "-"}${inr(Math.abs(b.net))}${h.paid[m.id] ? ", marked paid" : ""}`);
  }
  const t = settle(h.members, L);
  lines.push(t.length ? `To settle: ${t.map((x) => `${x.from.name} pays ${x.to.name} ${inr(x.amount)}`).join("; ")}.` : "Everyone is square.");

  return lines.join("\n").slice(0, ASSISTANT_LIMITS.context);
}

export type ValidChat = { ok: true; messages: ChatTurn[]; context: string } | { ok: false; error: string };

/** Server-side check of the request body. The client is not trusted. */
export function validateChat(body: unknown): ValidChat {
  if (!body || typeof body !== "object") return { ok: false, error: "Body must be an object." };
  const { messages, context } = body as { messages?: unknown; context?: unknown };
  if (typeof context !== "string" || context.length > ASSISTANT_LIMITS.context) return { ok: false, error: "Bad context." };
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > ASSISTANT_LIMITS.turns) return { ok: false, error: "Bad messages." };
  const out: ChatTurn[] = [];
  for (const [i, m] of messages.entries()) {
    const { role, text } = (m ?? {}) as { role?: unknown; text?: unknown };
    const want = i % 2 === 0 ? "user" : "assistant";
    if (role !== want) return { ok: false, error: "Turns must alternate, starting with the user." };
    if (typeof text !== "string" || !text.trim() || text.length > ASSISTANT_LIMITS.chars) return { ok: false, error: "Each message needs 1 to 2000 characters." };
    out.push({ role: want, text });
  }
  if (out[out.length - 1].role !== "user") return { ok: false, error: "The last turn must be the user's." };
  return { ok: true, messages: out, context };
}

/** House style: no long dashes in anything the user reads. */
export function cleanDashes(text: string): string {
  return text.replace(/\s*[\u2014\u2013]\s*/g, (m) => (/\s/.test(m) ? ", " : "-"));
}

export function suggestionsFor(role: Role, area: string): string[] {
  return role === "seeker"
    ? ["Which room suits me best, and why?", `Is my budget realistic near ${area}?`, "What should I check before paying a deposit?", "Who owes what in my flat this month?"]
    : ["Who should I reply to first?", `Is my rent fair for ${area}?`, "Write a short description of my room", "Draft a polite rent reminder"];
}
