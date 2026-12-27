// Shared types. Field names follow supabase/migrations/0001_init.sql so the
// sample data in lib/mock-data.ts can later be swapped for real queries.

export type Role = "seeker" | "lister";

/** WGS84 point. Becomes a PostGIS geography(point) column. */
export type LatLng = { lat: number; lng: number };

export type HabitKey = "sleep" | "food" | "smoke" | "pets" | "work";

export type Habits = {
  sleep: "early" | "late";
  food: "veg" | "non-veg";
  smoke: "no" | "yes";
  pets: "no" | "ok";
  work: "work" | "student";
};

export type Profile = {
  id: string;
  name: string;
  headline: string;
  budget: number;
  radiusKm: number;
  area: string;
  habits: Habits;
  workEmailVerified: boolean;
};

export type Furnishing = "Unfurnished" | "Semi furnished" | "Fully furnished";
export type RoomType = "private" | "shared";
export type Availability = "now" | "next-month" | "later";

/**
 * The room a lister is filling, from the questionnaire. Becomes their row in
 * `listings` (room_type, rent, deposit, furnishing, flatmates_now, available,
 * house_rules; see supabase/migrations/0002_room_details.sql).
 */
export type MyRoom = {
  roomType: RoomType;
  rent: number;
  deposit: number;
  furnishing: Furnishing;
  /** Other people living in the flat now, not counting the lister or the new flatmate. */
  flatmatesNow: number;
  available: Availability;
  houseRules: string[];
};

export type MonthlyCosts = { eb: number; wifi: number; groceries: number };

export type Listing = {
  id: string;
  title: string;
  area: string;
  distanceKm: number;
  /** Listing: where the flat is. Seeker: the centre they want to live near. */
  location: LatLng;
  rent: number;
  deposit: number;
  flatmates: string[];
  flatmatesNote: string;
  furnishing: Furnishing;
  habits: Habits;
  costsPerHead: MonthlyCosts;
  mapSeed: number;
  whatsapp: string;
  /** Sample only: whether the lister already liked the current user. */
  likedYou: boolean;
};

export type Seeker = {
  id: string;
  name: string;
  age: number;
  from: string;
  distanceKm: number;
  /** Listing: where the flat is. Seeker: the centre they want to live near. */
  location: LatLng;
  budget: number;
  job: string;
  moveIn: string;
  prompt: { question: string; answer: string };
  habits: Habits;
  avatarColor: string;
  whatsapp: string;
  likedYou: boolean;
};

export type Candidate =
  | { kind: "listing"; item: Listing }
  | { kind: "seeker"; item: Seeker };

export type ExpenseCategory =
  | "rent"
  | "eb"
  | "wifi"
  | "groceries"
  | "gas"
  | "repairs"
  | "food_out"
  | "other";

export type Member = { id: string; name: string; upi: string };

export type Expense = {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string;
  /** null means split equally between all members. Otherwise member id to amount. */
  split: Record<string, number> | null;
  date: string; // ISO yyyy-mm-dd, local date
};

export type Household = {
  id: string;
  name: string;
  area: string;
  members: Member[];
  expenses: Expense[];
  /** Member ids marked as paid for the current month. */
  paid: Record<string, boolean>;
};

export type Transfer = { from: Member; to: Member; amount: number };
