'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle, Repeat, Send, MoreHorizontal, Trash2, Flag } from 'lucide-react';

export default function PostCard({ post, currentUser, onAction }: { post: any; currentUser?: any; onAction?: () => void }) {
  const [liked, setLiked] = useState(post.isLiked || false);
  const [likeCount, setLikeCount] = useState(post._count?.likes || 0);
  const [reposted, setReposted] = useState(post.isReposted || false);
  const [repostCount, setRepostCount] = useState(post._count?.reposts || 0);
  const [showMenu, setShowMenu] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const nextState = !liked;
    setLiked(nextState);
    setLikeCount((prev: number) => nextState ? prev + 1 : Math.max(0, prev - 1));

    try {
      await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
      if (onAction) onAction();
    } catch {
      setLiked(!nextState);
    }
  };

  const handleRepost = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const nextState = !reposted;
    setReposted(nextState);
    setRepostCount((prev: number) => nextState ? prev + 1 : Math.max(0, prev - 1));

    try {
      await fetch(`/api/posts/${post.id}/repost`, { method: 'POST' });
      if (onAction) onAction();
    } catch {
      setReposted(!nextState);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    const url = `${window.location.origin}/post/${post.id}`;
    await navigator.clipboard.writeText(url);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this thread?')) return;
    try {
      await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      if (onAction) onAction();
    } catch {}
  };

  const handleReport = async () => {
    const reason = prompt('Reason for reporting this thread:');
    if (!reason) return;
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id, reason }),
      });
      alert('Report submitted for moderation review.');
    } catch {}
    setShowMenu(false);
  };

  const isAuthor = currentUser?.id === post.authorId || currentUser?.role === 'admin';
  const timeFormatted = new Date(post.createdAt).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  return (
    <div className="border-b border-border p-4 bg-surface hover:bg-hover/30 transition-colors relative">
      <div className="flex gap-3">
        {/* Author Avatar */}
        <Link href={`/u/${post.author?.username}`} className="shrink-0">
          <div className="w-9 h-9 rounded-full bg-surface-muted border border-border flex items-center justify-center font-bold text-xs text-text-primary overflow-hidden">
            {post.author?.avatar ? (
              <img src={post.author.avatar} alt={post.author.username} className="w-full h-full object-cover" />
            ) : (
              (post.author?.username || 'U').substring(0, 2).toUpperCase()
            )}
          </div>
        </Link>

        {/* Content area */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 truncate">
              <Link href={`/u/${post.author?.username}`} className="font-semibold text-sm text-text-primary hover:underline truncate">
                {post.author?.displayName || post.author?.username}
              </Link>
              <span className="text-xs text-text-muted truncate">@{post.author?.username}</span>
              <span className="text-xs text-text-muted">·</span>
              <span className="text-xs text-text-muted shrink-0">{timeFormatted}</span>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-hover transition-colors"
              >
                <MoreHorizontal size={16} />
              </button>

              {showMenu && (
                <div className="absolute right-0 top-6 w-36 bg-surface border border-border rounded-xl shadow-lg py-1 z-20">
                  {isAuthor && (
                    <button
                      onClick={handleDelete}
                      className="w-full text-left px-3 py-2 text-xs text-danger font-medium hover:bg-hover flex items-center gap-2"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  )}
                  <button
                    onClick={handleReport}
                    className="w-full text-left px-3 py-2 text-xs text-text-primary hover:bg-hover flex items-center gap-2"
                  >
                    <Flag size={13} /> Report
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Post Text */}
          <Link href={`/post/${post.id}`} className="block mt-1 text-[15px] leading-relaxed text-text-primary break-words whitespace-pre-wrap">
            {post.content}
          </Link>

          {/* Media image */}
          {post.mediaUrl && (
            <div className="mt-2.5 rounded-xl overflow-hidden border border-border max-w-lg">
              <img src={post.mediaUrl} alt="Post media" className="w-full max-h-96 object-cover" />
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center gap-6 mt-3 text-text-secondary">
            {/* Like */}
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 text-xs transition-colors ${liked ? 'text-danger' : 'hover:text-text-primary'}`}
            >
              <Heart size={18} className={liked ? 'fill-danger stroke-danger' : ''} />
              <span>{likeCount > 0 ? likeCount : ''}</span>
            </button>

            {/* Reply */}
            <Link href={`/post/${post.id}`} className="flex items-center gap-1.5 text-xs hover:text-text-primary transition-colors">
              <MessageCircle size={18} />
              <span>{post._count?.replies > 0 ? post._count.replies : ''}</span>
            </Link>

            {/* Repost */}
            <button
              onClick={handleRepost}
              className={`flex items-center gap-1.5 text-xs transition-colors ${reposted ? 'text-text-primary font-bold' : 'hover:text-text-primary'}`}
            >
              <Repeat size={18} />
              <span>{repostCount > 0 ? repostCount : ''}</span>
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 text-xs hover:text-text-primary transition-colors"
              title="Copy Link"
            >
              <Send size={18} />
              {copySuccess && <span className="text-[11px] text-text-primary">Copied!</span>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
