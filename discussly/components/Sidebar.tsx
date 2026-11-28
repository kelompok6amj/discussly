'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Bell, User, MessageSquare, Settings, Shield, LogOut, Sun, Moon, Bookmark, MoreHorizontal } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isDark, setIsDark] = useState(false);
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
    const darkSaved = localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDark(darkSaved);
    document.documentElement.classList.toggle('dark', darkSaved);
    return () => { clearInterval(t); window.removeEventListener('auth-changed', onAuth); window.removeEventListener('counts-changed', loadCounts); };
  }, [loadUser, loadCounts]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    if (menuOpen) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    setMenuOpen(false);
    window.dispatchEvent(new Event('auth-changed'));
    window.location.href = '/login';
  };

  const openComposer = () => window.dispatchEvent(new Event('open-composer'));

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Search', href: '/search', icon: Search },
    { label: 'Notifications', href: '/notifications', icon: Bell, count: unreadNotifs },
    { label: 'Messages', href: '/messages', icon: MessageSquare, count: unreadMessages },
    { label: 'Profile', href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User },
  ];

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <aside className="hidden md:flex fixed top-0 left-0 h-screen w-[76px] flex-col items-center bg-background border-r border-border/80 py-4 z-30">
      <Link href="/" className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-text-primary text-background font-black text-lg" aria-label="Discussly home">D</Link>

      <nav className="flex flex-col items-center gap-1" aria-label="Navigasi utama">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link key={item.label} href={item.href} aria-label={item.label} title={item.label}
              className={`relative flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${active ? 'bg-hover text-text-primary' : 'text-text-muted hover:bg-hover hover:text-text-primary'}`}>
              <div className="relative">
                <Icon size={22} className={active ? 'stroke-[2.2]' : 'stroke-[1.8]'} />
                {!!item.count && item.count > 0 && (
                  <span className="absolute -right-2 -top-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
                    {item.count > 99 ? '99+' : item.count}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {currentUser && (
        <button onClick={openComposer} aria-label="Buat post baru" title="Post baru"
          className="mt-3 flex h-12 w-12 items-center justify-center rounded-full bg-btn-primary text-btn-primary-text shadow-panel hover:opacity-90 transition-opacity">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      )}

      <div className="mt-auto flex flex-col items-center gap-2">
        {currentUser ? (
          <div className="relative" ref={menuRef}>
            <div className="flex items-center gap-1">
              <Link href={`/u/${currentUser.username}`} aria-label="Profil" title={currentUser.username}
                className="h-10 w-10 rounded-full bg-surface-muted border border-border overflow-hidden flex items-center justify-center text-xs font-semibold text-text-primary">
                {currentUser.avatar ? <img src={currentUser.avatar} alt={currentUser.username} className="w-full h-full object-cover" /> : currentUser.username.slice(0, 2).toUpperCase()}
              </Link>
              <button onClick={() => setMenuOpen(v => !v)} aria-label="Menu lainnya" aria-expanded={menuOpen}
                className="rounded-lg p-1 text-text-muted hover:bg-hover hover:text-text-primary">
                <MoreHorizontal size={16} />
              </button>
            </div>
            {menuOpen && (
              <div className="absolute bottom-0 left-14 z-40 w-48 overflow-hidden rounded-2xl border border-border bg-surface shadow-panel py-1">
                <button onClick={toggleTheme} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover">
                  {isDark ? <Sun size={16} /> : <Moon size={16} />}{isDark ? 'Light mode' : 'Dark mode'}
                </button>
                <Link href="/settings" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Settings size={16} />Settings</Link>
                <Link href="/saved" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Bookmark size={16} />Saved</Link>
                {currentUser.role === 'admin' && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Shield size={16} />Admin</Link>
                )}
                <div className="my-1 border-t border-border" />
                <button onClick={handleLogout} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-danger hover:bg-danger-soft"><LogOut size={16} />Log out</button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Link href="/login" className="btn btn-primary w-12 justify-center px-0" aria-label="Log in" title="Log in"><span className="text-xs font-bold">in</span></Link>
            <Link href="/register" className="btn btn-secondary w-12 justify-center px-0" aria-label="Sign up" title="Sign up"><span className="text-xs font-bold">up</span></Link>
          </div>
        )}
      </div>
    </aside>
  );
}
