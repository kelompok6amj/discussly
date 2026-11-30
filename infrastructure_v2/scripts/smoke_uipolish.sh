#!/bin/bash
set -u
echo "===HEALTH==="
curl -fsS http://127.0.0.1:3101/api/health > /dev/null && echo "app-a ok"
curl -fsS http://127.0.0.1:3102/api/health > /dev/null && echo "app-b ok"
echo "===PAGES==="
for p in / /login /search /messages; do
  code=$(curl -sk -o /dev/null -w '%{http_code}' "https://localhost$p"); echo "$p $code"
done
echo "===SIDEBAR_API==="
code=$(curl -sk -o /tmp/sb.json -w '%{http_code}' "https://localhost/api/meta/sidebar")
echo "/api/meta/sidebar $code"
python3 - <<'PYEOF'
import json
try:
    d = json.load(open('/tmp/sb.json'))
    t = len(d.get('trending', [])); s = len(d.get('suggested', [])); st = d.get('stats', {})
    print(f"trending={t} suggested={s} stats={st}")
    assert 'totalUsers' in st and st['totalUsers'] > 0, 'stats missing'
    print("PASS sidebar payload")
except Exception as e:
    print(f"FAIL sidebar: {e}")
PYEOF
echo "===RIGHTCOL_CHUNK==="
python3 - <<'PYEOF'
import subprocess, re
html = subprocess.run(['curl','-sk','https://localhost/'], capture_output=True, text=True).stdout
scripts = re.findall(r'src="([^"]+\.js[^"]*)"', html)
found = False
for s in scripts[:20]:
    url = s if s.startswith('http') else 'https://localhost' + s
    out = subprocess.run(['curl','-sk',url], capture_output=True, text=True).stdout
    if 'Selamat datang di Discussly' in out:
        found = True; break
print('PASS RightColumn chunk present' if found else 'FAIL RightColumn chunk missing')
PYEOF
echo "===GLOW_CSS==="
python3 - <<'PYEOF'
import subprocess, re
html = subprocess.run(['curl','-sk','https://localhost/'], capture_output=True, text=True).stdout
css = re.findall(r'href="([^"]+\.css[^"]*)"', html)
found = False
for c in css[:8]:
    url = c if c.startswith('http') else 'https://localhost' + c
    out = subprocess.run(['curl','-sk',url], capture_output=True, text=True).stdout
    if 'glow-hover' in out and 'banner-gradient' in out:
        found = True; break
print('PASS glow/banner CSS shipped' if found else 'FAIL glow CSS missing')
PYEOF
echo "===PROFILE==="
for u in jokowi tulus; do
  code=$(curl -sk -o /dev/null -w '%{http_code}' "https://localhost/u/$u"); echo "/u/$u $code"
done
echo "===DONE==="
