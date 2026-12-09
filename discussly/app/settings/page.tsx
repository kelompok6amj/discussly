'use client';
import React, { useEffect, useState } from 'react';
import { Moon, Sun, Lock, Monitor, Shield, LogOut, Trash2, User } from 'lucide-react';

export default function SettingsPage() {
  const [isDark, setIsDark] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    const dark = localStorage.getItem('theme') === 'dark' || (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDark(dark);
    fetch('/api/auth/me', { cache: 'no-store' }).then(r => r.json()).then(d => setMe(d.user || null)).catch(() => {});
    loadSessions();
  }, []);

  const loadSessions = async () => {
    const r = await fetch('/api/auth/sessions', { cache: 'no-store' });
    if (r.ok) { const d = await r.json(); setSessions(d.sessions || []); }
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  async function changePassword(e: React.FormEvent) {
    e.preventDefault(); setPwMsg(''); setPwErr(''); setSaving(true);
    const r = await fetch('/api/auth/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
    const d = await r.json().catch(() => ({}));
    setSaving(false);
    if (!r.ok) { setPwErr(d.error || 'Failed to change password'); return; }
    setPwMsg('Password changed. Other sessions were signed out.');
    setCurrentPassword(''); setNewPassword('');
    loadSessions();
  }

  const revokeSession = async (sessionId: string) => {
    await fetch('/api/auth/sessions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId }) });
    loadSessions();
  };

  const revokeOthers = async () => {
    await fetch('/api/auth/sessions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ allExceptCurrent: true }) });
    loadSessions();
  };

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 border-b border-border bg-background px-4 sm:px-5 py-4">
        <h1 className="font-display text-headline-lg text-text-primary">Pengaturan</h1>
        <p className="font-body text-body-md text-text-muted">Akun, tampilan, dan keamanan</p>
      </div>

      <div className="p-4 sm:p-5 space-y-4 max-w-3xl">
        <section className="card p-5">
          <div className="flex items-center gap-2 font-label text-label-md text-text-primary mb-1"><User size={16} />Akun</div>
          <p className="text-sm text-text-muted mb-4">Manage your profile and account preferences.</p>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-border/60"><span className="text-text-muted">Masuk sebagai</span><span className="font-medium text-text-primary">{me ? `@${me.username}` : 'Belum diisi'}</span></div>
            <div className="flex justify-between py-2 border-b border-border/60"><span className="text-text-muted">Email</span><span className="font-medium text-text-primary">{me?.email || 'Belum diisi'}</span></div>
            <div className="flex justify-between py-2"><span className="text-text-muted">Peran</span><span className="font-medium text-text-primary capitalize">{me?.role || 'Belum diisi'}</span></div>
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-label text-label-md text-text-primary mb-1">{isDark ? <Moon size={16} /> : <Sun size={16} />}Tampilan</div>
              <p className="text-sm text-text-muted">Pilih mode terang atau gelap. Pilihanmu disimpan di perangkat ini.</p>
            </div>
            <button onClick={toggleTheme} className="btn btn-secondary px-4 py-2">
              {isDark ? <Sun size={15} /> : <Moon size={15} />}{isDark ? 'Light' : 'Dark'}
            </button>
          </div>
        </section>

        <form onSubmit={changePassword} className="card p-5 space-y-3">
          <div className="flex items-center gap-2 font-label text-label-md text-text-primary"><Lock size={16} />Ubah kata sandi</div>
          <p className="text-sm text-text-muted">Gunakan kata sandi yang kuat, minimal 8 karakter. Sesi lain akan dikeluarkan.</p>
          {pwErr && <div className="text-sm text-danger bg-danger-soft px-3 py-2 rounded-xl">{pwErr}</div>}
          {pwMsg && <div className="text-sm text-success bg-success-soft px-3 py-2 rounded-xl">{pwMsg}</div>}
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Kata sandi saat ini" className="input" autoComplete="current-password" />
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Kata sandi baru (8+ karakter)" className="input" autoComplete="new-password" />
          <button disabled={saving} className="btn btn-primary w-fit">{saving ? 'Menyimpan...' : 'Perbarui kata sandi'}</button>
        </form>

        <section className="card p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2 font-label text-label-md text-text-primary"><Shield size={16} />Sesi aktif</div>
              <p className="text-sm text-text-muted">Perangkat yang sedang masuk ke akunmu.</p>
            </div>
            {sessions.length > 1 && <button onClick={revokeOthers} className="btn btn-secondary px-3 py-2 text-xs">Keluar dari perangkat lain</button>}
          </div>
          <div className="space-y-2">
            {sessions.length === 0 ? <div className="text-sm text-text-muted">Tidak ada sesi aktif.</div> : sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between gap-3 py-2 border-b border-border/60 last:border-0">
                <div>
                  <div className="text-sm text-text-primary font-medium">{s.current ? 'Sesi saat ini' : 'Sesi'}</div>
                  <div className="text-xs text-text-muted">Dibuat {new Date(s.createdAt).toLocaleString()} · Berakhir {new Date(s.expiresAt).toLocaleDateString()}</div>
                </div>
                {!s.current && <button onClick={() => revokeSession(s.id)} className="btn btn-danger px-3 py-1.5 text-xs"><LogOut size={13} />Cabut</button>}
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-2 font-label text-label-md text-text-primary mb-1"><Monitor size={16} />Platform</div>
          <div className="text-sm text-text-muted space-y-1 mt-3">
            <div>Discussly <strong className="text-text-primary">v2.0.0-rc</strong></div>
            <div className="text-xs">Dibangun untuk diskusi yang bermakna. Detail infrastruktur tersedia di Admin &gt; Infrastruktur.</div>
          </div>
        </section>
      </div>
    </div>
  );
}