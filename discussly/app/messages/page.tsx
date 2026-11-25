'use client';
import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, ArrowLeft } from 'lucide-react';

type OtherUser = { id: string; username: string; displayName: string; avatar: string | null };
type Conversation = { id: string; updatedAt: string; otherUser: OtherUser | null; lastMessage: { content: string; senderId: string; createdAt: string } | null };
type Msg = { id: string; content: string; createdAt: string; senderId: string; sender: OtherUser };

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [me, setMe] = useState<string | null>(null);

  async function loadMe() {
    const r = await fetch('/api/auth/me', { cache: 'no-store' });
    if (r.ok) { const d = await r.json(); setMe(d.user?.id || null); }
  }
  async function loadConversations() {
    setLoading(true);
    const r = await fetch('/api/messages/conversations', { cache: 'no-store' });
    if (r.status === 401) { setError('Sign in to use messages.'); setConversations([]); setLoading(false); return; }
    const d = await r.json();
    setConversations(d.conversations || []);
    setLoading(false);
  }
  async function openConversation(c: Conversation) {
    setActive(c); setError('');
    const r = await fetch(`/api/messages/conversations/${c.id}`, { cache: 'no-store' });
    const d = await r.json();
    if (!r.ok) { setError(d.error || 'Failed to load conversation'); return; }
    setMessages(d.conversation?.messages || []);
  }
  async function startConversation(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const r = await fetch('/api/messages/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error || 'Failed to start conversation'); return; }
    setUsername('');
    await loadConversations();
    if (d.conversation) await openConversation({ id: d.conversation.id, updatedAt: new Date().toISOString(), otherUser: d.conversation.otherUser, lastMessage: null });
  }
  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    const r = await fetch(`/api/messages/conversations/${active.id}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text }) });
    const d = await r.json();
    if (!r.ok) { setError(d.error || 'Failed to send'); return; }
    setMessages((m) => [...m, d.message]);
    setText('');
    loadConversations();
  }

  useEffect(() => { loadMe(); loadConversations(); }, []);

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center px-4 h-12 gap-2">
        {active ? <button onClick={() => { setActive(null); setMessages([]); }} className="text-text-muted hover:text-text-primary"><ArrowLeft size={18} /></button> : <MessageSquare size={18} />}
        <h1 className="font-bold text-sm text-text-primary">{active ? (active.otherUser?.displayName || 'Conversation') : 'Messages'}</h1>
      </div>
      <div className="p-4 flex flex-col gap-4">
        {error && <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg p-2">{error}</div>}
        {!active && (
          <>
            <form onSubmit={startConversation} className="flex gap-2">
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Start chat with username" className="flex-1 px-3 py-2 rounded-lg border border-border bg-surface text-sm text-text-primary" />
              <button className="px-3 py-2 rounded-lg bg-text-primary text-surface text-sm font-semibold">Start</button>
            </form>
            {loading ? <div className="text-sm text-text-muted">Loading...</div> : conversations.length === 0 ? <div className="text-sm text-text-muted">No conversations yet.</div> : (
              <div className="flex flex-col gap-2">
                {conversations.map((c) => (
                  <button key={c.id} onClick={() => openConversation(c)} className="text-left p-3 rounded-xl border border-border bg-surface hover:bg-hover">
                    <div className="text-sm font-semibold text-text-primary">{c.otherUser?.displayName || 'Unknown'} <span className="text-text-muted font-normal">@{c.otherUser?.username}</span></div>
                    <div className="text-xs text-text-muted truncate">{c.lastMessage?.content || 'No messages yet'}</div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {active && (
          <>
            <div className="flex flex-col gap-2 min-h-[50vh]">
              {messages.map((m) => {
                const mine = m.senderId === me;
                return <div key={m.id} className={`max-w-[85%] p-2 rounded-xl text-sm ${mine ? 'self-end bg-text-primary text-surface' : 'self-start bg-surface border border-border text-text-primary'}`}>{m.content}</div>;
              })}
              {messages.length === 0 && <div className="text-sm text-text-muted">No messages yet. Say hello.</div>}
            </div>
            <form onSubmit={sendMessage} className="sticky bottom-0 flex gap-2 bg-bg py-2">
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="flex-1 px-3 py-2 rounded-lg border border-border bg-surface text-sm text-text-primary" />
              <button className="px-3 py-2 rounded-lg bg-text-primary text-surface text-sm font-semibold inline-flex items-center gap-1"><Send size={14} />Send</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
