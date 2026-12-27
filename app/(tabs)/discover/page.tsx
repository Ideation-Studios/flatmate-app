"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FREE_MATCHES_PER_WEEK, useApp } from "@/components/AppProvider";
import { MatchSheet } from "@/components/MatchSheet";
import { Sheet } from "@/components/Sheet";
import { areaCenter, measureFrom } from "@/lib/geo";
import { rankCandidates, type Scored } from "@/lib/matching";
import type { Candidate } from "@/lib/types";
import { MapView } from "./MapView";
import { SwipeView } from "./SwipeView";
import type { Mode } from "./shared";

const MODE_KEY = "flatmate:discover-mode";

/**
 * Discover: rooms (or flatmates) near the searched area, ranked by match score.
 * Map view is the default; swipe view shows the same results one at a time.
 */
export default function DiscoverPage() {
  const { profile, role, room, seen, used, unlimited, candidates, swipe, toast, goUnlimited } = useApp();
  const [match, setMatch] = useState<Candidate | null>(null);
  const [upsell, setUpsell] = useState(false);
  const [mode, setMode] = useState<Mode>("map");

  useEffect(() => {
    try {
      if (localStorage.getItem(MODE_KEY) === "swipe") setMode("swipe");
    } catch {
      /* storage unavailable: keep the map */
    }
  }, []);
  const changeMode = useCallback((m: Mode) => {
    setMode(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
  }, []);

  const center = areaCenter(profile.area);
  const measured = useMemo(() => measureFrom(center, candidates), [center, candidates]);
  const left = unlimited ? Infinity : Math.max(0, FREE_MATCHES_PER_WEEK - used);
  const ranked = useMemo(
    () => rankCandidates(profile, role, measured, room.rent).filter((s) => !seen.includes(s.candidate.item.id)),
    [profile, role, room.rent, measured, seen],
  );

  /** Like or pass. Returns false when the weekly quota stops it. */
  const decide = useCallback(
    (s: Scored, like: boolean): boolean => {
      if (left <= 0) {
        setUpsell(true);
        return false;
      }
      const { matched } = swipe(s.candidate, like);
      if (matched) setMatch(s.candidate);
      else if (like) toast("Liked. If they like you back, you will match.");
      return true;
    },
    [left, swipe, toast],
  );

  return (
    <>
      {mode === "map" ? (
        <MapView ranked={ranked} candidates={measured} left={left} onDecide={decide} onUpsell={() => setUpsell(true)} onMode={changeMode} />
      ) : (
        <SwipeView ranked={ranked} left={left} onDecide={decide} onUpsell={() => setUpsell(true)} onMode={changeMode} />
      )}

      <MatchSheet match={match} onClose={() => setMatch(null)} />

      <Sheet open={upsell} onClose={() => setUpsell(false)} label="FlatMate Plus">
        <h1 style={{ fontSize: 30 }}>
          FlatMate <em>Plus</em>
        </h1>
        <p className="sub">
          {left <= 0 && `You have used your ${FREE_MATCHES_PER_WEEK} free matches this week. `}
          Plus gives unlimited matches, each with the reason you fit. ₹29 a week, cancel any time.
        </p>
        <div className="btns">
          <button className="btn alt" onClick={() => setUpsell(false)}>
            Not now
          </button>
          <button
            className="btn"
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
    </>
  );
}
