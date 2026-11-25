'use client';
import React, { useState } from 'react';
import Link from 'next/link';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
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
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="w-full max-w-sm flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-text-primary text-background flex items-center justify-center font-black text-2xl tracking-tighter">
            @
          </div>
          <h1 className="text-xl font-bold text-text-primary">Log in with your Discussly account</h1>
          <p className="text-xs text-text-muted">Join conversations and discuss in threads</p>
        </div>

        {error && (
          <div className="text-xs text-danger font-medium bg-danger/10 p-3 rounded-xl text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            required
            placeholder="Username or email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full px-4 py-3 text-sm rounded-xl bg-surface-muted border border-border text-text-primary placeholder:text-text-muted outline-none focus:border-text-primary transition-colors"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 text-sm rounded-xl bg-surface-muted border border-border text-text-primary placeholder:text-text-muted outline-none focus:border-text-primary transition-colors"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 rounded-xl text-sm font-semibold bg-btn-primary text-btn-primary-text hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <div className="text-center text-xs text-text-secondary">
          Don't have an account?{' '}
          <Link href="/register" className="font-semibold text-text-primary hover:underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
