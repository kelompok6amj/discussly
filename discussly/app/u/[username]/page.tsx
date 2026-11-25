'use client';
import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import PostCard from '@/components/PostCard';
import { Loader2, Globe, Calendar, Edit3 } from 'lucide-react';

export default function ProfilePage() {
  const { username } = useParams();
  const [profile, setProfile] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'threads' | 'replies' | 'reposts'>('threads');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();
      if (res.ok) {
        setProfile(data.user);
        setIsFollowing(data.isFollowing);
        setFollowersCount(data.user._count?.followers || 0);
        setEditBio(data.user.bio || '');
        setEditWebsite(data.user.website || '');
        setEditDisplayName(data.user.displayName || '');
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => { if (d.user) setCurrentUser(d.user); })
      .catch(() => {});
    fetchProfile();
  }, [username]);

  const handleFollowToggle = async () => {
    if (!currentUser) return;
    const next = !isFollowing;
    setIsFollowing(next);
    setFollowersCount(prev => next ? prev + 1 : Math.max(0, prev - 1));

    try {
      await fetch(`/api/users/${username}/follow`, { method: 'POST' });
    } catch {
      setIsFollowing(!next);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/users/${username}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: editDisplayName, bio: editBio, website: editWebsite }),
      });
      if (res.ok) {
        setShowEdit(false);
        fetchProfile();
      }
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-text-muted">
        <Loader2 size={24} className="animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20 text-text-muted text-sm">
        User @{username} not found.
      </div>
    );
  }

  const isOwner = currentUser?.username === profile.username;
  const filteredPosts = profile.posts?.filter((p: any) => {
    if (activeTab === 'threads') return !p.parentPostId;
    if (activeTab === 'replies') return !!p.parentPostId;
    return true;
  }) || [];

  return (
    <div className="min-h-screen">
      {/* Profile Header */}
      <div className="p-5 border-b border-border bg-surface">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">{profile.displayName}</h1>
            <div className="text-xs text-text-muted font-medium flex items-center gap-1.5">
              <span>@{profile.username}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-surface-muted text-[10px] text-text-secondary border border-border">
                discussly.test
              </span>
            </div>
          </div>
          <div className="w-16 h-16 rounded-full bg-surface-muted border border-border flex items-center justify-center font-bold text-xl text-text-primary overflow-hidden">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              profile.username.substring(0, 2).toUpperCase()
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="mt-3 text-sm text-text-primary leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
        )}

        <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-text-muted">
          {profile.website && (
            <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline text-text-primary">
              <Globe size={13} /> {profile.website.replace(/^https?:\/\//, '')}
            </a>
          )}
          <div className="flex items-center gap-1">
            <Calendar size={13} /> Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
          </div>
        </div>

        <div className="flex items-center gap-4 mt-3 text-xs">
          <span className="text-text-muted">
            <strong className="text-text-primary font-semibold">{followersCount}</strong> followers
          </span>
          <span className="text-text-muted">
            <strong className="text-text-primary font-semibold">{profile._count?.following || 0}</strong> following
          </span>
        </div>

        {/* Action Button */}
        <div className="mt-4">
          {isOwner ? (
            <button
              onClick={() => setShowEdit(!showEdit)}
              className="w-full py-2 rounded-xl text-xs font-semibold border border-border text-text-primary hover:bg-hover transition-colors"
            >
              Edit Profile
            </button>
          ) : (
            <button
              onClick={handleFollowToggle}
              className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors ${
                isFollowing
                  ? 'border border-border text-text-primary hover:bg-hover'
                  : 'bg-btn-primary text-btn-primary-text hover:opacity-90'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        {/* Edit Profile Form */}
        {showEdit && (
          <form onSubmit={handleSaveProfile} className="mt-4 p-4 border border-border rounded-xl bg-surface-muted flex flex-col gap-3">
            <h3 className="text-xs font-bold text-text-primary uppercase tracking-wider">Edit Profile</h3>
            <input
              type="text"
              placeholder="Display Name"
              value={editDisplayName}
              onChange={(e) => setEditDisplayName(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg bg-surface border border-border text-text-primary outline-none"
            />
            <textarea
              placeholder="Bio"
              rows={2}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg bg-surface border border-border text-text-primary outline-none resize-none"
            />
            <input
              type="text"
              placeholder="Website URL"
              value={editWebsite}
              onChange={(e) => setEditWebsite(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg bg-surface border border-border text-text-primary outline-none"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowEdit(false)}
                className="px-3 py-1.5 text-xs text-text-muted hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold bg-btn-primary text-btn-primary-text rounded-lg"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Profile Tabs */}
      <div className="flex border-b border-border bg-surface text-xs font-semibold">
        <button
          onClick={() => setActiveTab('threads')}
          className={`flex-1 py-3 text-center border-b-2 transition-colors ${
            activeTab === 'threads' ? 'border-text-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
          }`}
        >
          Threads
        </button>
        <button
          onClick={() => setActiveTab('replies')}
          className={`flex-1 py-3 text-center border-b-2 transition-colors ${
            activeTab === 'replies' ? 'border-text-primary text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
          }`}
        >
          Replies
        </button>
      </div>

      {/* Posts */}
      <div>
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16 text-xs text-text-muted">
            No {activeTab} yet.
          </div>
        ) : (
          filteredPosts.map((post: any) => (
            <PostCard key={post.id} post={{ ...post, author: profile }} currentUser={currentUser} onAction={fetchProfile} />
          ))
        )}
      </div>
    </div>
  );
}
