// Sample data so the UI runs before Supabase is wired up.
// Replace these exports with queries in lib/data/* (see CLAUDE.md).
import type { Household, Listing, Profile, Seeker } from "./types";
import { localISO } from "./format";

export const me: Profile = {
  id: "me",
  name: "Rahul Menon",
  headline: "Software engineer, relocating in January",
  budget: 10000,
  radiusKm: 6,
  area: "OMR",
  habits: { sleep: "early", food: "veg", smoke: "no", pets: "no", work: "work" },
  workEmailVerified: true,
};

export { AREAS } from "./geo";

export const listings: Listing[] = [
  { id: "l1", title: "Room in 3BHK", area: "Thoraipakkam", distanceKm: 1.4, location: { lat: 12.9396, lng: 80.2337 }, rent: 9000, deposit: 30000, flatmates: ["Arjun", "Karthik"], flatmatesNote: "Both work on OMR", furnishing: "Semi furnished", habits: { sleep: "early", food: "veg", smoke: "no", pets: "no", work: "work" }, costsPerHead: { eb: 720, wifi: 250, groceries: 1900 }, mapSeed: 3, whatsapp: "919800000101", likedYou: true },
  { id: "l2", title: "Shared room in 2BHK", area: "Perungudi", distanceKm: 2.8, location: { lat: 12.9653, lng: 80.2461 }, rent: 6500, deposit: 15000, flatmates: ["Vignesh"], flatmatesNote: "Data analyst", furnishing: "Fully furnished", habits: { sleep: "late", food: "non-veg", smoke: "no", pets: "no", work: "work" }, costsPerHead: { eb: 600, wifi: 300, groceries: 2200 }, mapSeed: 7, whatsapp: "919800000102", likedYou: false },
  { id: "l3", title: "Room with balcony", area: "Velachery", distanceKm: 4.9, location: { lat: 12.9784, lng: 80.2209 }, rent: 11500, deposit: 40000, flatmates: ["Sneha", "Divya"], flatmatesNote: "Designer and doctor", furnishing: "Fully furnished", habits: { sleep: "early", food: "veg", smoke: "no", pets: "ok", work: "work" }, costsPerHead: { eb: 900, wifi: 250, groceries: 2400 }, mapSeed: 11, whatsapp: "919800000103", likedYou: true },
  { id: "l4", title: "Room in 2BHK", area: "Sholinganallur", distanceKm: 3.2, location: { lat: 12.9008, lng: 80.2275 }, rent: 8500, deposit: 25000, flatmates: ["Faizal"], flatmatesNote: "Sales, SaaS", furnishing: "Semi furnished", habits: { sleep: "late", food: "non-veg", smoke: "yes", pets: "no", work: "work" }, costsPerHead: { eb: 650, wifi: 200, groceries: 2000 }, mapSeed: 5, whatsapp: "919800000104", likedYou: true },
  { id: "l5", title: "Room near Tidel Park", area: "Taramani", distanceKm: 5.6, location: { lat: 12.9894, lng: 80.2484 }, rent: 10000, deposit: 30000, flatmates: ["Harish", "Joel", "Pranav"], flatmatesNote: "IT and an MBA student", furnishing: "Unfurnished", habits: { sleep: "early", food: "veg", smoke: "no", pets: "no", work: "student" }, costsPerHead: { eb: 540, wifi: 200, groceries: 1700 }, mapSeed: 13, whatsapp: "919800000105", likedYou: false },
  { id: "l6", title: "Shared 1BHK", area: "Kandanchavadi", distanceKm: 2.2, location: { lat: 12.9561, lng: 80.2449 }, rent: 12500, deposit: 50000, flatmates: ["Aditya"], flatmatesNote: "Product manager", furnishing: "Fully furnished", habits: { sleep: "early", food: "non-veg", smoke: "no", pets: "ok", work: "work" }, costsPerHead: { eb: 1100, wifi: 400, groceries: 2600 }, mapSeed: 17, whatsapp: "919800000106", likedYou: true },
];

