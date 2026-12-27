"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUp, Heart } from "lucide-react";
import { FREE_MATCHES_PER_WEEK, useApp } from "@/components/AppProvider";
import { SwipeDeck } from "@/components/SwipeDeck";
import { PART_MAX, type ScoreParts, type Scored } from "@/lib/matching";
import { inr } from "@/lib/format";
import { ModeToggle, RoleSwitch, headlineFor, type Mode } from "./shared";
import styles from "./discover.module.css";

const PART_LABELS: Record<keyof ScoreParts, string> = { budget: "Budget", distance: "Distance", habits: "Habits in common" };

/** One card at a time: drag, buttons or arrow keys. */
export function SwipeView({
  ranked,
  left,
  onDecide,
  onUpsell,
  onMode,
}: {
  ranked: Scored[];
  left: number;
  onDecide: (s: Scored, like: boolean) => void;
  onUpsell: () => void;
  onMode: (m: Mode) => void;
}) {
  const { profile, role, room, unlimited } = useApp();
  const deck = left > 0 ? ranked : [];
  const top = deck[0];
  const likedYou = ranked.filter((s) => s.candidate.item.likedYou).length;
  const headline = headlineFor(role, ranked.length, profile.area);

  return (
    <main className={`view ${styles.page}`}>
      <div className={styles.layout}>
        <div className={styles.seg}>
          <RoleSwitch />
          <ModeToggle mode="swipe" onChange={onMode} />
        </div>

        <header className={styles.head}>
          <h1>{headline}</h1>
          {likedYou > 0 && (
            <p className={styles.likedLine}>
              <Heart size={15} fill="currentColor" aria-hidden />
              {likedYou} already liked you. Like them back to match.
            </p>
          )}
        </header>

        <div className={styles.deck}>
          <SwipeDeck
            items={deck}
            myHabits={profile.habits}
            myArea={profile.area}
            onDecide={onDecide}
            empty={
              ranked.length ? (
                <div>
                  <b>That is all for this week</b>Free matches reset on Monday. Unlimited is ₹29 a week.
                </div>
              ) : (
                <div>
                  <b>No one new nearby</b>Try a wider distance in Profile, or check back tomorrow.
                </div>
              )
            }
          />
        </div>

        <p className={`sub ${styles.quota}`}>
          {unlimited ? "Unlimited matches active." : `${left} of ${FREE_MATCHES_PER_WEEK} free matches left this week.`}{" "}
          {!unlimited && (
            <button className="link-btn" onClick={onUpsell}>
              Get unlimited
            </button>
          )}
        </p>

        <aside className={styles.aside} aria-label="Match details, search and shortcuts">
          {top && (
            <>
              <h2 className="h2">How your {top.score} match adds up</h2>
              <div className="group">
                {(Object.keys(PART_MAX) as (keyof ScoreParts)[]).map((k) => (
                  <div key={k} className={styles.part}>
                    <span>{PART_LABELS[k]}</span>
                    <b>
                      {top.parts[k]} of {PART_MAX[k]}
                    </b>
                    <i aria-hidden>
                      <i style={{ width: `${(top.parts[k] / PART_MAX[k]) * 100}%` }} />
                    </i>
                  </div>
                ))}
              </div>
            </>
          )}

          <h2 className="h2">{role === "seeker" ? "Your search" : "Your room"}</h2>
          <div className="group">
            <div className={styles.row}>
              <span>{role === "seeker" ? "Budget" : "Rent"}</span>
              <b>{inr(role === "seeker" ? profile.budget : room.rent)} a month</b>
            </div>
            <div className={styles.row}>
              <span>Distance</span>
              <b>
                Within {profile.radiusKm} km of {profile.area}
              </b>
            </div>
          </div>
          <Link href="/profile" className={styles.edit}>
            Edit search and habits
          </Link>

          <h2 className="h2">Keyboard</h2>
          <div className={styles.keys}>
            <div>
              <kbd>
                <ArrowLeft size={16} aria-label="Left arrow" />
              </kbd>
              Pass
            </div>
            <div>
              <kbd>
                <ArrowRight size={16} aria-label="Right arrow" />
              </kbd>
              Like
            </div>
            <div>
              <kbd>
                <ArrowUp size={16} aria-label="Up arrow" />
              </kbd>
              Details
            </div>
          </div>
        </aside>
      </div>

    </main>
  );
}
