'use client';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Shield, Loader2, Activity, Users, FileText, Flag, History, BarChart3, Trash2, Ban, CheckCircle2, XCircle } from 'lucide-react';

type Tab = 'overview' | 'reports' | 'users' | 'posts' | 'audit';

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [actions, setActions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [s, u, r, p, a] = await Promise.all([
        fetch('/api/admin/stats', { cache: 'no-store' }).then(x => x.json()),
        fetch('/api/admin/users', { cache: 'no-store' }).then(x => x.json()),
        fetch('/api/reports', { cache: 'no-store' }).then(x => x.json()),
        fetch('/api/admin/posts', { cache: 'no-store' }).then(x => x.json()),
        fetch('/api/admin/moderation', { cache: 'no-store' }).then(x => x.json()),
      ]);
      if (s.error || u.error) throw new Error(s.error || u.error || 'Failed to load admin data');
      setStats(s.stats); setUsers(u.users || []); setReports(r.reports || []); setPosts(p.posts || []); setActions(a.actions || []);
    } catch (e: any) { setError(e.message || 'Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleSuspend = async (userId: string, isSuspended: boolean) => {
    await fetch('/api/admin/users', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, isSuspended: !isSuspended }) });
    load();
  };
  const resolveReport = async (reportId: string, status: string) => {
    await fetch('/api/reports', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId, status }) });
    load();
  };
  const deletePost = async (id: string) => {
    if (!confirm('Delete this post?')) return;
    await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    load();
  };

  if (loading) return <div className="flex justify-center py-20 text-text-muted"><Loader2 size={24} className="animate-spin" /></div>;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 border-b border-border bg-background px-4 sm:px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-headline-lg text-text-primary flex items-center gap-2"><Shield size={18} />Admin</h1>
            <p className="font-body text-body-md text-text-muted">Moderasi, pengguna, dan operasional platform</p>
          </div>
          <Link href="/admin/infrastructure" className="btn btn-secondary px-3 py-2"><Activity size={15} />Infrastructure</Link>
        </div>
        <div className="mt-4 flex gap-1 overflow-x-auto">
          {([['overview','Ringkasan',BarChart3],['reports','Laporan',Flag],['users','Pengguna',Users],['posts','Postingan',FileText],['audit','Audit',History]] as any[]).map(([k,label,Icon]) => (
            <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap ${tab===k?'border-text-primary text-text-primary':'border-transparent text-text-muted hover:text-text-primary'}`}><Icon size={14} />{label}</button>
          ))}
        </div>
      </div>

      {error && <div className="m-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>}

      <div className="p-4 sm:p-5 space-y-4">
        {tab === 'overview' && stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Pengguna" value={stats.users} />
            <StatCard label="Postingan" value={stats.posts} />
            <StatCard label="Balasan" value={stats.replies} />
            <StatCard label="Laporan tertunda" value={stats.reportsPending} tone={stats.reportsPending > 0 ? 'warn' : 'default'} />
            <StatCard label="Pesan" value={stats.messages} />
            <StatCard label="Sesi aktif" value={stats.activeSessions} />
            <StatCard label="Pengguna ditangguhkan" value={stats.suspendedUsers} tone={stats.suspendedUsers > 0 ? 'warn' : 'default'} />
            <StatCard label="Total laporan" value={stats.reportsTotal} />
          </div>
        )}

        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? <Empty>Tidak ada laporan.</Empty> : reports.map(r => (
              <div key={r.id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] ${r.status==='PENDING'?'bg-warning-soft text-warning':r.status==='RESOLVED'?'bg-success-soft text-success':'bg-surface-muted text-text-muted'}`}>{r.status}</span>
                    <span>{r.postId ? 'Laporan postingan' : 'Laporan pengguna'}</span>
                  </div>
                  <div className="text-sm text-text-secondary mt-1 break-words">{r.reason}</div>
                  <div className="text-xs text-text-faint mt-1">{new Date(r.createdAt).toLocaleString()} {r.postId ? `· post ${r.postId.slice(0,8)}` : ''}</div>
                </div>
                {r.status === 'PENDING' && (
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => resolveReport(r.id,'RESOLVED')} className="btn btn-primary px-3 py-2 text-xs"><CheckCircle2 size={14} />Selesaikan</button>
                    <button onClick={() => resolveReport(r.id,'DISMISSED')} className="btn btn-secondary px-3 py-2 text-xs"><XCircle size={14} />Abaikan</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'users' && (
          <div className="card overflow-hidden">
            <div className="divide-y divide-border/80">
              {users.map(u => (
                <div key={u.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-text-primary">{u.displayName}</span>
                      <span className="text-sm text-text-muted">@{u.username}</span>
                      {u.role === 'admin' && <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent-text text-[11px] font-medium">Admin</span>}
                      {u.isSuspended && <span className="px-2 py-0.5 rounded-full bg-danger-soft text-danger text-[11px] font-medium">Suspended</span>}
                    </div>
                    <div className="text-xs text-text-faint mt-0.5">{u.email} · joined {new Date(u.createdAt).toLocaleDateString()}</div>
                  </div>
                  {u.role !== 'admin' && (
                    <button onClick={() => toggleSuspend(u.id, u.isSuspended)} className={`btn px-3 py-2 text-xs ${u.isSuspended ? 'btn-secondary' : 'btn-danger'}`}>
                      <Ban size={14} />{u.isSuspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'posts' && (
          <div className="space-y-3">
            {posts.map(p => (
              <div key={p.id} className="card p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-text-muted mb-1">@{p.author?.username} · {new Date(p.createdAt).toLocaleString()}</div>
                  <div className="text-sm text-text-primary whitespace-pre-wrap break-words line-clamp-3">{p.content || '[media]'}</div>
                  <div className="text-xs text-text-faint mt-2">{p._count?.likes||0} likes · {p._count?.replies||0} replies · {p._count?.reports||0} reports</div>
                </div>
                <button onClick={() => deletePost(p.id)} className="btn btn-danger px-3 py-2 text-xs shrink-0"><Trash2 size={14} />Delete</button>
              </div>
            ))}
          </div>
        )}

        {tab === 'audit' && (
          <div className="card overflow-hidden">
            <div className="divide-y divide-border/80">
              {actions.length === 0 ? <div className="p-6 text-sm text-text-muted text-center">Belum ada tindakan moderasi.</div> : actions.map(a => (
                <div key={a.id} className="p-4">
                  <div className="flex items-center gap-2 flex-wrap text-sm">
                    <span className="font-semibold text-text-primary">{a.actor?.displayName || a.actor?.username || 'Admin'}</span>
                    <span className="px-2 py-0.5 rounded-full bg-surface-muted text-text-secondary text-[11px] font-medium">{a.action}</span>
                    <span className="text-text-muted">{a.targetType}</span>
                  </div>
                  <div className="text-xs text-text-faint mt-1">{new Date(a.createdAt).toLocaleString()} {a.targetId ? `· ${a.targetId.slice(0,8)}` : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'warn' }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</div>
      <div className={`mt-2 text-2xl font-bold ${tone === 'warn' ? 'text-warning' : 'text-text-primary'}`}>{value}</div>
    </div>
  );
}

function Empty({ children }: any) { return <div className="card p-8 text-center text-sm text-text-muted">{children}</div>; }