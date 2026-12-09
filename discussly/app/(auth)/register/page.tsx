'use client';
import React, { useState } from 'react';
import Link from 'next/link';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, displayName, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      window.dispatchEvent(new Event('auth-changed'));
      window.location.href = '/';
    } catch (err: any) {
      setError(err.message || 'Registration error');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <p className="font-mono text-mono-sm tabular-nums text-text-muted">Bulaksumur</p>
        <h1 className="mt-1 font-display text-display-lg text-text-primary">Daftar</h1>
        <p className="mt-1.5 font-body text-body-md text-text-secondary">
          Buat akun baru untuk mulai menulis utas dan mengikuti diskusi kampus UGM.
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="register-display-name" className="font-label text-label-md text-text-primary">Nama lengkap</label>
            <input
              id="register-display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="register-username" className="font-label text-label-md text-text-primary">Nama pengguna</label>
            <input
              id="register-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              className="input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="register-email" className="font-label text-label-md text-text-primary">Email</label>
            <input
              id="register-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="register-password" className="font-label text-label-md text-text-primary">Kata sandi</label>
            <input
              id="register-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
            <p className="font-body text-body-sm text-text-muted">Minimal 8 karakter.</p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full py-3"
          >
            {loading ? 'Membuat akun...' : 'Buat akun'}
          </button>
        </form>

        <p className="mt-5 text-center font-body text-body-sm text-text-secondary">
          Sudah punya akun?{' '}
          <Link href="/login" className="font-semibold text-text-primary hover:underline">
            Masuk di sini
          </Link>
        </p>

        <p className="mt-8 text-center font-body text-body-sm text-text-faint">© Discussly 2026 · Berdiskusi dengan bertanggung jawab</p>
      </div>
    </div>
  );
}
