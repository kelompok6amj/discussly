'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TrendingUp, UserPlus, Sparkles } from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import { isVerified } from '@/lib/verified';

type SidebarData = {
  trending: Array<{ tag: string; count: number }>;
  suggested: Array<{ id: string; username: string; displayName: string; avatar: string | null; followers: number }>;
  stats: { totalUsers: number; totalPosts: number };
};

const fmt = (n: number) => n >= 1000000 ? `${(n / 1000000).toFixed(1)} jt` : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)} rb` : String(n);

export default function RightColumn() {
  const [data, setData] = useState<SidebarData | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/meta/sidebar', { cache: 'no-store' })
      .then(r => r.json())
      .then((d: SidebarData) => setData(d))
      .catch(() => {});
  }, []);

  const follow = async (username: string) => {
    setFollowed(prev => new Set(prev).add(username));
    try {
      await fetch(`/api/users/${username}/follow`, { method: 'POST' });
    } catch {
      setFollowed(prev => { const n = new Set(prev); n.delete(username); return n; });
    }
  };

  if (!data) return null;

  return (
    <aside className="hidden xl:block w-[320px] shrink-0 px-5 py-3 space-y-4">
      {/* Welcome panel */}
      <div className="rounded-2xl border border-border bg-surface-elevated p-4 transition-colors hover:border-[var(--border-strong)]">
        <h3 className="flex items-center gap-2 text-[15px] font-bold text-text-primary">
          <Sparkles size={16} className="text-[var(--accent)]" />
          Selamat datang di Discussly
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
          Tempat ngobrol kampus &amp; Indonesia — dari trending topik sampai tugas kuliah.
        </p>
        <div className="mt-3 flex gap-5">
          <div><b className="block text-[15px] text-text-primary">{fmt(data.stats.totalUsers)}</b><span className="text-[11px] text-text-muted">anggota</span></div>
          <div><b className="block text-[15px] text-text-primary">{fmt(data.stats.totalPosts)}</b><span className="text-[11px] text-text-muted">postingan</span></div>
        </div>
      </div>

      {/* Trending */}
      {data.trending.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface-elevated p-4 transition-colors hover:border-[var(--border-strong)]">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-text-primary">
            <TrendingUp size={16} className="text-[var(--accent)]" />
            Yang sedang nge-trend
          </h3>
          <div className="mt-1">
            {data.trending.map(t => (
              <Link key={t.tag} href={`/search?q=${encodeURIComponent(t.tag)}`} className="-mx-2 block rounded-lg px-2 py-2 transition-colors hover:bg-[var(--hover)]">
                <div className="text-[13.5px] font-bold text-text-primary">{t.tag}</div>
                <div className="text-[11.5px] text-text-muted">{t.count} post</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Suggestions */}
      {data.suggested.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface-elevated p-4 transition-colors hover:border-[var(--border-strong)]">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-text-primary">
            <UserPlus size={16} className="text-[var(--accent)]" />
            Rekomendasi untukmu
          </h3>
          <div className="mt-2 space-y-1">
            {data.suggested.map(u => (
              <div key={u.id} className="flex items-center gap-2.5 py-1">
                <Link href={`/u/${u.username}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[12px] font-bold text-text-primary">
                  {u.avatar ? <img src={u.avatar} alt={u.username} className="h-full w-full rounded-full object-cover" /> : u.displayName.slice(0, 1).toUpperCase()}
                </Link>
                <Link href={`/u/${u.username}`} className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1 truncate text-[13px] font-bold text-text-primary">
                    <span className="truncate">{u.displayName}</span>
                    {isVerified(u.username) && <VerifiedBadge />}
                  </div>
                  <div className="truncate text-[11.5px] text-text-muted">@{u.username} · {fmt(u.followers)} pengikut</div>
                </Link>
                {followed.has(u.username) ? (
                  <span className="rounded-full border border-border px-3 py-1 text-[11.5px] font-bold text-text-muted">Diikuti</span>
                ) : (
                  <button onClick={() => follow(u.username)} className="rounded-full bg-[var(--btn-primary)] px-3.5 py-1 text-[11.5px] font-bold text-[var(--btn-primary-text)] transition-opacity hover:opacity-90">
                    Ikut
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="px-2 text-[11px] text-text-faint">© Discussly 2026 · Disclose responsibly</p>
    </aside>
  );
}
