'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
import RightColumn from '@/components/RightColumn';
import { Search as SearchIcon, Loader2, TrendingUp, Hash, Users, FileText } from 'lucide-react';
import VerifiedBadge from '@/components/VerifiedBadge';
import { isVerified } from '@/lib/verified';

type Tab = 'all' | 'posts' | 'people' | 'hashtags';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [results, setResults] = useState<any>({ users: [], posts: [], hashtags: [], mode: 'discover', nextCursor: null });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  const follow = async (username: string) => {
    setFollowed(prev => new Set(prev).add(username));
    try {
      await fetch(`/api/users/${username}/follow`, { method: 'POST' });
    } catch {
      setFollowed(prev => { const n = new Set(prev); n.delete(username); return n; });
    }
  };

  useEffect(() => { fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setCurrentUser(d.user || null)).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => setDebounced(query.trim()), 300); return () => clearTimeout(t); }, [query]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams();
    if (debounced) params.set('q', debounced);
    if (tab !== 'all') params.set('type', tab === 'people' ? 'users' : tab);
    fetch(`/api/search?${params.toString()}`, { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (!cancelled) setResults({ users: [], posts: [], hashtags: [], ...d }); })
      .catch(() => { if (!cancelled) setResults({ users: [], posts: [], hashtags: [], mode: 'search', nextCursor: null }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debounced, tab]);

  const loadMore = async () => {
    if (!results.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams();
      if (debounced) params.set('q', debounced);
      if (tab !== 'all') params.set('type', tab === 'people' ? 'users' : tab);
      params.set('cursor', results.nextCursor);
      const res = await fetch(`/api/search?${params.toString()}`, { cache: 'no-store' });
      const d = await res.json();
      if (res.ok) {
        setResults((prev: any) => ({
          ...prev,
          ...d,
          users: tab === 'people' ? [...(prev.users || []), ...(d.users || [])] : (d.users ?? prev.users),
          posts: (tab === 'posts' || tab === 'hashtags') ? [...(prev.posts || []), ...(d.posts || [])] : (d.posts ?? prev.posts),
          hashtags: d.hashtags ?? prev.hashtags,
          nextCursor: d.nextCursor ?? null,
        }));
      }
    } finally { setLoadingMore(false); }
  };

  const isDiscover = !debounced;

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1020px] justify-center">
        <div className="min-w-0 flex-1">
      <div className="sticky top-0 z-20 border-b border-border bg-background px-4 sm:px-5 pt-4 pb-0">
        <h1 className="mb-3 font-display text-headline-lg text-text-primary">Cari</h1>
        <div className="relative">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input type="text" placeholder="Cari topik, akun, atau diskusi..." value={query} onChange={(e) => setQuery(e.target.value)}
            className="input pl-10 pr-4 py-3" />
        </div>
        <div className="mt-3 flex border-b border-border" role="tablist" aria-label="Filter pencarian">
          {([['all', 'Semua'], ['posts', 'Postingan'], ['people', 'Orang'], ['hashtags', 'Tagar']] as [Tab, string][]).map(([t, label]) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`whitespace-nowrap border-b-2 px-4 py-2.5 font-label text-label-lg transition-colors duration-state-change ${tab === t ? 'border-border-strong text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}>{label}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-4 space-y-4">
          {[1,2,3].map(i => (
            <div key={i} className="flex gap-3 py-2">
              <div className="skeleton h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton h-4 w-full" />
                <div className="skeleton h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          {isDiscover && <div className="px-4 sm:px-5 py-4 flex items-center gap-2 font-headline text-title-lg text-text-primary"><TrendingUp size={16} />Sedang tren</div>}

          {(tab === 'all' || tab === 'hashtags') && results.hashtags?.length > 0 && (
            <section className="px-4 sm:px-5 py-4 border-b border-border/80">
              <h2 className="mb-3 flex items-center gap-2 font-headline text-title-lg text-text-primary"><Hash size={13} />Tagar</h2>
              <div className="flex flex-wrap gap-2">
                {results.hashtags.map((h: string) => (
                  <button key={h} onClick={() => { setQuery(h); setTab('hashtags'); }} className="px-3 py-1.5 rounded-lg bg-surface-muted border border-border text-sm text-text-secondary hover:text-text-primary hover:border-border-strong">{h}</button>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'people') && results.users?.length > 0 && (
            <section className="border-b border-border">
              <h2 className="flex items-center gap-2 px-4 py-3 font-headline text-title-lg text-text-primary sm:px-5"><Users size={13} />Akun terkait</h2>
              {results.users.map((u: any) => (
                <div key={u.id} className="flex items-center gap-3 px-4 py-3 transition-colors duration-state-change hover:bg-hover sm:px-5">
                  <Link href={`/u/${u.username}`} className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
                    {u.avatar ? <img src={u.avatar} alt={u.username} className="h-full w-full object-cover" /> : u.username.slice(0,2).toUpperCase()}
                  </Link>
                  <Link href={`/u/${u.username}`} className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 truncate font-label text-label-md text-text-primary">{u.displayName}{isVerified(u.username) && <VerifiedBadge />}</div>
                    <div className="truncate font-mono text-mono-sm text-text-muted">@{u.username}{u.bio ? ` · ${u.bio}` : ''}</div>
                  </Link>
                  {followed.has(u.username) ? (
                    <span className="rounded-lg border border-border px-3 py-1 font-label text-label-md text-text-muted">Diikuti</span>
                  ) : (
                    <button onClick={() => follow(u.username)} className="rounded-lg border border-border px-3 py-1 font-label text-label-md text-text-primary transition-colors duration-state-change hover:bg-hover">Ikut</button>
                  )}
                </div>
              ))}
            </section>
          )}

          {(tab === 'all' || tab === 'posts' || tab === 'hashtags') && results.posts?.length > 0 && (
            <section>
              <h2 className="flex items-center gap-2 px-4 py-3 font-headline text-title-lg text-text-primary sm:px-5"><FileText size={13} />Utas diskusi</h2>
              {results.posts.map((post: any) => <PostCard key={post.id} post={post} currentUser={currentUser} />)}
            </section>
          )}

          {!loading && debounced && !results.users?.length && !results.posts?.length && !results.hashtags?.length && (
            <div className="px-6 py-20 text-center">
              <div className="font-headline text-title-lg text-text-primary">Tidak ada hasil</div>
              <p className="mt-2 font-body text-body-md text-text-muted">Coba kata kunci lain atau periksa ejaan tagar.</p>
            </div>
          )}

          {results.nextCursor && !isDiscover && (tab === 'posts' || tab === 'hashtags' || tab === 'people') && (
            <div className="p-4 flex justify-center">
              <button onClick={loadMore} disabled={loadingMore} className="btn btn-secondary px-5 py-2.5">
                {loadingMore ? <><Loader2 size={15} className="animate-spin" />Memuat...</> : 'Muat lagi'}
              </button>
            </div>
          )}
        </div>
      )}
        </div>
        <RightColumn />
      </div>
    </div>
  );
}
