'use client';
import React, { useState, useEffect } from 'react';
import { Moon, Sun, Shield, Info } from 'lucide-react';

export default function SettingsPage() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsDark(localStorage.getItem('theme') === 'dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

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
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-border text-text-primary hover:bg-hover"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="p-4 rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary mb-1">
            <Info size={16} /> System Information
          </div>
          <div className="text-xs text-text-muted flex flex-col gap-1 mt-2">
            <div>Platform: <strong>Discussly v1.0.0</strong></div>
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
