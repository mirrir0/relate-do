# relate-do

[RelateDB](https://github.com/relatedb/relate)'s wasm bundle, packaged so a
Cloudflare Durable Object can open a durable graph and run Cypher.

The bundle is upstream `@relate/relate-wasm` `1.5.1` at
`78e218e2228e38e202492aa106f29bfcd07b6637`, rebuilt with four small patches and
vendored into `src/relate-wasm/`. The one thing the bundle needs that a Durable
Object does not have is **OPFS**; `src/opfs-shim.ts` implements the browser OPFS
API over `ctx.storage.sql`, so `RelateDb.open("opfs://<id>")` works unmodified.

```ts
import { openGraph, parseEnvelope, type ShimStorage } from "relate-do";

const db = await openGraph(ctx.storage as unknown as ShimStorage, "graph");
const [envelope] = (db.executeScript("MATCH (n) RETURN count(n) AS n") as string[]).map(parseEnvelope);
```

`src/do.ts` is a reference Durable Object (`RelateObject`) and `src/worker.ts` a
reference Worker; they exist so the library can be deployed and tested. The
library is `openGraph` + `installDurableOpfs`.

## Layout

| path | what it is |
|---|---|
| `src/relate-wasm/` | the vendored upstream bundle and `MANIFEST.json` (hashes, commit) |
| `src/relate.ts` | compile once per isolate, open `opfs://<id>` |
| `src/opfs-shim.ts` | the browser OPFS API over Durable Object SQLite |
| `src/wire.ts` | the engine's statement envelope |
| `src/do.ts` | reference Durable Object: `/cypher`, `/execute`, `/checkpoint`, `/reset` |
| `patches/` | the four engine patches, plus the pinned union patch |
| `scripts/sync-wasm.sh` | vendor a freshly built bundle and re-record the manifest |
| `scripts/verify-wasm.mjs` | check the bundle against the shim's contract |
| `docs/OPFS-SHIM.md` | why the shim exists and what upstream may not change |

## Setup

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm wasm:verify
```

`pnpm test` opens the real bundle on real Durable Object SQLite in `workerd`.

## Deploy the reference object

```sh
pnpm exec wrangler login
bash scripts/deploy.sh
```

Then:

```sh
curl -s "$URL/cypher" -H 'content-type: application/json' \
  -d '{"script":"CREATE (n:Person {name: '"'"'Ada'"'"'}) RETURN n.name AS name"}'
```

## The patches

See [`patches/README.md`](./patches/README.md). `0000` is the authoritative
union; `0001`–`0004` are the per-concern record.

## License

Relate and this vendored bundle are MIT licensed; see `LICENSE`.
