"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, MessageCircle, User } from "lucide-react";
import { useApp } from "./AppProvider";

const TABS = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/matches", label: "Matches", icon: MessageCircle },
  { href: "/household", label: "Household", icon: House },
  { href: "/profile", label: "Profile", icon: User },
];

export function TabBar() {
  const path = usePathname();
  const { matches } = useApp();
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <Icon size={24} strokeWidth={2} aria-hidden />
            {label}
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
