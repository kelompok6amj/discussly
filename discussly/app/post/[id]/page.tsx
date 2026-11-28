'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PostCard from '@/components/PostCard';
import { Loader2, ArrowLeft, Send } from 'lucide-react';
import Link from 'next/link';

export default function PostDetailPage() {
  const { id } = useParams();
  const [post, setPost] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchPost = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${id}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setPost(data.post);
      else setError(data.error || 'Post not found');
    } catch { setError('Failed to load post'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setCurrentUser(d.user || null)).catch(() => {});
    fetchPost();
  }, [id, fetchPost]);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true); setError('');
    try {
      const res = await fetch(`/api/posts/${id}/reply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: replyText }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to reply');
      setReplyText('');
      fetchPost();
    } catch (e: any) { setError(e.message || 'Failed to reply'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="flex justify-center py-20 text-text-muted"><Loader2 size={24} className="animate-spin" /></div>;
  if (!post) return <div className="px-6 py-20 text-center"><div className="text-sm font-semibold text-text-primary">Thread not found</div><p className="text-sm text-text-muted mt-2">{error || 'This post may have been removed.'}</p><Link href="/" className="btn btn-secondary mt-4">Back home</Link></div>;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/85 backdrop-blur-xl border-b border-border/80 flex items-center px-4 sm:px-5 h-14 gap-3">
        <Link href="/" className="p-2 -ml-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-hover"><ArrowLeft size={18} /></Link>
        <div>
          <h1 className="font-semibold text-sm text-text-primary">Thread</h1>
          <p className="text-xs text-text-muted">{post._count?.replies || 0} replies</p>
        </div>
      </div>

      <PostCard post={post} currentUser={currentUser} onAction={fetchPost} />

      {currentUser ? (
        <form onSubmit={handleReplySubmit} className="p-4 sm:p-5 border-b border-border/80 bg-surface/20 space-y-3">
          {error && <div className="text-sm text-danger bg-danger-soft px-3 py-2 rounded-xl">{error}</div>}
          <div className="flex gap-3">
            <div className="h-9 w-9 rounded-full bg-surface-muted border border-border overflow-hidden flex items-center justify-center text-xs font-semibold shrink-0">
              {currentUser.avatar ? <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" /> : currentUser.username?.slice(0,2).toUpperCase()}
            </div>
            <div className="flex-1">
              <textarea placeholder={`Reply to @${post.author?.username}...`} rows={3} maxLength={500} value={replyText} onChange={(e) => setReplyText(e.target.value)}
                className="w-full bg-transparent text-[15px] text-text-primary placeholder:text-text-muted outline-none resize-none" />
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-border/60">
                <span className="text-xs text-text-muted mr-auto">{500 - replyText.length}</span>
                <button type="submit" disabled={submitting || !replyText.trim()} className="btn btn-primary rounded-full px-4 py-2"><Send size={14} />{submitting ? 'Replying...' : 'Reply'}</button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="p-4 border-b border-border/80 text-sm text-text-muted"> <Link href="/login" className="text-accent-text font-medium hover:underline">Log in</Link> to reply.</div>
      )}

      <div>
        {post.replies?.length > 0 ? post.replies.map((reply: any, i: number, arr: any[]) => (
          <PostCard key={reply.id} post={reply} currentUser={currentUser} onAction={fetchPost} showThreadLine={i < arr.length - 1} />
        )) : (
          <div className="px-6 py-14 text-center text-sm text-text-muted">No replies yet. Start the conversation.</div>
        )}
      </div>
    </div>
  );
}