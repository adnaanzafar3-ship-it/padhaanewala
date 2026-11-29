# EC2 backend-only deployment

Runs the FastAPI backend on an AWS EC2 instance, connected to the external
Render PostgreSQL database you supplied. Redis runs as a local container on the
same EC2 box — no external Redis is needed. The backend listens on **port 3000**
of the instance; the public API is served through Cloudflare Tunnel at
`https://api.padhaanewala.com`.

## Why `APP_ENV=staging`

`app/config.py` deliberately refuses to boot a `production` service without real
SMTP (Brevo/SendGrid) and MSG91 credentials, because console delivery would
silently discard verification links and OTPs while login stays blocked. Those
credentials are not available yet, so the shipped `.env.ec2` uses `staging`.
It still enforces strong, distinct JWT keys and every other safety guard, and
all migrations/seeds run exactly as they would in production.

See "Switching to production" below.

## Files added

| File | Purpose |
|---|---|
| `docker-compose.ec2.yml` | Backend + local Redis, publishes host port `3000` → container `8000` |
| `.env.ec2` | Real secrets and DB URL — **gitignored**, copy it to EC2 with `scp` |
| `deploy/ec2/deploy.sh` | One command: build, migrate, seed, start, wait for health |
| `deploy/ec2/env.example` | Tracked template for creating `.env.ec2` on a fresh machine |
| `backend/docker-entrypoint.sh` | Added DB wake-up retry, mock-test seeds, and admin bootstrap |

## One-time EC2 setup (Ubuntu)

```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-plugin curl git
sudo usermod -aG docker "$USER"
# log out and back in so the docker group takes effect
```

Open **TCP 3000** in the instance's security group (source: your IP, or
`0.0.0.0/0` only if you accept a public unauthenticated API endpoint).

Copy the repository and the env file:

```bash
# On the EC2 box
git clone <your-repo-url> /opt/padhaanewala
cd /opt/padhaanewala/padhaanewala

# From your Windows machine (PowerShell):
# scp .\.env.ec2 ec2-user@<EC2_IP>:/opt/padhaanewala/padhaanewala/.env.ec2
```

## Run

```bash
cd /opt/padhaanewala/padhaanewala
chmod +x deploy/ec2/deploy.sh
./deploy/ec2/deploy.sh
```

The script:

1. Detects the public IP via EC2 instance metadata and exports `EC2_HOST`.
2. Builds the backend image.
3. Starts Redis (internal only) and the backend on host port 3000.
4. On container start, the entrypoint runs `alembic upgrade head`, then all seed
   scripts and the superadmin bootstrap, then uvicorn.
5. Waits for `http://127.0.0.1:3000/health` and prints the detected origin URL.

Verify through Cloudflare Tunnel:

```bash
curl -fsS https://api.padhaanewala.com/health
curl -fsS https://api.padhaanewala.com/api/v1/stats/catalog
```

Expected: `/health` returns `{"status":"ok","checks":{"database":{"ok":true},"redis":{"ok":true}}}`. Neither endpoint may return `400 Invalid host header`.

Admin login: `contact@padhaanewala.com` with the `ADMIN_PASSWORD` value from
`.env.ec2` (do not paste that password into chat or commit it).

## Useful commands

```bash
# Logs
docker compose -f docker-compose.ec2.yml logs -f backend

# Restart after editing .env.ec2. Export EC2_HOST first: the compose file
# interpolates it into ALLOWED_HOSTS, and plain `docker compose` has no access
# to the value deploy.sh detects. Cloudflare hostname configuration is static
# in docker-compose.ec2.yml.
export EC2_HOST="$(curl -fsS http://169.254.169.254/latest/meta-data/public-ipv4)"
docker compose -f docker-compose.ec2.yml up -d --force-recreate

# Stop everything
docker compose -f docker-compose.ec2.yml down

# Re-run seeds only (idempotent)
docker compose -f docker-compose.ec2.yml exec backend python scripts/seed_mock_tests.py
```

After the first successful deploy, set `RUN_SEEDS=false` in `.env.ec2` and
recreate the container if you want faster restarts. Keep `RUN_MIGRATIONS=true`
so future code updates migrate automatically.

## Switching to production

1. Create real credentials for Brevo SMTP and MSG91 (including a DLT template ID).
2. In `.env.ec2`, set:
   - `APP_ENV=production`
   - `EMAIL_PROVIDER=smtp`, plus `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`,
     `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM_EMAIL`
   - `SMS_PROVIDER=msg91`, `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_DLT_TEMPLATE_ID`
   - `EMAIL_VERIFICATION_REQUIRED=true`
3. Recreate: `docker compose -f docker-compose.ec2.yml up -d --force-recreate`.

Until then, console delivery is intentional: OTPs and links are written to the
container logs rather than silently lost.

## Notes

- The Render URL already includes `sslmode=require`; do not remove it.
- The image pins a **linux/amd64** base digest. Use an amd64 EC2 instance type
  (e.g. t3.micro) or repin the digest for Graviton/arm64.
- This stack publishes only the internal origin port. Cloudflare Tunnel is the
  TLS entry point for `https://api.padhaanewala.com`; keep the origin port
  restricted to the tunnel and local health checks.
