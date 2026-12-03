#!/usr/bin/env bash
set -euo pipefail
base="$(pwd)/.private/postgres"
mkdir -p "$base/socket"
chmod 700 "$base" "$base/socket"
if [[ ! -f "$base/data/PG_VERSION" ]]; then
  initdb -D "$base/data" -U aftershift --auth-local=trust --auth-host=reject >/dev/null
fi
if ! pg_ctl -D "$base/data" status >/dev/null; then
  pg_ctl -D "$base/data" -l "$base/server.log" -o "-k '$base/socket' -h '' -p 55439" -w start
fi
if [[ ! -e .env.local ]]; then
  node -e 'const fs=require("node:fs");fs.writeFileSync(".env.local","DATABASE_URL=postgresql://aftershift@localhost/postgres?host="+encodeURIComponent(process.argv[1])+"&port=55439\n",{flag:"wx",mode:0o600})' "$base/socket"
fi
