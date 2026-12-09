'use client';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Heart, MessageCircle, Repeat2, UserPlus, Loader2, Quote, CheckCheck } from 'lucide-react';
import RightColumn from '@/components/RightColumn';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'reply' | 'follow'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const r = await fetch('/api/notifications', { cache: 'no-store' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed to load notifications');
      setNotifications(d.notifications || []);
    } catch (e: any) { setError(e.message || 'Failed to load notifications'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);

  const markAllRead = async () => {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ all: true }) });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    window.dispatchEvent(new Event('counts-changed'));
  };

  const markRead = async (id: string) => {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    window.dispatchEvent(new Event('counts-changed'));
  };

  const icon = (type: string) => {
    const cls = "h-9 w-9 rounded-xl flex items-center justify-center border border-border";
    switch (type) {
      case 'LIKE': return <div className={`${cls} bg-danger-soft text-danger`}><Heart size={16} className="fill-current" /></div>;
      case 'REPLY': return <div className={`${cls} bg-accent-soft text-accent`}><MessageCircle size={16} /></div>;
      case 'REPOST': return <div className={`${cls} bg-success-soft text-success`}><Repeat2 size={16} /></div>;
      case 'FOLLOW': return <div className={`${cls} bg-surface-muted text-text-primary`}><UserPlus size={16} /></div>;
      case 'QUOTE': return <div className={`${cls} bg-warning-soft text-warning`}><Quote size={16} /></div>;
      case 'MENTION': return <div className={`${cls} bg-accent-soft text-accent`}><span className="text-[11px] font-bold">@</span></div>;
      default: return <div className={`${cls} bg-surface-muted text-text-primary`}><Bell size={16} /></div>;
    }
  };

  const text = (n: any) => {
    const name = n.actor?.displayName || n.actor?.username || 'Seseorang';
    switch (n.type) {
      case 'LIKE': return <><span className="font-semibold">{name}</span> menyukai postinganmu</>;
      case 'REPLY': return <><span className="font-semibold">{name}</span> membalas postinganmu</>;
      case 'REPOST': return <><span className="font-semibold">{name}</span> mengirim ulang postinganmu</>;
      case 'FOLLOW': return <><span className="font-semibold">{name}</span> mulai mengikutimu</>;
      case 'QUOTE': return <><span className="font-semibold">{name}</span> mengutip postinganmu</>;
      case 'MENTION': return <><span className="font-semibold">{name}</span> menyebutmu</>;
      default: return <><span className="font-semibold">{name}</span> berinteraksi denganmu</>;
    }
  };

  const href = (n: any) => n.postId ? `/post/${n.postId}` : n.actor?.username ? `/u/${n.actor.username}` : '#';
  const unread = notifications.some(n => !n.read);

  const visible = notifications.filter(n => filter === 'all' ? true : filter === 'reply' ? n.type === 'REPLY' : n.type === 'FOLLOW');

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1020px] justify-center">
        <div className="min-w-0 flex-1">
      <div className="sticky top-0 z-20 border-b border-border bg-background px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-headline-lg text-text-primary">Notifikasi</h1>
          <p className="font-mono text-mono-sm tabular-nums text-text-muted">{notifications.length} terbaru</p>
        </div>
        {unread && <button onClick={markAllRead} className="btn btn-secondary px-3 py-2 text-xs"><CheckCheck size={14} />Tandai semua dibaca</button>}
      </div>
      <div className="flex border-b border-border px-2 sm:px-4" role="tablist" aria-label="Filter notifikasi">
        {([['all', 'Semua'], ['reply', 'Balasan'], ['follow', 'Pengikut']] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`flex-1 border-b-2 py-3 font-label text-label-lg transition-colors duration-state-change ${filter === k ? 'border-border-strong text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}>{label}</button>
        ))}
      </div>

      {error && <div className="m-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>}
      {loading ? (
        <div className="flex justify-center py-16 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
      ) : visible.length === 0 ? (
        <div className="px-6 py-20 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-surface-muted text-text-muted"><Bell size={24} /></div>
          <h2 className="font-headline text-title-lg text-text-primary">Belum ada notifikasi</h2>
          <p className="mt-2 font-body text-body-md text-text-muted">Saat orang berinteraksi denganmu, akan muncul di sini.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {visible.map((n) => (
            <Link key={n.id} href={href(n)} onClick={() => { if (!n.read) markRead(n.id); }} className={`flex items-start gap-3 px-4 sm:px-5 py-4 hover:bg-hover/40 transition-colors ${!n.read ? 'bg-accent-soft/20' : ''}`}>
              {icon(n.type)}
              <div className="min-w-0 flex-1">
                <div className="text-sm text-text-primary leading-relaxed">{text(n)}</div>
                <div className="mt-1 font-mono text-mono-sm tabular-nums text-text-muted">{new Date(n.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              {!n.read && <div className="mt-2 h-2 w-2 rounded-full bg-accent shrink-0" />}
            </Link>
          ))}
        </div>
      )}
        </div>
        <RightColumn />
      </div>
    </div>
  );
}