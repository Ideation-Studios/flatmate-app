"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, MessageCircle, SlidersHorizontal, Sparkles, User } from "lucide-react";
import { useApp } from "./AppProvider";

const TABS = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/matches", label: "Matches", icon: MessageCircle },
  { href: "/household", label: "Household", icon: House },
  { href: "/assistant", label: "Ask", icon: Sparkles },
  { href: "/profile", label: "Profile", icon: User },
];

export function TabBar() {
  const path = usePathname();
  const { matches } = useApp();
  return (
    <nav className="tabbar" aria-label="Main">
      {/* Shown only in the wide-screen sidebar; phones have the logo in the top bar. */}
      <Link href="/discover" className="logo side-logo" aria-label="FlatMate home">
        flat<b>mate</b>
      </Link>
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <Icon size={22} strokeWidth={2} aria-hidden />
            <span className="tab-label">{label}</span>
            {href === "/matches" && matches.length > 0 && !active && (
              <span className="tab-dot" aria-label={`${matches.length} new`}>
                {matches.length}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function Toast() {
  const { toastMsg } = useApp();
  if (!toastMsg) return null;
  return (
    <div className="toast" role="status">
      {toastMsg}
    </div>
  );
}

/** Phone header: avatar and a greeting, with a shortcut to search settings. */
export function TopBar() {
  const { profile } = useApp();
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  return (
    <header className="topbar">
      <Link href="/profile" className="hello" aria-label={`Your profile, ${profile.name}`}>
        <span className="avatar" style={{ background: "var(--forest)" }} aria-hidden>
          {initials}
        </span>
        <span>
          <small>Welcome back</small>
          <b>{profile.name.split(" ")[0]}</b>
        </span>
      </Link>
      <Link href="/profile" className="icon-btn" aria-label="Search filters">
        <SlidersHorizontal size={20} aria-hidden />
      </Link>
    </header>
  );
}
