// Shared types. Field names follow supabase/migrations/0001_init.sql so the
// sample data in lib/mock-data.ts can later be swapped for real queries.

export type Role = "seeker" | "lister";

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

export type MonthlyCosts = { eb: number; wifi: number; groceries: number };

export type Listing = {
  id: string;
  title: string;
  area: string;
  distanceKm: number;
  rent: number;
  deposit: number;
  flatmates: string[];
  flatmatesNote: string;
  furnishing: "Unfurnished" | "Semi furnished" | "Fully furnished";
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
