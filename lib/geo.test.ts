import { describe, expect, it } from "vitest";
import { AREA_CENTERS, circleRing, distanceKm, measureFrom } from "./geo";
import { listings } from "./mock-data";

describe("distanceKm", () => {
  it("is zero for the same point and symmetric", () => {
    const a = AREA_CENTERS.Velachery;
    expect(distanceKm(a, a)).toBe(0);
    expect(distanceKm(a, AREA_CENTERS.Adyar)).toBeCloseTo(distanceKm(AREA_CENTERS.Adyar, a), 9);
  });
  it("matches a known distance (Velachery to Adyar is about 4.9 km)", () => {
    expect(distanceKm(AREA_CENTERS.Velachery, AREA_CENTERS.Adyar)).toBeGreaterThan(4.5);
    expect(distanceKm(AREA_CENTERS.Velachery, AREA_CENTERS.Adyar)).toBeLessThan(5.5);
  });
});

describe("measureFrom", () => {
  it("recomputes distances from the searched centre", () => {
    const near = measureFrom(AREA_CENTERS.Velachery, listings.map((item) => ({ kind: "listing" as const, item })));
    const velachery = near.find((c) => c.kind === "listing" && c.item.area === "Velachery")!;
    const sholinganallur = near.find((c) => c.kind === "listing" && c.item.area === "Sholinganallur")!;
    expect(velachery.item.distanceKm).toBeLessThan(sholinganallur.item.distanceKm);
  });
});

describe("circleRing", () => {
  it("is closed and roughly the right radius", () => {
    const c = AREA_CENTERS.OMR;
    const ring = circleRing(c, 5);
    expect(ring[0][0]).toBeCloseTo(ring[ring.length - 1][0], 9);
    expect(distanceKm(c, { lng: ring[16][0], lat: ring[16][1] })).toBeCloseTo(5, 1);
  });
});
