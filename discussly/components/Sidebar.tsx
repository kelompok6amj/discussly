'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Bell, User, Mail, Settings, Shield, LogOut, Bookmark, MoreHorizontal } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

function initials(name?: string, fallback?: string) {
  const src = (name || fallback || 'U').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || 'U')).toUpperCase();
}

export default function Sidebar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadUser = useCallback(() => {
    fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setCurrentUser(d.user || null)).catch(() => setCurrentUser(null));
  }, []);

  const loadCounts = useCallback(async () => {
    try {
      const [n, m] = await Promise.all([
        fetch('/api/notifications', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/messages/conversations', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      ]);
      if (n) setUnreadNotifs(n.unreadCount || 0);
      if (m) setUnreadMessages(m.unreadCount || 0);
    } catch {}
  }, []);

  useEffect(() => { loadUser(); }, [pathname, loadUser]);
  useEffect(() => {
    loadCounts();
    const t = setInterval(loadCounts, 30000);
    const onAuth = () => { loadUser(); loadCounts(); };
    window.addEventListener('auth-changed', onAuth);
    window.addEventListener('counts-changed', loadCounts);
    return () => { clearInterval(t); window.removeEventListener('auth-changed', onAuth); window.removeEventListener('counts-changed', loadCounts); };
  }, [loadUser, loadCounts]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    if (menuOpen) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    setMenuOpen(false);
    window.dispatchEvent(new Event('auth-changed'));
    window.location.href = '/login';
  };

  const navItems = [
    { label: 'Beranda', href: '/', icon: Home },
    { label: 'Cari', href: '/search', icon: Search },
    { label: 'Notifikasi', href: '/notifications', icon: Bell, count: unreadNotifs },
    { label: 'Pesan', href: '/messages', icon: Mail, count: unreadMessages },
    { label: 'Profil', href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User },
  ];
  if (currentUser?.role === 'admin') {
    navItems.push({ label: 'Infrastruktur', href: '/admin/infrastructure', icon: Shield });
  }

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <aside className="hidden md:flex w-56 shrink-0 sticky top-0 h-screen flex-col justify-between border-r border-border bg-background px-4 py-6 self-start z-30">
      <div>
        <Link href="/" className="mb-6 flex items-center gap-3" aria-label="Beranda Discussly">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-text-primary font-display text-title-lg text-background">D</span>
          <span className="font-display text-headline-md text-text-primary">Discussly</span>
        </Link>

        <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.label} href={item.href} aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-4 rounded-lg px-2 py-2 font-label text-label-lg transition-colors duration-state-change ${active ? 'border border-border-strong bg-surface-container text-text-primary' : 'border border-transparent text-text-secondary hover:bg-hover hover:text-text-primary'}`}>
                <Icon size={20} className={active ? 'stroke-[2.2]' : 'stroke-[1.8]'} />
                <span>{item.label}</span>
                {!!item.count && item.count > 0 && (
                  <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-white font-mono text-mono-sm flex items-center justify-center">
                    {item.count > 99 ? '99+' : item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <ThemeToggle />
        {currentUser ? (
          <div className="relative" ref={menuRef}>
            <div className="flex items-center gap-2 border-t border-border pt-4 px-1">
              <Link href={`/u/${currentUser.username}`} aria-label="Profil" className="flex min-w-0 flex-1 items-center gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
                  {currentUser.avatar ? <img src={currentUser.avatar} alt={currentUser.username} className="h-full w-full object-cover" /> : initials(currentUser.displayName, currentUser.username)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-label text-label-md text-text-primary">{currentUser.displayName || currentUser.username}</span>
                  <span className="block truncate font-mono text-mono-sm text-text-muted">@{currentUser.username}</span>
                </span>
              </Link>
              <button onClick={() => setMenuOpen(v => !v)} aria-label="Menu lainnya" aria-expanded={menuOpen}
                className="rounded-lg p-1.5 text-text-muted hover:bg-hover hover:text-text-primary">
                <MoreHorizontal size={16} />
              </button>
            </div>
            {menuOpen && (
              <div className="absolute bottom-full left-0 z-40 mb-2 w-48 overflow-hidden rounded-lg border border-border bg-surface-elevated py-1">
                <Link href="/settings" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Settings size={16} />Pengaturan</Link>
                <Link href="/saved" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Bookmark size={16} />Disimpan</Link>
                {currentUser.role === 'admin' && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Shield size={16} />Admin</Link>
                )}
                <div className="my-1 border-t border-border" />
                <button onClick={handleLogout} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-danger hover:bg-danger-soft"><LogOut size={16} />Keluar</button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Link href="/login" className="btn btn-primary w-full">Masuk</Link>
            <Link href="/register" className="btn btn-secondary w-full">Daftar</Link>
          </div>
        )}
      </div>
    </aside>
  );
}
