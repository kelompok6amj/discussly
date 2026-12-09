'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, TrendingUp, UserPlus, ShieldCheck, ArrowRight } from 'lucide-react';

const SEEN_KEY = 'discussly_welcome_seen_v1';

const POINTS = [
  { icon: <TrendingUp size={15} className="shrink-0 text-accent" />, title: 'Topik hangat kampus & nasional', desc: 'Pantau percakapan dari Bulaksumur hingga isu publik Indonesia.' },
  { icon: <UserPlus size={15} className="shrink-0 text-accent" />, title: 'Ikuti tokoh favorit', desc: 'Terhubung dengan mahasiswa, akademisi, dan figur publik.' },
  { icon: <ShieldCheck size={15} className="shrink-0 text-accent" />, title: 'Diskusi sehat & termoderasi', desc: 'Utas percakapan yang tertib, jernih, dan dapat dipertanggungjawabkan.' },
];

export default function WelcomeModal() {
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
    } catch { return; }
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => { if (!cancelled) setLoggedIn(!!d.user); })
      .catch(() => {});
    const t = setTimeout(() => { if (!cancelled) setOpen(true); }, 700);
    return () => { cancelled = true; clearTimeout(t); };
  }, []);

  const dismiss = () => {
    setOpen(false);
    try { localStorage.setItem(SEEN_KEY, '1'); } catch {}
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 animate-[fadeIn_.2s_ease-out]"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Selamat datang di Discussly"
    >
      <div
        className="relative w-full max-w-[480px] overflow-hidden rounded-lg border border-border bg-surface-elevated animate-[popIn_.25s_ease-out]"
        onClick={e => e.stopPropagation()}
      >
        {/* Banner */}
        <div className="banner-gradient relative h-32">
          <button
            onClick={dismiss}
            aria-label="Tutup"
            className="absolute right-3 top-3 rounded-lg bg-black/20 p-2 text-[var(--background)] transition-colors duration-state-change hover:bg-black/35"
          >
            <X size={16} />
          </button>
          <div className="absolute bottom-4 left-10 flex items-center gap-2.5">
            <span className="font-display text-title-lg text-[var(--background)]">Discussly</span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 pt-5">
          <p className="font-mono text-mono-sm tabular-nums text-text-muted">UGM · 2026</p>
          <h2 className="mt-1 font-display text-display-lg text-text-primary">
            Selamat datang!
          </h2>
          <p className="mt-1.5 font-body text-body-md leading-relaxed text-text-secondary">
            Tempat ngobrol kampus &amp; Indonesia, ikuti tokoh, bahas tren, mulai diskusi.
          </p>

          <div className="mt-4 space-y-2.5">
            {POINTS.map((f, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-lg bg-surface-muted px-3.5 py-2.5">
                <span className="mt-0.5">{f.icon}</span>
                <span>
                  <span className="block font-label text-label-md text-text-primary">{f.title}</span>
                  <span className="block font-body text-body-sm text-text-secondary">{f.desc}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex gap-2.5">
            {loggedIn ? (
              <button
                onClick={dismiss}
                className="btn btn-primary flex flex-1 items-center justify-center gap-1.5 py-2.5"
              >
                Mulai ngobrol <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={dismiss}
                  className="btn btn-primary flex flex-1 items-center justify-center gap-1.5 py-2.5"
                >
                  Buat akun <ArrowRight size={15} />
                </Link>
                <Link
                  href="/login"
                  onClick={dismiss}
                  className="btn btn-secondary flex flex-1 items-center justify-center py-2.5"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>

          <button
            onClick={dismiss}
            className="mt-3 w-full text-center font-body text-body-sm text-text-muted transition-colors duration-state-change hover:text-text-primary"
          >
            Jelajahi dulu, nanti saja
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes popIn { from { opacity: 0; transform: scale(.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
      `}</style>
    </div>
  );
}
