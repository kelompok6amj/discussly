'use client';

import { useEffect, useState } from 'react';

type AnyObj = Record<string, any>;

function Stat({ label, value, sub }: { label: string; value: any; sub?: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]">
      <div className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value ?? 'Unavailable'}</div>
      {sub ? <div className="mt-1 text-xs text-[var(--text-secondary)]">{sub}</div> : null}
    </div>
  );
}

function Badge({ ok, text }: { ok: boolean | null; text: string }) {
  const cls = ok == null ? 'bg-gray-500/15 text-gray-400' : ok ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{text}</span>;
}

export default function InfrastructurePage() {
  const [data, setData] = useState<AnyObj | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setError('');
      const r = await fetch('/api/admin/infrastructure', { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Failed to load telemetry');
      setData(j);
    } catch (e: any) {
      setError(e.message || 'Failed to load telemetry');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);

  if (loading) return <div className="p-6 text-sm text-[var(--text-secondary)]">Loading infrastructure telemetry...</div>;
  if (error) return <div className="p-6"><div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm">{error}</div></div>;
  if (!data) return null;

  const cpu = data.overview?.cpu;
  const mem = data.overview?.memory;
  const disk = data.overview?.disk;
  const uptime = data.overview?.uptime;
  const services = data.services?.services || [];
  const hap = data.loadBalancing;
  const mc = data.caches?.memcached;
  const varnish = data.caches?.varnish;

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Infrastructure Command Center</h1>
          <p className="text-sm text-[var(--text-secondary)]">Real telemetry from allowlisted local sources. Unavailable metrics are shown as unavailable.</p>
        </div>
        <div className="text-xs text-[var(--text-secondary)]">Collected: {data.collectedAt ? new Date(data.collectedAt).toLocaleString() : 'Unavailable'}</div>
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Operations Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="CPU Load (1m)" value={cpu?.load1 != null ? cpu.load1.toFixed(2) : 'Unavailable'} sub={cpu?.cores ? `${cpu.cores} cores, est ${cpu.usagePercent ?? '?'}%` : undefined} />
          <Stat label="Memory" value={mem?.usedPercent != null ? `${mem.usedPercent}%` : 'Unavailable'} sub={mem?.total ? `${Math.round(mem.used/1024/1024/1024*10)/10} / ${Math.round(mem.total/1024/1024/1024*10)/10} GiB` : undefined} />
          <Stat label="Disk /" value={disk?.usedPercent != null ? `${disk.usedPercent}%` : 'Unavailable'} sub={disk?.totalBytes ? `${Math.round(disk.usedBytes/1024/1024/1024*10)/10} / ${Math.round(disk.totalBytes/1024/1024/1024*10)/10} GiB` : undefined} />
          <Stat label="Uptime" value={uptime?.seconds != null ? `${Math.floor(uptime.seconds/3600)}h` : 'Unavailable'} sub={data.host?.hostname ? `Host ${data.host.hostname}` : undefined} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Services</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {services.length ? services.map((s: any) => (
            <div key={s.name} className="rounded-lg border border-[var(--border)] p-3 bg-[var(--bg-secondary)] flex items-center justify-between gap-2">
              <span className="text-sm truncate">{s.name}</span>
              <Badge ok={!!s.active} text={s.status || 'unknown'} />
            </div>
          )) : <div className="text-sm text-[var(--text-secondary)]">Service telemetry unavailable</div>}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]">
          <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Load Balancing (HAProxy)</h2>
          {hap?.state === 'ok' ? (
            <div className="space-y-2 text-sm">
              {(hap.backends || []).map((b: any, i: number) => (
                <div key={i} className="flex items-center justify-between border-b border-[var(--border)]/50 pb-2 last:border-0 last:pb-0">
                  <div><div className="font-medium">{b.pxname}/{b.svname}</div><div className="text-xs text-[var(--text-secondary)]">sess {b.scur} · total {b.stot} · err {b.eresp + b.econ}</div></div>
                  <Badge ok={b.status === 'UP' || b.status === 'OPEN'} text={b.status || 'unknown'} />
                </div>
              ))}
              {!hap.backends?.length && <div className="text-[var(--text-secondary)]">No backend rows parsed. Raw stats available in API payload.</div>}
            </div>
          ) : <div className="text-sm text-[var(--text-secondary)]">HAProxy telemetry unavailable</div>}
        </div>

        <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]">
          <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Cache Intelligence</h2>
          <div className="space-y-3 text-sm">
            <div>
              <div className="font-medium mb-1">Varnish</div>
              {varnish?.state === 'ok' ? <div className="text-[var(--text-secondary)]">Hits {varnish.hits ?? 'n/a'} · Misses {varnish.misses ?? 'n/a'} · Hit ratio {varnish.hitRatio ?? 'n/a'}% · Objects {varnish.objects ?? 'n/a'}</div> : <div className="text-[var(--text-secondary)]">Unavailable</div>}
            </div>
            <div>
              <div className="font-medium mb-1">Memcached</div>
              {mc?.state === 'ok' ? <div className="text-[var(--text-secondary)]">Hits {mc.hits ?? 'n/a'} · Misses {mc.misses ?? 'n/a'} · Hit ratio {mc.hitRatio ?? 'n/a'}% · Evictions {mc.evictions ?? 'n/a'} · Bytes {mc.bytes ?? 'n/a'}</div> : <div className="text-[var(--text-secondary)]">Unavailable</div>}
            </div>
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]">
          <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Security & Reliability</h2>
          <div className="text-sm space-y-2 text-[var(--text-secondary)]">
            <div>WAF telemetry: <span className="text-[var(--text-primary)]">{data.security?.waf?.state || 'unavailable'}</span></div>
            <div>TLS telemetry: <span className="text-[var(--text-primary)]">{data.security?.tls?.state || 'unavailable'}</span></div>
            <div>Backup telemetry: <span className="text-[var(--text-primary)]">{data.backup?.state || 'unavailable'}</span></div>
            <div>Notes: {data.security?.waf?.note || data.backup?.note || 'Collectors pending integration'}</div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]">
          <h2 className="text-sm font-semibold mb-3 text-[var(--text-secondary)] uppercase tracking-wide">Limitations</h2>
          <ul className="text-sm text-[var(--text-secondary)] list-disc pl-5 space-y-1">
            {(data.limitations || []).map((l: string, i: number) => <li key={i}>{l}</li>)}
          </ul>
        </div>
      </section>
    </div>
  );
}
