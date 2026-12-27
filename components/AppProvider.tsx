"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { listings, me as sampleMe, sampleHousehold, seekers } from "@/lib/mock-data";
import { DEFAULT_ROOM } from "@/lib/room";
import type { Candidate, Expense, Household, MyRoom, Profile, Role } from "@/lib/types";

// Client-side app state backed by sample data and localStorage.
// When Supabase lands, swap these setters for server actions / queries and
// keep the same shape so screens don't change (see CLAUDE.md).

export const FREE_MATCHES_PER_WEEK = 10;

type Vacancy = { rent: number; movingOut: string };

type State = {
  profile: Profile;
  role: Role;
  /** Room details for listers, from the questionnaire. */
  room: MyRoom;
  seen: string[];
  used: number;
  unlimited: boolean;
  matches: Candidate[];
  household: Household;
  vacancy: Vacancy | null;
};

type Ctx = State & {
  candidates: Candidate[];
  setRole: (r: Role) => void;
  setRoom: (r: MyRoom) => void;
  updateProfile: (p: Partial<Profile>) => void;
  swipe: (c: Candidate, like: boolean) => { matched: boolean };
  goUnlimited: () => void;
  addExpense: (e: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => Expense | undefined;
  togglePaid: (memberId: string) => void;
  postVacancy: (v: Vacancy) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
};

const AppContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "flatmate:v1";

const allCandidates: Candidate[] = [
  ...listings.map((item) => ({ kind: "listing" as const, item })),
  ...seekers.map((item) => ({ kind: "seeker" as const, item })),
];

function initialState(): State {
  return {
    profile: sampleMe,
    role: "seeker",
    room: DEFAULT_ROOM,
    seen: [],
    used: 3,
    unlimited: false,
    matches: [],
    household: sampleHousehold(),
    vacancy: null,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Restore saved household and profile once on the client.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<State>;
        setState((s) => ({
          ...s,
          profile: saved.profile ?? s.profile,
          role: saved.role ?? s.role,
          room: saved.room ?? s.room,
          household: saved.household ?? s.household,
          vacancy: saved.vacancy ?? null,
        }));
      }
    } catch {
      /* storage unavailable: keep sample data */
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profile: state.profile, role: state.role, room: state.room, household: state.household, vacancy: state.vacancy }),
      );
    } catch {
      /* ignore */
    }
  }, [state.profile, state.role, state.room, state.household, state.vacancy]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ...state,
      candidates: allCandidates,
      toastMsg,
      toast,
      setRole: (role) => setState((s) => ({ ...s, role })),
      setRoom: (room) => setState((s) => ({ ...s, room, seen: [] })),
      updateProfile: (p) => setState((s) => ({ ...s, profile: { ...s.profile, ...p }, seen: [] })),
      swipe: (c, like) => {
        const matched = like && c.item.likedYou;
        setState((s) => ({
          ...s,
          seen: [...s.seen, c.item.id],
          used: s.unlimited ? s.used : s.used + 1,
          matches: matched ? [c, ...s.matches] : s.matches,
        }));
        return { matched };
      },
      goUnlimited: () => setState((s) => ({ ...s, unlimited: true })),
      addExpense: (e) =>
        setState((s) => ({
          ...s,
          household: {
            ...s.household,
            paid: {},
            expenses: [...s.household.expenses, { ...e, id: crypto.randomUUID() }],
          },
        })),
      deleteExpense: (id) => {
        const gone = state.household.expenses.find((e) => e.id === id);
        setState((s) => ({
          ...s,
          household: { ...s.household, expenses: s.household.expenses.filter((e) => e.id !== id) },
        }));
        return gone;
      },
      togglePaid: (memberId) =>
        setState((s) => ({
          ...s,
          household: { ...s.household, paid: { ...s.household.paid, [memberId]: !s.household.paid[memberId] } },
        })),
      postVacancy: (vacancy) => setState((s) => ({ ...s, vacancy })),
    }),
    [state, toastMsg, toast],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
