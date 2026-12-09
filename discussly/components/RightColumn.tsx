'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import VerifiedBadge from './VerifiedBadge';
import { isVerified } from '@/lib/verified';

type SidebarData = {
  trending: Array<{ tag: string; count: number }>;
  suggested: Array<{ id: string; username: string; displayName: string; avatar: string | null; followers: number }>;
  stats: { totalUsers: number; totalPosts: number };
};

function initials(name?: string) {
  const parts = (name || 'U').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || 'U')).toUpperCase();
}

export default function RightColumn() {
  const [data, setData] = useState<SidebarData | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    fetch('/api/meta/sidebar', { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok || !d || typeof d !== 'object') throw new Error('sidebar unavailable');
        return d as SidebarData;
      })
      .then((d) => {
        if (cancelled) return;
        // Never trust the payload shape: an error payload ({ error }) must
        // not reach the render below — normalize to safe defaults instead.
        setData({
          trending: Array.isArray(d.trending) ? d.trending : [],
          suggested: Array.isArray(d.suggested) ? d.suggested : [],
          stats: d.stats && typeof d.stats.totalUsers === 'number' && typeof d.stats.totalPosts === 'number'
            ? d.stats
            : { totalUsers: 0, totalPosts: 0 },
        });
      })
      .catch(() => { if (!cancelled) setData(null); });
    return () => { cancelled = true; };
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
    <aside className="hidden lg:block w-[320px] shrink-0 px-5 py-3 space-y-4">
      {/* Welcome panel */}
      <div className="rounded-lg border border-border bg-surface-elevated p-4">
        <h2 className="font-headline text-title-lg text-text-primary">
          Selamat datang di Discussly
        </h2>
        <p className="mt-1.5 font-body text-body-sm leading-relaxed text-text-secondary">
          Tempat ngobrol kampus &amp; Indonesia, dari trending topik sampai tugas kuliah.
        </p>
        <p className="mt-3 font-mono text-mono-sm tabular-nums text-text-muted">
          {data.stats.totalUsers} anggota · {data.stats.totalPosts} postingan
        </p>
      </div>

      {/* Trending */}
      {data.trending.length > 0 && (
        <div className="rounded-lg border border-border bg-surface-elevated p-4">
          <h2 className="font-headline text-title-lg text-text-primary">
            Yang sedang nge-trend
          </h2>
          <div className="mt-1">
            {data.trending.map(t => (
              <Link key={t.tag} href={`/search?q=${encodeURIComponent(t.tag)}`} className="block rounded-lg px-2 py-2 transition-colors duration-state-change hover:bg-hover">
                <div className="font-label text-label-md text-text-primary">{t.tag}</div>
                <div className="font-mono text-mono-sm tabular-nums text-text-muted">{t.count} post</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Suggestions */}
      {data.suggested.length > 0 && (
        <div className="rounded-lg border border-border bg-surface-elevated p-4">
          <h2 className="font-headline text-title-lg text-text-primary">
            Rekomendasi untukmu
          </h2>
          <div className="mt-2 space-y-1">
            {data.suggested.map(u => (
              <div key={u.id} className="flex items-center gap-2.5 py-1">
                <Link href={`/u/${u.username}`} className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
                  {u.avatar ? <img src={u.avatar} alt={u.username} className="h-full w-full object-cover" /> : initials(u.displayName)}
                </Link>
                <Link href={`/u/${u.username}`} className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1 truncate font-label text-label-md text-text-primary">
                    <span className="truncate">{u.displayName}</span>
                    {isVerified(u.username) && <VerifiedBadge />}
                  </div>
                  <div className="truncate font-mono text-mono-sm tabular-nums text-text-muted">@{u.username} · {u.followers} pengikut</div>
                </Link>
                {followed.has(u.username) ? (
                  <span className="rounded-lg border border-border px-3 py-1 font-label text-label-md text-text-muted">Diikuti</span>
                ) : (
                  <button onClick={() => follow(u.username)} className="rounded-lg border border-border px-3 py-1 font-label text-label-md text-text-primary transition-colors duration-state-change hover:bg-hover">
                    Ikut
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="px-2 font-body text-body-sm text-text-faint">© Discussly 2026 · Berdiskusi dengan bertanggung jawab</p>
    </aside>
  );
}
