import type { Availability, Furnishing, MyRoom, RoomType } from "./types";

// Options for the "I have a room" questions. Labels are user-facing copy.

export const ROOM_TYPES: { value: RoomType; label: string }[] = [
  { value: "private", label: "Private room" },
  { value: "shared", label: "Shared room" },
];

export const FURNISHING: Furnishing[] = ["Unfurnished", "Semi furnished", "Fully furnished"];

export const AVAILABILITY: { value: Availability; label: string }[] = [
  { value: "now", label: "Right away" },
  { value: "next-month", label: "Next month" },
  { value: "later", label: "In 2 to 3 months" },
];

/** Deposit as months of rent, the way it is usually quoted in Chennai. */
export const DEPOSIT_MONTHS = [0, 1, 2, 3] as const;

export const FLATMATES_NOW = [
  { value: 0, label: "Just me" },
  { value: 1, label: "1 other" },
  { value: 2, label: "2 others" },
  { value: 3, label: "3 or more" },
];

export const HOUSE_RULES = [
  "No smoking inside",
  "No drinking",
  "Guests can stay over",
  "Quiet after 11 pm",
  "Shared cleaning rota",
  "Cook your own food",
] as const;

export const DEFAULT_ROOM: MyRoom = {
  roomType: "private",
  rent: 9000,
  deposit: 18000,
  furnishing: "Semi furnished",
  flatmatesNow: 2,
  available: "next-month",
  houseRules: [],
};

export function roomTypeLabel(t: RoomType): string {
  return ROOM_TYPES.find((r) => r.value === t)?.label ?? t;
}

export function availabilityLabel(a: Availability): string {
  return AVAILABILITY.find((o) => o.value === a)?.label ?? a;
}

/** For summaries: "Just you", "You and 2 others". */
export function livingWithLabel(n: number): string {
  return n === 0 ? "Just you" : `You and ${flatmatesLabel(n)}`;
}

export function flatmatesLabel(n: number): string {
  return FLATMATES_NOW.find((o) => o.value === Math.min(n, 3))?.label ?? `${n} others`;
}
