'use client';
import React, { useState, useEffect } from 'react';
import PostComposer from '@/components/PostComposer';
import PostCard from '@/components/PostCard';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const [tab, setTab] = useState<'forYou' | 'following'>('forYou');
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts?feed=${tab}`);
      const data = await res.json();
      setPosts(data.posts || []);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => { if (d.user) setCurrentUser(d.user); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [tab]);

  return (
    <div className="min-h-screen">
      {/* Top Header / Feed Switcher */}
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center justify-center h-12">
        <div className="flex h-full w-full max-w-xs">
          <button
            onClick={() => setTab('forYou')}
            className={`flex-1 flex items-center justify-center font-semibold text-sm transition-colors border-b-2 ${
              tab === 'forYou' ? 'border-text-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            For You
          </button>
          <button
            onClick={() => setTab('following')}
            className={`flex-1 flex items-center justify-center font-semibold text-sm transition-colors border-b-2 ${
              tab === 'following' ? 'border-text-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            Following
          </button>
        </div>
      </header>

      {/* Post Composer (visible when logged in) */}
      {currentUser && <PostComposer onPostCreated={fetchPosts} />}

      {/* Post list */}
      <div>
        {loading ? (
          <div className="flex justify-center items-center py-12 text-text-muted">
            <Loader2 size={24} className="animate-spin" />
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="text-sm font-semibold text-text-primary">No threads yet</div>
            <div className="text-xs text-text-muted mt-1">
              {tab === 'following' ? 'Follow users to see their threads here.' : 'Be the first to post a thread!'}
            </div>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} onAction={fetchPosts} />
          ))
        )}
      </div>
    </div>
  );
}
