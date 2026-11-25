'use client';
import React, { useState } from 'react';
import { Image as ImageIcon, X, Loader2 } from 'lucide-react';

export default function PostComposer({ onPostCreated }: { onPostCreated?: () => void }) {
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be under 5MB');
      return;
    }

    setIsUploading(true);
    setError('');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMediaUrl(data.url);
    } catch (err: any) {
      setError(err.message || 'Image upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !mediaUrl) return;
    if (content.length > 500) {
      setError('Content exceeds 500 characters limit');
      return;
    }

    setIsPosting(true);
    setError('');

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mediaUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create post');

      setContent('');
      setMediaUrl('');
      if (onPostCreated) onPostCreated();
    } catch (err: any) {
      setError(err.message || 'Error publishing post');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="border-b border-border p-4 bg-surface">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {error && (
          <div className="text-xs text-danger font-medium bg-danger/10 px-3 py-1.5 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <div className="w-9 h-9 rounded-full bg-surface-muted border border-border flex items-center justify-center font-bold text-xs text-text-primary shrink-0">
            @
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's new?"
              rows={2}
              maxLength={500}
              className="w-full bg-transparent text-[15px] text-text-primary placeholder:text-text-muted outline-none resize-none"
            />

            {mediaUrl && (
              <div className="relative mt-2 rounded-xl overflow-hidden border border-border max-w-sm">
                <img src={mediaUrl} alt="Upload preview" className="w-full max-h-60 object-cover" />
                <button
                  type="button"
                  onClick={() => setMediaUrl('')}
                  className="absolute top-2 right-2 p-1 bg-black/60 text-white rounded-full hover:bg-black"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center gap-3">
            <label className="cursor-pointer text-text-secondary hover:text-text-primary transition-colors">
              <ImageIcon size={19} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>
            {isUploading && (
              <span className="flex items-center gap-1.5 text-xs text-text-muted">
                <Loader2 size={13} className="animate-spin" /> Uploading...
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className={`text-xs ${content.length > 450 ? 'text-danger font-semibold' : 'text-text-muted'}`}>
              {500 - content.length}
            </span>
            <button
              type="submit"
              disabled={isPosting || (!content.trim() && !mediaUrl)}
              className="px-4 py-1.5 rounded-full text-xs font-semibold bg-btn-primary text-btn-primary-text hover:opacity-90 disabled:opacity-40 transition-opacity"
            >
              {isPosting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
