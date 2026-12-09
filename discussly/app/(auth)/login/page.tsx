'use client';
import React, { useState } from 'react';
import Link from 'next/link';

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  );
}

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      window.dispatchEvent(new Event('auth-changed'));
      window.location.href = '/';
    } catch (err: any) {
      setError(err.message || 'Login error');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[440px]">
        <p className="font-mono text-mono-sm tabular-nums text-text-muted">Bulaksumur</p>
        <h1 className="mt-1 font-display text-display-lg text-text-primary">Masuk</h1>
        <p className="mt-1.5 font-body text-body-md text-text-secondary">
          Gunakan akun Discussly atau email institusi kamu untuk bergabung dalam diskusi.
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-lg bg-surface-muted px-3 py-2.5 text-sm text-text-secondary">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-identifier" className="font-label text-label-md text-text-primary">Nama pengguna atau email</label>
            <input
              id="login-identifier"
              type="text"
              required
              placeholder="nama@mail.ugm.ac.id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="font-label text-label-md text-text-primary">Kata sandi</label>
              <button type="button" onClick={() => setInfo('Reset kata sandi belum tersedia. Silakan hubungi admin Discussly untuk bantuan.')} className="font-body text-body-sm text-accent-text hover:underline">
                Lupa kata sandi?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              required
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full py-3"
          >
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="font-mono text-mono-sm text-text-muted">atau</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => setInfo('Masuk dengan UGM (Google) belum tersedia. Silakan masuk dengan akun Discussly.')}
          className="btn btn-secondary w-full py-3"
        >
          <GoogleG />
          Masuk dengan UGM (Google)
        </button>

        <p className="mt-5 text-center font-body text-body-sm text-text-secondary">
          Belum punya akun?{' '}
          <Link href="/register" className="font-semibold text-text-primary hover:underline">
            Daftar akun baru
          </Link>
        </p>

        <p className="mt-8 text-center font-body text-body-sm text-text-faint">© Discussly 2026 · Berdiskusi dengan bertanggung jawab</p>
      </div>
    </div>
  );
}