export const seekers: Seeker[] = [
  { id: "s1", name: "Priya", age: 24, from: "Moving from Pune", distanceKm: 0, location: { lat: 12.945, lng: 80.237 }, budget: 9000, job: "QA engineer", moveIn: "Moves in 1 Jan", prompt: { question: "A good flatmate is", answer: "Someone who replies to the bill reminder the same day." }, habits: { sleep: "early", food: "veg", smoke: "no", pets: "no", work: "work" }, avatarColor: "#0f766e", whatsapp: "919800000201", likedYou: true },
  { id: "s2", name: "Naveen", age: 27, from: "Lives in Adyar", distanceKm: 6.1, location: { lat: 13.0067, lng: 80.257 }, budget: 8000, job: "Chartered accountant", moveIn: "Moves in 15 Jan", prompt: { question: "My Sunday looks like", answer: "Cricket at 7, filter coffee, then a very long nap." }, habits: { sleep: "late", food: "non-veg", smoke: "no", pets: "no", work: "work" }, avatarColor: "#7c3aed", whatsapp: "919800000202", likedYou: true },
  { id: "s3", name: "Ahmed", age: 22, from: "Moving from Hyderabad", distanceKm: 0, location: { lat: 12.92, lng: 80.23 }, budget: 7000, job: "MBA student", moveIn: "Moves in 5 Jan", prompt: { question: "I will bring", answer: "A rice cooker and strong opinions on biryani." }, habits: { sleep: "late", food: "non-veg", smoke: "yes", pets: "ok", work: "student" }, avatarColor: "#c2410c", whatsapp: "919800000203", likedYou: false },
  { id: "s4", name: "Meera", age: 26, from: "Lives in Velachery", distanceKm: 4.2, location: { lat: 12.976, lng: 80.22 }, budget: 10000, job: "UX designer", moveIn: "Moves in 1 Feb", prompt: { question: "Dealbreaker", answer: "Dishes left in the sink overnight." }, habits: { sleep: "early", food: "veg", smoke: "no", pets: "ok", work: "work" }, avatarColor: "#2563eb", whatsapp: "919800000204", likedYou: true },
];

function dayThisMonth(n: number): string {
  const d = new Date();
  return localISO(new Date(d.getFullYear(), d.getMonth(), n));
}

export function sampleHousehold(): Household {
  return {
    id: "h1",
    name: "Flat 3B, Sea Breeze",
    area: "Thoraipakkam",
    members: [
      { id: "a", name: "Arjun", upi: "arjun@okicici" },
      { id: "k", name: "Karthik", upi: "karthik@oksbi" },
      { id: "s", name: "Sameer", upi: "sameer@ybl" },
      { id: "r", name: "Rohit", upi: "rohit@paytm" },
    ],
    paid: { s: true },
    expenses: [
      { id: "e1", title: "Rent", amount: 36000, category: "rent", paidBy: "a", split: null, date: dayThisMonth(1) },
      { id: "e2", title: "TNEB bill", amount: 2860, category: "eb", paidBy: "k", split: null, date: dayThisMonth(3) },
      { id: "e3", title: "ACT Fibernet", amount: 999, category: "wifi", paidBy: "s", split: null, date: dayThisMonth(4) },
      { id: "e4", title: "BigBasket monthly", amount: 6420, category: "groceries", paidBy: "r", split: null, date: dayThisMonth(6) },
      { id: "e5", title: "Indane cylinder", amount: 905, category: "gas", paidBy: "k", split: null, date: dayThisMonth(9) },
      { id: "e6", title: "Plumber, kitchen leak", amount: 1200, category: "repairs", paidBy: "a", split: null, date: dayThisMonth(12) },
      { id: "e7", title: "Sunday biryani", amount: 1440, category: "food_out", paidBy: "s", split: { a: 480, s: 480, r: 480 }, date: dayThisMonth(14) },
    ],
  };
}
