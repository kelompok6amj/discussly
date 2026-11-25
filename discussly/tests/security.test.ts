import { describe, it, expect } from 'vitest';
import { rateLimit } from '@/lib/security';

describe('rateLimit', () => {
  it('allows requests under limit and blocks after limit', () => {
    const key = `test:${Date.now()}:${Math.random()}`;
    const a = rateLimit(key, 2, 60_000);
    const b = rateLimit(key, 2, 60_000);
    const c = rateLimit(key, 2, 60_000);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    expect(c.ok).toBe(false);
    expect(c.remaining).toBe(0);
    expect(c.resetAt).toBeGreaterThan(Date.now());
  });

  it('resets after window', async () => {
    const key = `test-reset:${Date.now()}:${Math.random()}`;
    expect(rateLimit(key, 1, 20).ok).toBe(true);
    expect(rateLimit(key, 1, 20).ok).toBe(false);
    await new Promise(r => setTimeout(r, 30));
    expect(rateLimit(key, 1, 20).ok).toBe(true);
  });
});
