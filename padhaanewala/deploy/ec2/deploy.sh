#!/usr/bin/env bash
# One-command EC2 deploy for the backend-only stack.
#
#   ./deploy/ec2/deploy.sh
#
# Reads the instance's public IPv4 so direct-origin Health checks keep working.
# The public API is served through Cloudflare Tunnel at api.padhaanewala.com;
# set EC2_HOST explicitly only when you want to override the detected IP.

set -euo pipefail

cd "$(dirname "$0")/../.."

if [ ! -f .env.ec2 ]; then
    cp deploy/ec2/env.example .env.ec2
    echo "Created .env.ec2 from the template. Fill in the secrets, then re-run." >&2
    exit 1
fi

if grep -q 'REPLACE_WITH' .env.ec2; then
    echo ".env.ec2 still contains REPLACE_WITH placeholders. Fill them in first." >&2
    exit 1
fi

# seed_mock_tests.py reads this file through a read-only bind mount. Missing it
# is a deterministic failure that would otherwise crash-loop the container
# forever, so catch it here with a message that names the file.
if [ ! -f frontend/lib/data/mockTests.json ]; then
    echo "frontend/lib/data/mockTests.json is missing; clone the full repository." >&2
    exit 1
fi

export EC2_HOST="${EC2_HOST:-$(curl -fsS --max-time 5 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo localhost)}"
echo "[deploy] EC2_HOST=$EC2_HOST"
echo "[deploy] building and starting backend on http://${EC2_HOST}:3000/health"

docker compose -f docker-compose.ec2.yml up -d --build

echo "[deploy] waiting for /health (up to 5 minutes; first boot migrates and seeds Render DB)"
for _i in $(seq 1 60); do
    if curl -fsS http://127.0.0.1:3000/health >/dev/null 2>&1; then
        echo "[deploy] healthy: http://${EC2_HOST}:3000/health"
        echo "[deploy] admin login: contact@padhaanewala.com / (ADMIN_PASSWORD in .env.ec2)"
        exit 0
    fi
    sleep 5
done

echo "[deploy] health check did not become ready. Recent logs:" >&2
docker compose -f docker-compose.ec2.yml logs --tail=120 >&2
exit 1
