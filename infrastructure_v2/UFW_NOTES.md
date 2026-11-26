# UFW Hardening Notes (observed 2026-11-25)

## Observed
- UFW active, default deny incoming / allow outgoing
- Allowed: 22/tcp, 80/tcp, 443/tcp from Anywhere (+v6)
- DNS 53/tcp+udp allowed from 10.33.0.0/16 (intended) AND from Anywhere/v6 (redundant/risky)

## Recommended remediation (approval-gated)
1. Remove redundant `53 allow Anywhere` and `53 allow Anywhere (v6)` rules if campus-only DNS is intended.
2. Keep `53` allowed only from `10.33.0.0/16` (and specific admin subnets if needed).
3. Confirm SSH is restricted to management networks if policy allows.
4. Verify with `sudo ufw status numbered` before/after and capture evidence.
5. Validate DNS resolution from campus client after change.

## Risk
Removing DNS Anywhere rules may break off-campus resolution; confirm requirement before applying.
