import type { ReactNode } from "react";
import { TestnetBanner } from "./TestnetBanner";
import { TopBar } from "./TopBar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <TestnetBanner />
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
