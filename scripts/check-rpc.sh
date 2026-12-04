#!/usr/bin/env bash
set -euo pipefail
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"
# Match start.sh configuration without placing a credential-bearing URL in argv.
if [ -f .env ]; then
  set -a
  source .env
  set +a
fi
mkdir -p bin
cd server
go build -buildvcs=false -trimpath -o ../bin/rpc-check ./cmd/rpc-check
cd ..
./bin/rpc-check
# Issuer-confirmed PYUSD mainnet mint exercises Token-2022 base parsing.
./bin/rpc-check -mint 2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo
./bin/rpc-check -mint 11111111111111111111111111111111 -expect not_mint
