# Single-host private beta deployment candidate
This is an optional Docker Compose reference, not a deployed service. Requires a Linux host with Docker Compose, domain DNS pointing to host, inbound 80/443, encrypted storage and restricted administrator access. The app has no published port and its internal network prevents provider egress; Kai and live discovery are intentionally unavailable in this profile. Caddy handles TLS. No public registration.
1. Set KAAMAKAZE_DOMAIN in the operator shell (domain only). Run docker compose config --quiet, then docker compose build and docker compose up -d.
2. Check docker compose ps and HTTPS /healthz. Verify upstream port 3000 is not publicly accessible.
3. Provision a test account using docker compose exec -T app node scripts/ops.mjs provision /data/workspace.sqlite USER with password from protected stdin. Never put credentials in shell history or chat.
4. Verify login, save, sync, logout and recovery using synthetic data. Run backup and verify commands in docs/PRODUCTION.md; copy encrypted backup off-host and rehearse restore to an isolated volume before accepting real data.
5. Configure host firewall, proxy abuse protection, monitoring, backup retention, and security updates. Verify TLS renewal and cookie attributes. Do not expose the service before acceptance.
Rollback: retain prior image and verified database backup; stop application before restoring; never overwrite the only backup. Compose down without -v preserves volumes. Do not use down -v on live data.
Operator decisions required: host, domain, budget, encrypted storage, retention, approved access. No paid services provisioned. This reference is not a full roadmap release.
