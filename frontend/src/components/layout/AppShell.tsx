import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { TopNavBar } from './TopNavBar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background text-on-surface font-body antialiased min-h-screen flex flex-col">
      <TopNavBar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
