import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import fs from 'fs/promises';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';

const execFileAsync = promisify(execFile);

type MetricState = 'ok' | 'unavailable' | 'stale' | 'error';

async function run(cmd: string, args: string[], timeout = 2500): Promise<{ ok: boolean; out: string; err: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, { timeout, windowsHide: true, maxBuffer: 1024 * 1024 });
    return { ok: true, out: String(stdout || ''), err: String(stderr || '') };
  } catch (e: any) {
    return { ok: false, out: String(e?.stdout || ''), err: String(e?.stderr || e?.message || 'error') };
  }
}

async function readFileSafe(p: string) {
  try { return await fs.readFile(p, 'utf8'); } catch { return null; }
}

async function getCpu() {
  try {
    const load = os.loadavg();
    const cores = os.cpus()?.length || 0;
    // Linux /proc/stat delta would be better; use loadavg as fallback signal.
    return { state: 'ok' as MetricState, load1: load[0], load5: load[1], load15: load[2], cores, usagePercent: cores ? Math.min(100, Math.round((load[0] / cores) * 1000) / 10) : null };
  } catch { return { state: 'unavailable' as MetricState }; }
}

async function getMemory() {
  try {
    const total = os.totalmem();
    const free = os.freemem();
    const used = total - free;
    let swapTotal: number | null = null, swapFree: number | null = null;
    const meminfo = await readFileSafe('/proc/meminfo');
    if (meminfo) {
      const get = (k: string) => { const m = meminfo.match(new RegExp(`^${k}:\\s+(\\d+)\\s+kB`, 'm')); return m ? Number(m[1]) * 1024 : null; };
      swapTotal = get('SwapTotal'); swapFree = get('SwapFree');
    }
    return { state: 'ok' as MetricState, total, used, free, usedPercent: total ? Math.round((used / total) * 1000) / 10 : null, swapTotal, swapUsed: swapTotal != null && swapFree != null ? swapTotal - swapFree : null };
  } catch { return { state: 'unavailable' as MetricState }; }
}

async function getDisk() {
  const df = await run('df', ['-P', '/']);
  if (!df.ok) return { state: 'unavailable' as MetricState };
  const lines = df.out.trim().split(/\r?\n/);
  const last = lines[lines.length - 1] || '';
  const parts = last.split(/\s+/);
  if (parts.length < 6) return { state: 'unavailable' as MetricState };
  const totalKb = Number(parts[1]); const usedKb = Number(parts[2]); const availKb = Number(parts[3]);
  const usedPercent = Number(String(parts[4]).replace('%', ''));
  return { state: 'ok' as MetricState, totalBytes: totalKb * 1024, usedBytes: usedKb * 1024, availBytes: availKb * 1024, usedPercent };
}

async function getUptime() {
  try { return { state: 'ok' as MetricState, seconds: Math.floor(os.uptime()) }; } catch { return { state: 'unavailable' as MetricState }; }
}

async function getServices() {
  const names = ['haproxy','apache2','varnish','memcached','postgresql','named','netdata','ufw','discussly-app-a','discussly-app-b'];
  const r = await run('systemctl', ['is-active', ...names]);
  if (!r.ok && !r.out.trim()) return { state: 'unavailable' as MetricState, services: [] };
  const statuses = r.out.trim().split(/\r?\n/).filter(Boolean);
  return { state: 'ok' as MetricState, services: names.map((name, i) => ({ name, active: statuses[i] === 'active', status: statuses[i] || 'unknown' })) };
}

