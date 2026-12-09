'use client';
import React, { useEffect, useState } from 'react';
import { ImageIcon, X, Loader2, Send } from 'lucide-react';

export default function PostComposer({ onPostCreated, placeholder = "Apa yang sedang kamu pikirkan?", currentUser }: { onPostCreated?: () => void; placeholder?: string; currentUser?: any }) {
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
    <div className="rounded-lg border border-border bg-surface-elevated p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <div className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>}
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
            {currentUser?.avatar ? <img src={currentUser.avatar} alt={currentUser.username} className="h-full w-full object-cover" /> : (currentUser ? ((currentUser.displayName || currentUser.username || 'U').trim().split(/\s+/).map((p: string) => p[0]).slice(0, 2).join('').toUpperCase()) : 'D')}
          </div>
          <div className="min-w-0 flex-1">
          <label htmlFor="composer-content" className="sr-only">Buat postingan</label>
          <textarea
            id="composer-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            rows={2}
            maxLength={500}
            className="w-full resize-none bg-transparent font-body text-body-md text-text-primary placeholder:text-text-muted outline-none"
          />
          {mediaUrl && (
            <div className="relative mt-3 overflow-hidden rounded-lg border border-border bg-surface-muted">
              <img src={mediaUrl} alt="Upload preview" className="max-h-72 w-full object-cover" />
              <button type="button" onClick={() => setMediaUrl('')} className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-white hover:bg-black/70" aria-label="Remove image"><X size={14} /></button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-text-muted hover:bg-hover hover:text-text-primary transition-colors">
              <ImageIcon size={18} />
              <span className="hidden sm:inline">Gambar</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageUpload} disabled={isUploading} className="hidden" />
            </label>
            {isUploading && <span className="inline-flex items-center gap-1.5 text-xs text-text-muted"><Loader2 size={13} className="animate-spin" />Uploading...</span>}
            <span className="font-mono text-mono-sm text-text-muted">Buat postingan · Publik</span>
          </div>
          <div className="flex items-center gap-3">
            <span className={`font-mono text-mono-sm tabular-nums ${content.length > 450 ? 'text-danger font-medium' : 'text-text-muted'}`}>{500 - content.length}</span>
            <button type="submit" disabled={isPosting || isUploading || (!content.trim() && !mediaUrl)} className="btn btn-primary px-4 py-2">
              {isPosting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {isPosting ? 'Mengirim...' : 'Kirim'}
            </button>
          </div>
        </div>
      </div>
      </form>
    </div>
  );
}