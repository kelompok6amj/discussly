# ModSecurity CRS DetectionOnly -> On Activation Plan

## Baseline (observed 2026-11-25)
- `SecRuleEngine DetectionOnly` in `/etc/apache2/sites-enabled/discussly-a.conf` and `discussly-b.conf`
- Apache module `security2_module` loaded
- No blocking evidence collected yet

## Preconditions (approval-gated)
1. Fresh backup and rollback ready.
2. Isolated/staging regression test pass on representative Discussly flows.
3. Owner approval for production WAF mode change.
4. Monitoring window and on-call operator available.

## Regression suite (must pass in DetectionOnly with audit review)
- Auth: register, login, logout, session cookie behavior
- Posts: create/edit/delete, reply, quote repost, like/bookmark/repost
- Profile edit, avatar upload, file upload validation
- Search queries with normal punctuation
- Admin moderation actions
- DM send/receive
- Legitimate edge cases: quotes, code-like text, long content near limits

## Procedure
1. Ensure CRS and rule set versions documented; capture current config.
2. Review ModSecurity audit log for false positives during regression: `sudo tail -n 200 /var/log/apache2/modsec_audit.log` (or configured audit log).
3. Add targeted exclusions only for verified false positives; document each exclusion with rule id, reason, scope.
4. In maintenance window with approval, set `SecRuleEngine On` in both discussly-a and discussly-b vhosts.
5. `sudo apache2ctl configtest && sudo systemctl reload apache2`.
6. Run smoke tests and monitored false-positive checks.
7. Verify blocked malicious samples return 403 (SQLi/XSS probes) in controlled test.

## Rollback
- Set `SecRuleEngine DetectionOnly` (or previous known-good config).
- `sudo apache2ctl configtest && sudo systemctl reload apache2`.
- Confirm app recovery and record incident.

## Evidence required
- Before/after config diff
- Audit log summary (sanitized)
- Regression test results
- Smoke test results after activation
- Rollback test or documented rollback readiness
