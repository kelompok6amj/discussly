'use client';
import React, { useCallback, useEffect, useState } from 'react';
import PostCard from '@/components/PostCard';
import { Loader2, Bookmark } from 'lucide-react';

export default function SavedPostsPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [me, r] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }).then(x => x.json()).catch(() => ({ user: null })),
        fetch('/api/posts?saved=true', { cache: 'no-store' }).then(x => x.json()).catch(() => ({ posts: [] })),
      ]);
      setCurrentUser(me.user || null);
      setPosts(r.posts || []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 border-b border-border/80 bg-surface/85 backdrop-blur-xl px-4 sm:px-5 py-4">
        <h1 className="text-lg font-bold text-text-primary">Saved</h1>
        <p className="text-sm text-text-muted">Posts you've bookmarked for later</p>
      </div>
      {loading ? (
        <div className="flex justify-center py-16 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
      ) : posts.length === 0 ? (
        <div className="px-6 py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-text-muted"><Bookmark size={24} /></div>
          <h2 className="font-semibold text-text-primary">No saved posts yet</h2>
          <p className="mt-2 text-sm text-text-muted">Bookmark posts to find them here.</p>
        </div>
      ) : posts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onAction={load} />)}
    </div>
  );
}