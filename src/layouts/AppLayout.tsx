import type { ReactNode } from 'react';
import { BrandMark } from '@/components/common/BrandMark';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-navy-800 bg-navy-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
                Prep &amp; Deploy Portal
              </p>
              <p className="truncate text-xs text-slate-300">Team Tech Titans · System Foundation</p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full border border-teal-500/40 bg-teal-500/15 px-3 py-1 text-xs font-medium text-teal-100 sm:inline-flex">
            Phase 0 · Health Monitor
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <span>AI-Powered Prep &amp; Deploy Portal for Account-Ready Associates</span>
          <span>Team Tech Titans · Virtusa Jatayu Stage 2</span>
        </div>
      </footer>
    </div>
  );
}
