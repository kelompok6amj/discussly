'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import PostCard from '@/components/PostCard';
import PostComposer from '@/components/PostComposer';
import RightColumn from '@/components/RightColumn';
import { Compass, Loader2, Users } from 'lucide-react';

export default function HomePage() {
  const [tab, setTab] = useState<'forYou' | 'following'>('forYou');
  const [posts, setPosts] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchPosts = useCallback(async (reset = true, cursor?: string | null) => {
    if (reset) { setLoading(true); setError(''); }
    else setLoadingMore(true);
    try {
      const params = new URLSearchParams({ feed: tab });
      if (cursor) params.set('cursor', cursor);
      const res = await fetch(`/api/posts?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load feed');
      setPosts(prev => reset ? (data.posts || []) : [...prev, ...(data.posts || [])]);
      setNextCursor(data.nextCursor || null);
    } catch (e: any) {
      if (reset) setPosts([]);
      // Polite message: never surface raw fetch/parse errors to the user.
      setError('Gagal memuat feed. Silakan coba lagi.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [tab]);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setCurrentUser(d.user || null)).catch(() => {});
  }, []);

  useEffect(() => { fetchPosts(true); }, [fetchPosts]);

  useEffect(() => {
    if (!nextCursor || loadingMore || loading) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && nextCursor && !loadingMore) fetchPosts(false, nextCursor);
    }, { rootMargin: '400px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [nextCursor, loadingMore, loading, fetchPosts]);

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1020px] justify-center">
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-border bg-background px-4 pt-4 sm:px-5">
            <div className="flex items-center justify-between pb-4">
              <h1 className="font-display text-headline-lg text-text-primary">Beranda</h1>
              <span className="font-mono text-mono-sm tabular-nums text-text-muted">UGM · Bulaksumur</span>
            </div>
            <div className="flex border-b border-border" role="tablist" aria-label="Filter linimasa beranda">
              <TabButton active={tab === 'forYou'} onClick={() => setTab('forYou')} icon={<Compass size={18} />}>Untuk kamu</TabButton>
              <TabButton active={tab === 'following'} onClick={() => setTab('following')} icon={<Users size={18} />}>Mengikuti</TabButton>
            </div>
          </header>

          {currentUser && (
            <section aria-label="Buat postingan" className="border-b border-border px-4 py-4 sm:px-5">
              <PostComposer currentUser={currentUser} onPostCreated={() => fetchPosts(true)} />
            </section>
          )}

          {error && (
            <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
              <span>{error}</span>
              <button onClick={() => fetchPosts(true)} className="font-semibold underline">Retry</button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4 p-4">
              {[1,2,3].map(i => (
                <div key={i} className="flex gap-3 py-2">
                  <div className="skeleton h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-40" />
                    <div className="skeleton h-4 w-full" />
                    <div className="skeleton h-4 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-surface-muted text-text-muted">
                {tab === 'following' ? <Users size={24} /> : <Compass size={24} />}
              </div>
              <h2 className="font-headline text-title-lg text-text-primary">{tab === 'following' ? 'Feed mengikuti masih sepi' : 'Belum ada postingan'}</h2>
              <p className="mx-auto mt-2 max-w-sm font-body text-body-md text-text-muted">
                {tab === 'following' ? 'Ikuti beberapa akun untuk melihat unggahan mereka di sini.' : 'Jadilah yang pertama memulai percakapan.'}
              </p>
            </div>
          ) : (
            <>
              {posts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onAction={() => fetchPosts(true)} />)}
              <div ref={sentinelRef} />
              {loadingMore && <div className="flex justify-center py-6 text-text-muted"><Loader2 size={20} className="animate-spin" /></div>}
              {!nextCursor && posts.length > 0 && <div className="py-8 text-center font-mono text-mono-sm text-text-faint">Kamu sudah melihat semuanya.</div>}
            </>
          )}
        </div>
        <RightColumn />
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, children }: any) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 font-label text-label-lg transition-colors duration-state-change ${active ? 'border-border-strong text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}
    >
      {icon}{children}
    </button>
  );
}
