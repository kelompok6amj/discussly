'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import PostComposer from '@/components/PostComposer';
import PostCard from '@/components/PostCard';
import { Loader2, Sparkles, Users } from 'lucide-react';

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
      setError(e.message || 'Failed to load feed');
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
      <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/85 backdrop-blur-xl">
        <div className="px-4 pt-4 pb-0 sm:px-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-text-primary">Home</h1>
              <p className="text-sm text-text-muted">Your conversation feed</p>
            </div>
          </div>
          <div className="mt-4 flex gap-1">
            <TabBtn active={tab === 'forYou'} onClick={() => setTab('forYou')} icon={<Sparkles size={15} />}>For you</TabBtn>
            <TabBtn active={tab === 'following'} onClick={() => setTab('following')} icon={<Users size={15} />}>Following</TabBtn>
          </div>
        </div>
      </header>

      {currentUser && <PostComposer onPostCreated={() => fetchPosts(true)} />}

      {error && (
        <div className="mx-4 mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger flex items-center justify-between gap-3">
          <span>{error}</span>
          <button onClick={() => fetchPosts(true)} className="font-semibold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="p-4 space-y-4">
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
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-text-muted">
            {tab === 'following' ? <Users size={24} /> : <Sparkles size={24} />}
          </div>
          <h2 className="text-base font-semibold text-text-primary">{tab === 'following' ? 'Your following feed is quiet' : 'No posts yet'}</h2>
          <p className="mt-2 text-sm text-text-muted max-w-sm mx-auto">
            {tab === 'following' ? 'Follow people to see their latest threads here.' : 'Be the first to start a conversation.'}
          </p>
        </div>
      ) : (
        <>
          {posts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onAction={() => fetchPosts(true)} />)}
          <div ref={sentinelRef} />
          {loadingMore && <div className="flex justify-center py-6 text-text-muted"><Loader2 size={20} className="animate-spin" /></div>}
          {!nextCursor && posts.length > 0 && <div className="py-8 text-center text-xs text-text-faint">You're all caught up.</div>}
        </>
      )}
    </div>
  );
}

function TabBtn({ active, onClick, icon, children }: any) {
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${active ? 'border-text-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}>
      {icon}{children}
    </button>
  );
}