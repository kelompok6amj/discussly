'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PostCard from '@/components/PostCard';
import RightColumn from '@/components/RightColumn';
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
  if (!post) return <div className="px-6 py-20 text-center"><div className="font-headline text-title-lg text-text-primary">Utas tidak ditemukan</div><p className="font-body text-body-md text-text-muted mt-2">{error || 'Utas ini mungkin sudah dihapus.'}</p><Link href="/" className="btn btn-secondary mt-4">Kembali ke Beranda</Link></div>;

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1020px] justify-center">
        <div className="min-w-0 flex-1">
          <div className="px-4 pt-4 sm:px-5">
            <Link href="/" className="inline-flex items-center gap-1.5 font-label text-label-md text-text-muted transition-colors duration-state-change hover:text-text-primary"><ArrowLeft size={16} />Kembali ke Beranda</Link>
            <h1 className="mt-2 font-display text-headline-lg text-text-primary">Utas</h1>
            <p className="font-mono text-mono-sm tabular-nums text-text-muted">{post._count?.replies || 0} balasan</p>
          </div>

          <PostCard post={post} currentUser={currentUser} onAction={fetchPost} showThreadLine />

      {currentUser ? (
        <form onSubmit={handleReplySubmit} className="space-y-3 border-b border-border bg-surface/20 p-4 sm:p-5">
          {error && <div className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>}
          <div className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
              {currentUser.avatar ? <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" /> : currentUser.username?.slice(0,2).toUpperCase()}
            </div>
            <div className="flex-1">
              <textarea placeholder={`Tulis balasan untuk ${post.author?.displayName || post.author?.username}...`} rows={3} maxLength={500} value={replyText} onChange={(e) => setReplyText(e.target.value)}
                className="w-full resize-none bg-transparent font-body text-body-md text-text-primary placeholder:text-text-muted outline-none" />
              <div className="flex items-center justify-end gap-3 border-t border-border pt-2">
                <span className="mr-auto font-mono text-mono-sm tabular-nums text-text-muted">{500 - replyText.length}</span>
                <button type="submit" disabled={submitting || !replyText.trim()} className="btn btn-primary px-4 py-2"><Send size={14} />{submitting ? 'Membalas...' : 'Balas'}</button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="border-b border-border p-4 text-sm text-text-muted"><Link href="/login" className="font-medium text-accent-text hover:underline">Masuk</Link> untuk membalas.</div>
      )}

      <div>
        {post.replies?.length > 0 ? post.replies.map((reply: any, i: number, arr: any[]) => (
          <PostCard key={reply.id} post={reply} currentUser={currentUser} onAction={fetchPost} showThreadLine={i < arr.length - 1} />
        )) : (
          <div className="px-6 py-14 text-center font-body text-body-md text-text-muted">Belum ada balasan. Mulai percakapan.</div>
        )}
      </div>
        </div>
        <RightColumn />
      </div>
    </div>
  );
}