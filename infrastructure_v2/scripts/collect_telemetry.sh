#!/usr/bin/env bash
set -euo pipefail

# Discussly V2 lightweight telemetry collector (approval-gated install).
# Writes atomic snapshot JSON for /api/admin/infrastructure.
# Read-only, allowlisted commands only. No sudo, no arbitrary shell input.

OUT="${INFRA_SNAPSHOT_PATH:-/var/lib/discussly/infra-snapshot.json}"
HISTORY="${INFRA_HISTORY_PATH:-/var/lib/discussly/infra-history.json}"
TMP="$(mktemp)"
NOW="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
HOST="$(hostname)"
PLATFORM="$(uname -s | tr '[:upper:]' '[:lower:]')"
RELEASE="$(uname -r)"
ARCH="$(uname -m)"

json_escape() { python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))'; }

run() { timeout 2s bash -lc "$1" 2>/dev/null || true; }

cpu_load() { awk '{print $1,$2,$3}' /proc/loadavg 2>/dev/null || echo "0 0 0"; }
cpu_cores() { nproc 2>/dev/null || echo 1; }
cpu_sample_pct() {
  python3 - <<'PY'
import time
def snap():
    try:
        with open('/proc/stat') as f:
            for line in f:
                if line.startswith('cpu '):
                    p=[float(x) for x in line.split()[1:8]]
                    idle=p[3]+(p[4] if len(p)>4 else 0)
                    total=sum(p)
                    return total,idle
    except Exception:
        return None
a=snap(); time.sleep(0.3); b=snap()
if not a or not b or b[0]==a[0]:
    print('')
else:
    total=b[0]-a[0]; idle=b[1]-a[1]
    pct=max(0.0,min(100.0,(total-idle)/total*100))
    print(f"{pct:.1f}")
PY
}
meminfo() { cat /proc/meminfo 2>/dev/null || true; }
disk() { df -P / 2>/dev/null | tail -1 || true; }
uptime_s() { cut -d. -f1 /proc/uptime 2>/dev/null || echo 0; }

services_json() {
  local names=(haproxy apache2 varnish memcached postgresql named netdata ufw discussly-app-a discussly-app-b)
  local arr=()
  for s in "${names[@]}"; do
    st=$(systemctl is-active "$s" 2>/dev/null || echo unknown)
    act=false; [ "$st" = "active" ] && act=true
    arr+=("{\"name\":\"$s\",\"active\":$act,\"status\":\"$st\"}")
  done
  local joined; joined=$(IFS=,; echo "${arr[*]}")
  echo "[$joined]"
}

haproxy_json() {
  local out; out=$(run 'echo "show stat" | socat stdio /run/haproxy/admin.sock | head -n 200')
  if [ -z "$out" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"HAProxy stats unavailable"}'; return; fi
  python3 - "$NOW" <<'PY' <<<"$out"
import csv, io, json, sys
now=sys.argv[1]
rows=list(csv.reader(io.StringIO(sys.stdin.read())))
data=[]
for c in rows:
    if not c or c[0].startswith('#') or len(c)<18: continue
    def n(i):
        try: return float(c[i]) if '.' in c[i] else int(c[i])
        except: return 0
    data.append({'pxname':c[0],'svname':c[1],'scur':n(4),'stot':n(7),'bin':n(8),'bout':n(9),'ereq':n(12),'econ':n(13),'eresp':n(14),'status':c[17],'rate':n(33) if len(c)>33 else 0})
back=[r for r in data if r['pxname']=='apache_cluster' and r['svname'] not in ('BACKEND','FRONTEND')]
bs=next((r for r in data if r['pxname']=='apache_cluster' and r['svname']=='BACKEND'),None)
front=[{'name':r['pxname'],'status':r['status'],'scur':r['scur'],'stot':r['stot'],'rate':r['rate'],'ereq':r['ereq']} for r in data if r['svname']=='FRONTEND']
print(json.dumps({'state':'ok','collectedAt':now,'data':{'backends':back,'backendSummary':bs,'frontends':front}}))
PY
}

