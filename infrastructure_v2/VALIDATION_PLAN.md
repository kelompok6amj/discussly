# Discussly V2 Infrastructure Validation Plan

## Scope
Validate DNS, TLS, HAProxy, Varnish, Memcached, ModSecurity, network exposure, backups, and performance. Run heavy workloads locally or in isolated environment; do not run unbounded tests on campus VPS.

## Functional checks
- **DNS**: `dig @10.33.109.75 discussly.test`, `dig -x 10.33.109.75`; verify recursion restricted to trusted ACL.
- **TLS**: `openssl s_client -connect discussly.test:443 -servername discussly.test`; verify cert dates, chain trust (self-signed campus CA caveat documented), TLS1.2+.
- **HAProxy**: `curl -k https://discussly.test/api/health`; verify backend distribution via HAProxy stats/admin socket; simulate backend stop/start for failover and recovery.
- **Varnish**: anonymous GET to `/api/posts` twice - expect MISS then HIT; authenticated request with session cookie - expect bypass; verify no cross-user cache leakage by comparing responses for two users.
- **Memcached**: app-level cache key test; stop memcached and confirm app degrades gracefully (no 500 for core flows).
- **ModSecurity**: DetectionOnly audit review; controlled probes for SQLi/XSS after approval in staging; confirm no false positives on core flows.
- **Network exposure**: `ss -lntup`; verify only 22/80/443/53 publicly exposed as intended; Netdata/Postgres/Memcached/Varnish/Apache/Next localhost-only.
- **Backup/restore**: run backup script; verify checksums; restore into isolated DB using `restore_verify.sh`; verify record counts and key tables.

## Performance (isolated/local)
- Tool: k6/autocannon/wrk (pick one available in test env).
- Scenarios: anonymous feed read, authenticated feed, post create, search, profile.
- Metrics: throughput, p50/p95/p99 latency, error rate, CPU/mem, HAProxy backend distribution, Varnish hit ratio, Memcached hit ratio.
- Record baseline vs V2; note single-host limitations.

## Evidence capture
- Save command outputs under `docs/v2/evidence/` (sanitized).
- Record timestamps, environment, commit SHA, and pass/fail.
- Mark each result as implemented/tested/deployed/independently verified.
