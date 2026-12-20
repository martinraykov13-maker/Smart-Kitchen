import type { ReactNode } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/** Responsive app frame: desktop sidebar, sticky top bar, mobile bottom tabs. */
export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = useAppStore((state) => state.sidebarCollapsed);

  return (
    <div className="min-h-[100dvh] bg-canvas">
      <Sidebar />
      <div
        className="min-h-[100dvh] transition-[padding] duration-300"
        style={{ paddingLeft: 0 }}
        data-sidebar-collapsed={collapsed ? 'true' : 'false'}
      >
        <div className="lg:pl-[var(--sidebar-width)]">
          <TopBar />
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7"
          >
            {children}
          </main>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