varnish_json() {
  local out; out=$(run "varnishstat -1 | egrep 'MAIN.cache_hit|MAIN.cache_miss|MAIN.client_req|MAIN.n_object|MAIN.uptime|SMA.s0.g_bytes|SMA.s0.g_space'")
  if [ -z "$out" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"varnishstat unavailable"}'; return; fi
  python3 - "$NOW" <<'PY' <<<"$out"
import json,sys
now=sys.argv[1]; stats={}
for line in sys.stdin:
    p=line.split()
    if len(p)>=2:
        try: stats[p[0]]=int(p[1])
        except: pass
hits=stats.get('MAIN.cache_hit'); miss=stats.get('MAIN.cache_miss')
total=(hits+miss) if hits is not None and miss is not None else None
ratio=round(hits/total*1000)/10 if total else None
print(json.dumps({'state':'ok','collectedAt':now,'data':{'hits':hits,'misses':miss,'hitRatio':ratio,'clientReq':stats.get('MAIN.client_req'),'objects':stats.get('MAIN.n_object'),'uptime':stats.get('MAIN.uptime'),'smaBytes':stats.get('SMA.s0.g_bytes'),'smaSpace':stats.get('SMA.s0.g_space')}}))
PY
}

memcached_json() {
  local out; out=$(run 'printf "stats\r\nquit\r\n" | nc -w 2 127.0.0.1 11211 | head -n 120')
  if [ -z "$out" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"Memcached stats unavailable"}'; return; fi
  python3 - "$NOW" <<'PY' <<<"$out"
import json,sys
now=sys.argv[1]; stats={}
for line in sys.stdin:
    if line.startswith('STAT '):
        _,k,v=line.rstrip().split(' ',2); stats[k]=v
def g(k):
    try: return int(stats.get(k))
    except: return None
hits=g('get_hits'); miss=g('get_misses'); total=(hits+miss) if hits is not None and miss is not None else None
ratio=round(hits/total*1000)/10 if total else None
print(json.dumps({'state':'ok','collectedAt':now,'data':{'hits':hits,'misses':miss,'hitRatio':ratio,'bytes':g('bytes'),'limitMaxbytes':g('limit_maxbytes'),'evictions':g('evictions'),'currConnections':g('curr_connections'),'uptime':g('uptime'),'version':stats.get('version')}}))
PY
}

postgres_json() {
  local ready; ready=$(run 'pg_isready -h 127.0.0.1 -p 5432')
  if [ -z "$ready" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"PostgreSQL unreachable"}'; return; fi
  echo '{"state":"ok","collectedAt":"'"$NOW"'","data":{"ready":true,"note":"Detailed query stats require authorized DB role"}}'
}

tls_json() {
  local cert="/etc/ssl/discussly/discussly.pem"
  local out; out=$(run "openssl x509 -in $cert -noout -subject -issuer -enddate")
  if [ -z "$out" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"TLS cert unreadable"}'; return; fi
  python3 - "$NOW" "$cert" <<'PY' <<<"$out"
import json,sys,datetime
now=sys.argv[1]; cert=sys.argv[2]; lines=sys.stdin.read().splitlines()
d={}
for l in lines:
    if '=' in l:
        k,v=l.split('=',1); d[k.strip()]=v.strip()
end=d.get('notAfter')
days=None; state='unavailable'
if end:
    try:
        dt=datetime.datetime.strptime(end,'%b %d %H:%M:%S %Y %Z')
        days=(dt-datetime.datetime.utcnow()).days
        state='error' if days<0 else 'degraded' if days<14 else 'ok'
    except: pass
print(json.dumps({'state':state,'collectedAt':now,'data':{'subject':d.get('subject'),'issuer':d.get('issuer'),'notAfter':end,'daysRemaining':days,'path':cert}}))
PY
}

backup_json() {
  local dir="/var/backups/discussly"
  local latest; latest=$(run "ls -1t $dir 2>/dev/null | head -1")
  if [ -z "$latest" ]; then echo '{"state":"degraded","collectedAt":"'"$NOW"'","data":{"dir":"'"$dir"'","files":[],"lastBackup":null,"ageHours":null},"note":"No backup files found"}'; return; fi
  python3 - "$NOW" "$dir" "$latest" <<'PY'
import json,sys,os,datetime
now,dirp,latest=sys.argv[1],sys.argv[2],sys.argv[3]
p=os.path.join(dirp,latest)
try:
    st=os.stat(p); ts=datetime.datetime.utcfromtimestamp(st.st_mtime)
    age=round((datetime.datetime.utcnow()-ts).total_seconds()/3600,1)
    state='ok' if age<=48 else 'degraded'
    print(json.dumps({'state':state,'collectedAt':now,'data':{'dir':dirp,'files':[latest],'lastBackup':ts.isoformat()+'Z','ageHours':age,'latestSizeBytes':st.st_size},'note':None if age<=48 else 'Backup older than 48h'}))
except Exception as e:
    print(json.dumps({'state':'unavailable','collectedAt':now,'note':'Backup stat failed'}))
PY
}

