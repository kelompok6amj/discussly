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
      <div className="sticky top-0 z-20 border-b border-border bg-background px-4 sm:px-5 py-4">
        <h1 className="font-display text-headline-lg text-text-primary">Disimpan</h1>
        <p className="font-body text-body-md text-text-muted">Postingan yang kamu simpan untuk nanti</p>
      </div>
      {loading ? (
        <div className="flex justify-center py-16 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
      ) : posts.length === 0 ? (
        <div className="px-6 py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-surface-muted text-text-muted"><Bookmark size={24} /></div>
          <h2 className="font-headline text-title-lg text-text-primary">Belum ada postingan tersimpan</h2>
          <p className="mt-2 font-body text-body-md text-text-muted">Simpan postingan untuk menemukannya di sini.</p>
        </div>
      ) : posts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onAction={load} />)}
    </div>
  );
}