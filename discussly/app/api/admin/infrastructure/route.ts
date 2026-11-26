import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import fs from 'fs/promises';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';

const execFileAsync = promisify(execFile);

type MetricState = 'ok' | 'degraded' | 'unavailable' | 'stale' | 'error';
type Metric<T = any> = { state: MetricState; collectedAt: string; data?: T; note?: string };

const nowIso = () => new Date().toISOString();
const ok = <T,>(data: T, note?: string): Metric<T> => ({ state: 'ok', collectedAt: nowIso(), data, note });
const unavailable = (note: string): Metric => ({ state: 'unavailable', collectedAt: nowIso(), note });
const degraded = <T,>(data: T, note: string): Metric<T> => ({ state: 'degraded', collectedAt: nowIso(), data, note });

async function run(cmd: string, args: string[], timeout = 2500): Promise<{ ok: boolean; out: string; err: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, { timeout, windowsHide: true, maxBuffer: 1024 * 1024 });
    return { ok: true, out: String(stdout || ''), err: String(stderr || '') };
  } catch (e: any) {
    return { ok: false, out: String(e?.stdout || ''), err: String(e?.stderr || e?.message || 'error') };
  }
}
async function readFileSafe(p: string) { try { return await fs.readFile(p, 'utf8'); } catch { return null; } }

async function sampleCpuPercent(): Promise<number | null> {
  try {
    if (process.platform !== 'linux') return null;
    const read = async () => {
      const txt = await fs.readFile('/proc/stat', 'utf8');
      const line = txt.split(/\r?\n/).find(l => l.startsWith('cpu '));
      if (!line) return null;
      const p = line.trim().split(/\s+/).slice(1).map(Number);
      const idle = (p[3] || 0) + (p[4] || 0);
      const total = p.reduce((a, b) => a + b, 0);
      return { idle, total };
    };
    const a = await read();
    await new Promise(r => setTimeout(r, 250));
    const b = await read();
    if (!a || !b || b.total === a.total) return null;
    const pct = ((b.total - a.total - (b.idle - a.idle)) / (b.total - a.total)) * 100;
    return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
  } catch { return null; }
}

async function getCpu(): Promise<Metric> {
  try {
    const load = os.loadavg(); const cores = os.cpus()?.length || 0;
    const sampled = await sampleCpuPercent();
    const usagePercent = sampled ?? (cores ? Math.min(100, Math.round((load[0] / cores) * 1000) / 10) : null);
    return ok({ load1: load[0], load5: load[1], load15: load[2], cores, usagePercent, sampled: sampled != null, method: sampled != null ? 'proc_stat_delta' : 'loadavg_estimate' });
  } catch { return unavailable('CPU metrics unavailable'); }
}

async function getMemory(): Promise<Metric> {
  try {
    const total = os.totalmem(); const free = os.freemem(); const used = total - free;
    let swapTotal: number | null = null, swapFree: number | null = null;
    const meminfo = await readFileSafe('/proc/meminfo');
    if (meminfo) {
      const get = (k: string) => { const m = meminfo.match(new RegExp(`^${k}:\\s+(\\d+)\\s+kB`, 'm')); return m ? Number(m[1]) * 1024 : null; };
      swapTotal = get('SwapTotal'); swapFree = get('SwapFree');
    }
    return ok({ total, used, free, usedPercent: total ? Math.round((used / total) * 1000) / 10 : null, swapTotal, swapUsed: swapTotal != null && swapFree != null ? swapTotal - swapFree : null });
  } catch { return unavailable('Memory metrics unavailable'); }
}

async function getDisk(): Promise<Metric> {
  const df = await run('df', ['-P', '/']);
  if (!df.ok) return unavailable('Disk metrics unavailable');
  const lines = df.out.trim().split(/\r?\n/); const last = lines[lines.length - 1] || ''; const parts = last.split(/\s+/);
  if (parts.length < 6) return unavailable('Disk metrics parse failed');
  const totalKb = Number(parts[1]), usedKb = Number(parts[2]), availKb = Number(parts[3]);
  const usedPercent = Number(String(parts[4]).replace('%', ''));
  return ok({ totalBytes: totalKb * 1024, usedBytes: usedKb * 1024, availBytes: availKb * 1024, usedPercent });
}