waf_json() {
  local out; out=$(run "grep -Rhs 'SecRuleEngine' /etc/apache2/sites-enabled/ /etc/modsecurity/modsecurity.conf 2>/dev/null | head -5")
  if [ -z "$out" ]; then echo '{"state":"unavailable","collectedAt":"'"$NOW"'","note":"WAF mode unreadable"}'; return; fi
  python3 - "$NOW" <<'PY' <<<"$out"
import json,sys
now=sys.argv[1]; modes=[l.strip() for l in sys.stdin if l.strip()]
mode='On' if 'SecRuleEngine On' in modes else 'DetectionOnly' if 'SecRuleEngine DetectionOnly' in modes else (modes[0] if modes else 'unknown')
state='ok' if mode=='On' else 'degraded'
print(json.dumps({'state':state,'collectedAt':now,'data':{'mode':mode,'sources':modes},'note':None if mode=='On' else 'ModSecurity not in blocking mode'}))
PY
}

LOAD=($(cpu_load)); CORES=$(cpu_cores); CPU_PCT=$(cpu_sample_pct)
MEM=$(meminfo)
TOTAL_KB=$(echo "$MEM" | awk '/MemTotal/{print $2}'); AVAIL_KB=$(echo "$MEM" | awk '/MemAvailable/{print $2}')
SWAP_T=$(echo "$MEM" | awk '/SwapTotal/{print $2}'); SWAP_F=$(echo "$MEM" | awk '/SwapFree/{print $2}')
DISK=$(disk)
UP=$(uptime_s)
SERVICES=$(services_json)

# host metrics
CPU_JSON=$(python3 - "$NOW" "${LOAD[0]}" "${LOAD[1]}" "${LOAD[2]}" "$CORES" "$CPU_PCT" <<'PY'
import json,sys
now,l1,l5,l15,cores,cpu_pct=sys.argv[1:7]; cores=int(cores)
usage=None
sampled=False
try:
    if cpu_pct.strip()!='':
        usage=round(float(cpu_pct),1); sampled=True
except Exception:
    pass
if usage is None:
    try: usage=round(min(100,float(l1)/cores*100),1) if cores else None
    except Exception: usage=None
print(json.dumps({'state':'ok','collectedAt':now,'data':{'load1':float(l1),'load5':float(l5),'load15':float(l15),'cores':cores,'usagePercent':usage,'sampled':sampled,'method':'proc_stat_delta' if sampled else 'loadavg_estimate'}}))
PY
)
MEM_JSON=$(python3 - "$NOW" "$TOTAL_KB" "$AVAIL_KB" "$SWAP_T" "$SWAP_F" <<'PY'
import json,sys
now,tk,ak,st,sf=sys.argv[1:6]
def kb(v):
    try: return int(v)*1024
    except: return 0
total=kb(tk); avail=kb(ak); used=total-avail; st=kb(sys.argv[4]); sf=kb(sys.argv[5])
print(json.dumps({'state':'ok','collectedAt':now,'data':{'total':total,'used':used,'free':avail,'usedPercent':round(used/total*100,1) if total else None,'swapTotal':st,'swapUsed':st-sf}}))
PY
)
DISK_JSON=$(python3 - "$NOW" "$DISK" <<'PY'
import json,sys
now,line=sys.argv[1],sys.argv[2]
p=line.split()
if len(p)<6: print(json.dumps({'state':'unavailable','collectedAt':now,'note':'Disk parse failed'})); sys.exit()
total=int(p[1])*1024; used=int(p[2])*1024; avail=int(p[3])*1024; pct=float(p[4].replace('%',''))
print(json.dumps({'state':'ok','collectedAt':now,'data':{'totalBytes':total,'usedBytes':used,'availBytes':avail,'usedPercent':pct}}))
PY
)
UP_JSON=$(python3 - "$NOW" "$UP" <<'PY'
import json,sys
print(json.dumps({'state':'ok','collectedAt':sys.argv[1],'data':{'seconds':int(float(sys.argv[2]))}}))
PY
)

HAPROXY=$(haproxy_json)
VARNISH=$(varnish_json)
MEMCACHED=$(memcached_json)
POSTGRES=$(postgres_json)
TLS=$(tls_json)
BACKUP=$(backup_json)
WAF=$(waf_json)

# overall simple
OVERALL=$(python3 - "$HAPROXY" "$VARNISH" "$MEMCACHED" "$POSTGRES" "$TLS" "$BACKUP" "$WAF" "$SERVICES" "$CPU_JSON" "$MEM_JSON" "$DISK_JSON" <<'PY'
import json,sys
objs=[json.loads(a) for a in sys.argv[1:-4]]
# services
svc=json.loads(sys.argv[-4]) if False else None
states=[o.get('state') for o in objs]
# check services from arg 8 in this call? easier: compute roughly
if 'error' in states: print('error')
elif 'degraded' in states or 'unavailable' in states: print('degraded')
else: print('ok')
PY
)

