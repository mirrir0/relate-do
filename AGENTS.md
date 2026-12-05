# AGENTS.md

Onboarding for an agent (or a human) who has just opened this repository.

## What this is

RelateDB's wasm bundle, packaged as a **Durable Object library**: the vendored
`@relate/relate-wasm` bundle, the four engine patches, and an OPFS shim that
makes `RelateDb.open("opfs://<id>")` resolve against `ctx.storage.sql`.

It is a library, not an app. `src/do.ts` is a reference object and `src/worker.ts`
a reference router; a host imports `openGraph` and owns the routes.

## Golden rules

- **Never edit `src/relate-wasm/*` by hand.** It is a vendored build. Change a
  patch, rebuild upstream, then `bash scripts/sync-wasm.sh`.
- **Run `pnpm wasm:verify` after touching the shim or the bundle.** It checks the
  manifest hashes and the browser-API surface the shim implements.
- **The OPFS shim is a contract with upstream's `js/opfs.js`.** A new call in
  that snippet is a change the shim must grow; `docs/OPFS-SHIM.md` is the
  contract.
- **Run `pnpm typecheck` and `pnpm test` before calling a change done.**
- **A store is one Durable Object.** `RelateObject` opens `opfs://graph`; one
  object per graph.

## Layout

```
src/relate-wasm/        the vendored bundle + MANIFEST.json (hashes, commit)
src/relate.ts           compile once, open opfs://<id>
src/opfs-shim.ts        browser OPFS API over ctx.storage.sql
src/wire.ts             the engine's statement envelope
src/do.ts               reference object: /cypher /execute /checkpoint /reset
src/worker.ts           reference router
src/index.ts            the library surface
patches/                the engine patches (0000 is the union)
scripts/sync-wasm.sh    vendor a freshly built bundle
scripts/verify-wasm.mjs check the bundle against the shim contract
docs/OPFS-SHIM.md       the shim contract
test/workerd/           the real bundle on real DO SQLite
```

## Setup

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm wasm:verify
```

## Using the library

```ts
import { openGraph, parseEnvelope, type ShimStorage } from "relate-do";

const db = await openGraph(ctx.storage as unknown as ShimStorage, "graph");
const envelopes = (db.executeScript("MATCH (n) RETURN count(n) AS n") as string[]).map(parseEnvelope);
```

`openGraph` is serialised per isolate: the bundle reads a module-global
(`navigator.storage`) during `prepareOpfs`, so two opens must not interleave.

## The reference object

| route | what |
|---|---|
| `POST /cypher` | `{ script, params? }` → `{ results: envelope[] }` |
| `POST /execute` | `{ query, params? }` → `envelope` |
| `POST /checkpoint` | fold the WAL |
| `POST /reset` | empty the store |
| `GET /health` | liveness |

## Rebuilding the bundle

```sh
git clone https://github.com/relatedb/relate
git -C relate checkout 78e218e2228e38e202492aa106f29bfcd07b6637
git -C relate apply patches/0000-relate-wasm-pinned.patch
(cd relate && bash scripts/build-wasm.sh --mode release)
bash scripts/sync-wasm.sh
```

`sync-wasm.sh` copies the bundle, re-records `MANIFEST.json`, and re-runs the
contract check. A contract failure is the point of the check.

## Gotchas

- **`ctx.storage.sql` only exists on a SQLite-backed object.** The migration
  must be `new_sqlite_classes`, not `new_classes`.
- **One store per object.** The store name is the OPFS directory; two objects
  with the same name in the same storage would contend for the same files.
- **The wasm is compiled once per isolate.** `initSync` with the
  `CompiledWasm` binding; no `fetch`, no `WebAssembly.compile`.
- **Envelopes are JSON strings.** `executeScript` returns an array of strings;
  `parseEnvelope` types them. Errors are in the envelope, not thrown.
- **`reset()` is not a delete.** It empties the store but keeps the backing;
  the shim's tables remain.
