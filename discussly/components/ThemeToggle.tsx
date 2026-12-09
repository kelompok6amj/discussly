'use client';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

/** Theme toggle per spec: sits at the bottom of the sidebar, above the user
 *  block. Toggles the `dark` class on <html> and persists the choice. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    const dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Ubah tema terang atau gelap"
      className={`flex items-center gap-3 rounded-lg border border-border px-2 py-2 font-label text-label-md text-text-secondary transition-colors duration-state-change hover:border-border-strong hover:text-text-primary ${className}`}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
      <span>{isDark ? 'Mode terang' : 'Mode gelap'}</span>
    </button>
  );
}
