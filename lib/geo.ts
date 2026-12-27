import type { Candidate, LatLng } from "./types";

/**
 * Searchable areas and their centres, Chennai first (OMR corridor). Until a
 * geocoder is wired up, search suggests from this list. Order is the order
 * shown in pickers.
 */
export const AREA_CENTERS: Record<string, LatLng> = {
  OMR: { lat: 12.9446, lng: 80.2394 },
  Thoraipakkam: { lat: 12.9406, lng: 80.2353 },
  Perungudi: { lat: 12.9653, lng: 80.2461 },
  Sholinganallur: { lat: 12.9008, lng: 80.2275 },
  Kandanchavadi: { lat: 12.9561, lng: 80.2449 },
  Taramani: { lat: 12.985, lng: 80.24 },
  Velachery: { lat: 12.9815, lng: 80.218 },
  Adyar: { lat: 13.0067, lng: 80.257 },
  Guindy: { lat: 13.0067, lng: 80.2206 },
  "T Nagar": { lat: 13.0418, lng: 80.2341 },
  "Anna Nagar": { lat: 13.085, lng: 80.2101 },
};

export const AREAS = Object.keys(AREA_CENTERS);

export function areaCenter(area: string): LatLng {
  return AREA_CENTERS[area] ?? AREA_CENTERS.OMR;
}

/** Straight-line distance in km (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Candidates with distanceKm measured from the searched centre, to one decimal. */
export function measureFrom(center: LatLng, candidates: Candidate[]): Candidate[] {
  return candidates.map((c) => {
    const d = Math.round(distanceKm(center, c.item.location) * 10) / 10;
    return c.kind === "listing" ? { kind: "listing", item: { ...c.item, distanceKm: d } } : { kind: "seeker", item: { ...c.item, distanceKm: d } };
  });
}

/** A circle as a GeoJSON ring of [lng, lat] points, for drawing the search radius. */
export function circleRing(center: LatLng, km: number, steps = 64): [number, number][] {
  const ring: [number, number][] = [];
  const dLat = km / 110.574;
  const dLng = km / (111.32 * Math.cos((center.lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI;
    ring.push([center.lng + dLng * Math.cos(t), center.lat + dLat * Math.sin(t)]);
  }
  return ring;
}
