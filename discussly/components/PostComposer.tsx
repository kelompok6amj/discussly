'use client';
import React, { useEffect, useState } from 'react';
import { ImageIcon, X, Loader2, Send } from 'lucide-react';

export default function PostComposer({ onPostCreated, placeholder = "What's happening in the discussion?", compact = false }: { onPostCreated?: () => void; placeholder?: string; compact?: boolean }) {
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const draft = localStorage.getItem('discussly:draft:home');
      if (draft) {
        const parsed = JSON.parse(draft);
        if (parsed?.content) setContent(parsed.content);
        if (parsed?.mediaUrl) setMediaUrl(parsed.mediaUrl);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (content || mediaUrl) localStorage.setItem('discussly:draft:home', JSON.stringify({ content, mediaUrl }));
      else localStorage.removeItem('discussly:draft:home');
    } catch {}
  }, [content, mediaUrl]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    setIsUploading(true); setError('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMediaUrl(data.url);
    } catch (err: any) { setError(err.message || 'Image upload failed'); }
    finally { setIsUploading(false); e.target.value = ''; }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !mediaUrl) return;
    if (content.length > 500) { setError('Content exceeds 500 characters'); return; }
    setIsPosting(true); setError('');
    try {
      const res = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, mediaUrl }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create post');
      setContent(''); setMediaUrl('');
      localStorage.removeItem('discussly:draft:home');
      onPostCreated?.();
    } catch (err: any) { setError(err.message || 'Error publishing post'); }
    finally { setIsPosting(false); }
  };

  return (
    <div className={`border-b border-border/80 bg-surface/30 ${compact ? 'p-3' : 'p-4'}`}>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <div className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>}
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            rows={compact ? 2 : 3}
            maxLength={500}
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-text-primary placeholder:text-text-muted outline-none"
          />
          {mediaUrl && (
            <div className="relative mt-3 overflow-hidden rounded-2xl border border-border bg-surface-muted">
              <img src={mediaUrl} alt="Upload preview" className="max-h-72 w-full object-cover" />
              <button type="button" onClick={() => setMediaUrl('')} className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-white hover:bg-black/70" aria-label="Remove image"><X size={14} /></button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border/60 pt-3">
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-text-muted hover:bg-hover hover:text-text-primary transition-colors">
              <ImageIcon size={18} />
              <span className="hidden sm:inline">Image</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} disabled={isUploading} className="hidden" />
            </label>
            {isUploading && <span className="inline-flex items-center gap-1.5 text-xs text-text-muted"><Loader2 size={13} className="animate-spin" />Uploading...</span>}
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs ${content.length > 450 ? 'text-danger font-medium' : 'text-text-muted'}`}>{500 - content.length}</span>
            <button type="submit" disabled={isPosting || isUploading || (!content.trim() && !mediaUrl)} className="btn btn-primary px-4 py-2">
              {isPosting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {isPosting ? 'Posting' : 'Post'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}