async function getHaproxy() {
  // Use socat admin socket if available; read-only stat command.
  const r = await run('bash', ['-lc', 'echo "show stat" | socat stdio /run/haproxy/admin.sock 2>/dev/null | head -n 200']);
  if (!r.ok || !r.out.trim()) return { state: 'unavailable' as MetricState };
  const lines = r.out.trim().split(/\r?\n/).filter(l => l && !l.startsWith('#'));
  const rows = lines.map(line => line.split(','));
  // pxname,svname,qcur,qmax,scur,smax,slim,stot,bin,bout,dreq,dresp,ereq,econ,eresp,wretr,wredis,status,weight,act,bck,chkfail,chkdown,lastchg,downtime,qlimit,pid,iid,sid,throttle,lbtot,tracked,type,rate,rate_lim,rate_max,...
  const parsed = rows.map(c => ({ pxname:c[0], svname:c[1], scur:Number(c[4]||0), stot:Number(c[7]||0), bin:Number(c[8]||0), bout:Number(c[9]||0), ereq:Number(c[12]||0), econ:Number(c[13]||0), eresp:Number(c[14]||0), status:c[17], check:c[36], lastchg:Number(c[23]||0), downtime:Number(c[24]||0), rate:Number(c[33]||0), type:c[32] }));
  const backends = parsed.filter(p => ['app_a','app_b','app_backend'].includes(p.svname) || p.pxname.includes('app'));
  return { state: 'ok' as MetricState, rows: parsed.slice(0, 50), backends };
}

async function getMemcached() {
  const r = await run('bash', ['-lc', 'echo stats | nc -w 2 127.0.0.1 11211 2>/dev/null | head -n 80']);
  if (!r.ok || !r.out.trim()) return { state: 'unavailable' as MetricState };
  const stats: Record<string, string> = {};
  for (const line of r.out.split(/\r?\n/)) {
    const m = line.match(/^STAT\s+(\S+)\s+(.*)$/);
    if (m) stats[m[1]] = m[2];
  }
  const get = (k:string)=> stats[k]!==undefined ? Number(stats[k]) : null;
  const hits = get('get_hits'); const misses = get('get_misses');
  return { state: 'ok' as MetricState, hits, misses, hitRatio: hits!=null && misses!=null && (hits+misses)>0 ? Math.round((hits/(hits+misses))*1000)/10 : null, bytes: get('bytes'), limitMaxbytes: get('limit_maxbytes'), evictions: get('evictions'), currConnections: get('curr_connections'), uptime: get('uptime') };
}

async function getVarnish() {
  const r = await run('bash', ['-lc', 'varnishstat -1 2>/dev/null | egrep "MAIN.cache_hit|MAIN.cache_miss|MAIN.client_req|MAIN.sess_conn|MAIN.n_object|MAIN.uptime" | head -n 40']);
  if (!r.ok || !r.out.trim()) return { state: 'unavailable' as MetricState };
  const stats: Record<string, number> = {};
  for (const line of r.out.split(/\r?\n/)) {
    const p = line.trim().split(/\s+/);
    if (p.length >= 2) stats[p[0]] = Number(p[1]);
  }
  const hits = stats['MAIN.cache_hit'] ?? null; const misses = stats['MAIN.cache_miss'] ?? null;
  return { state: 'ok' as MetricState, hits, misses, hitRatio: hits!=null && misses!=null && (hits+misses)>0 ? Math.round((hits/(hits+misses))*1000)/10 : null, clientReq: stats['MAIN.client_req'] ?? null, objects: stats['MAIN.n_object'] ?? null, uptime: stats['MAIN.uptime'] ?? null };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const [cpu, memory, disk, uptime, services, haproxy, memcached, varnish] = await Promise.all([
      getCpu(), getMemory(), getDisk(), getUptime(), getServices(), getHaproxy(), getMemcached(), getVarnish()
    ]);

    const payload = {
      collectedAt: new Date().toISOString(),
      host: { hostname: os.hostname(), platform: os.platform(), release: os.release(), arch: os.arch() },
      overview: { cpu, memory, disk, uptime },
      services,
      loadBalancing: haproxy,
      caches: { varnish, memcached },
      security: { waf: { state: 'unavailable', note: 'WAF telemetry requires authorized collector integration' }, tls: { state: 'unavailable' } },
      backup: { state: 'unavailable', note: 'Backup telemetry requires authorized collector integration' },
      limitations: ['Single VPS host: no physical host redundancy', 'Metrics are best-effort snapshots from local allowlisted commands', 'Unavailable metrics are reported as unavailable'],
    };
    return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
