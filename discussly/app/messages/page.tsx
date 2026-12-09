'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ArrowLeft, Loader2, Plus, Search } from 'lucide-react';
import RightColumn from '@/components/RightColumn';

type OtherUser = { id: string; username: string; displayName: string; avatar: string | null };
type Conversation = { id: string; updatedAt: string; otherUser: OtherUser | null; lastMessage: { content: string; senderId: string; createdAt: string } | null; unreadCount?: number };
type Msg = { id: string; content: string; createdAt: string; senderId: string; sender: OtherUser };

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [me, setMe] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMe = async () => {
    try {
      const r = await fetch('/api/auth/me', { cache: 'no-store' });
      if (r.ok) { const d = await r.json().catch(() => null); setMe(d?.user?.id || null); }
    } catch { /* stay signed out */ }
  };
  const loadConversations = useCallback(async () => {
    try {
      const r = await fetch('/api/messages/conversations', { cache: 'no-store' });
      if (r.status === 401) { setError('Sign in to use messages.'); setConversations([]); return; }
      const d = await r.json().catch(() => null);
      if (!r.ok) { setError(d?.error || 'Failed to load conversations'); setConversations([]); return; }
      setConversations(Array.isArray(d?.conversations) ? d.conversations : []);
    } catch {
      setError('Failed to load conversations');
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const openConversation = async (c: Conversation) => {
    setActive(c); setError(''); setShowNew(false);
    const r = await fetch(`/api/messages/conversations/${c.id}`, { cache: 'no-store' });
    const d = await r.json().catch(() => null);
    if (!r.ok) { setError(d?.error || 'Failed to load conversation'); return; }
    setMessages(Array.isArray(d?.conversation?.messages) ? d.conversation.messages : []);
    setNextCursor(d.conversation?.nextCursor || null);
    window.dispatchEvent(new Event('counts-changed'));
    loadConversations();
  };

  const loadOlder = async () => {
    if (!active || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const r = await fetch(`/api/messages/conversations/${active.id}?before=${encodeURIComponent(nextCursor)}`, { cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (r.ok) {
        setMessages(prev => [...(d?.conversation?.messages || []), ...prev]);
        setNextCursor(d?.conversation?.nextCursor || null);
      }
    } finally { setLoadingOlder(false); }
  };

  const startConversation = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    const r = await fetch('/api/messages/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
    const d = await r.json().catch(() => null);
    if (!r.ok) { setError(d?.error || 'Failed to start conversation'); return; }
    setUsername(''); setShowNew(false);
    await loadConversations();
    if (d?.conversation) await openConversation({ id: d.conversation.id, updatedAt: new Date().toISOString(), otherUser: d.conversation.otherUser, lastMessage: null, unreadCount: 0 });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !text.trim() || sending) return;
    setSending(true); setError('');
    try {
      const r = await fetch(`/api/messages/conversations/${active.id}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text }) });
      const d = await r.json().catch(() => null);
      if (!r.ok) { setError(d?.error || 'Failed to send'); return; }
      if (d?.message) setMessages((m) => [...m, d.message]);
      setText('');
      loadConversations();
    } catch {
      setError('Failed to send');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => { loadMe(); loadConversations(); }, [loadConversations]);
  useEffect(() => { const t = setInterval(() => { loadConversations(); if (active) openConversation(active); }, 15000); return () => clearInterval(t); }, [active, loadConversations]); // eslint-disable-line
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1080px] justify-center">
        <div className="min-w-0 max-w-[720px] flex-1">
          <div className="border-b border-border bg-background px-4 py-4 sm:px-5">
            <h1 className="font-display text-headline-lg text-text-primary">Pesan</h1>
            <p className="font-mono text-mono-sm tabular-nums text-text-muted">{conversations.length} percakapan</p>
          </div>

          {error && <div className="mx-4 mt-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>}

          <div className="flex">
            <div className={`w-full shrink-0 md:w-[300px] md:border-r md:border-border ${active ? 'hidden md:block' : 'block'}`}>
              <div className="flex items-center justify-between px-4 py-3 sm:px-5">
                <h2 className="font-headline text-title-lg text-text-primary">Daftar percakapan</h2>
                <button onClick={() => setShowNew(v => !v)} className="btn btn-primary px-3 py-2"><Plus size={15} />Baru</button>
              </div>
              {showNew && (
                <form onSubmit={startConversation} className="card mx-4 mb-3 flex gap-2 p-4">
                  <div className="relative flex-1">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nama pengguna" className="input pl-9" />
                  </div>
                  <button className="btn btn-primary">Mulai</button>
                </form>
              )}
              {loading ? <div className="flex justify-center py-12 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
                : conversations.length === 0 ? (
                  <div className="px-6 py-16 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-surface-muted text-text-muted"><MessageSquare size={24} /></div>
                    <h2 className="font-headline text-title-lg text-text-primary">Belum ada pesan</h2>
                    <p className="mt-2 font-body text-body-md text-text-muted">Mulai percakapan dengan seseorang di Discussly.</p>
                  </div>
                ) : (
                  <div className="space-y-1 p-2">
                    {conversations.map((c) => (
                      <button key={c.id} onClick={() => openConversation(c)} className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors duration-state-change hover:bg-hover ${active?.id === c.id ? 'bg-hover' : ''}`}>
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">
                          {c.otherUser?.avatar ? <img src={c.otherUser.avatar} alt="" className="w-full h-full object-cover" /> : c.otherUser?.username?.slice(0,2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="truncate font-label text-label-md text-text-primary">{c.otherUser?.displayName} <span className="font-normal text-text-muted">@{c.otherUser?.username}</span></div>
                            {c.lastMessage && <div className="shrink-0 font-mono text-mono-sm text-text-faint">{new Date(c.lastMessage.createdAt).toLocaleDateString()}</div>}
                          </div>
                          <div className="mt-0.5 truncate font-body text-body-sm text-text-muted">{c.lastMessage?.content || 'Belum ada pesan'}</div>
                        </div>
                        {!!c.unreadCount && c.unreadCount > 0 && <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 font-mono text-mono-sm text-white">{c.unreadCount}</span>}
                      </button>
                    ))}
                  </div>
                )}
            </div>

            <div className={`min-w-0 flex-1 flex-col ${active ? 'flex' : 'hidden md:flex'}`}>
              {active ? (
                <>
                  <div className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
                    <button onClick={() => { setActive(null); setMessages([]); setNextCursor(null); loadConversations(); }} className="rounded-lg p-2 text-text-muted hover:bg-hover hover:text-text-primary md:hidden" aria-label="Kembali ke daftar"><ArrowLeft size={18} /></button>
                    <div className="min-w-0">
                      <h2 className="truncate font-headline text-title-lg text-text-primary">Percakapan aktif dengan {active.otherUser?.displayName}</h2>
                      <p className="truncate font-mono text-mono-sm text-text-muted">@{active.otherUser?.username}</p>
                    </div>
                  </div>
                  <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                    {nextCursor && <div className="flex justify-center"><button onClick={loadOlder} disabled={loadingOlder} className="btn btn-secondary px-3 py-1.5 text-xs">{loadingOlder ? 'Memuat...' : 'Muat pesan lama'}</button></div>}
                    {messages.length === 0 && <div className="py-12 text-center font-body text-body-md text-text-muted">Belum ada pesan. Sapa dulu.</div>}
                    {messages.map((m) => {
                      const mine = m.senderId === me;
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] rounded-lg px-4 py-2.5 font-body text-body-md leading-relaxed ${mine ? 'rounded-br-sm bg-text-primary text-background' : 'rounded-bl-sm border border-border bg-surface-muted text-text-primary'}`}>
                            <div className="whitespace-pre-wrap break-words">{m.content}</div>
                            <div className={`mt-1 font-mono text-mono-sm tabular-nums ${mine ? 'text-background/70' : 'text-text-faint'}`}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={bottomRef} />
                  </div>
                  <form onSubmit={sendMessage} className="border-t border-border bg-surface p-4">
                    <label htmlFor="message-input" className="mb-1.5 block font-label text-label-md text-text-primary">Tulis pesan</label>
                    <div className="flex gap-2">
                      <input id="message-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Tulis pesan untuk ${active.otherUser?.displayName}...`} className="input flex-1" maxLength={1000} />
                      <button disabled={sending || !text.trim()} className="btn btn-primary px-4"><Send size={15} />{sending ? '' : 'Kirim'}</button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-8 text-center">
                  <div>
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-lg bg-surface-muted text-text-muted"><MessageSquare size={24} /></div>
                    <h2 className="font-headline text-title-lg text-text-primary">Pilih percakapan</h2>
                    <p className="mt-2 font-body text-body-md text-text-muted">Pilih percakapan di sebelah kiri untuk mulai mengobrol.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <RightColumn />
      </div>
    </div>
  );
}