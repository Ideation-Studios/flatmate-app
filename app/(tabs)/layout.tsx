import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { AppProvider } from "@/components/AppProvider";
import { TabBar, Toast } from "@/components/TabBar";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <div className="shell">
        <div className="app">
          <header className="topbar">
            <Link href="/discover" className="logo" aria-label="FlatMate home">
              flat<b>mate</b>
            </Link>
            <Link href="/profile" className="icon-btn" aria-label="Search filters">
              <SlidersHorizontal size={20} aria-hidden />
            </Link>
          </header>
          {children}
          <TabBar />
          <Toast />
        </div>
      </div>
    </AppProvider>
  );
}
