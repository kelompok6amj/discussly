'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
import { Search as SearchIcon, Loader2, User } from 'lucide-react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ users: any[]; posts: any[] }>({ users: [], posts: [] });
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data);
    } catch {} finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="p-4 border-b border-border bg-surface sticky top-0 z-20">
        <form onSubmit={handleSearch} className="relative">
          <SearchIcon size={18} className="absolute left-3.5 top-3 text-text-muted" />
          <input
            type="text"
            placeholder="Search users, posts, or keywords..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-muted border border-border text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-text-primary"
          />
        </form>
      </div>

      {loading && (
        <div className="flex justify-center py-12 text-text-muted">
          <Loader2 size={24} className="animate-spin" />
        </div>
      )}

      {/* Users Results */}
      {results.users?.length > 0 && (
        <div className="border-b border-border p-4 bg-surface">
          <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">Users</h2>
          <div className="flex flex-col gap-3">
            {results.users.map((u) => (
              <Link key={u.id} href={`/u/${u.username}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-hover">
                <div className="w-10 h-10 rounded-full bg-surface-muted border border-border flex items-center justify-center font-bold text-xs text-text-primary">
                  {u.avatar ? <img src={u.avatar} alt={u.username} className="w-full h-full object-cover rounded-full" /> : u.username.substring(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-text-primary truncate">{u.displayName}</div>
                  <div className="text-xs text-text-muted truncate">@{u.username}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Posts Results */}
      <div>
        {results.posts?.length > 0 && (
          <div>
            <div className="p-3 text-xs font-bold uppercase tracking-wider text-text-muted border-b border-border bg-surface-muted">
              Posts
            </div>
            {results.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {!loading && query && results.users.length === 0 && results.posts.length === 0 && (
          <div className="text-center py-16 text-xs text-text-muted">
            No results found for "{query}".
          </div>
        )}
      </div>
    </div>
  );
}
