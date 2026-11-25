'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Bell, User } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);

  const loadUser = useCallback(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => setCurrentUser(d.user || null))
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    loadUser();
  }, [pathname, loadUser]);

  useEffect(() => {
    const onAuthChange = () => loadUser();
    window.addEventListener('auth-changed', onAuthChange);
    return () => window.removeEventListener('auth-changed', onAuthChange);
  }, [loadUser]);

  const items = [
    { href: '/', icon: Home },
    { href: '/search', icon: Search },
    { href: '/notifications', icon: Bell },
    { href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-surface border-t border-border flex items-center justify-around z-30 px-4">
      {items.map((item, i) => {
        const Icon = item.icon;
        const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        return (
          <Link
            key={i}
            href={item.href}
            className={`p-2 transition-colors ${active ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'}`}
          >
            <Icon size={22} className={active ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
          </Link>
        );
      })}
    </nav>
  );
}
