"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BedDouble, Heart, X } from "lucide-react";
import { FREE_MATCHES_PER_WEEK, useApp } from "@/components/AppProvider";
import { AreaSearch } from "@/components/AreaSearch";
import { CandidateDetails } from "@/components/CandidateCard";
import { DiscoverMap, type MapPin } from "@/components/DiscoverMap";
import { Sheet } from "@/components/Sheet";
import { areaCenter, measureFrom } from "@/lib/geo";
import { inr } from "@/lib/format";
import type { Scored } from "@/lib/matching";
import type { Candidate } from "@/lib/types";
import { ModeToggle, RoleSwitch, headlineFor, type Mode } from "./shared";
import styles from "./map.module.css";

/** Short price for a pin: ₹9,000 becomes ₹9k, ₹12,500 becomes ₹12.5k. */
function shortRent(n: number): string {
  const k = n / 1000;
  return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
}

/**
 * Search bar on top, results on the map, ranked list in a sheet: the pattern
 * people know from ride-hailing apps. Phones get a bottom sheet that peeks or
 * opens full; wide screens get a list panel beside the map.
 */
export function MapView({
  ranked,
  candidates,
  left,
  onDecide,
  onUpsell,
  onMode,
}: {
  ranked: Scored[];
  /** All candidates, measured from the current area: used for the per-area counts in search. */
  candidates: Candidate[];
  left: number;
  onDecide: (s: Scored, like: boolean) => boolean;
  onUpsell: () => void;
  onMode: (m: Mode) => void;
}) {
  const { profile, role, unlimited, updateProfile } = useApp();
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [details, setDetails] = useState<Scored | null>(null);
  const [full, setFull] = useState(false);
  const [wide, setWide] = useState(false);
  const [height, setHeight] = useState(800);
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  const rows = useRef<Map<string, HTMLLIElement>>(new Map());

  // Map padding depends on layout: phones keep pins clear of the search bar and the sheet.
  useEffect(() => {
    const read = () => {
      setWide(window.matchMedia("(min-width: 900px)").matches);
      setHeight(window.innerHeight);
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  const padding = wide ? { top: 60, bottom: 60, left: 60, right: 60 } : { top: 150, bottom: Math.round(height * 0.44) + 20, left: 40, right: 40 };

  const center = areaCenter(profile.area);
  const kind = role === "seeker" ? "listing" : "seeker";
  const noun = role === "seeker" ? "room" : "person";

  const pins = useMemo<MapPin[]>(
    () =>
      ranked.map(({ candidate: c }) =>
        c.kind === "listing"
          ? { id: c.item.id, location: c.item.location, text: shortRent(c.item.rent), label: `${c.item.title}, ${inr(c.item.rent)} a month`, kind: "listing", likedYou: c.item.likedYou }
          : { id: c.item.id, location: c.item.location, text: c.item.name[0], label: `${c.item.name}, ${c.item.age}`, kind: "seeker", color: c.item.avatarColor, likedYou: c.item.likedYou },
      ),
    [ranked],
  );

  // How many results each area would show, for the search suggestions.
  const countNear = (area: string) =>
    measureFrom(areaCenter(area), candidates).filter((c) => c.kind === kind && c.item.distanceKm <= profile.radiusKm + 1).length;

  const open = (id: string) => {
    const s = ranked.find((r) => r.candidate.item.id === id);
    if (!s) return;
    setSelected(id);
    setDetails(s);
    rows.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const decide = (s: Scored, like: boolean) => {
    if (onDecide(s, like)) {
      setDetails(null);
      setSelected(null);
    }
  };

  const likedYou = ranked.filter((s) => s.candidate.item.likedYou).length;

  return (
    <main className={`stage ${styles.stage}`} data-full={full}>
      <div className={styles.mapArea}>
        <DiscoverMap center={center} radiusKm={profile.radiusKm} pins={pins} selected={selected} highlighted={hovered} onSelect={open} padding={padding} />
      </div>

      <div className={styles.top}>
        <AreaSearch area={profile.area} onPick={(area) => updateProfile({ area })} countNear={countNear} noun={noun} />
        <div className={styles.controls}>
          <RoleSwitch />
          <ModeToggle mode="map" onChange={onMode} />
        </div>
      </div>

      <section className={styles.sheet} aria-label="Results">
        <button
          type="button"
          className={styles.handle}
          aria-expanded={full}
          aria-label={full ? "Show the map" : "Show the full list"}
          onClick={() => {
            if (!drag.current?.moved) setFull((f) => !f);
          }}
          onPointerDown={(e) => (drag.current = { y: e.clientY, moved: false })}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dy = e.clientY - drag.current.y;
            if (Math.abs(dy) > 30 && !drag.current.moved) {
              drag.current.moved = true;
              setFull(dy < 0);
            }
          }}
          onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        >
          <span />
        </button>

        <header className={styles.head}>
          <h1 className={styles.title}>{headlineFor(role, ranked.length, profile.area)}</h1>
          <p className={styles.meta}>
            {likedYou > 0 && (
              <span className={styles.likedNote}>
                <Heart size={13} fill="currentColor" aria-hidden />
                {likedYou} liked you
              </span>
            )}
            <span>Within {profile.radiusKm} km · best match first</span>
          </p>
        </header>

        <ul className={styles.list}>
          {ranked.map((s) => {
            const c = s.candidate;
            const id = c.item.id;
            const title = c.kind === "listing" ? c.item.title : `${c.item.name}, ${c.item.age}`;
            return (
              <li
                key={id}
                ref={(el) => {
                  if (el) rows.current.set(id, el);
                  else rows.current.delete(id);
                }}
                className={styles.row}
                data-selected={selected === id}
                onMouseEnter={() => setHovered(id)}
                onMouseLeave={() => setHovered(null)}
              >
                <button type="button" className={styles.rowMain} onClick={() => open(id)}>
                  {/* Until listings have photos: a clean room tile, or the person's initial. */}
                  <span className={`${styles.thumb} ${c.kind === "listing" ? styles.roomThumb : ""}`} style={c.kind === "seeker" ? { background: c.item.avatarColor } : undefined}>
                    {c.kind === "listing" ? <BedDouble size={28} strokeWidth={1.6} aria-hidden /> : c.item.name[0]}
                  </span>
                  <span className={styles.info}>
                    <span className={styles.name}>{title}</span>
                    <span className={styles.where}>
                      {c.kind === "listing" ? c.item.area : c.item.job} · {c.item.distanceKm} km away
                    </span>
                    <span className={styles.price}>
                      {inr(c.kind === "listing" ? c.item.rent : c.item.budget)}
                      <small>{c.kind === "listing" ? " /mo" : " budget"}</small>
                      {c.item.likedYou && <span className={styles.tag}>Liked you</span>}
                    </span>
                  </span>
                  <span className={styles.score} aria-label={`${s.score} percent match`}>
                    {s.score}%<small>match</small>
                  </span>
                </button>
                <button type="button" className={styles.heart} aria-label={`Like ${title}`} onClick={() => decide(s, true)}>
                  <Heart size={20} aria-hidden />
                </button>
              </li>
            );
          })}
          {ranked.length === 0 && (
            <li className={styles.empty}>
              <b>Nothing new within {profile.radiusKm} km</b>
              Search another area above, or widen the distance in Profile.
            </li>
          )}
        </ul>

        <p className={styles.quota}>
          {unlimited ? "Unlimited matches active." : `${left} of ${FREE_MATCHES_PER_WEEK} free matches left this week.`}{" "}
          {!unlimited && (
            <button className="link-btn" onClick={onUpsell}>
              Get unlimited
            </button>
          )}
        </p>
      </section>

      <Sheet
        open={!!details}
        onClose={() => {
          setDetails(null);
          setSelected(null);
        }}
        label="Details"
      >
        {details && (
          <>
            <CandidateDetails scored={details} myHabits={profile.habits} myArea={profile.area} />
            <div className="btns">
              <button className="btn alt" onClick={() => decide(details, false)}>
                <X size={18} aria-hidden />
                Pass
              </button>
              <button className="btn" onClick={() => decide(details, true)}>
                <Heart size={18} fill="currentColor" aria-hidden />
                Like
              </button>
            </div>
          </>
        )}
      </Sheet>
    </main>
  );
}
