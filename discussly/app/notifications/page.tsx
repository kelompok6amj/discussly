'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, Heart, MessageCircle, Repeat, UserPlus, Loader2 } from 'lucide-react';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(d => { setNotifications(d.notifications || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'LIKE': return <Heart size={16} className="text-danger fill-danger" />;
      case 'REPLY': return <MessageCircle size={16} className="text-text-primary" />;
      case 'REPOST': return <Repeat size={16} className="text-text-primary" />;
      case 'FOLLOW': return <UserPlus size={16} className="text-text-primary" />;
      default: return <Bell size={16} className="text-text-primary" />;
    }
  };

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center px-4 h-12">
        <h1 className="font-bold text-sm text-text-primary">Activity</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-text-muted">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 text-xs text-text-muted">
          No activity yet.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start gap-3 bg-surface ${!n.read ? 'bg-hover/30' : ''}`}>
              <div className="p-2 rounded-full bg-surface-muted border border-border">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 text-xs text-text-primary leading-relaxed">
                <span className="font-semibold">{n.actor?.displayName || n.actor?.username || 'Someone'}</span>{' '}
                {n.type === 'LIKE' && 'liked your thread.'}
                {n.type === 'REPLY' && 'replied to your thread.'}
                {n.type === 'REPOST' && 'reposted your thread.'}
                {n.type === 'FOLLOW' && 'followed you.'}
                <div className="text-[11px] text-text-muted mt-0.5">
                  {new Date(n.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
