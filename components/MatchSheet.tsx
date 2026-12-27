"use client";

import { MessageCircle } from "lucide-react";
import type { Candidate } from "@/lib/types";
import { joinNames, waLink } from "@/lib/format";
import { MapTile } from "./MapTile";
import { Sheet } from "./Sheet";

export function chatLink(c: Candidate): string {
  if (c.kind === "listing") {
    return waLink(`Hi, we matched on FlatMate for the ${c.item.title.toLowerCase()} in ${c.item.area}. Is it still available?`, c.item.whatsapp);
  }
  return waLink(`Hi ${c.item.name}, we matched on FlatMate. We have a room in Thoraipakkam, would you like to see it?`, c.item.whatsapp);
}

export function MatchSheet({ match, onClose }: { match: Candidate | null; onClose: () => void }) {
  return (
    <Sheet open={!!match} onClose={onClose} label="It's a match">
      {match && (
        <div style={{ textAlign: "center", padding: "8px 0" }}>
          <div style={{ display: "flex", justifyContent: "center", margin: "12px 0 16px" }}>
            <div className="avatar" style={{ width: 80, height: 80, fontSize: 26, background: "var(--forest)", color: "#fff", border: "3px solid var(--app)", marginRight: -10 }}>
              RM
            </div>
            <div
              className="avatar"
              style={{ width: 80, height: 80, fontSize: 26, overflow: "hidden", border: "3px solid var(--app)", marginLeft: -10, background: match.kind === "seeker" ? match.item.avatarColor : "var(--sur)" }}
            >
              {match.kind === "listing" ? <MapTile seed={match.item.mapSeed} pin={false} /> : match.item.name[0]}
            </div>
          </div>
          <h1 style={{ fontSize: 26 }}>It&apos;s a match</h1>
          <p className="sub">
            {match.kind === "listing" ? `${joinNames(match.item.flatmates)} liked your profile too.` : `${match.item.name} wants to see the room.`}
          </p>
          <div className="btns">
            <button className="btn alt" onClick={onClose}>
              Keep looking
            </button>
            <a className="btn wa" href={chatLink(match)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} aria-hidden />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </Sheet>
  );
}
