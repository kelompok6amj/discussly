'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Bell, MessageSquare, User } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const load = useCallback(async () => {
    try {
      const [me, n, m] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ user: null })),
        fetch('/api/notifications', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/messages/conversations', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      ]);
      setCurrentUser(me.user || null);
      if (n) setUnreadNotifs(n.unreadCount || 0);
      if (m) setUnreadMessages(m.unreadCount || 0);
    } catch {}
  }, []);

  useEffect(() => { load(); }, [pathname, load]);
  useEffect(() => {
    const t = setInterval(load, 30000);
    window.addEventListener('auth-changed', load);
    window.addEventListener('counts-changed', load);
    return () => { clearInterval(t); window.removeEventListener('auth-changed', load); window.removeEventListener('counts-changed', load); };
  }, [load]);

  const items = [
    { href: '/', icon: Home, label: 'Home' },
    { href: '/search', icon: Compass, label: 'Explore' },
    { href: '/notifications', icon: Bell, label: 'Notifications', count: unreadNotifs },
    { href: '/messages', icon: MessageSquare, label: 'Messages', count: unreadMessages },
    { href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-[68px] bg-surface/95 backdrop-blur-xl border-t border-border/80 flex items-center justify-around z-40 px-2 pb-[env(safe-area-inset-bottom)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        return (
          <Link key={item.label} href={item.href} className={`relative flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl transition-colors ${active ? 'text-text-primary' : 'text-text-muted'}`} aria-label={item.label}>
            <Icon size={22} className={active ? 'stroke-[2.2]' : 'stroke-[1.8]'} />
            {!!item.count && item.count > 0 && <span className="absolute top-1 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[9px] font-bold flex items-center justify-center">{item.count > 99 ? '99+' : item.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}