"use client";

import { MessageCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MapTile } from "@/components/MapTile";
import { chatLink } from "@/components/MatchSheet";
import { inr, joinNames } from "@/lib/format";
import styles from "./matches.module.css";

export default function MatchesPage() {
  const { matches } = useApp();

  return (
    <main className="view">
      <h1>Matches</h1>
      <p className="sub">When you both like each other, chat opens on WhatsApp.</p>

      {matches.length === 0 ? (
        <div className="blank">
          <b>No matches yet</b>
          Like a few listings in Discover. Arjun and Karthik in Thoraipakkam already liked your profile.
        </div>
      ) : (
        <ul className={styles.list}>
          {matches.map((m) => (
            <li key={m.item.id} className={styles.item}>
              <div className={styles.thumb} style={{ background: m.kind === "seeker" ? m.item.avatarColor : "var(--sur)" }}>
                {m.kind === "listing" ? <MapTile seed={m.item.mapSeed} pin={false} /> : m.item.name[0]}
              </div>
              <div className={styles.text}>
                <b>{m.kind === "listing" ? joinNames(m.item.flatmates) : `${m.item.name}, ${m.item.age}`}</b>
                <span>{m.kind === "listing" ? `${m.item.title} · ${inr(m.item.rent)}/mo` : m.item.job}</span>
              </div>
              <a className="btn wa" style={{ minHeight: 44, fontSize: 14 }} href={chatLink(m)} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} aria-hidden />
                Chat
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
