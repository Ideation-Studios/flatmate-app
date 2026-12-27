import { describe, expect, it } from "vitest";
import { buildContext, cleanDashes, validateChat } from "./assistant";
import { DEFAULT_ROOM } from "./room";
import { listings, me, sampleHousehold, seekers } from "./mock-data";
import type { Candidate } from "./types";

const candidates: Candidate[] = [
  ...listings.map((item) => ({ kind: "listing" as const, item })),
  ...seekers.map((item) => ({ kind: "seeker" as const, item })),
];

describe("validateChat", () => {
  const ok = { context: "x", messages: [{ role: "user", text: "Hi" }] };
  it("accepts a plain first question", () => {
    expect(validateChat(ok).ok).toBe(true);
  });
  it("rejects turns that do not alternate or end on the assistant", () => {
    expect(validateChat({ ...ok, messages: [{ role: "assistant", text: "Hi" }] }).ok).toBe(false);
    expect(validateChat({ ...ok, messages: [{ role: "user", text: "a" }, { role: "assistant", text: "b" }] }).ok).toBe(false);
    expect(validateChat({ ...ok, messages: [{ role: "user", text: "a" }, { role: "user", text: "b" }] }).ok).toBe(false);
  });
  it("rejects empty, oversized and odd bodies", () => {
    expect(validateChat(null).ok).toBe(false);
    expect(validateChat({ ...ok, messages: [{ role: "user", text: " " }] }).ok).toBe(false);
    expect(validateChat({ ...ok, messages: [{ role: "user", text: "a".repeat(2001) }] }).ok).toBe(false);
    expect(validateChat({ ...ok, context: 5 }).ok).toBe(false);
  });
});

describe("buildContext", () => {
  const text = buildContext(
    { profile: me, role: "seeker", room: DEFAULT_ROOM, candidates, matches: [], household: sampleHousehold() },
    new Date(2026, 0, 15),
  );
  it("lists rooms for a seeker, with scores and the household money", () => {
    expect(text).toContain("Today: 2026-01-15");
    expect(text).toContain("ROOMS IN DISCOVER");
    expect(text).toMatch(/Match \d+%/);
    expect(text).toContain("Balances");
    expect(text).not.toContain("PEOPLE IN DISCOVER");
  });
});

describe("cleanDashes", () => {
  it("replaces long dashes", () => {
    expect(cleanDashes("Yes — it fits")).toBe("Yes, it fits");
    expect(cleanDashes("9–10 km")).toBe("9-10 km");
  });
});
