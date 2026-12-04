#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"
if [ -f .env ]; then
  set -a
  source .env
  set +a
fi
if [ ! -d web/node_modules ]; then npm --prefix web ci; fi
npm --prefix web run build
mkdir -p bin
cd server
go build -buildvcs=false -trimpath -o ../bin/poolscope ./cmd/api
exec ../bin/poolscope
