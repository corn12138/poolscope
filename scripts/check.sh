#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT/server"
go vet ./...
go test -race ./...
cd "$PROJECT_ROOT/web"
npm run format:check
npm test
npm run build
npm audit --audit-level=high
