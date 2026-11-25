'use client';
import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import PostCard from '@/components/PostCard';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function PostDetailPage() {
  const { id } = useParams();
  const [post, setPost] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchPost = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts/${id}`);
      const data = await res.json();
      if (res.ok) setPost(data.post);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => { if (d.user) setCurrentUser(d.user); })
      .catch(() => {});
    fetchPost();
  }, [id]);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true);

    try {
      const res = await fetch(`/api/posts/${id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: replyText }),
      });
      if (res.ok) {
        setReplyText('');
        fetchPost();
      }
    } catch {} finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-text-muted">
        <Loader2 size={24} className="animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-20 text-text-muted text-sm">
        Thread not found.
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center px-4 h-12 gap-4">
        <Link href="/" className="p-1 rounded-full text-text-primary hover:bg-hover">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="font-bold text-sm text-text-primary">Thread</h1>
      </div>

      {/* Main Post */}
      <PostCard post={post} currentUser={currentUser} onAction={fetchPost} />

      {/* Reply input */}
      {currentUser && (
        <form onSubmit={handleReplySubmit} className="p-4 border-b border-border bg-surface flex gap-3">
          <div className="w-8 h-8 rounded-full bg-surface-muted border border-border flex items-center justify-center font-bold text-xs text-text-primary shrink-0">
            @
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <textarea
              placeholder={`Reply to @${post.author?.username}...`}
              rows={2}
              maxLength={500}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="w-full bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none resize-none"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !replyText.trim()}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-btn-primary text-btn-primary-text hover:opacity-90 disabled:opacity-40"
              >
                {submitting ? 'Replying...' : 'Reply'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Replies list */}
      <div className="divide-y divide-border">
        {post.replies?.map((reply: any) => (
          <PostCard key={reply.id} post={reply} currentUser={currentUser} onAction={fetchPost} />
        ))}
        {(!post.replies || post.replies.length === 0) && (
          <div className="text-center py-12 text-xs text-text-muted">
            No replies yet. Start the conversation!
          </div>
        )}
      </div>
    </div>
  );
}
