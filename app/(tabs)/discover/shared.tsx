"use client";

import { Layers, Map as MapIcon } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { Role } from "@/lib/types";
import styles from "./discover.module.css";

export type Mode = "map" | "swipe";

/** Room or flatmate search. Same state as the questionnaire's role. */
export function RoleSwitch() {
  const { role, setRole } = useApp();
  return (
    <div className={`seg ${styles.role}`} role="group" aria-label="I want to find">
      <button aria-pressed={role === "seeker"} onClick={() => setRole("seeker")}>
        Find a room
      </button>
      <button aria-pressed={role === "lister"} onClick={() => setRole("lister")}>
        Find a flatmate
      </button>
    </div>
  );
}

/** Map with a list, or one card at a time. */
export function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className={styles.mode} role="group" aria-label="View">
      <button aria-pressed={mode === "map"} onClick={() => onChange("map")} aria-label="Map view" title="Map view">
        <MapIcon size={20} aria-hidden />
      </button>
      <button aria-pressed={mode === "swipe"} onClick={() => onChange("swipe")} aria-label="Swipe view" title="Swipe view">
        <Layers size={20} aria-hidden />
      </button>
    </div>
  );
}

export function headlineFor(role: Role, n: number, area: string): React.ReactNode {
  if (role === "seeker") {
    if (!n) return <>No new rooms near {area}</>;
    return (
      <>
        {n} {n === 1 ? "room" : "rooms"} <em>{n === 1 ? "fits" : "fit"}</em> you near {area}
      </>
    );
  }
  if (!n) return <>No new people near {area}</>;
  return (
    <>
      {n} {n === 1 ? "person" : "people"} <em>{n === 1 ? "wants" : "want"}</em> a room like yours
    </>
  );
}
