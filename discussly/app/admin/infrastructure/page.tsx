'use client';

import { useEffect, useMemo, useState } from 'react';

type AnyObj = Record<string, any>;
const fmtBytes = (b?: number | null) => b == null ? 'Unavailable' : b >= 1073741824 ? `${(b/1073741824).toFixed(1)} GiB` : b >= 1048576 ? `${(b/1048576).toFixed(1)} MiB` : `${Math.round(b/1024)} KiB`;
const fmtNum = (v: any, suffix = '') => v == null ? 'Unavailable' : `${typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(1)) : v}${suffix}`;
const ageText = (iso?: string) => { if (!iso) return 'Unavailable'; const ms = Date.now() - new Date(iso).getTime(); if (isNaN(ms)) return 'Unavailable'; const s = Math.floor(ms/1000); if (s < 60) return `${s}s ago`; const m = Math.floor(s/60); if (m < 60) return `${m}m ago`; return `${Math.floor(m/60)}h ${m%60}m ago`; };

function stateCls(state?: string) {
  if (state === 'ok' || state === 'active' || state === 'UP' || state === 'OPEN') return 'bg-green-500/15 text-green-400 border-green-500/20';
  if (state === 'degraded') return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20';
  if (state === 'unavailable' || state === 'unknown' || state === 'stale') return 'bg-gray-500/15 text-gray-400 border-gray-500/20';
  return 'bg-red-500/15 text-red-400 border-red-500/20';
}
function Badge({ state, text }: { state?: string; text: string }) {
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${stateCls(state)}`}>{text}</span>;
}
function Card({ title, children, right }: { title: string; children: any; right?: any }) {
  return <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]"><div className="flex items-center justify-between gap-2 mb-3"><h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">{title}</h2>{right}</div>{children}</div>;
}
function Stat({ label, value, sub, state }: { label: string; value: any; sub?: string; state?: string }) {
  return <div className="rounded-xl border border-[var(--border)] p-4 bg-[var(--bg-secondary)]"><div className="flex items-center justify-between gap-2"><div className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">{label}</div>{state ? <Badge state={state} text={state} /> : null}</div><div className="mt-1 text-xl font-semibold">{value ?? 'Unavailable'}</div>{sub ? <div className="mt-1 text-xs text-[var(--text-secondary)]">{sub}</div> : null}</div>;
}
function Spark({ values, color = 'currentColor' }: { values: Array<number | null | undefined>; color?: string }) {
  const nums = values.filter((v): v is number => typeof v === 'number');
  if (nums.length < 2) return <div className="text-xs text-[var(--text-secondary)]">Insufficient history</div>;
  const max = Math.max(...nums, 1); const min = Math.min(...nums, 0); const range = max - min || 1;
  const w = 240; const h = 48; const pts = values.map((v, i) => {
    const x = (i / Math.max(values.length - 1, 1)) * w;
    const y = typeof v === 'number' ? h - ((v - min) / range) * h : null;
    return { x, y };
  });
  const d = pts.map((p, i) => p.y == null ? '' : `${i === 0 || pts[i-1].y == null ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-12"><path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" /></svg>;
}

export default function InfrastructurePage() {
  const [data, setData] = useState<AnyObj | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  async function load() {
    try {
      setError('');
      const r = await fetch('/api/admin/infrastructure', { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Failed to load telemetry');
      setData(j);
    } catch (e: any) { setError(e.message || 'Failed to load telemetry'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, []);

  const history = Array.isArray(data?.history) ? data.history : [];
  const histCpu = useMemo(() => history.map((h: any) => h.cpu), [history]);
  const histMem = useMemo(() => history.map((h: any) => h.mem), [history]);
  const histVar = useMemo(() => history.map((h: any) => h.varnishHit), [history]);

  if (loading) return <div className="p-6 text-sm text-[var(--text-secondary)]">Loading infrastructure telemetry...</div>;
  if (error) return <div className="p-6"><div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm">{error}</div></div>;
  if (!data) return null;

  const cpu = data.overview?.cpu; const mem = data.overview?.memory; const disk = data.overview?.disk; const uptime = data.overview?.uptime;
  const services = data.services?.data?.services || data.services?.services || [];
  const hap = data.loadBalancing; const varnish = data.caches?.varnish; const mc = data.caches?.memcached;
  const pg = data.database; const waf = data.security?.waf; const tls = data.security?.tls; const exposure = data.security?.exposure; const backup = data.backup;
  const arch = data.architecture || [];
  const selectedNode = arch.find((n: any) => n.id === selected);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Infrastructure Command Center</h1>
          <p className="text-sm text-[var(--text-secondary)]">Real read-only telemetry. Unavailable/stale metrics are explicit. No synthetic values.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge state={data.overall} text={`Overall: ${data.overall || 'unknown'}`} />
            <Badge state={data.stale ? 'degraded' : 'ok'} text={data.stale ? 'Stale snapshot' : (data.source === 'snapshot' ? 'Snapshot' : 'Live')} />
            {data.snapshotAgeMs != null ? <span className="text-[11px] text-[var(--text-secondary)] self-center">Snapshot age: {Math.round(data.snapshotAgeMs/1000)}s</span> : null}
          </div>
        </div>
        <div className="text-right text-xs text-[var(--text-secondary)]">
          <div>Collected: {data.collectedAt ? new Date(data.collectedAt).toLocaleString() : 'Unavailable'}</div>
          <div>Freshness: {ageText(data.collectedAt)}</div>
          <div>Host: {data.host?.hostname || 'unknown'} ({data.host?.platform || '?'}/{data.host?.arch || '?'})</div>
        </div>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="CPU usage" value={cpu?.data?.usagePercent != null ? `${fmtNum(cpu.data.usagePercent)}%` : cpu?.data?.load1 != null ? `L ${cpu.data.load1.toFixed(2)}` : 'Unavailable'} sub={`${fmtNum(cpu?.data?.cores)} cores · load ${fmtNum(cpu?.data?.load1)} · ${cpu?.data?.sampled ? 'sampled' : 'load est.'}`} state={cpu?.state} />
        <Stat label="Memory" value={mem?.data?.usedPercent != null ? `${fmtNum(mem.data.usedPercent)}%` : 'Unavailable'} sub={mem?.data?.total ? `${fmtBytes(mem.data.used)} / ${fmtBytes(mem.data.total)}` : undefined} state={mem?.state} />
        <Stat label="Disk /" value={disk?.data?.usedPercent != null ? `${fmtNum(disk.data.usedPercent)}%` : 'Unavailable'} sub={disk?.data?.totalBytes ? `${fmtBytes(disk.data.usedBytes)} / ${fmtBytes(disk.data.totalBytes)}` : undefined} state={disk?.state} />
        <Stat label="Uptime" value={uptime?.data?.seconds != null ? `${Math.floor(uptime.data.seconds/3600)}h ${Math.floor((uptime.data.seconds%3600)/60)}m` : 'Unavailable'} sub="Host uptime" state={uptime?.state} />
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <Card title="Service Status" right={<Badge state={data.services?.state} text={data.services?.state || 'unknown'} />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {services.length ? services.map((s: any) => (
              <div key={s.name} className="rounded-lg border border-[var(--border)] p-2 flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{s.name}</span><Badge state={s.active ? 'ok' : 'error'} text={s.status || 'unknown'} />
              </div>
            )) : <div className="text-sm text-[var(--text-secondary)]">{data.services?.note || 'Service telemetry unavailable'}</div>}
          </div>
        </Card>

        <Card title="Infrastructure Topology" right={<span className="text-[11px] text-[var(--text-secondary)]">click for details</span>}>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {arch.map((n: any) => (
              <button key={n.id} onClick={() => setSelected(n.id === selected ? null : n.id)} className={`text-left rounded-lg border p-2 transition-colors ${selected === n.id ? 'border-blue-500/50 bg-blue-500/5' : 'border-[var(--border)] hover:bg-[var(--bg-primary)]'}`}>
                <div className="flex items-center justify-between gap-2"><span className="font-medium truncate">{n.label}</span><Badge state={n.status === 'active' ? 'ok' : n.status} text={n.status} /></div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1 truncate">{n.note}</div>
              </button>
            ))}
          </div>
          {selectedNode && (
            <div className="mt-3 rounded-lg border border-blue-500/30 bg-blue-500/5 p-3 text-sm">
              <div className="flex items-center justify-between"><div className="font-medium">{selectedNode.label}</div><Badge state={selectedNode.status === 'active' ? 'ok' : selectedNode.status} text={selectedNode.status} /></div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">{selectedNode.note}</div>
              <div className="text-xs text-[var(--text-secondary)] mt-2">Last collected: {ageText(data.collectedAt)}. Dependencies and detailed metrics shown in related panels. Logical redundancy only on single host.</div>
            </div>
          )}
        </Card>

        <Card title="Recent Trends" right={<span className="text-[11px] text-[var(--text-secondary)]">{history.length} samples</span>}>
          <div className="space-y-3">
            <div><div className="text-xs text-[var(--text-secondary)] mb-1">CPU usage %</div><Spark values={histCpu} color="#60a5fa" /></div>
            <div><div className="text-xs text-[var(--text-secondary)] mb-1">Memory %</div><Spark values={histMem} color="#a78bfa" /></div>
            <div><div className="text-xs text-[var(--text-secondary)] mb-1">Varnish hit %</div><Spark values={histVar} color="#34d399" /></div>
          </div>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <Card title="Load Balancing (HAProxy)" right={<Badge state={hap?.state} text={hap?.state || 'unknown'} />}>
          {hap?.data?.backends?.length ? <div className="space-y-2 text-sm">{hap.data.backends.map((b: any, i: number) => (
            <div key={i} className="flex items-center justify-between border-b border-[var(--border)]/40 pb-2 last:border-0 last:pb-0">
              <div><div className="font-medium">{b.svname}</div><div className="text-xs text-[var(--text-secondary)]">sess {fmtNum(b.scur)} · total {fmtNum(b.stot)} · rate {fmtNum(b.rate)}/s · errors {Number(b.eresp||0)+Number(b.econ||0)+Number(b.ereq||0)}</div></div>
              <Badge state={b.status === 'UP' ? 'ok' : b.status === 'DOWN' ? 'error' : 'degraded'} text={b.status || 'unknown'} />
            </div>
          ))}{hap.data.backendSummary ? <div className="text-xs text-[var(--text-secondary)]">Backend summary: {hap.data.backendSummary.status} · total {fmtNum(hap.data.backendSummary.stot)}</div> : null}</div>
          : <div className="text-sm text-[var(--text-secondary)]">{hap?.note || 'HAProxy telemetry unavailable'}</div>}
        </Card>

        <Card title="Cache Intelligence" right={<div className="flex gap-1"><Badge state={varnish?.state} text={`Varnish ${varnish?.state || 'n/a'}`} /><Badge state={mc?.state} text={`Memcached ${mc?.state || 'n/a'}`} /></div>}>
          <div className="space-y-3 text-sm">
            <div><div className="font-medium">Varnish</div><div className="text-[var(--text-secondary)]">{varnish?.state === 'ok' ? `Hits ${fmtNum(varnish.data?.hits)} · Misses ${fmtNum(varnish.data?.misses)} · Hit ratio ${fmtNum(varnish.data?.hitRatio,'%')} · Objects ${fmtNum(varnish.data?.objects)}` : varnish?.note || 'Unavailable'}</div></div>
            <div><div className="font-medium">Memcached</div><div className="text-[var(--text-secondary)]">{mc?.state === 'ok' ? `Hits ${fmtNum(mc.data?.hits)} · Misses ${fmtNum(mc.data?.misses)} · Hit ratio ${fmtNum(mc.data?.hitRatio,'%')} · Evictions ${fmtNum(mc.data?.evictions)} · ${fmtBytes(mc.data?.bytes)} / ${fmtBytes(mc.data?.limitMaxbytes)}` : mc?.note || 'Unavailable'}</div></div>
          </div>
        </Card>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <Card title="Database" right={<Badge state={pg?.state} text={pg?.state || 'unknown'} />}>
          <div className="text-sm text-[var(--text-secondary)] space-y-1">
            <div>Ready: <span className="text-[var(--text-primary)]">{String(pg?.data?.ready ?? 'unknown')}</span></div>
            <div>Connections: <span className="text-[var(--text-primary)]">{fmtNum(pg?.data?.connections)}</span></div>
            <div>Active: <span className="text-[var(--text-primary)]">{fmtNum(pg?.data?.active)}</span></div>
            {pg?.note ? <div className="text-xs">{pg.note}</div> : null}
          </div>
        </Card>
        <Card title="Security" right={<Badge state={waf?.state === 'ok' && tls?.state === 'ok' ? 'ok' : 'degraded'} text="security" />}>
          <div className="text-sm text-[var(--text-secondary)] space-y-1">
            <div>WAF: <Badge state={waf?.state} text={waf?.data?.mode || waf?.state || 'unavailable'} /></div>
            <div>TLS: <Badge state={tls?.state} text={tls?.data?.daysRemaining != null ? `${tls.data.daysRemaining} days left` : tls?.state || 'unavailable'} /></div>
            <div className="text-xs break-all">{tls?.data?.subject || tls?.note || ''}</div>
            <div className="text-xs">Public listeners: {fmtNum(exposure?.data?.publicListenerCount)}</div>
            {waf?.note ? <div className="text-xs">{waf.note}</div> : null}
          </div>
        </Card>
        <Card title="Backup / Reliability" right={<Badge state={backup?.state} text={backup?.state || 'unknown'} />}>
          <div className="text-sm text-[var(--text-secondary)] space-y-1">
            <div>Last backup: <span className="text-[var(--text-primary)]">{backup?.data?.lastBackup ? new Date(backup.data.lastBackup).toLocaleString() : 'Unavailable'}</span></div>
            <div>Age: <span className="text-[var(--text-primary)]">{fmtNum(backup?.data?.ageHours, 'h')}</span></div>
            <div>Latest size: <span className="text-[var(--text-primary)]">{fmtBytes(backup?.data?.latestSizeBytes)}</span></div>
            <div className="text-xs">{backup?.note || 'Restore verification requires isolated drill evidence.'}</div>
          </div>
        </Card>
      </section>

      <section>
        <Card title="Limitations / Truthfulness">
          <ul className="text-sm text-[var(--text-secondary)] list-disc pl-5 space-y-1">
            {(data.limitations || []).map((l: string, i: number) => <li key={i}>{l}</li>)}
          </ul>
        </Card>
      </section>
    </div>
  );
}
