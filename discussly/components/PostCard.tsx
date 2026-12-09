'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Repeat2, Send, MoreHorizontal, Trash2, Flag, Bookmark, Pencil, Quote, X } from 'lucide-react';
import VerifiedBadge from './VerifiedBadge';
import RichText from './RichText';
import { isVerified } from '@/lib/verified';

type PostCardProps = {
  post: any;
  currentUser?: any;
  onAction?: () => void;
  showThreadLine?: boolean;
};

export default function PostCard({ post: postProp, currentUser, onAction, showThreadLine }: PostCardProps) {
  // Defensive: a null/undefined post from a failed fetch must not crash render.
  const post = postProp && typeof postProp === 'object' ? postProp : {};
  const [liked, setLiked] = useState(post.isLiked || false);
  const [likeCount, setLikeCount] = useState(post._count?.likes || 0);
  const [reposted, setReposted] = useState(post.isReposted || false);
  const [repostCount, setRepostCount] = useState(post._count?.reposts || 0);
  const [bookmarked, setBookmarked] = useState(post.isBookmarked || false);
  const [showMenu, setShowMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [quoteContent, setQuoteContent] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLiked(post.isLiked || false);
    setLikeCount(post._count?.likes || 0);
    setReposted(post.isReposted || false);
    setRepostCount(post._count?.reposts || 0);
    setBookmarked(post.isBookmarked || false);
    setEditContent(post.content || '');
  }, [post.id, post.isLiked, post.isReposted, post.isBookmarked, post._count?.likes, post._count?.reposts, post.content]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
    }
    if (showMenu) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [showMenu]);

  const requireAuth = () => {
    if (!currentUser) { window.location.href = '/login'; return false; }
    return true;
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const next = !liked;
    setLiked(next);
    setLikeCount((p: number) => next ? p + 1 : Math.max(0, p - 1));
    try { await fetch(`/api/posts/${post.id}/like`, { method: 'POST' }); onAction?.(); }
    catch { setLiked(!next); setLikeCount((p: number) => next ? Math.max(0, p - 1) : p + 1); }
  };

  const handleRepost = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const next = !reposted;
    setReposted(next);
    setRepostCount((p: number) => next ? p + 1 : Math.max(0, p - 1));
    try { await fetch(`/api/posts/${post.id}/repost`, { method: 'POST' }); onAction?.(); }
    catch { setReposted(!next); setRepostCount((p: number) => next ? Math.max(0, p - 1) : p + 1); }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const next = !bookmarked;
    setBookmarked(next);
    try { await fetch(`/api/posts/${post.id}/bookmark`, { method: 'POST' }); onAction?.(); }
    catch { setBookmarked(!next); }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    const url = `${window.location.origin}/post/${post.id}`;
    try { await navigator.clipboard.writeText(url); } catch {}
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 1800);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post? This cannot be undone.')) return;
    await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
    onAction?.();
  };

  const handleReport = async () => {
    const reason = prompt('Reason for reporting this post:');
    if (!reason) return;
    await fetch('/api/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId: post.id, reason }) });
    alert('Report submitted for moderation review.');
    setShowMenu(false);
  };

  const handleEditSave = async () => {
    if (!editContent.trim() && !post.mediaUrl) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: editContent }) });
      if (res.ok) { setEditing(false); onAction?.(); }
    } finally { setSavingEdit(false); }
  };

  const handleQuoteSubmit = async () => {
    if (!quoteContent.trim()) return;
    setSubmittingQuote(true);
    try {
      const res = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: quoteContent, quotePostId: post.id }) });
      if (res.ok) { setQuoteContent(''); setQuoting(false); onAction?.(); }
    } finally { setSubmittingQuote(false); }
  };

  const isAuthor = currentUser?.id === post.authorId;
  const canDelete = isAuthor || currentUser?.role === 'admin';
  const timeFormatted = formatTime(post.createdAt);

  return (
    <article className="relative border-b border-border px-4 py-3 transition-colors duration-state-change hover:bg-hover">
      <div className="flex gap-3">
        <div className="relative shrink-0">
          <Link href={`/u/${post.author?.username}`}>
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
              {post.author?.avatar ? <img src={post.author.avatar} alt={post.author.username} className="h-full w-full object-cover" /> : initials(post.author?.displayName || post.author?.username)}
            </div>
          </Link>
          {showThreadLine && <div aria-hidden className="absolute left-1/2 top-[46px] bottom-[-14px] w-[1px] -translate-x-1/2 bg-border" />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px]">
              <Link href={`/u/${post.author?.username}`} className="truncate font-bold text-text-primary hover:underline">
                {post.author?.displayName || post.author?.username}
              </Link>
              {isVerified(post.author?.username) && <VerifiedBadge />}
              <span className="truncate font-mono text-mono-sm tabular-nums text-text-muted">{timeFormatted}</span>
              {post.editedAt && <span className="text-xs text-text-faint">(edited)</span>}
            </div>

            <div className="relative shrink-0" ref={menuRef}>
              <button onClick={() => setShowMenu(v => !v)} className="rounded-full p-1.5 text-text-muted hover:bg-hover hover:text-text-primary" aria-label="Post options">
                <MoreHorizontal size={17} />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-lg border border-border bg-surface-elevated py-1">
                  {isAuthor && !post.parentPostId && (
                    <button onClick={() => { setEditing(true); setShowMenu(false); }} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Pencil size={15} />Edit</button>
                  )}
                  <button onClick={() => { setQuoting(true); setShowMenu(false); }} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Quote size={15} />Quote</button>
                  <button onClick={handleBookmark} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover">
                    <Bookmark size={15} className={bookmarked ? 'fill-current' : ''} />{bookmarked ? 'Remove bookmark' : 'Bookmark'}
                  </button>
                  {canDelete && (
                    <button onClick={handleDelete} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-danger hover:bg-danger-soft"><Trash2 size={15} />Delete</button>
                  )}
                  {!isAuthor && (
                    <button onClick={handleReport} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-sm text-text-primary hover:bg-hover"><Flag size={15} />Report</button>
                  )}
                </div>
              )}
            </div>
          </div>

          {editing ? (
            <div className="mt-2 space-y-2">
              <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} maxLength={500} rows={3} className="input min-h-[96px] resize-y" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-muted">{500 - editContent.length}</span>
                <div className="flex gap-2">
                  <button onClick={() => { setEditing(false); setEditContent(post.content || ''); }} className="btn btn-ghost px-3 py-1.5">Cancel</button>
                  <button onClick={handleEditSave} disabled={savingEdit} className="btn btn-primary px-3 py-1.5">{savingEdit ? 'Saving...' : 'Save'}</button>
                </div>
              </div>
            </div>
          ) : (
            <Link href={`/post/${post.id}`} className="mt-0.5 block whitespace-pre-wrap break-words font-body text-body-md text-text-primary">
              <RichText text={post.content} />
            </Link>
          )}

          {post.mediaUrl && (
            <div className="mt-3 overflow-hidden rounded-lg border border-border bg-surface-muted">
              <img src={post.mediaUrl} alt="Post media" className="max-h-[480px] w-full object-cover" loading="lazy" />
            </div>
          )}

          {post.quotePost && (
            <Link href={`/post/${post.quotePost.id}`} className="mt-3 block rounded-lg border border-border bg-surface-muted/40 p-3 hover:bg-hover/50">
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <span className="font-semibold text-text-primary">{post.quotePost.author?.displayName || post.quotePost.author?.username}</span>
                <span>@{post.quotePost.author?.username}</span>
              </div>
              <div className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-text-secondary"><RichText text={post.quotePost.content} /></div>
            </Link>
          )}

          <div className="mt-2 flex items-center gap-1 text-text-muted">
            <ActionBtn onClick={handleLike} active={liked} activeClass="text-accent" label="Suka" count={likeCount}>
              <Heart size={17} className={liked ? 'fill-current' : ''} />
            </ActionBtn>
            <Link href={`/post/${post.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-hover hover:text-text-primary transition-colors" aria-label="Balas">
              <MessageCircle size={17} /><span className="font-mono text-mono-sm tabular-nums">{post._count?.replies > 0 ? post._count.replies : ''}</span>
            </Link>
            <ActionBtn onClick={handleRepost} active={reposted} activeClass="text-text-primary" label="Kirim ulang" count={repostCount}>
              <Repeat2 size={17} className={reposted ? 'fill-current' : ''} />
            </ActionBtn>
            <button onClick={handleShare} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-hover hover:text-text-primary transition-colors" aria-label="Salin tautan">
              <Send size={17} />{copySuccess && <span className="text-xs text-accent-text">Disalin</span>}
            </button>
          </div>

          {quoting && (
            <div className="mt-3 rounded-lg border border-border bg-surface-elevated p-3">
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-text-primary">
                <span>Quote post</span>
                <button onClick={() => setQuoting(false)} className="rounded-md p-1 hover:bg-hover"><X size={14} /></button>
              </div>
              <textarea value={quoteContent} onChange={(e) => setQuoteContent(e.target.value)} maxLength={500} rows={3} placeholder="Tambahkan pendapatmu..." className="input min-h-[88px] resize-y" />
              <div className="mt-2 flex justify-end gap-2">
                <button onClick={() => setQuoting(false)} className="btn btn-ghost px-3 py-1.5">Cancel</button>
                <button onClick={handleQuoteSubmit} disabled={submittingQuote || !quoteContent.trim()} className="btn btn-primary px-3 py-1.5">{submittingQuote ? 'Posting...' : 'Quote'}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function ActionBtn({ onClick, active, activeClass, label, count, children }: any) {
  return (
    <button onClick={onClick} aria-label={label} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-hover hover:text-text-primary ${active ? activeClass : ''}`}>
      {children}<span className="font-mono text-mono-sm tabular-nums">{count > 0 ? count : ''}</span>
    </button>
  );
}

function initials(name?: string) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || 'U')).toUpperCase();
}

function formatTime(date: string) {
  const d = new Date(date);
  const now = Date.now();
  const diff = Math.floor((now - d.getTime()) / 1000);
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
