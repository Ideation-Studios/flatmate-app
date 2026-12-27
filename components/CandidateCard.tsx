import { Check, Clock, Heart, MapPin, Users, Wallet, X } from "lucide-react";
import type { Scored } from "@/lib/matching";
import { HABITS, habitLabel } from "@/lib/matching";
import { inr, joinNames } from "@/lib/format";
import type { Candidate, Habits } from "@/lib/types";
import { MapTile } from "./MapTile";
import styles from "./CandidateCard.module.css";

/** The three plain-language reasons shown on the card and in details. */
function reasonsFor(scored: Scored, myHabits: Habits, myArea: string) {
  const { candidate: c, parts, reasons } = scored;
  const shared = HABITS.filter((h) => c.item.habits[h.key] === myHabits[h.key]);
  const place =
    c.kind === "listing"
      ? `${c.item.distanceKm} km from ${myArea}`
      : c.item.distanceKm === 0
        ? c.item.from
        : `${c.item.distanceKm} km away · ${c.item.from}`;
  return [
    { icon: Wallet, ok: parts.budget >= 30, text: reasons[0] },
    { icon: MapPin, ok: parts.distance >= 15, text: place },
    {
      icon: Users,
      ok: shared.length >= 3,
      text: `${shared.length} of 5 habits match`,
      sub: shared.map((h) => habitLabel(h.key, myHabits[h.key])).join(", "),
    },
  ];
}

function Picture({ c, big = false }: { c: Candidate; big?: boolean }) {
  return c.kind === "listing" ? (
    <MapTile seed={c.item.mapSeed} pin />
  ) : (
    <div className={styles.face} style={{ ["--av" as string]: c.item.avatarColor }}>
      <span className={big ? styles.faceBig : undefined}>{c.item.name[0]}</span>
    </div>
  );
}

export function CandidateCard({ scored, myHabits, myArea }: { scored: Scored; myHabits: Habits; myArea: string }) {
  const { candidate: c, score } = scored;
  const isListing = c.kind === "listing";

  return (
    <>
      <div className={styles.pic}>
        <Picture c={c} />
        <div className={styles.badges}>
          {c.item.likedYou ? (
            <span className={styles.liked}>
              <Heart size={13} fill="currentColor" aria-hidden />
              Liked you
            </span>
          ) : (
            <span />
          )}
          <span className={styles.score} aria-label={`${score} percent match`}>
            {score}% match
          </span>
        </div>
        <div className={styles.overlay}>
          <div className={styles.title}>{isListing ? c.item.title : `${c.item.name}, ${c.item.age}`}</div>
          <div className={styles.sub}>
            {isListing ? (
              <>
                {c.item.area} · with {joinNames(c.item.flatmates)}
              </>
            ) : (
              <>
                {c.item.job} · {c.item.moveIn}
              </>
            )}
          </div>
          <div className={styles.rent}>
            {inr(isListing ? c.item.rent : c.item.budget)}
            <small>{isListing ? " a month" : " budget"}</small>
          </div>
        </div>
        <span className={`${styles.stamp} ${styles.yes}`} data-stamp="yes">
          Like
        </span>
        <span className={`${styles.stamp} ${styles.no}`} data-stamp="no">
          Pass
        </span>
      </div>

      <ul className={styles.reasons} aria-label="Why you fit">
        {reasonsFor(scored, myHabits, myArea).map(({ icon: Icon, ok, text, sub }) => (
          <li key={text} className={ok ? styles.ok : styles.meh}>
            <Icon size={18} aria-hidden />
            <div>
              {text}
              {sub && <small>{sub}</small>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Everything about a candidate, for the details sheet. */
export function CandidateDetails({ scored, myHabits, myArea }: { scored: Scored; myHabits: Habits; myArea: string }) {
  const { candidate: c, score } = scored;
  const isListing = c.kind === "listing";

  return (
    <div className={styles.details}>
      <div className={styles.detailsPic}>
        <Picture c={c} big />
      </div>
      <div className={styles.detailsHead}>
        <div>
          <h1>{isListing ? c.item.title : `${c.item.name}, ${c.item.age}`}</h1>
          <p className="sub">{isListing ? `${c.item.area} · with ${joinNames(c.item.flatmates)}` : `${c.item.job} · ${c.item.from}`}</p>
        </div>
        <span className={styles.scoreSolid}>{score}% match</span>
      </div>

      <div className={styles.facts}>
        <div>
          <span>{isListing ? "Rent" : "Budget"}</span>
          <b>{inr(isListing ? c.item.rent : c.item.budget)}</b>
        </div>
        {isListing ? (
          <>
            <div>
              <span>Deposit</span>
              <b>{inr(c.item.deposit)}</b>
            </div>
            <div>
              <span>Furnishing</span>
              <b>{c.item.furnishing}</b>
            </div>
          </>
        ) : (
          <div>
            <span>Move in</span>
            <b>
              <Clock size={14} aria-hidden /> {c.item.moveIn.replace(/^Moves in /, "")}
            </b>
          </div>
        )}
      </div>

      {!isListing && (
        <div className={styles.prompt}>
          <small>{c.item.prompt.question}</small>
          <p>{c.item.prompt.answer}</p>
        </div>
      )}

      <h2 className="h2">Why you fit</h2>
      <ul className={styles.reasons}>
        {reasonsFor(scored, myHabits, myArea).map(({ icon: Icon, ok, text }) => (
          <li key={text} className={ok ? styles.ok : styles.meh}>
            <Icon size={18} aria-hidden />
            <div>{text}</div>
          </li>
        ))}
      </ul>

      <h2 className="h2">Habits, theirs against yours</h2>
      <div className={styles.habits}>
        {HABITS.map(({ key, label }) => {
          const same = c.item.habits[key] === myHabits[key];
          return (
            <div key={key}>
              <span>{label}</span>
              <b className={same ? styles.same : styles.diff}>
                {same ? <Check size={15} aria-label="Same as you" /> : <X size={15} aria-label="Different from you" />}
                {habitLabel(key, c.item.habits[key])}
              </b>
            </div>
          );
        })}
      </div>

      {isListing && (
        <>
          <h2 className="h2">Monthly costs per person</h2>
          <div className={styles.facts}>
            <div>
              <span>Electricity</span>
              <b>{inr(c.item.costsPerHead.eb)}</b>
            </div>
            <div>
              <span>Wifi</span>
              <b>{inr(c.item.costsPerHead.wifi)}</b>
            </div>
            <div>
              <span>Groceries</span>
              <b>{inr(c.item.costsPerHead.groceries)}</b>
            </div>
          </div>
          <p className="sub tiny" style={{ marginTop: 8 }}>
            {c.item.flatmatesNote}. Costs come from the flat&apos;s own split records.
          </p>
        </>
      )}
    </div>
  );
}
