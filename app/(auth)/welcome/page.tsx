"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BedDouble, Search } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { markOnboarded } from "@/lib/auth";
import { inr } from "@/lib/format";
import { HABITS, habitLabel } from "@/lib/matching";
import { AREAS } from "@/lib/mock-data";
import {
  AVAILABILITY,
  DEPOSIT_MONTHS,
  FLATMATES_NOW,
  FURNISHING,
  HOUSE_RULES,
  ROOM_TYPES,
  availabilityLabel,
  livingWithLabel,
  roomTypeLabel,
} from "@/lib/room";
import type { HabitKey, Habits, MyRoom, Role } from "@/lib/types";
import styles from "../auth.module.css";

const MOVE_IN = ["this month", "next month", "in 2 to 3 months", "just browsing"] as const;
type MoveIn = (typeof MOVE_IN)[number];

const HABIT_QUESTIONS: Record<HabitKey, string> = {
  sleep: "When do you usually sleep?",
  food: "What do you eat at home?",
  smoke: "Do you smoke?",
  pets: "How do you feel about pets?",
  work: "What are your weekdays like?",
};

type Step = "about" | "role" | "where" | "room" | "rent" | "flat" | "habits" | "done";
const SEEKER_STEPS: Step[] = ["about", "role", "where", "habits", "done"];
const LISTER_STEPS: Step[] = ["about", "role", "room", "rent", "flat", "habits", "done"];
const STEP_LABELS: Record<Step, string> = {
  about: "About you",
  role: "What brings you here",
  where: "Where and budget",
  room: "Your room",
  rent: "Rent and deposit",
  flat: "Who lives there",
  habits: "Your lifestyle",
  done: "All set",
};

