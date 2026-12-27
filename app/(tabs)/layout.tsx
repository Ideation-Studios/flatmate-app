import { TabBar, Toast, TopBar } from "@/components/TabBar";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <div className="app">
        <TopBar />
        {children}
        <TabBar />
        <Toast />
      </div>
    </div>
  );
}
