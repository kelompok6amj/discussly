'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ArrowLeft, Loader2, Plus, Search } from 'lucide-react';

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

  const loadMe = async () => { const r = await fetch('/api/auth/me', { cache: 'no-store' }); if (r.ok) { const d = await r.json(); setMe(d.user?.id || null); } };
  const loadConversations = useCallback(async () => {
    const r = await fetch('/api/messages/conversations', { cache: 'no-store' });
    if (r.status === 401) { setError('Sign in to use messages.'); setConversations([]); setLoading(false); return; }
    const d = await r.json();
    setConversations(d.conversations || []);
    setLoading(false);
  }, []);

  const openConversation = async (c: Conversation) => {
    setActive(c); setError(''); setShowNew(false);
    const r = await fetch(`/api/messages/conversations/${c.id}`, { cache: 'no-store' });
    const d = await r.json();
    if (!r.ok) { setError(d.error || 'Failed to load conversation'); return; }
    setMessages(d.conversation?.messages || []);
    setNextCursor(d.conversation?.nextCursor || null);
    window.dispatchEvent(new Event('counts-changed'));
    loadConversations();
  };

  const loadOlder = async () => {
    if (!active || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const r = await fetch(`/api/messages/conversations/${active.id}?before=${encodeURIComponent(nextCursor)}`, { cache: 'no-store' });
      const d = await r.json();
      if (r.ok) {
        setMessages(prev => [...(d.conversation?.messages || []), ...prev]);
        setNextCursor(d.conversation?.nextCursor || null);
      }
    } finally { setLoadingOlder(false); }
  };

  const startConversation = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    const r = await fetch('/api/messages/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error || 'Failed to start conversation'); return; }
    setUsername(''); setShowNew(false);
    await loadConversations();
    if (d.conversation) await openConversation({ id: d.conversation.id, updatedAt: new Date().toISOString(), otherUser: d.conversation.otherUser, lastMessage: null, unreadCount: 0 });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !text.trim() || sending) return;
    setSending(true); setError('');
    const r = await fetch(`/api/messages/conversations/${active.id}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text }) });
    const d = await r.json();
    setSending(false);
    if (!r.ok) { setError(d.error || 'Failed to send'); return; }
    setMessages((m) => [...m, d.message]);
    setText('');
    loadConversations();
  };

  useEffect(() => { loadMe(); loadConversations(); }, [loadConversations]);
  useEffect(() => { const t = setInterval(() => { loadConversations(); if (active) openConversation(active); }, 15000); return () => clearInterval(t); }, [active, loadConversations]); // eslint-disable-line
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="sticky top-0 z-20 border-b border-border/80 bg-surface/85 backdrop-blur-xl px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {active ? (
            <button onClick={() => { setActive(null); setMessages([]); setNextCursor(null); loadConversations(); }} className="p-2 -ml-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-hover"><ArrowLeft size={18} /></button>
          ) : <div className="h-9 w-9 rounded-xl bg-surface-muted flex items-center justify-center text-text-muted"><MessageSquare size={18} /></div>}
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-text-primary truncate">{active ? (active.otherUser?.displayName || 'Conversation') : 'Messages'}</h1>
            <p className="text-sm text-text-muted truncate">{active ? `@${active.otherUser?.username}` : 'Direct conversations'}</p>
          </div>
        </div>
        {!active && <button onClick={() => setShowNew(v => !v)} className="btn btn-primary px-3 py-2"><Plus size={15} />New</button>}
      </div>

      {error && <div className="mx-4 mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>}

      {!active && (
        <div className="p-4 sm:p-5 space-y-4">
          {showNew && (
            <form onSubmit={startConversation} className="card p-4 flex gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username to message" className="input pl-9" />
              </div>
              <button className="btn btn-primary">Start</button>
            </form>
          )}
          {loading ? <div className="flex justify-center py-12 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
            : conversations.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted text-text-muted"><MessageSquare size={24} /></div>
                <h2 className="font-semibold text-text-primary">No messages yet</h2>
                <p className="mt-2 text-sm text-text-muted">Start a conversation with someone on Discussly.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map((c) => (
                  <button key={c.id} onClick={() => openConversation(c)} className="w-full text-left card p-4 hover:bg-hover/40 transition-colors flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-surface-muted border border-border overflow-hidden flex items-center justify-center text-xs font-semibold shrink-0">
                      {c.otherUser?.avatar ? <img src={c.otherUser.avatar} alt="" className="w-full h-full object-cover" /> : c.otherUser?.username?.slice(0,2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-text-primary truncate">{c.otherUser?.displayName} <span className="text-text-muted font-normal">@{c.otherUser?.username}</span></div>
                        {c.lastMessage && <div className="text-[11px] text-text-faint shrink-0">{new Date(c.lastMessage.createdAt).toLocaleDateString()}</div>}
                      </div>
                      <div className="text-sm text-text-muted truncate mt-0.5">{c.lastMessage?.content || 'No messages yet'}</div>
                    </div>
                    {!!c.unreadCount && c.unreadCount > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-white text-[11px] font-bold flex items-center justify-center">{c.unreadCount}</span>}
                  </button>
                ))}
              </div>
            )}
        </div>
      )}

      {active && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto">
            {nextCursor && <div className="flex justify-center"><button onClick={loadOlder} disabled={loadingOlder} className="btn btn-secondary px-3 py-1.5 text-xs">{loadingOlder ? 'Loading...' : 'Load older messages'}</button></div>}
            {messages.length === 0 && <div className="text-center py-12 text-sm text-text-muted">No messages yet. Say hello.</div>}
            {messages.map((m) => {
              const mine = m.senderId === me;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${mine ? 'bg-text-primary text-background rounded-br-md' : 'bg-surface-muted border border-border/60 text-text-primary rounded-bl-md'}`}>
                    <div className="whitespace-pre-wrap break-words">{m.content}</div>
                    <div className={`mt-1 text-[10px] ${mine ? 'text-background/70' : 'text-text-faint'}`}>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={sendMessage} className="sticky bottom-0 border-t border-border/80 bg-surface/90 backdrop-blur-xl p-4 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message..." className="input flex-1" maxLength={1000} />
            <button disabled={sending || !text.trim()} className="btn btn-primary px-4"><Send size={15} />{sending ? '' : 'Send'}</button>
          </form>
        </div>
      )}
    </div>
  );
}