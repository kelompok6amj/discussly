'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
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
      <div className="sticky top-0 z-20 border-b border-border/80 bg-surface/85 backdrop-blur-xl px-4 sm:px-5 pt-4 pb-0">
        <h1 className="text-lg font-bold text-text-primary mb-3">Explore</h1>
        <div className="relative">
          <SearchIcon size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input type="text" placeholder="Search people, posts, or #hashtags" value={query} onChange={(e) => setQuery(e.target.value)}
            className="input pl-10 pr-4 py-3 bg-surface-muted/60" />
        </div>
        <div className="mt-3 inline-flex rounded-full bg-surface-muted p-1">
          {(['all', 'posts', 'people', 'hashtags'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 text-[13px] font-semibold capitalize whitespace-nowrap rounded-full transition-all ${tab === t ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-sm' : 'text-text-muted hover:text-text-primary'}`}>{t}</button>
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
          {isDiscover && <div className="px-4 sm:px-5 py-4 flex items-center gap-2 text-sm font-semibold text-text-primary"><TrendingUp size={16} />Trending now</div>}

          {(tab === 'all' || tab === 'hashtags') && results.hashtags?.length > 0 && (
            <section className="px-4 sm:px-5 py-4 border-b border-border/80">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-text-faint mb-3 flex items-center gap-2"><Hash size={13} />Hashtags</div>
              <div className="flex flex-wrap gap-2">
                {results.hashtags.map((h: string) => (
                  <button key={h} onClick={() => { setQuery(h); setTab('hashtags'); }} className="px-3 py-1.5 rounded-full bg-surface-muted border border-border text-sm text-text-secondary hover:text-text-primary hover:border-border-strong">{h}</button>
                ))}
              </div>
            </section>
          )}

          {(tab === 'all' || tab === 'people') && results.users?.length > 0 && (
            <section className="border-b border-border/80">
              <div className="px-4 sm:px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-text-faint flex items-center gap-2"><Users size={13} />{isDiscover ? 'Suggested people' : 'People'}</div>
              {results.users.map((u: any) => (
                <Link key={u.id} href={`/u/${u.username}`} className="flex items-center gap-3 px-4 sm:px-5 py-3 hover:bg-hover/40 transition-colors">
                  <div className="h-10 w-10 rounded-full bg-surface-muted border border-border overflow-hidden flex items-center justify-center text-xs font-semibold">
                    {u.avatar ? <img src={u.avatar} alt={u.username} className="h-full w-full object-cover" /> : u.username.slice(0,2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-sm font-semibold text-text-primary truncate">{u.displayName}{isVerified(u.username) && <VerifiedBadge />}</div>
                    <div className="text-xs text-text-muted truncate">@{u.username}{u.bio ? ` · ${u.bio}` : ''}</div>
                  </div>
                </Link>
              ))}
            </section>
          )}

          {(tab === 'all' || tab === 'posts' || tab === 'hashtags') && results.posts?.length > 0 && (
            <section>
              <div className="px-4 sm:px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-text-faint flex items-center gap-2"><FileText size={13} />{isDiscover ? 'Trending posts' : 'Posts'}</div>
              {results.posts.map((post: any) => <PostCard key={post.id} post={post} currentUser={currentUser} />)}
            </section>
          )}

          {!loading && debounced && !results.users?.length && !results.posts?.length && !results.hashtags?.length && (
            <div className="px-6 py-20 text-center">
              <div className="text-sm font-semibold text-text-primary">No results found</div>
              <p className="mt-2 text-sm text-text-muted">Try different keywords or check the hashtag spelling.</p>
            </div>
          )}

          {results.nextCursor && !isDiscover && (tab === 'posts' || tab === 'hashtags' || tab === 'people') && (
            <div className="p-4 flex justify-center">
              <button onClick={loadMore} disabled={loadingMore} className="btn btn-secondary px-5 py-2.5">
                {loadingMore ? <><Loader2 size={15} className="animate-spin" />Loading...</> : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
