'use client';
import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import PostComposer from '@/components/PostComposer';

type ComposerModalProps = {
  open: boolean;
  onClose: () => void;
  onPostCreated?: () => void;
};

export default function ComposerModal({ open, onClose, onPostCreated }: ComposerModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--overlay)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Buat post baru"
    >
      <div ref={panelRef} className="w-full max-w-[560px] rounded-2xl border border-border bg-surface shadow-panel overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <span className="text-sm font-semibold text-text-primary">Post baru</span>
          <button onClick={onClose} className="rounded-full p-1.5 text-text-muted hover:bg-hover hover:text-text-primary" aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <div className="p-2">
          <PostComposer
            compact
            placeholder="Ada apa hari ini?"
            onPostCreated={() => { onPostCreated?.(); onClose(); }}
          />
        </div>
      </div>
    </div>
  );
}