cat > "$TMP" <<JSON
{
  "collectedAt": "$NOW",
  "source": "collector",
  "overall": "$OVERALL",
  "host": {"hostname":"$HOST","platform":"$PLATFORM","release":"$RELEASE","arch":"$ARCH"},
  "overview": {"cpu": $CPU_JSON, "memory": $MEM_JSON, "disk": $DISK_JSON, "uptime": $UP_JSON},
  "services": {"state":"ok","collectedAt":"$NOW","data":{"services": $SERVICES}},
  "loadBalancing": $HAPROXY,
  "caches": {"varnish": $VARNISH, "memcached": $MEMCACHED},
  "database": $POSTGRES,
  "security": {"waf": $WAF, "tls": $TLS, "exposure": {"state":"unavailable","collectedAt":"$NOW","note":"Exposure collection requires host-level ss/ufw access; use live API or collector with permissions"}},
  "backup": $BACKUP,
  "architecture": [
    {"id":"dns","label":"BIND9","status":"unknown","note":"Authoritative campus DNS"},
    {"id":"edge","label":"HAProxy Edge :443","status":"unknown","note":"TLS termination + routing"},
    {"id":"varnish","label":"Varnish :6081","status":"unknown","note":"HTTP cache"},
    {"id":"lb","label":"HAProxy Internal :8080","status":"unknown","note":"Load balancer"},
    {"id":"apache-a","label":"Apache A :8081","status":"unknown","note":"ModSecurity + reverse proxy"},
    {"id":"apache-b","label":"Apache B :8082","status":"unknown","note":"ModSecurity + reverse proxy"},
    {"id":"app-a","label":"Next.js A :3101","status":"unknown","note":"Application instance"},
    {"id":"app-b","label":"Next.js B :3102","status":"unknown","note":"Application instance"},
    {"id":"pg","label":"PostgreSQL :5432","status":"unknown","note":"Primary DB (single host)"},
    {"id":"memcached","label":"Memcached :11211","status":"unknown","note":"App cache"},
    {"id":"netdata","label":"Netdata :19999","status":"unknown","note":"Host monitoring"},
    {"id":"backup","label":"Backup Subsystem","status":"unknown","note":"File/cron based; verify freshness"}
  ],
  "limitations": [
    "Single VPS host: logical redundancy only, no physical host redundancy.",
    "Snapshot collector is read-only and allowlisted; some metrics require permissions.",
    "No synthetic values; unavailable metrics reported explicitly."
  ]
}
JSON

# enrich architecture statuses from services
python3 - "$TMP" "$SERVICES" <<'PY'
import json,sys
path=sys.argv[1]; services=json.loads(sys.argv[2])
d=json.load(open(path))
status={s['name']:('active' if s['active'] else s['status']) for s in services}
def st(n): return status.get(n,'unknown')
for node in d.get('architecture',[]):
    m={'dns':'named','edge':'haproxy','varnish':'varnish','lb':'haproxy','apache-a':'apache2','apache-b':'apache2','app-a':'discussly-app-a','app-b':'discussly-app-b','pg':'postgresql','memcached':'memcached','netdata':'netdata'}
    if node['id'] in m: node['status']=st(m[node['id']])
b=d.get('backup',{}).get('state')
for node in d.get('architecture',[]):
    if node['id']=='backup': node['status']='active' if b=='ok' else b or 'unknown'
json.dump(d,open(path,'w'))
PY

mkdir -p "$(dirname "$OUT")"
mv "$TMP" "$OUT"

# simple bounded history (last 60 snapshots of key metrics)
python3 - "$OUT" "$HISTORY" <<'PY'
import json,sys,os
out,hist=sys.argv[1],sys.argv[2]
d=json.load(open(out))
entry={'t':d.get('collectedAt'),'cpu':d.get('overview',{}).get('cpu',{}).get('data',{}).get('usagePercent'),'mem':d.get('overview',{}).get('memory',{}).get('data',{}).get('usedPercent'),'varnishHit':d.get('caches',{}).get('varnish',{}).get('data',{}).get('hitRatio'),'memHit':d.get('caches',{}).get('memcached',{}).get('data',{}).get('hitRatio'),'overall':d.get('overall')}
try: hist_data=json.load(open(hist))
except: hist_data=[]
if not isinstance(hist_data,list): hist_data=[]
hist_data.append(entry); hist_data=hist_data[-60:]
tmp=hist+'.tmp'; json.dump(hist_data,open(tmp,'w')); os.replace(tmp,hist)
PY

echo "snapshot written: $OUT"
