"use client";

import { BedDouble, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { AREAS } from "@/lib/mock-data";
import { HABITS } from "@/lib/matching";
import { inr } from "@/lib/format";
import type { Habits } from "@/lib/types";

export default function ProfilePage() {
  const { profile: p, updateProfile, vacancy, household } = useApp();
  const initials = p.name.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const leaving = household.members.find((m) => m.id === vacancy?.movingOut)?.name;

  return (
    <main className="view">
      <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 6 }}>
        <div className="avatar" style={{ width: 64, height: 64, fontSize: 24, background: "#64748b" }}>{initials}</div>
        <div>
          <h1 style={{ fontSize: 24, margin: 0 }}>{p.name}</h1>
          <p className="sub">{p.headline}</p>
          {p.workEmailVerified && (
            <span style={{ display: "inline-flex", gap: 4, alignItems: "center", color: "var(--ok)", fontSize: 13, fontWeight: 600, marginTop: 2 }}>
              <ShieldCheck size={15} aria-hidden />
              Work email verified
            </span>
          )}
        </div>
      </div>

      <h2 className="h2">Search</h2>
      <div className="group pad">
        <label className="field-label" htmlFor="budget">
          Monthly budget <span>{inr(p.budget)}</span>
        </label>
        <input id="budget" type="range" min={5000} max={20000} step={500} value={p.budget} onChange={(e) => updateProfile({ budget: Number(e.target.value) })} />
        <label className="field-label" htmlFor="radius">
          Distance <span>Within {p.radiusKm} km</span>
        </label>
        <input id="radius" type="range" min={1} max={15} step={1} value={p.radiusKm} onChange={(e) => updateProfile({ radiusKm: Number(e.target.value) })} />
        <label className="field-label" htmlFor="area">Near</label>
        <select className="input" id="area" value={p.area} onChange={(e) => updateProfile({ area: e.target.value })}>
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>

      <h2 className="h2">Lifestyle, used for match scores</h2>
      <div className="group pad">
        {HABITS.map((h) => (
          <div key={h.key}>
            <span className="field-label">{h.label}</span>
            <div className="chips" role="group" aria-label={h.label}>
              {h.options.map((o) => (
                <button
                  key={o.value}
                  aria-pressed={p.habits[h.key] === o.value}
                  onClick={() => updateProfile({ habits: { ...p.habits, [h.key]: o.value } as Habits })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {vacancy && (
        <>
          <h2 className="h2">Your listing</h2>
          <div className="group">
            <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 0" }}>
              <div className="avatar" style={{ background: "var(--rose)" }}>
                <BedDouble size={18} aria-hidden />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>Room in {household.name}</div>
                <div className="sub tiny">
                  {leaving ?? "A flatmate"} moving out · {inr(vacancy.rent)}/mo
                </div>
              </div>
              <span style={{ color: "var(--ok)", fontWeight: 600 }}>Live</span>
            </div>
          </div>
        </>
      )}

      <p className="sub tiny" style={{ marginTop: 20 }}>Prototype. All people, flats and amounts are sample data.</p>
    </main>
  );
}
