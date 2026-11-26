'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, Bell, User, Bookmark, MessageSquare, Settings, Shield, LogOut, Sun, Moon, Compass, PenSquare } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isDark, setIsDark] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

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

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    window.dispatchEvent(new Event('auth-changed'));
    window.location.href = '/login';
  };

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Explore', href: '/search', icon: Compass },
    { label: 'Notifications', href: '/notifications', icon: Bell, count: unreadNotifs },
    { label: 'Messages', href: '/messages', icon: MessageSquare, count: unreadMessages },
    { label: 'Saved', href: '/saved', icon: Bookmark },
    { label: 'Profile', href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User },
    ...(currentUser?.role === 'admin' ? [{ label: 'Admin', href: '/admin', icon: Shield }] : []),
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="hidden md:flex fixed top-0 left-0 h-screen w-64 flex-col justify-between border-r border-border/80 bg-surface/80 backdrop-blur-xl px-4 py-5 z-30">
      <div className="flex flex-col gap-6">
        <Link href="/" className="flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-hover transition-colors">
          <div className="h-9 w-9 rounded-xl bg-text-primary text-background flex items-center justify-center font-black text-lg">D</div>
          <div>
            <div className="font-bold text-lg tracking-tight text-text-primary leading-none">Discussly</div>
            <div className="text-[11px] text-text-muted mt-1">Conversation, refined</div>
          </div>
        </Link>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link key={item.label} href={item.href} className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] transition-colors ${active ? 'bg-hover text-text-primary font-semibold' : 'text-text-secondary hover:bg-hover hover:text-text-primary'}`}>
                <div className="relative">
                  <Icon size={19} className={active ? 'stroke-[2.2]' : 'stroke-[1.8]'} />
                  {!!item.count && item.count > 0 && <span className="absolute -right-2 -top-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">{item.count > 99 ? '99+' : item.count}</span>}
                </div>
                <span className="flex-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {currentUser && (
          <Link href="/" className="btn btn-primary w-full justify-center rounded-2xl py-3">
            <PenSquare size={16} /> New post
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-border/80 pt-4">
        <button onClick={toggleTheme} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-text-secondary hover:bg-hover hover:text-text-primary transition-colors">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
        </button>
        {currentUser ? (
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <Link href={`/u/${currentUser.username}`} className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-surface-muted border border-border overflow-hidden flex items-center justify-center text-xs font-semibold">
                {currentUser.avatar ? <img src={currentUser.avatar} alt={currentUser.username} className="w-full h-full object-cover" /> : currentUser.username.slice(0,2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-text-primary truncate">{currentUser.displayName}</div>
                <div className="text-xs text-text-muted truncate">@{currentUser.username}</div>
              </div>
            </Link>
            <button onClick={handleLogout} title="Log out" className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger-soft transition-colors"><LogOut size={16} /></button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 px-1">
            <Link href="/login" className="btn btn-primary py-2.5">Log in</Link>
            <Link href="/register" className="btn btn-secondary py-2.5">Sign up</Link>
          </div>
        )}
      </div>
    </aside>
  );
}