async function getUptime(): Promise<Metric> {
  try { return ok({ seconds: Math.floor(os.uptime()) }); } catch { return unavailable('Uptime unavailable'); }
}

const SERVICE_NAMES = ['haproxy','apache2','varnish','memcached','postgresql','named','netdata','ufw','discussly-app-a','discussly-app-b'];
async function getServices(): Promise<Metric> {
  const r = await run('systemctl', ['is-active', ...SERVICE_NAMES]);
  if (!r.ok && !r.out.trim()) return unavailable('systemctl unavailable or not permitted');
  const statuses = r.out.trim().split(/\r?\n/).filter(Boolean);
  const services = SERVICE_NAMES.map((name, i) => ({ name, active: statuses[i] === 'active', status: statuses[i] || 'unknown' }));
  const unhealthy = services.filter(s => !s.active);
  return unhealthy.length ? degraded({ services, healthy: services.length - unhealthy.length, unhealthy: unhealthy.length }, `${unhealthy.length} service(s) not active`) : ok({ services, healthy: services.length, unhealthy: 0 });
}

async function getHaproxy(): Promise<Metric> {
  if (process.env.INFRA_ALLOW_LIVE_PRIVILEGED !== '1') return unavailable('HAProxy live socket collection disabled; use approved telemetry collector snapshot');
  const r = await run('bash', ['-lc', 'echo "show stat" | socat stdio /run/haproxy/admin.sock 2>/dev/null | head -n 200']);
  if (!r.ok || !r.out.trim()) return unavailable('HAProxy stats unavailable (socket permission or socat missing)');
  const lines = r.out.trim().split(/\r?\n/).filter(l => l && !l.startsWith('#'));
  const rows = lines.map(line => line.split(',')).map(c => ({ pxname:c[0], svname:c[1], scur:Number(c[4]||0), stot:Number(c[7]||0), bin:Number(c[8]||0), bout:Number(c[9]||0), ereq:Number(c[12]||0), econ:Number(c[13]||0), eresp:Number(c[14]||0), status:c[17]||'UNKNOWN', checkStatus:c[36]||'', lastchg:Number(c[23]||0), downtime:Number(c[24]||0), rate:Number(c[33]||0) }));
  const backends = rows.filter(r => r.pxname === 'apache_cluster' && r.svname !== 'BACKEND' && r.svname !== 'FRONTEND');
  const backendSummary = rows.filter(r => r.pxname === 'apache_cluster' && r.svname === 'BACKEND')[0] || null;
  return ok({ backends, backendSummary, frontends: rows.filter(r => r.svname === 'FRONTEND').map(r => ({ name: r.pxname, status: r.status, scur: r.scur, stot: r.stot, rate: r.rate, ereq: r.ereq })) });
}

async function getVarnish(): Promise<Metric> {
  if (process.env.INFRA_ALLOW_LIVE_PRIVILEGED !== '1') return unavailable('Varnish live collection disabled; use approved telemetry collector snapshot');
  const r = await run('bash', ['-lc', 'varnishstat -1 2>/dev/null | egrep "MAIN.cache_hit|MAIN.cache_miss|MAIN.client_req|MAIN.n_object|MAIN.uptime|MAIN.threads|SMA.s0.g_bytes|SMA.s0.g_space" | head -n 60']);
  if (!r.ok || !r.out.trim()) return unavailable('varnishstat unavailable (permission or not installed)');
  const stats: Record<string, number> = {};
  for (const line of r.out.split(/\r?\n/)) { const p = line.trim().split(/\s+/); if (p.length >= 2) stats[p[0]] = Number(p[1]); }
  const hits = stats['MAIN.cache_hit'] ?? null; const misses = stats['MAIN.cache_miss'] ?? null;
  const total = hits != null && misses != null ? hits + misses : null;
  return ok({ hits, misses, hitRatio: total && total > 0 ? Math.round((hits! / total) * 1000) / 10 : null, clientReq: stats['MAIN.client_req'] ?? null, objects: stats['MAIN.n_object'] ?? null, uptime: stats['MAIN.uptime'] ?? null, smaBytes: stats['SMA.s0.g_bytes'] ?? null, smaSpace: stats['SMA.s0.g_space'] ?? null });
}

