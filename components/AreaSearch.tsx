"use client";

import { useId, useMemo, useRef, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { AREAS } from "@/lib/geo";
import styles from "./AreaSearch.module.css";

/**
 * Search box with area suggestions (an ARIA combobox). Shows the current area
 * when idle; on focus it lists every area with how many results are near it.
 */
export function AreaSearch({
  area,
  onPick,
  countNear,
  noun,
}: {
  area: string;
  onPick: (area: string) => void;
  /** Results within the search radius of an area, shown next to each suggestion. */
  countNear: (area: string) => number;
  /** "room" or "person", for "3 rooms nearby". */
  noun: "room" | "person";
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  const options = useMemo(() => {
    const t = q.trim().toLowerCase();
    return AREAS.filter((a) => a.toLowerCase().includes(t));
  }, [q]);

  const pick = (a: string) => {
    onPick(a);
    setOpen(false);
    setQ("");
    input.current?.blur();
  };

  const plural = (n: number) => `${n} ${n === 1 ? noun : noun === "room" ? "rooms" : "people"}`;

  return (
    <div className={styles.wrap}>
      <div className={styles.box}>
        <Search size={20} aria-hidden className={styles.icon} />
        <input
          ref={input}
          className={styles.input}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${id}-${active}` : undefined}
          aria-label="Search an area"
          placeholder={open ? "Search an area, e.g. Velachery" : ""}
          value={open ? q : ""}
          onFocus={() => {
            setOpen(true);
            setActive(0);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(options.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter" && options[active]) {
              e.preventDefault();
              pick(options[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
              input.current?.blur();
            }
          }}
        />
        {!open && (
          <span className={styles.current} aria-hidden>
            <small>Living near</small>
            {area}
          </span>
        )}
        {open && q && (
          <button type="button" className={styles.clear} aria-label="Clear search" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ("")}>
            <X size={18} aria-hidden />
          </button>
        )}
      </div>

      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label="Areas" className={styles.list}>
          {options.length === 0 && <li className={styles.none}>No area called &quot;{q}&quot; yet. Try OMR or Velachery.</li>}
          {options.map((a, i) => {
            const n = countNear(a);
            return (
              <li
                key={a}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                className={styles.option}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(a)}
              >
                <span className={styles.pinIcon}>
                  <MapPin size={18} aria-hidden />
                </span>
                <span className={styles.name}>
                  {a}
                  {a === area && <small>Current</small>}
                </span>
                <span className={styles.count}>{n ? `${plural(n)} nearby` : "None yet"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
