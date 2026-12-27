import { Flame, Receipt, ShoppingCart, Utensils, Wifi, Wrench, Zap, CircleEllipsis, type LucideIcon } from "lucide-react";
import type { ExpenseCategory } from "./types";

export const CATEGORIES: Record<ExpenseCategory, { label: string; icon: LucideIcon; color: string }> = {
  rent: { label: "Rent", icon: Receipt, color: "var(--cat-rent)" },
  eb: { label: "Electricity", icon: Zap, color: "#f59e0b" },
  wifi: { label: "Wifi", icon: Wifi, color: "#3b82f6" },
  groceries: { label: "Groceries", icon: ShoppingCart, color: "#10b981" },
  gas: { label: "Gas", icon: Flame, color: "#f97316" },
  repairs: { label: "Repairs", icon: Wrench, color: "#a855f7" },
  food_out: { label: "Food out", icon: Utensils, color: "#94a3b8" },
  other: { label: "Other", icon: CircleEllipsis, color: "#64748b" },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as ExpenseCategory[];

export const AVATAR_COLORS = ["#0f766e", "#7c3aed", "#c2410c", "#2563eb", "#be123c", "#4d7c0f"];