async function getMemcached(): Promise<Metric> {
  const r = await run('bash', ['-lc', 'printf "stats\\nquit\\n" | nc -w 2 127.0.0.1 11211 2>/dev/null | head -n 120']);
  if (!r.ok || !r.out.trim()) return unavailable('Memcached stats unavailable (nc missing or service down)');
  const stats: Record<string, string> = {};
  for (const line of r.out.split(/\r?\n/)) { const m = line.match(/^STAT\s+(\S+)\s+(.*)$/); if (m) stats[m[1]] = m[2]; }
  const get = (k: string) => stats[k] !== undefined ? Number(stats[k]) : null;
  const hits = get('get_hits'); const misses = get('get_misses'); const total = hits != null && misses != null ? hits + misses : null;
  return ok({ hits, misses, hitRatio: total && total > 0 ? Math.round((hits! / total) * 1000) / 10 : null, bytes: get('bytes'), limitMaxbytes: get('limit_maxbytes'), evictions: get('evictions'), currConnections: get('curr_connections'), uptime: get('uptime'), version: stats['version'] || null });
}

async function getPostgres(): Promise<Metric> {
  const ready = await run('pg_isready', ['-h', '127.0.0.1', '-p', '5432']);
  if (!ready.ok) return unavailable('pg_isready unavailable or PostgreSQL not reachable');
  // Best-effort connection count via local psql as app user unlikely; report readiness only if query fails.
  const q = await run('bash', ['-lc', 'psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -t -c "SELECT count(*), count(*) FILTER (WHERE state=\'active\') FROM pg_stat_activity;" 2>/dev/null | head -1']);
  if (q.ok && q.out.trim()) {
    const m = q.out.match(/(\d+)\s*\|\s*(\d+)/);
    if (m) return ok({ ready: true, connections: Number(m[1]), active: Number(m[2]), note: 'Connection stats via local query' });
  }
  return degraded({ ready: true, connections: null, active: null }, 'PostgreSQL reachable; detailed stats require authorized collector');
}

async function getTls(): Promise<Metric> {
  const certPath = '/etc/ssl/discussly/discussly.pem';
  const r = await run('openssl', ['x509', '-in', certPath, '-noout', '-subject', '-issuer', '-enddate']);
  if (!r.ok || !r.out.trim()) return unavailable('TLS cert metadata unavailable');
  const subject = r.out.match(/subject=(.*)/)?.[1]?.trim() || null;
  const issuer = r.out.match(/issuer=(.*)/)?.[1]?.trim() || null;
  const end = r.out.match(/notAfter=(.*)/)?.[1]?.trim() || null;
  const endDate = end ? new Date(end) : null;
  const daysRemaining = endDate && !isNaN(endDate.getTime()) ? Math.floor((endDate.getTime() - Date.now()) / 86400000) : null;
  const state: MetricState = daysRemaining == null ? 'unavailable' : daysRemaining < 0 ? 'error' : daysRemaining < 14 ? 'degraded' : 'ok';
  return { state, collectedAt: nowIso(), data: { subject, issuer, notAfter: end, daysRemaining, path: certPath } };
}

