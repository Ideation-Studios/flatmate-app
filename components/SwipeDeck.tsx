"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, X } from "lucide-react";
import type { Scored } from "@/lib/matching";
import type { Habits } from "@/lib/types";
import { CandidateCard } from "./CandidateCard";
import styles from "./SwipeDeck.module.css";

const THRESHOLD = 100;

/**
 * Tinder-style deck. Drag the top card, tap the buttons, or use the left and
 * right arrow keys. Calls onDecide after the fly-out animation.
 */
export function SwipeDeck({
  items,
  myHabits,
  onDecide,
  empty,
}: {
  items: Scored[];
  myHabits: Habits;
  onDecide: (s: Scored, like: boolean) => void;
  empty: React.ReactNode;
}) {
  const topRef = useRef<HTMLElement>(null);
  const drag = useRef({ on: false, x0: 0, dx: 0 });
  const [leaving, setLeaving] = useState(false);
  const top = items[0];

  const setStamps = (dx: number) => {
    const el = topRef.current;
    if (!el) return;
    el.querySelector<HTMLElement>('[data-stamp="yes"]')!.style.opacity = String(Math.min(1, Math.max(0, dx / 90)));
    el.querySelector<HTMLElement>('[data-stamp="no"]')!.style.opacity = String(Math.min(1, Math.max(0, -dx / 90)));
  };

  const fly = useCallback(
    (like: boolean) => {
      const el = topRef.current;
      if (!el || !top || leaving) return;
      setLeaving(true);
      setStamps(like ? 200 : -200);
      el.style.transition = "transform .28s cubic-bezier(.2,.8,.2,1)";
      el.style.transform = `translateX(${like ? 460 : -460}px) rotate(${like ? 18 : -18}deg)`;
      setTimeout(() => {
        setLeaving(false);
        onDecide(top, like);
      }, 260);
    },
    [top, leaving, onDecide],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const t = (e.target as HTMLElement).tagName;
      if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight") fly(true);
      if (e.key === "ArrowLeft") fly(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fly]);

  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    if (leaving) return;
    drag.current = { on: true, x0: e.clientX, dx: 0 };
    e.currentTarget.style.transition = "none";
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.on) return;
    const dx = e.clientX - drag.current.x0;
    drag.current.dx = dx;
    e.currentTarget.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    setStamps(dx);
  };
  const onUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag.current.on) return;
    drag.current.on = false;
    const { dx } = drag.current;
    if (Math.abs(dx) > THRESHOLD) return fly(dx > 0);
    e.currentTarget.style.transition = "";
    e.currentTarget.style.transform = "";
    setStamps(0);
  };

  return (
    <>
      <div className={styles.deck}>
        {!top ? (
          <div className={styles.empty}>{empty}</div>
        ) : (
          items
            .slice(0, 2)
            .reverse()
            .map((s) => {
              const isTop = s === top;
              return (
                <article
                  key={s.candidate.item.id}
                  ref={isTop ? topRef : undefined}
                  className={`${styles.card} ${isTop ? "" : styles.under}`}
                  aria-hidden={!isTop}
                  onPointerDown={isTop ? onDown : undefined}
                  onPointerMove={isTop ? onMove : undefined}
                  onPointerUp={isTop ? onUp : undefined}
                  onPointerCancel={isTop ? onUp : undefined}
                >
                  <CandidateCard scored={s} myHabits={myHabits} />
                </article>
              );
            })
        )}
      </div>
      <div className={styles.actions}>
        <button className={styles.round} onClick={() => fly(false)} disabled={!top} aria-label="Pass">
          <X size={26} aria-hidden />
        </button>
        <button className={`${styles.round} ${styles.like}`} onClick={() => fly(true)} disabled={!top} aria-label="Like">
          <Heart size={26} fill="currentColor" aria-hidden />
        </button>
      </div>
    </>
  );
}
