import { describe, expect, it } from "vitest";
import { PART_MAX, scoreCandidate } from "./matching";
import { listings, me, seekers } from "./mock-data";

describe("scoreCandidate", () => {
  it("parts stay within their maximums and add up to the score (before the cap)", () => {
    const all = [...listings.map((item) => ({ kind: "listing" as const, item })), ...seekers.map((item) => ({ kind: "seeker" as const, item }))];
    for (const c of all) {
      const { score, parts } = scoreCandidate(me, c);
      expect(parts.budget).toBeLessThanOrEqual(PART_MAX.budget);
      expect(parts.distance).toBeLessThanOrEqual(PART_MAX.distance);
      expect(parts.habits).toBeLessThanOrEqual(PART_MAX.habits);
      // Each part is rounded on its own, so allow one point of drift either way.
      expect(Math.abs(Math.min(99, parts.budget + parts.distance + parts.habits) - score)).toBeLessThanOrEqual(1);
    }
  });

  it("gives full budget points when the rent is within budget", () => {
    const cheap = { kind: "listing" as const, item: { ...listings[0], rent: me.budget - 1000 } };
    expect(scoreCandidate(me, cheap).parts.budget).toBe(35);
  });

  it("checks a seeker's budget against the lister's own rent", () => {
    const priya = { kind: "seeker" as const, item: { ...seekers[0], budget: 9000 } };
    expect(scoreCandidate(me, priya, 8000).parts.budget).toBe(35);
    expect(scoreCandidate(me, priya, 12000).parts.budget).toBeLessThan(35);
    expect(scoreCandidate(me, priya, 12000).reasons[0]).toMatch(/short/);
  });
});
