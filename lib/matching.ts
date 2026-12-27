import type { Candidate, HabitKey, Habits, Profile, Role } from "./types";
import { inr } from "./format";
import { DEFAULT_ROOM } from "./room";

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

/** Points per factor, before the cap at 99. Shown as "how your score adds up". */
export type ScoreParts = { budget: number; distance: number; habits: number };
export const PART_MAX: ScoreParts = { budget: 35, distance: 25, habits: 40 };

export type Scored = { candidate: Candidate; score: number; reasons: string[]; parts: ScoreParts };

/** roomRent is the lister's asking rent, used to check a seeker's budget. */
export function scoreCandidate(me: Profile, c: Candidate, roomRent = DEFAULT_ROOM.rent): Scored {
  const reasons: string[] = [];
  let budget: number;
  let distance: number;
  if (c.kind === "listing") {
    const { rent, distanceKm } = c.item;
    budget = rent <= me.budget ? 35 : Math.max(0, 35 - (rent - me.budget) / 80);
    reasons.push(rent <= me.budget ? "Within your budget" : `${inr(rent - me.budget)} over budget`);
    distance = Math.max(0, 25 - distanceKm * 3);
  } else {
    const { budget: theirs, distanceKm } = c.item;
    budget = theirs >= roomRent ? 35 : Math.max(0, 35 - (roomRent - theirs) / 80);
    reasons.push(theirs >= roomRent ? "Budget covers the rent" : `Budget is ${inr(roomRent - theirs)} short`);
    distance = distanceKm === 0 ? 18 : Math.max(0, 25 - distanceKm * 3);
  }
  const n = sharedHabits(me.habits, c.item.habits);
  reasons.push(`${n} of 5 habits in common`);
  const habits = n * 8;
  return {
    candidate: c,
    score: Math.round(Math.min(99, budget + distance + habits)),
    reasons,
    parts: { budget: Math.round(budget), distance: Math.round(distance), habits },
  };
}

export function matchLabel(score: number): string {
  if (score >= 75) return "Strong match";
  if (score >= 55) return "Good match";
  return "Some differences";
}

export function rankCandidates(me: Profile, role: Role, candidates: Candidate[], roomRent?: number): Scored[] {
  return candidates
    .filter((c) => {
      const d = c.item.distanceKm;
      return d === 0 || d <= me.radiusKm + 1;
    })
    .filter((c) => (role === "seeker" ? c.kind === "listing" : c.kind === "seeker"))
    .map((c) => scoreCandidate(me, c, roomRent))
    .sort((a, b) => b.score - a.score);
}
