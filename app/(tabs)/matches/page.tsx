"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MapTile } from "@/components/MapTile";
import { chatLink } from "@/components/MatchSheet";
import { inr, joinNames } from "@/lib/format";
import styles from "./matches.module.css";

export default function MatchesPage() {
  const { matches } = useApp();

  return (
    <main className="view w-md">
      <h1>
        Your <em>matches</em>
      </h1>
      <p className="sub">When you both like each other, chat opens on WhatsApp.</p>

      {matches.length === 0 ? (
        <section className={styles.hero} aria-label="No matches yet">
          <h2>
            Not sure where <em>to start?</em>
          </h2>
          <p>Like a few rooms in Discover. Arjun and Karthik in Thoraipakkam already liked your profile, so liking them back is an instant match.</p>
          <Link href="/discover" className="btn light block">
            Find my match
          </Link>
        </section>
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
