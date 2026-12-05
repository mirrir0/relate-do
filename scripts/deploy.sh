#!/usr/bin/env bash
# Deploy the reference Relate object, then offer a smoke test.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

WRANGLER=(pnpm exec wrangler)

if ! command -v pnpm >/dev/null 2>&1; then
  echo "error: pnpm is required (https://pnpm.io)" >&2
  exit 1
fi
[ -d node_modules ] || pnpm install

if ! "${WRANGLER[@]}" whoami >/dev/null 2>&1; then
  echo "Not logged in. Run: pnpm exec wrangler login" >&2
  exit 1
fi

out="$("${WRANGLER[@]}" deploy 2>&1 | tee /dev/stderr)"
url="$(printf '%s\n' "$out" | sed $'s/\x1b\\[[0-9;]*m//g' | grep -Eo 'https://[A-Za-z0-9._-]+\.workers\.dev' | tail -1 || true)"

if [ -z "$url" ]; then
  echo "Deployed, but the workers.dev URL was not in the output." >&2
  exit 0
fi

cat <<TXT

Deployed: $url

  curl -s "$url/cypher" -H 'content-type: application/json' \\
    -d '{"script":"CREATE (n:Person {name: '"'"'Ada'"'"'}) RETURN n.name AS name"}'

TXT

printf 'Run the smoke test now? [Y/n] '
read -r answer
case "${answer:-Y}" in
  [Yy]*)
    curl -sS "$url/cypher" -H 'content-type: application/json' \
      -d '{"script":"RETURN 1 AS n"}'
    ;;
esac
