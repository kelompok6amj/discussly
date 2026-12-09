'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import PostCard from '@/components/PostCard';
import RightColumn from '@/components/RightColumn';
import { Loader2, Calendar, Link2, MapPin, Edit3, ShieldBan, ShieldCheck, Camera, X } from 'lucide-react';
import VerifiedBadge from '@/components/VerifiedBadge';
import { isVerified } from '@/lib/verified';

type Tab = 'posts' | 'replies' | 'media' | 'reposts';

export default function ProfilePage() {
  const { username } = useParams();
  const [profile, setProfile] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [tab, setTab] = useState<Tab>('posts');
  const [posts, setPosts] = useState<any[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [showEdit, setShowEdit] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editAvatar, setEditAvatar] = useState<string | null>(null);
  const [editBanner, setEditBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [listType, setListType] = useState<'followers' | 'following' | null>(null);
  const [listUsers, setListUsers] = useState<any[]>([]);

  const fetchProfile = useCallback(async (activeTab: Tab = tab, cursor?: string | null, append = false) => {
    if (!append) setLoadingPosts(true);
    try {
      const qs = new URLSearchParams({ tab: activeTab });
      if (cursor) qs.set('cursor', cursor);
      const res = await fetch(`/api/users/${username}?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.user) {
        setProfile(data.user);
        setIsFollowing(data.isFollowing);
        setIsBlocked(data.isBlocked);
        setFollowersCount(data.user._count?.followers || 0);
        setPosts(prev => append ? [...prev, ...(data.user.posts || [])] : (data.user.posts || []));
        setNextCursor(data.nextCursor || null);
        if (!append) {
          setEditDisplayName(data.user.displayName || '');
          setEditBio(data.user.bio || '');
          setEditWebsite(data.user.website || '');
          setEditAvatar(data.user.avatar || null);
          setEditBanner(data.user.banner || null);
        }
      }
    } finally { setLoading(false); setLoadingPosts(false); }
  }, [username, tab]);

  useEffect(() => { fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setCurrentUser(d.user || null)).catch(() => {}); }, []);
  useEffect(() => { setLoading(true); fetchProfile(tab); }, [username, tab, fetchProfile]);

  const uploadAsset = async (file: File, setter: (v: string) => void) => {
    const fd = new FormData(); fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const d = await res.json().catch(() => null);
    if (res.ok && d?.url) setter(d.url);
  };

  const handleFollow = async () => {
    if (!currentUser) return window.location.href = '/login';
    const next = !isFollowing;
    setIsFollowing(next);
    setFollowersCount(c => next ? c + 1 : Math.max(0, c - 1));
    const res = await fetch(`/api/users/${username}/follow`, { method: 'POST' });
    if (!res.ok) { setIsFollowing(!next); setFollowersCount(c => next ? Math.max(0, c - 1) : c + 1); }
  };

  const handleBlock = async () => {
    if (!currentUser) return;
    if (!confirm(isBlocked ? 'Unblock this user?' : 'Block this user? You will no longer see each other in feeds/messages.')) return;
    const res = await fetch(`/api/users/${username}/block`, { method: 'POST' });
    const d = await res.json().catch(() => null);
    if (res.ok) { setIsBlocked(!!d?.blocked); if (d?.blocked) setIsFollowing(false); fetchProfile(tab); }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const res = await fetch(`/api/users/${username}/edit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName: editDisplayName, bio: editBio, website: editWebsite, avatar: editAvatar, banner: editBanner }) });
      if (res.ok) { setShowEdit(false); fetchProfile(tab); window.dispatchEvent(new Event('auth-changed')); }
    } finally { setSaving(false); }
  };

  const openList = async (type: 'followers' | 'following') => {
    setListType(type); setListUsers([]);
    const res = await fetch(`/api/users/${username}/${type}`, { cache: 'no-store' });
    const d = await res.json().catch(() => null);
    if (res.ok) setListUsers(Array.isArray(d?.users) ? d.users : []);
  };

  if (loading) return <div className="flex justify-center py-20 text-text-muted"><Loader2 size={24} className="animate-spin" /></div>;
  if (!profile) return <div className="px-6 py-20 text-center text-text-muted">User @{String(username)} not found.</div>;

  const isOwner = currentUser?.username === profile.username;

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1020px] justify-center">
        <div className="min-w-0 flex-1">
      <div className="h-36 sm:h-44 banner-gradient border-b border-border relative overflow-hidden">
        {profile.banner && <img src={profile.banner} alt="" className="absolute inset-0 w-full h-full object-cover" />}
      </div>
      <div className="px-4 sm:px-5 pb-4 border-b border-border bg-surface/20">
        <div className="-mt-10 flex items-end justify-between gap-4">
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-text-primary font-mono text-mono-md text-background">
            {profile.avatar ? <img src={profile.avatar} alt={profile.username} className="w-full h-full object-cover" /> : profile.username.slice(0,2).toUpperCase()}
          </div>
          <div className="flex gap-2 pb-1">
            {!isOwner && currentUser && (
              <button onClick={handleBlock} className="btn btn-secondary px-3 py-2" title={isBlocked ? 'Unblock' : 'Block'}>
                {isBlocked ? <ShieldCheck size={15} /> : <ShieldBan size={15} />}
              </button>
            )}
            {isOwner ? (
              <button onClick={() => setShowEdit(v => !v)} className="btn btn-secondary px-4 py-2"><Edit3 size={15} />Edit profil</button>
            ) : (
              <button onClick={handleFollow} disabled={isBlocked} className={`btn px-5 py-2 ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}>{isBlocked ? 'Diblokir' : isFollowing ? 'Mengikuti' : 'Ikuti'}</button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <h1 className="flex items-center gap-1.5 font-display text-headline-lg text-text-primary">{profile.displayName}{isVerified(profile.username) && <VerifiedBadge className="h-[18px] w-[18px]" />}</h1>
          <div className="font-mono text-mono-sm tabular-nums text-text-muted">@{profile.username}</div>
          {profile.bio && <p className="mt-3 text-[15px] leading-relaxed text-text-primary whitespace-pre-wrap">{profile.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-text-muted">
            {profile.website && <a href={profile.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-accent-text"><Link2 size={14} />{profile.website.replace(/^https?:\/\//, '')}</a>}
            <span className="inline-flex items-center gap-1.5"><Calendar size={14} />Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="mt-3 font-mono text-mono-sm tabular-nums text-text-muted">
            <button onClick={() => openList('following')} className="hover:text-text-primary"><strong className="text-text-primary">{profile._count?.following || 0}</strong> mengikuti</button>
            {' · '}
            <button onClick={() => openList('followers')} className="hover:text-text-primary"><strong className="text-text-primary">{followersCount}</strong> pengikut</button>
          </div>
        </div>

        {showEdit && isOwner && (
          <form onSubmit={handleSaveProfile} className="mt-4 card p-4 space-y-3">
            <div className="flex items-center justify-between"><h3 className="font-headline text-title-lg">Edit profil</h3><button type="button" onClick={() => setShowEdit(false)} className="p-1 rounded hover:bg-hover"><X size={16} /></button></div>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-sm"><span className="text-text-muted">Avatar</span><input type="file" accept="image/*" className="mt-1 block w-full text-xs" onChange={e => e.target.files?.[0] && uploadAsset(e.target.files[0], v => setEditAvatar(v))} /></label>
              <label className="text-sm"><span className="text-text-muted">Banner</span><input type="file" accept="image/*" className="mt-1 block w-full text-xs" onChange={e => e.target.files?.[0] && uploadAsset(e.target.files[0], v => setEditBanner(v))} /></label>
            </div>
            <input value={editDisplayName} onChange={e => setEditDisplayName(e.target.value)} maxLength={50} placeholder="Display name" className="input" />
            <textarea value={editBio} onChange={e => setEditBio(e.target.value)} maxLength={160} rows={3} placeholder="Bio" className="input resize-y" />
            <input value={editWebsite} onChange={e => setEditWebsite(e.target.value)} maxLength={200} placeholder="https://website.com" className="input" />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowEdit(false)} className="btn btn-ghost">Cancel</button><button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Save'}</button></div>
          </form>
        )}
      </div>

      {listType && (
        <div className="border-b border-border/80 bg-surface/30 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3"><h3 className="text-sm font-semibold capitalize">{listType}</h3><button onClick={() => setListType(null)} className="p-1 rounded hover:bg-hover"><X size={16} /></button></div>
          <div className="space-y-2">
            {listUsers.length === 0 ? <div className="text-sm text-text-muted">No users yet.</div> : listUsers.map(u => (
              <Link key={u.id} href={`/u/${u.username}`} className="flex items-center gap-3 p-2 rounded-xl hover:bg-hover">
                <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-text-primary font-mono text-mono-sm text-background">{u.avatar ? <img src={u.avatar} alt="" className="w-full h-full object-cover" /> : u.username.slice(0,2).toUpperCase()}</div>
                <div className="min-w-0"><div className="text-sm font-medium text-text-primary truncate">{u.displayName}</div><div className="text-xs text-text-muted truncate">@{u.username}</div></div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="flex border-b border-border bg-surface/20 px-2 sm:px-4" role="tablist" aria-label="Konten profil">
        {([['posts', 'Postingan'], ['replies', 'Balasan'], ['media', 'Media'], ['reposts', 'Repost']] as [Tab, string][]).map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex-1 border-b-2 py-3 font-label text-label-lg transition-colors duration-state-change ${tab === t ? 'border-border-strong text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}>{label}</button>
        ))}
      </div>

      <div>
        {loadingPosts ? (
          <div className="flex justify-center py-12 text-text-muted"><Loader2 size={22} className="animate-spin" /></div>
        ) : posts.length === 0 ? (
          <div className="px-6 py-16 text-center font-body text-body-md text-text-muted">Belum ada {tab === 'posts' ? 'postingan' : tab === 'replies' ? 'balasan' : tab === 'media' ? 'media' : 'repost'}.</div>
        ) : (
          <>
            {posts.map((post) => <PostCard key={post.id} post={post} currentUser={currentUser} onAction={() => fetchProfile(tab)} />)}
            {nextCursor && <div className="p-4 flex justify-center"><button onClick={() => fetchProfile(tab, nextCursor, true)} className="btn btn-secondary">Muat lagi</button></div>}
          </>
        )}
      </div>
        </div>
        <RightColumn />
      </div>
    </div>
  );
}