async function getBackup(): Promise<Metric> {
  const dir = '/var/backups/discussly';
  const r = await run('bash', ['-lc', `ls -1t ${dir} 2>/dev/null | head -10`]);
  if (!r.ok) return unavailable('Backup directory not readable');
  const files = r.out.trim().split(/\r?\n/).filter(Boolean);
  if (!files.length) return degraded({ dir, files: [], lastBackup: null, ageHours: null }, 'No backup files found');
  const stat = await run('bash', ['-lc', `stat -c '%Y %n %s' ${dir}/${files[0]} 2>/dev/null | head -1`]);
  let lastBackup: string | null = null; let ageHours: number | null = null; let sizeBytes: number | null = null;
  if (stat.ok && stat.out.trim()) {
    const [epoch, name, size] = stat.out.trim().split(/\s+/);
    const ts = Number(epoch) * 1000;
    if (!isNaN(ts)) { lastBackup = new Date(ts).toISOString(); ageHours = Math.round(((Date.now() - ts) / 3600000) * 10) / 10; }
    if (size) sizeBytes = Number(size);
  }
  const state: MetricState = ageHours == null ? 'degraded' : ageHours > 48 ? 'degraded' : 'ok';
  return { state, collectedAt: nowIso(), data: { dir, files: files.slice(0, 5), lastBackup, ageHours, latestSizeBytes: sizeBytes }, note: ageHours != null && ageHours > 48 ? 'Backup older than 48h' : undefined };
}

async function getWaf(): Promise<Metric> {
  // Best-effort: read SecRuleEngine from known site configs (may require root; report unavailable if not readable)
  const r = await run('bash', ['-lc', "grep -Rhs 'SecRuleEngine' /etc/apache2/sites-enabled/ 2>/dev/null | head -5"]);
  if (!r.ok || !r.out.trim()) return unavailable('WAF mode unreadable by app user; requires authorized collector');
  const modes = r.out.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const mode = modes.includes('SecRuleEngine On') ? 'On' : modes.includes('SecRuleEngine DetectionOnly') ? 'DetectionOnly' : modes[0] || 'unknown';
  return { state: mode === 'On' ? 'ok' : 'degraded', collectedAt: nowIso(), data: { mode, sources: modes }, note: mode !== 'On' ? 'ModSecurity not in blocking mode' : undefined };
}

async function getExposure(): Promise<Metric> {
  const ss = await run('bash', ['-lc', "ss -lntH 2>/dev/null | awk '{print $4}' | head -40"]);
  if (!ss.ok) return unavailable('Socket inspection unavailable');
  const listeners = ss.out.trim().split(/\r?\n/).filter(Boolean);
  const publicPorts = listeners.filter(a => /^(0\.0\.0\.0|\[::\]|\*:):(80|443|22|53)$/.test(a) || a.endsWith(':80') || a.endsWith(':443') || a.endsWith(':22') || a.endsWith(':53'));
  return ok({ listeners: listeners.slice(0, 30), publicListenerCount: publicPorts.length, note: 'Best-effort from ss; verify with UFW and firewall policy' });
}

function buildArchitecture(services: Metric) {
  const statusMap: Record<string, string> = {};
  for (const s of (services.data?.services || [])) statusMap[s.name] = s.status;
  const st = (name: string) => statusMap[name] || 'unknown';
  return [
    { id: 'dns', label: 'BIND9', status: st('named'), note: 'Authoritative campus DNS' },
    { id: 'edge', label: 'HAProxy Edge :443', status: st('haproxy'), note: 'TLS termination + routing' },
    { id: 'varnish', label: 'Varnish :6081', status: st('varnish'), note: 'HTTP cache' },
    { id: 'lb', label: 'HAProxy Internal :8080', status: st('haproxy'), note: 'Load balancer' },
    { id: 'apache-a', label: 'Apache A :8081', status: st('apache2'), note: 'ModSecurity + reverse proxy' },
    { id: 'apache-b', label: 'Apache B :8082', status: st('apache2'), note: 'ModSecurity + reverse proxy' },
    { id: 'app-a', label: 'Next.js A :3101', status: st('discussly-app-a'), note: 'Application instance' },
    { id: 'app-b', label: 'Next.js B :3102', status: st('discussly-app-b'), note: 'Application instance' },
    { id: 'pg', label: 'PostgreSQL :5432', status: st('postgresql'), note: 'Primary DB (single host)' },
    { id: 'memcached', label: 'Memcached :11211', status: st('memcached'), note: 'App cache' },
    { id: 'netdata', label: 'Netdata :19999', status: st('netdata'), note: 'Host monitoring' },
    { id: 'backup', label: 'Backup Subsystem', status: 'unknown', note: 'File/cron based; verify freshness' },
  ];
}

