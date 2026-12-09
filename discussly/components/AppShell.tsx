'use client';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';
import LayoutClient from '@/components/LayoutClient';
import ThemeToggle from '@/components/ThemeToggle';

/** App shell per spec: 1440px editorial shell, labeled 224px sidebar on the
 *  left, content in the middle. Auth pages (login/register) render as a
 *  centered single-column card with no sidebar, but keep the theme toggle. */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (isAuthPage) {
    return (
      <LayoutClient>
        <div className="fixed right-4 top-4 z-40">
          <ThemeToggle className="bg-surface-elevated" />
        </div>
        <main className="min-h-screen w-full">{children}</main>
      </LayoutClient>
    );
  }

  return (
    <LayoutClient>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <main className="min-h-screen w-full pb-20 md:pb-8">{children}</main>
        </div>
      </div>
      <BottomNav />
    </LayoutClient>
  );
}
