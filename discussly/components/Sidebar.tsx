'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, Search, Bell, User, Bookmark, 
  MessageSquare, Settings, Shield, LogOut, Sun, Moon 
} from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isDark, setIsDark] = useState(false);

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

    if (typeof window !== 'undefined') {
      const darkSaved = localStorage.getItem('theme') === 'dark';
      setIsDark(darkSaved);
      if (darkSaved) document.documentElement.classList.add('dark');
    }
    return () => window.removeEventListener('auth-changed', onAuthChange);
  }, [loadUser]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    window.location.href = '/login';
  };

  const navItems = [
    { label: 'For You', href: '/', icon: Home },
    { label: 'Search', href: '/search', icon: Search },
    { label: 'Activity', href: '/notifications', icon: Bell },
    { label: 'Messages', href: '/messages', icon: MessageSquare },
    { label: 'Saved', href: '/saved', icon: Bookmark },
    { label: 'Profile', href: currentUser ? `/u/${currentUser.username}` : '/login', icon: User },
    ...(currentUser?.role === 'admin' ? [{ label: 'Admin', href: '/admin', icon: Shield }] : []),
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="hidden md:flex flex-col justify-between fixed top-0 left-0 h-screen w-64 border-r border-border bg-surface px-4 py-6 z-30 select-none">
      <div className="flex flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 px-3 py-1 group">
          <div className="w-8 h-8 rounded-full bg-text-primary text-background flex items-center justify-center font-black text-lg tracking-tighter">
            @
          </div>
          <span className="font-bold text-xl tracking-tight text-text-primary group-hover:opacity-80 transition-opacity">
            Discussly
          </span>
        </Link>

        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl text-[15px] font-medium transition-colors ${
                  active
                    ? 'bg-hover text-text-primary font-semibold'
                    : 'text-text-secondary hover:bg-hover hover:text-text-primary'
                }`}
              >
                <Icon size={20} className={active ? 'text-text-primary stroke-[2.5]' : 'stroke-[1.8]'} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2 pt-4 border-t border-border">
        <button
          onClick={toggleTheme}
          className="flex items-center gap-4 px-3 py-2.5 rounded-xl text-sm font-medium text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
        >
          {isDark ? <Sun size={19} /> : <Moon size={19} />}
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {currentUser ? (
          <div className="flex items-center justify-between px-3 py-2 mt-1">
            <Link href={`/u/${currentUser.username}`} className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-surface-muted border border-border flex items-center justify-center text-xs font-bold text-text-primary overflow-hidden">
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.username} className="w-full h-full object-cover" />
                ) : (
                  currentUser.username.substring(0, 2).toUpperCase()
                )}
              </div>
              <div className="truncate text-left">
                <div className="text-xs font-semibold text-text-primary truncate">{currentUser.displayName}</div>
                <div className="text-[11px] text-text-muted truncate">@{currentUser.username}</div>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-lg text-text-secondary hover:text-danger hover:bg-hover transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <div className="flex gap-2 px-1">
            <Link
              href="/login"
              className="flex-1 text-center py-2 px-3 text-xs font-semibold rounded-lg bg-btn-primary text-btn-primary-text hover:opacity-90"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="flex-1 text-center py-2 px-3 text-xs font-semibold rounded-lg border border-border text-text-primary hover:bg-hover"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
