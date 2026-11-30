'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, Sparkles, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';

const SEEN_KEY = 'discussly_welcome_seen_v1';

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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm animate-[fadeIn_.2s_ease-out]"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Selamat datang di Discussly"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl animate-[popIn_.25s_ease-out]"
        onClick={e => e.stopPropagation()}
      >
        {/* Banner */}
        <div className="banner-gradient relative h-32">
          <button
            onClick={dismiss}
            aria-label="Tutup"
            className="absolute right-3 top-3 rounded-full bg-black/30 p-2 text-white/80 transition-colors hover:bg-black/50 hover:text-white"
          >
            <X size={16} />
          </button>
          <div className="absolute bottom-4 left-6 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--btn-primary)] text-white shadow-lg">
              <Sparkles size={20} />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">Discussly</span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 pt-5">
          <h2 className="text-xl font-extrabold tracking-tight text-text-primary">
            Selamat datang! 👋
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-text-secondary">
            Tempat ngobrol kampus &amp; Indonesia — ikuti tokoh, bahas tren, mulai diskusi.
          </p>

          <div className="mt-4 space-y-2.5">
            {[
              { icon: <TrendingUp size={15} className="text-[var(--accent)]" />, text: 'Temukan topik yang sedang nge-trend' },
              { icon: <Sparkles size={15} className="text-[var(--accent)]" />, text: 'Ikuti tokoh & akun favoritmu' },
              { icon: <ShieldCheck size={15} className="text-[var(--accent)]" />, text: 'Diskusi sehat, dimoderasi dengan baik' },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-2.5 rounded-xl bg-surface-muted px-3.5 py-2.5">
                {f.icon}
                <span className="text-[13px] font-medium text-text-primary">{f.text}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex gap-2.5">
            {loggedIn ? (
              <button
                onClick={dismiss}
                className="btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-bold transition-opacity hover:opacity-90"
              >
                Mulai ngobrol <ArrowRight size={15} />
              </button>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={dismiss}
                  className="btn-primary flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-bold transition-opacity hover:opacity-90"
                >
                  Buat akun <ArrowRight size={15} />
                </Link>
                <Link
                  href="/login"
                  onClick={dismiss}
                  className="flex flex-1 items-center justify-center rounded-full border border-border py-2.5 text-sm font-bold text-text-primary transition-colors hover:bg-hover"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>

          <button
            onClick={dismiss}
            className="mt-3 w-full text-center text-xs text-text-muted transition-colors hover:text-text-primary"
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
