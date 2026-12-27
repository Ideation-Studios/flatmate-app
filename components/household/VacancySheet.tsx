"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { MapTile } from "@/components/MapTile";
import { Sheet } from "@/components/Sheet";
import { inr } from "@/lib/format";
import { perHead } from "@/lib/split";

/** One-tap vacancy: pre-filled from the household's real records. */
export function VacancySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { household, postVacancy, toast } = useApp();
  const rentPerHead = Math.round(perHead(household, "rent"));
  const [rent, setRent] = useState(String(rentPerHead));
  const [movingOut, setMovingOut] = useState(household.members[0]?.id ?? "");

  return (
    <Sheet open={open} onClose={onClose} label="Post a vacancy">
      <h1 style={{ fontSize: 24 }}>Post a vacancy</h1>
      <p className="sub">Filled in from your household. Check the rent, then publish.</p>
      <div className="group" style={{ marginTop: 14, padding: 0, overflow: "hidden" }}>
        <div style={{ height: 110 }}>
          <MapTile seed={3} label={household.area} />
        </div>
        <div className="group pad" style={{ borderRadius: 0 }}>
          <label className="field-label" htmlFor="vac-rent">Rent for the room (₹ / month)</label>
          <input className="input" id="vac-rent" type="number" inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value)} />
          <label className="field-label" htmlFor="vac-out">Who is moving out</label>
          <select className="input" id="vac-out" value={movingOut} onChange={(e) => setMovingOut(e.target.value)}>
            {household.members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <p className="sub" style={{ fontSize: 13, marginTop: 12 }}>
            Shown on the listing as real costs per person: EB {inr(perHead(household, "eb"))}, wifi {inr(perHead(household, "wifi"))}, groceries{" "}
            {inr(perHead(household, "groceries"))}.
          </p>
        </div>
      </div>
      <div className="btns">
        <button className="btn alt" onClick={onClose}>Cancel</button>
        <button
          className="btn rose"
          onClick={() => {
            postVacancy({ rent: Number(rent) || rentPerHead, movingOut });
            toast("Your vacancy is live for people nearby.");
            onClose();
          }}
        >
          Publish
        </button>
      </div>
    </Sheet>
  );
}
