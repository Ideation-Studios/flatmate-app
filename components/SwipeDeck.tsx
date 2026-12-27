"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, Info, MoveHorizontal, X } from "lucide-react";
import type { Scored } from "@/lib/matching";
import type { Habits } from "@/lib/types";
import { CandidateCard, CandidateDetails } from "./CandidateCard";
import { Sheet } from "./Sheet";
import styles from "./SwipeDeck.module.css";

const THRESHOLD = 100;
/** A press that moves less than this is a tap, which opens details. */
const TAP = 6;
const TIP_KEY = "flatmate:swipe-tip-seen";

/**
 * Tinder-style deck. Drag the top card, tap the buttons, or use the arrow keys
 * (left pass, right like, up details). Tapping the card opens its details.
 * Calls onDecide after the fly-out animation.
 */
export function SwipeDeck({
  items,
  myHabits,
  myArea,
  onDecide,
  empty,
}: {
  items: Scored[];
  myHabits: Habits;
  myArea: string;
  onDecide: (s: Scored, like: boolean) => void;
  empty: React.ReactNode;
}) {
  const topRef = useRef<HTMLElement>(null);
  const drag = useRef({ on: false, x0: 0, dx: 0 });
  const [leaving, setLeaving] = useState(false);
  const [details, setDetails] = useState(false);
  const [tip, setTip] = useState(false);
  const top = items[0];

  // First visit only: explain the gestures. Read after mount to avoid a hydration mismatch.
  useEffect(() => {
    try {
      setTip(!localStorage.getItem(TIP_KEY));
    } catch {
      /* storage unavailable: skip the tip */
    }
  }, []);
  const hideTip = useCallback(() => {
    setTip(false);
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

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
      hideTip();
      setLeaving(true);
      setStamps(like ? 200 : -200);
      el.style.transition = "transform .28s cubic-bezier(.2,.8,.2,1)";
      el.style.transform = `translateX(${like ? 460 : -460}px) rotate(${like ? 18 : -18}deg)`;
      setTimeout(() => {
        setLeaving(false);
        onDecide(top, like);
      }, 260);
    },
    [top, leaving, onDecide, hideTip],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const t = (e.target as HTMLElement).tagName;
      if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight") fly(true);
      if (e.key === "ArrowLeft") fly(false);
      if (e.key === "ArrowUp" && top) {
        e.preventDefault();
        setDetails(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fly, top]);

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
    if (Math.abs(dx) < TAP && e.type === "pointerup") setDetails(true);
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
                  <CandidateCard scored={s} myHabits={myHabits} myArea={myArea} />
                </article>
              );
            })
        )}
        {tip && top && (
          <div className={styles.tip} role="note">
            <MoveHorizontal size={36} aria-hidden />
            <b>Swipe right to like, left to pass</b>
            <span>Tap the card to see everything about it.</span>
            <button className="btn" onClick={hideTip}>
              Got it
            </button>
          </div>
        )}
      </div>
      <div className={styles.actions}>
        <button className={styles.action} onClick={() => fly(false)} disabled={!top}>
          <span className={styles.round}>
            <X size={26} aria-hidden />
          </span>
          Pass
        </button>
        <button className={styles.action} onClick={() => setDetails(true)} disabled={!top}>
          <span className={`${styles.round} ${styles.small}`}>
            <Info size={22} aria-hidden />
          </span>
          Details
        </button>
        <button className={styles.action} onClick={() => fly(true)} disabled={!top}>
          <span className={`${styles.round} ${styles.like}`}>
            <Heart size={30} fill="currentColor" aria-hidden />
          </span>
          Like
        </button>
      </div>

      <Sheet open={details && !!top} onClose={() => setDetails(false)} label="Details">
        {top && (
          <>
            <CandidateDetails scored={top} myHabits={myHabits} myArea={myArea} />
            <div className="btns">
              <button
                className="btn alt"
                onClick={() => {
                  setDetails(false);
                  fly(false);
                }}
              >
                <X size={18} aria-hidden />
                Pass
              </button>
              <button
                className="btn"
                onClick={() => {
                  setDetails(false);
                  fly(true);
                }}
              >
                <Heart size={18} fill="currentColor" aria-hidden />
                Like
              </button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