function overallHealth(metrics: Metric[]) {
  const states = metrics.map(m => m.state);
  if (states.some(s => s === 'error')) return 'error';
  if (states.some(s => s === 'degraded')) return 'degraded';
  if (states.every(s => s === 'unavailable')) return 'unavailable';
  if (states.some(s => s === 'unavailable')) return 'degraded';
  return 'ok';
}

const SNAPSHOT_PATH = process.env.INFRA_SNAPSHOT_PATH || '/var/lib/discussly/infra-snapshot.json';
const HISTORY_PATH = process.env.INFRA_HISTORY_PATH || '/var/lib/discussly/infra-history.json';

async function readSnapshot() {
  try {
    const raw = await fs.readFile(SNAPSHOT_PATH, 'utf8');
    const data = JSON.parse(raw);
    const collectedAt = data?.collectedAt ? new Date(data.collectedAt).getTime() : 0;
    const ageMs = Date.now() - collectedAt;
    return { data, ageMs, ok: ageMs < 5 * 60_000 };
  } catch { return null; }
}

async function readHistory() {
  try {
    const raw = await fs.readFile(HISTORY_PATH, 'utf8');
    const data = JSON.parse(raw);
    if (Array.isArray(data)) return data.slice(-60);
    return [];
  } catch { return []; }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const snapshot = await readSnapshot();
    const history = await readHistory();
    if (snapshot?.data) {
      const payload = {
        ...snapshot.data,
        source: 'snapshot',
        snapshotAgeMs: snapshot.ageMs,
        stale: !snapshot.ok,
        history,
        limitations: Array.isArray(snapshot.data.limitations) ? snapshot.data.limitations : [],
      };
      if (!payload.stale) return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
      // stale snapshot: fall through to live collection but keep history
      payload.note = 'Snapshot stale; showing live best-effort collection';
    }

    const [cpu, memory, disk, uptime, services, haproxy, varnish, memcached, postgres, tls, backup, waf, exposure] = await Promise.all([
      getCpu(), getMemory(), getDisk(), getUptime(), getServices(), getHaproxy(), getVarnish(), getMemcached(), getPostgres(), getTls(), getBackup(), getWaf(), getExposure(),
    ]);

    const architecture = buildArchitecture(services);
    const backupNode = architecture.find(n => n.id === 'backup');
    if (backupNode) backupNode.status = backup.state === 'ok' ? 'active' : backup.state === 'degraded' ? 'degraded' : backup.state;

    const payload = {
      collectedAt: nowIso(),
      source: 'live',
      snapshotAgeMs: null,
      stale: false,
      history,
      overall: overallHealth([cpu, memory, disk, services, haproxy, varnish, memcached, postgres, tls, backup, waf]),
      host: { hostname: os.hostname(), platform: os.platform(), release: os.release(), arch: os.arch() },
      overview: { cpu, memory, disk, uptime },
      services,
      loadBalancing: haproxy,
      caches: { varnish, memcached },
      database: postgres,
      security: { waf, tls, exposure },
      backup,
      architecture,
      limitations: [
        'Single VPS host: logical redundancy only, no physical host redundancy.',
        'Metrics are best-effort snapshots from allowlisted local commands with bounded timeouts.',
        'Unavailable/stale metrics are reported explicitly; no synthetic values are fabricated.',
        'Some collectors may require least-privilege read-only access (haproxy socket, varnishstat, cert/config files).',
      ],
    };

    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
