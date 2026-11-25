'use client';
import React, { useState, useEffect } from 'react';
import PostCard from '@/components/PostCard';
import { Loader2 } from 'lucide-react';

export default function SavedPostsPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts?saved=true')
      .then(r => r.json())
      .then(d => setPosts(d.posts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center px-4 h-12">
        <h1 className="font-bold text-sm text-text-primary">Saved Threads</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-text-muted">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-xs text-text-muted">
          No saved threads yet.
        </div>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
