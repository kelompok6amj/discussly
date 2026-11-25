import { NextRequest, NextResponse } from 'next/server';

type RateEntry = { count: number; resetAt: number };
const rateStore = new Map<string, RateEntry>();

function now() {
  return Date.now();
}

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim() || 'unknown';
  const xr = req.headers.get('x-real-ip');
  if (xr) return xr.trim();
  return 'unknown';
}

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; remaining: number; resetAt: number } {
  const t = now();
  const entry = rateStore.get(key);
  if (!entry || entry.resetAt <= t) {
    const resetAt = t + windowMs;
    rateStore.set(key, { count: 1, resetAt });
    return { ok: true, remaining: Math.max(0, limit - 1), resetAt };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, remaining: 0, resetAt: entry.resetAt };
  }
  return { ok: true, remaining: Math.max(0, limit - entry.count), resetAt: entry.resetAt };
}

export function rateLimitResponse(resetAt: number) {
  const retryAfter = Math.max(1, Math.ceil((resetAt - now()) / 1000));
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}

export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return null;

  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!host) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const allowedHosts = new Set(
    [host, process.env.APP_HOST, process.env.NEXT_PUBLIC_APP_HOST, 'localhost:3101', 'localhost:3102', 'localhost:3000']
      .filter(Boolean)
      .map((h) => String(h).toLowerCase())
  );

  if (origin) {
    try {
      const u = new URL(origin);
      if (!allowedHosts.has(u.host.toLowerCase())) {
        return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
      }
      return null;
    } catch {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }
  }

  // Fallback for non-browser or same-origin requests without Origin; require same-site/lax context via Sec-Fetch-Site when present.
  const secFetchSite = req.headers.get('sec-fetch-site');
  if (secFetchSite && !['same-origin', 'same-site', 'none'].includes(secFetchSite)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }
  return null;
}

export function noStore(res: NextResponse) {
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.headers.set('Pragma', 'no-cache');
  res.headers.set('Expires', '0');
  return res;
}

export function safeErrorMessage(err: unknown, fallback = 'Internal server error') {
  if (process.env.NODE_ENV !== 'production' && err instanceof Error) return err.message;
  return fallback;
}
