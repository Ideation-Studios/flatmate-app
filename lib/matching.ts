import type { Candidate, HabitKey, Habits, Profile, Role } from "./types";
import { inr } from "./format";

/**
 * Rule-based match score, 0 to 99.
 *  - budget fit: up to 35
 *  - distance:   up to 25
 *  - habits:     8 per shared habit, 5 habits
 *
 * Planned upgrade (see CLAUDE.md): add an embedding similarity term from
 * pgvector, recompute only when a profile changes, and call the LLM only to
 * phrase the one-line reason for the top 10 matches.
 */
export const HABITS: { key: HabitKey; label: string; options: { value: string; label: string }[] }[] = [
  { key: "sleep", label: "Sleep", options: [{ value: "early", label: "Early sleeper" }, { value: "late", label: "Night owl" }] },
  { key: "food", label: "Food", options: [{ value: "veg", label: "Vegetarian" }, { value: "non-veg", label: "Non-veg ok" }] },
  { key: "smoke", label: "Smoking", options: [{ value: "no", label: "Non-smoker" }, { value: "yes", label: "Smokes" }] },
  { key: "pets", label: "Pets", options: [{ value: "no", label: "No pets" }, { value: "ok", label: "Pet friendly" }] },
  { key: "work", label: "Weekdays", options: [{ value: "work", label: "Working" }, { value: "student", label: "Student" }] },
];

export function habitLabel(key: HabitKey, value: string): string {
  return HABITS.find((h) => h.key === key)?.options.find((o) => o.value === value)?.label ?? value;
}

export function sharedHabits(a: Habits, b: Habits): number {
  return HABITS.filter((h) => a[h.key] === b[h.key]).length;
}

/** The rent a lister is asking for, used when scoring seekers for their room. */
export const MY_ROOM_RENT = 9000;

export type Scored = { candidate: Candidate; score: number; reasons: string[] };

export function scoreCandidate(me: Profile, c: Candidate): Scored {
  let s = 0;
  const reasons: string[] = [];
  if (c.kind === "listing") {
    const { rent, distanceKm, habits } = c.item;
    s += rent <= me.budget ? 35 : Math.max(0, 35 - (rent - me.budget) / 80);
    reasons.push(rent <= me.budget ? "Within your budget" : `${inr(rent - me.budget)} over budget`);
    s += Math.max(0, 25 - distanceKm * 3);
    const n = sharedHabits(me.habits, habits);
    s += n * 8;
    reasons.push(`${n} of 5 habits in common`);
  } else {
    const { budget, distanceKm, habits } = c.item;
    s += budget >= MY_ROOM_RENT ? 35 : Math.max(0, 35 - (MY_ROOM_RENT - budget) / 80);
    reasons.push(budget >= MY_ROOM_RENT ? "Budget covers the rent" : `Budget is ${inr(MY_ROOM_RENT - budget)} short`);
    s += distanceKm === 0 ? 18 : Math.max(0, 25 - distanceKm * 3);
    const n = sharedHabits(me.habits, habits);
    s += n * 8;
    reasons.push(`${n} of 5 habits in common`);
  }
  return { candidate: c, score: Math.round(Math.min(99, s)), reasons };
}

export function matchLabel(score: number): string {
  if (score >= 75) return "Strong match";
  if (score >= 55) return "Good match";
  return "Some differences";
}

export function rankCandidates(me: Profile, role: Role, candidates: Candidate[]): Scored[] {
  return candidates
    .filter((c) => {
      const d = c.item.distanceKm;
      return d === 0 || d <= me.radiusKm + 1;
    })
    .filter((c) => (role === "seeker" ? c.kind === "listing" : c.kind === "seeker"))
    .map((c) => scoreCandidate(me, c))
    .sort((a, b) => b.score - a.score);
}
