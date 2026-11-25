'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Shield, Trash2, Ban, CheckCircle, Loader2, Activity } from 'lucide-react';

export default function AdminPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        fetch('/api/admin/users'),
        fetch('/api/reports')
      ]);
      const uData = await uRes.json();
      const rData = await rRes.json();
      if (uRes.ok) setUsers(uData.users || []);
      if (rRes.ok) setReports(rData.reports || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleSuspend = async (userId: string, isSuspended: boolean) => {
    try {
      await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isSuspended: !isSuspended }),
      });
      fetchData();
    } catch {}
  };

  const handleResolveReport = async (reportId: string, status: string) => {
    try {
      await fetch('/api/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, status }),
      });
      fetchData();
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-text-muted">
        <Loader2 size={24} className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Shield size={20} className="text-text-primary" />
          <h1 className="font-bold text-lg text-text-primary">Admin Moderation Dashboard</h1>
        </div>
        <Link href="/admin/infrastructure" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-hover transition-colors">
          <Activity size={14} /> Infrastructure
        </Link>
      </div>

      {/* Reports section */}
      <div className="mb-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-text-muted mb-3">Reported Content ({reports.length})</h2>
        <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-surface">
          {reports.length === 0 ? (
            <div className="p-4 text-xs text-text-muted text-center">No reports pending.</div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-text-primary">Reason: {r.reason}</div>
                  <div className="text-text-muted">Post ID: {r.postId || 'Account report'}</div>
                  <div className="text-text-muted text-[10px]">{new Date(r.createdAt).toLocaleString()}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleResolveReport(r.id, 'RESOLVED')}
                    className="px-2.5 py-1 rounded-lg bg-btn-primary text-btn-primary-text font-semibold text-[11px]"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => handleResolveReport(r.id, 'DISMISSED')}
                    className="px-2.5 py-1 rounded-lg border border-border text-text-muted hover:text-text-primary text-[11px]"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Users moderation section */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-text-muted mb-3">User Accounts ({users.length})</h2>
        <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-surface">
          {users.map((u) => (
            <div key={u.id} className="p-3 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-text-primary flex items-center gap-2">
                  {u.displayName} (@{u.username})
                  {u.role === 'admin' && (
                    <span className="px-1.5 py-0.5 rounded bg-btn-primary text-btn-primary-text text-[10px]">Admin</span>
                  )}
                  {u.isSuspended && (
                    <span className="px-1.5 py-0.5 rounded bg-danger/20 text-danger text-[10px]">Suspended</span>
                  )}
                </div>
                <div className="text-text-muted">{u.email}</div>
              </div>
              <button
                onClick={() => handleToggleSuspend(u.id, u.isSuspended)}
                className={`px-3 py-1 rounded-lg font-semibold text-xs ${
                  u.isSuspended
                    ? 'bg-hover text-text-primary'
                    : 'text-danger hover:bg-danger/10'
                }`}
              >
                {u.isSuspended ? 'Unsuspend' : 'Suspend'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
