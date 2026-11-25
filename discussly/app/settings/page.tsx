'use client';
import React, { useState, useEffect } from 'react';
import { Moon, Sun, Info, Lock } from 'lucide-react';

export default function SettingsPage() {
  const [isDark, setIsDark] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') setIsDark(localStorage.getItem('theme') === 'dark');
  }, []);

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
  }

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border flex items-center px-4 h-12">
        <h1 className="font-bold text-sm text-text-primary">Settings</h1>
      </div>

      <div className="p-4 flex flex-col gap-4">
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-text-primary">Appearance</div>
            <div className="text-xs text-text-muted">Toggle between Light and Dark mode</div>
          </div>
          <button onClick={toggleTheme} className="p-2 rounded-xl border border-border text-text-primary hover:bg-hover">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <form onSubmit={changePassword} className="p-4 rounded-xl border border-border bg-surface flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary"><Lock size={16} /> Change password</div>
          <p className="text-xs text-text-muted">Changing your password signs out other sessions.</p>
          {pwErr && <div className="text-xs text-red-500">{pwErr}</div>}
          {pwMsg && <div className="text-xs text-green-600">{pwMsg}</div>}
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className="px-3 py-2 rounded-lg border border-border bg-bg text-sm text-text-primary" />
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (8+ chars)" className="px-3 py-2 rounded-lg border border-border bg-bg text-sm text-text-primary" />
          <button disabled={saving} className="self-start px-3 py-2 rounded-lg bg-text-primary text-surface text-sm font-semibold disabled:opacity-50">{saving ? 'Saving...' : 'Update password'}</button>
        </form>

        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1"><Info size={16} /> System Information</div>
          <div className="text-xs text-text-muted flex flex-col gap-1 mt-2">
            <div>Platform: <strong>Discussly v2.0.0-rc</strong></div>
            <div>Runtime: <strong>Ubuntu 24.04 LTS</strong></div>
            <div>Database: <strong>PostgreSQL 16</strong></div>
            <div>Reverse Proxy Cache: <strong>Varnish 7</strong></div>
            <div>Application Cache: <strong>Memcached</strong></div>
            <div>Web Server / WAF: <strong>Apache 2.4 & ModSecurity CRS</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}