/** First-run questionnaire. Fills the profile that drives match scores. */
export default function WelcomePage() {
  const router = useRouter();
  const { profile, role: savedRole, room: savedRoom, updateProfile, setRole, setRoom } = useApp();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const [index, setIndex] = useState(0);
  const [name, setName] = useState("");
  const [job, setJob] = useState("");
  const [role, setLocalRole] = useState<Role>(savedRole);
  const [area, setArea] = useState(profile.area);
  const [budget, setBudget] = useState(profile.budget);
  const [radiusKm, setRadiusKm] = useState(profile.radiusKm);
  const [moveIn, setMoveIn] = useState<MoveIn>("next month");
  const [habits, setHabits] = useState<Habits>(profile.habits);
  const [room, setRoomDraft] = useState<MyRoom>(savedRoom);
  const [error, setError] = useState("");

  // Move focus to the new question so screen readers and keyboards follow along.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index]);

  const steps = role === "seeker" ? SEEKER_STEPS : LISTER_STEPS;
  const step = steps[index];
  const last = index === steps.length - 1;
  const edit = (patch: Partial<MyRoom>) => setRoomDraft((r) => ({ ...r, ...patch }));
  const toggleRule = (rule: string) =>
    edit({ houseRules: room.houseRules.includes(rule) ? room.houseRules.filter((r) => r !== rule) : [...room.houseRules, rule] });
  const headline = role === "seeker" ? `${job.trim()}, moving ${moveIn}` : `${job.trim()}, has a room near ${area}`;

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "about" && (!name.trim() || !job.trim())) {
      setError(!name.trim() ? "Add your name so flatmates know who they are talking to." : "Add what you do, for example Software engineer or Student.");
      return;
    }
    setError("");
    if (!last) return setIndex(index + 1);

    updateProfile({ name: name.trim(), headline, area, budget, radiusKm, habits });
    setRole(role);
    if (role === "lister") setRoom(room);
    markOnboarded();
    router.replace("/discover");
    router.refresh();
  };

  return (
    <main className={styles.page}>
      <form className={styles.col} onSubmit={next} noValidate>
        <div className={styles.top}>
          <div className="logo">
            flat<b>mate</b>
          </div>
          <span className={styles.count} aria-live="polite">
            Step {index + 1} of {steps.length}
          </span>
        </div>
        <div className={styles.progress} aria-hidden>
          <i style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>

        <section className={styles.step} aria-label={STEP_LABELS[step]}>
          {step === "about" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>Tell us about you</h1>
              <p className="sub">This is what people see before they match with you.</p>
              <div className={styles.field}>
                <label htmlFor="name">Your name</label>
                <input id="name" className="input" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label htmlFor="job">What do you do?</label>
                <input id="job" className="input" placeholder="e.g. Software engineer" value={job} onChange={(e) => setJob(e.target.value)} />
              </div>
              <p className="error" role="alert">
                {error}
              </p>
            </>
          )}

          {step === "role" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>What brings you here?</h1>
              <p className="sub">You can switch any time on Discover.</p>
              <div className={styles.roles} role="group" aria-label="What brings you here">
                <button type="button" className={styles.role} aria-pressed={role === "seeker"} onClick={() => setLocalRole("seeker")}>
                  <Search size={26} aria-hidden />
                  <div>
                    <b>I am looking for a flat</b>
                    <span>Swipe rooms with flatmates who fit your habits</span>
                  </div>
                </button>
                <button type="button" className={styles.role} aria-pressed={role === "lister"} onClick={() => setLocalRole("lister")}>
                  <BedDouble size={26} aria-hidden />
                  <div>
                    <b>I have a room to fill</b>
                    <span>Meet people who want to move in near you</span>
                  </div>
                </button>
              </div>
            </>
          )}

          {step === "where" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>Where do you want to live?</h1>
              <p className="sub">We only show matches inside this distance.</p>
              <fieldset className={styles.q}>
                <legend>Area</legend>
                <div className="chips">
                  {AREAS.map((a) => (
                    <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)}>
                      {a}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="field-label" htmlFor="radius">
                How far from {area} <span>Within {radiusKm} km</span>
              </label>
              <input id="radius" type="range" min={1} max={15} step={1} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} />
              <label className="field-label" htmlFor="budget">
                Monthly budget for rent <span>{inr(budget)}</span>
              </label>
              <input id="budget" type="range" min={5000} max={20000} step={500} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
              <fieldset className={styles.q} style={{ marginTop: 16 }}>
                <legend>When do you want to move?</legend>
                <div className="chips">
                  {MOVE_IN.map((m) => (
                    <button key={m} type="button" aria-pressed={moveIn === m} onClick={() => setMoveIn(m)}>
                      {m[0].toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === "room" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>Tell us about your room</h1>
              <p className="sub">People see this on your card before they swipe.</p>
              <fieldset className={styles.q}>
                <legend>Where is it?</legend>
                <div className="chips">
                  {AREAS.map((a) => (
                    <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)}>
                      {a}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className={styles.q}>
                <legend>What kind of room?</legend>
                <div className="chips">
                  {ROOM_TYPES.map((t) => (
                    <button key={t.value} type="button" aria-pressed={room.roomType === t.value} onClick={() => edit({ roomType: t.value })}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className={styles.q}>
                <legend>Furnishing</legend>
                <div className="chips">
                  {FURNISHING.map((f) => (
                    <button key={f} type="button" aria-pressed={room.furnishing === f} onClick={() => edit({ furnishing: f })}>
                      {f}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="field-label" htmlFor="radius">
                Show people within <span>{radiusKm} km of {area}</span>
              </label>
              <input id="radius" type="range" min={1} max={15} step={1} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} />
            </>
          )}

          {step === "rent" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>Rent and deposit</h1>
              <p className="sub">We match you with people whose budget covers the rent.</p>
              <label className="field-label" htmlFor="rent">
                Monthly rent for this room <span>{inr(room.rent)}</span>
              </label>
              <input
                id="rent"
                type="range"
                min={3000}
                max={30000}
                step={500}
                value={room.rent}
                onChange={(e) => {
                  const rent = Number(e.target.value);
                  // Keep the deposit at the same number of months when the rent moves.
                  const months = room.rent ? Math.round(room.deposit / room.rent) : 0;
                  edit({ rent, deposit: rent * months });
                }}
              />
              <fieldset className={styles.q} style={{ marginTop: 16 }}>
                <legend>Deposit</legend>
                <div className="chips">
                  {DEPOSIT_MONTHS.map((m) => (
                    <button key={m} type="button" aria-pressed={room.deposit === room.rent * m} onClick={() => edit({ deposit: room.rent * m })}>
                      {m === 0 ? "No deposit" : `${m} month${m > 1 ? "s" : ""}, ${inr(room.rent * m)}`}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className={styles.q}>
                <legend>When is it free?</legend>
                <div className="chips">
                  {AVAILABILITY.map((o) => (
                    <button key={o.value} type="button" aria-pressed={room.available === o.value} onClick={() => edit({ available: o.value })}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === "flat" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>Who lives there?</h1>
              <p className="sub">Clear rules up front save awkward talks later.</p>
              <fieldset className={styles.q}>
                <legend>Who else lives there now?</legend>
                <div className="chips">
                  {FLATMATES_NOW.map((o) => (
                    <button key={o.value} type="button" aria-pressed={room.flatmatesNow === o.value} onClick={() => edit({ flatmatesNow: o.value })}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className={styles.q}>
                <legend>House rules (pick any)</legend>
                <div className="chips">
                  {HOUSE_RULES.map((r) => (
                    <button key={r} type="button" aria-pressed={room.houseRules.includes(r)} onClick={() => toggleRule(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === "habits" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>How do you live?</h1>
              <p className="sub">{role === "seeker" ? "Shared habits count most in your match score." : "Answer for how your flat lives, so people who fit find you."}</p>
              {HABITS.map((h) => (
                <fieldset key={h.key} className={styles.q}>
                  <legend>{HABIT_QUESTIONS[h.key]}</legend>
                  <div className="chips">
                    {h.options.map((o) => (
                      <button
                        key={o.value}
                        type="button"
                        aria-pressed={habits[h.key] === o.value}
                        onClick={() => setHabits({ ...habits, [h.key]: o.value } as Habits)}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </>
          )}

          {step === "done" && (
            <>
              <h1 ref={headingRef} tabIndex={-1}>You are all set, {name.trim().split(" ")[0]}</h1>
              <p className="sub">Change any of this later in Profile.</p>
              <div className={`group ${styles.summary}`}>
                <div>
                  <span>You</span>
                  <b>{headline}</b>
                </div>
                <div>
                  <span>Looking</span>
                  <b>
                    Within {radiusKm} km of {area}
                  </b>
                </div>
                {role === "seeker" ? (
                  <div>
                    <span>Budget</span>
                    <b>{inr(budget)} a month</b>
                  </div>
                ) : (
                  <>
                    <div>
                      <span>Room</span>
                      <b>
                        {roomTypeLabel(room.roomType)}, {room.furnishing.toLowerCase()}
                      </b>
                    </div>
                    <div>
                      <span>Rent</span>
                      <b>
                        {inr(room.rent)} a month, {room.deposit ? `${inr(room.deposit)} deposit` : "no deposit"}
                      </b>
                    </div>
                    <div>
                      <span>Free</span>
                      <b>{availabilityLabel(room.available)}</b>
                    </div>
                    <div>
                      <span>Living there</span>
                      <b>{livingWithLabel(room.flatmatesNow)}</b>
                    </div>
                    <div>
                      <span>Rules</span>
                      <b>{room.houseRules.length ? room.houseRules.join(", ") : "None set"}</b>
                    </div>
                  </>
                )}
                <div>
                  <span>Habits</span>
                  <b>{HABITS.map((h) => habitLabel(h.key, habits[h.key])).join(", ")}</b>
                </div>
              </div>
            </>
          )}
        </section>

        <div className={`btns ${styles.nav}`}>
          {index > 0 ? (
            <button type="button" className="btn alt" onClick={() => setIndex(index - 1)}>
              <ArrowLeft size={18} aria-hidden />
              Back
            </button>
          ) : (
            <span />
          )}
          <button type="submit" className="btn">
            {last ? "Start matching" : "Continue"}
          </button>
        </div>
      </form>
    </main>
  );
}
