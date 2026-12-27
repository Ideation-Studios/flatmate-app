"use client";

import { useCallback, useMemo, useState } from "react";
import { FREE_MATCHES_PER_WEEK, useApp } from "@/components/AppProvider";
import { MatchSheet } from "@/components/MatchSheet";
import { Sheet } from "@/components/Sheet";
import { SwipeDeck } from "@/components/SwipeDeck";
import { rankCandidates, type Scored } from "@/lib/matching";
import type { Candidate } from "@/lib/types";

export default function DiscoverPage() {
  const app = useApp();
  const { profile, role, seen, used, unlimited, candidates, swipe, setRole, toast, goUnlimited } = app;
  const [match, setMatch] = useState<Candidate | null>(null);
  const [upsell, setUpsell] = useState(false);

  const left = unlimited ? Infinity : Math.max(0, FREE_MATCHES_PER_WEEK - used);
  const ranked = useMemo(
    () => rankCandidates(profile, role, candidates).filter((s) => !seen.includes(s.candidate.item.id)),
    [profile, role, candidates, seen],
  );
  const deck = left > 0 ? ranked : [];

  const onDecide = useCallback(
    (s: Scored, like: boolean) => {
      const { matched } = swipe(s.candidate, like);
      if (matched) setMatch(s.candidate);
      else if (like) toast("Liked. If they like you back, you will match.");
    },
    [swipe, toast],
  );

  return (
    <main className="view">
      <div className="seg" role="group" aria-label="I am">
        <button aria-pressed={role === "seeker"} onClick={() => setRole("seeker")}>
          Looking for a flat
        </button>
        <button aria-pressed={role === "lister"} onClick={() => setRole("lister")}>
          I have a room
        </button>
      </div>

      <SwipeDeck
        items={deck}
        myHabits={profile.habits}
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

      <p className="sub" style={{ textAlign: "center", fontSize: 13 }}>
        {unlimited ? "Unlimited matches active." : `${left} of ${FREE_MATCHES_PER_WEEK} free matches left this week.`}{" "}
        {!unlimited && (
          <button className="link-btn" onClick={() => setUpsell(true)}>
            Get unlimited
          </button>
        )}
      </p>

      <MatchSheet match={match} onClose={() => setMatch(null)} />

      <Sheet open={upsell} onClose={() => setUpsell(false)} label="FlatMate Plus">
        <h1 style={{ fontSize: 24 }}>FlatMate Plus</h1>
        <p className="sub">Unlimited matches, each with the reason you fit. ₹29 a week, cancel any time.</p>
        <div className="btns">
          <button className="btn alt" onClick={() => setUpsell(false)}>
            Not now
          </button>
          <button
            className="btn rose"
            onClick={() => {
              goUnlimited();
              setUpsell(false);
              toast("Unlimited matches are on.");
            }}
          >
            Continue
          </button>
        </div>
      </Sheet>
    </main>
  );
}
