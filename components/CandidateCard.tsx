import { Check, Clock, MapPin, Users, X } from "lucide-react";
import type { Scored } from "@/lib/matching";
import { HABITS, habitLabel, matchLabel } from "@/lib/matching";
import { inr, joinNames } from "@/lib/format";
import type { Habits } from "@/lib/types";
import { MapTile } from "./MapTile";
import styles from "./CandidateCard.module.css";

export function CandidateCard({ scored, myHabits }: { scored: Scored; myHabits: Habits }) {
  const { candidate: c, score, reasons } = scored;
  const isListing = c.kind === "listing";

  return (
    <>
      <div className={styles.pic}>
        {isListing ? (
          <MapTile seed={c.item.mapSeed} label={c.item.area} />
        ) : (
          <div className={styles.face}>
            <div className={styles.faceAv} style={{ background: c.item.avatarColor }}>
              {c.item.name[0]}
            </div>
          </div>
        )}
        <span className={styles.tag}>
          {isListing ? <MapPin size={14} aria-hidden /> : <Clock size={14} aria-hidden />}
          {isListing ? `${c.item.distanceKm} km` : c.item.moveIn}
        </span>
        <span className={`${styles.stamp} ${styles.yes}`} data-stamp="yes">Like</span>
        <span className={`${styles.stamp} ${styles.no}`} data-stamp="no">Pass</span>
      </div>

      <div className={styles.body}>
        <div>
          <div className={styles.row}>
            <span className={styles.title}>{isListing ? c.item.title : `${c.item.name}, ${c.item.age}`}</span>
            <span className={styles.rent}>
              {inr(isListing ? c.item.rent : c.item.budget)}
              <small>{isListing ? " /mo" : " budget"}</small>
            </span>
          </div>
          <div className={styles.meta}>
            {isListing ? (
              <>
                <Users size={15} aria-hidden />
                With {joinNames(c.item.flatmates)} · {c.item.area}
              </>
            ) : (
              `${c.item.job} · ${c.item.from}`
            )}
          </div>
        </div>

        <div className={styles.why}>
          <div className={styles.ring} style={{ ["--p" as string]: score }} aria-label={`Match score ${score} out of 100`}>
            {score}
          </div>
          <div>
            <b>{matchLabel(score)}</b>
            <span>{reasons.join(" · ")}</span>
          </div>
        </div>

        {!isListing && (
          <div className={styles.prompt}>
            <small>{c.item.prompt.question}</small>
            <p>{c.item.prompt.answer}</p>
          </div>
        )}

        <div className={styles.facts}>
          {HABITS.map(({ key }) => {
            const same = c.item.habits[key] === myHabits[key];
            return (
              <div key={key} className={same ? styles.yesFact : styles.noFact}>
                {same ? <Check size={15} aria-label="Same as you" /> : <X size={15} aria-label="Different" />}
                {habitLabel(key, c.item.habits[key])}
              </div>
            );
          })}
        </div>

        {isListing && (
          <div className={styles.costs}>
            Monthly per person: <b>EB {inr(c.item.costsPerHead.eb)}</b> · <b>Wifi {inr(c.item.costsPerHead.wifi)}</b> ·{" "}
            <b>Food {inr(c.item.costsPerHead.groceries)}</b>
          </div>
        )}
      </div>
    </>
  );
}
