/**
 * The Relate engine, loaded once per isolate and opened once per Durable
 * Object.
 *
 * `@relate/relate-wasm` is the upstream WASM bundle, vendored into
 * `src/relate-wasm/` by `scripts/sync-wasm.sh` and rebuilt with four small
 * patches (`patches/`), each verified by `pnpm wasm:verify`:
 *
 *   0001  checkpoint()                  — fold the WAL on the host's schedule
 *   0002  statement deadline on wasm    — an inline clock at the cancel points
 *   0003  the classified error envelope — errorCode / gqlStatus / stage
 *   0004  managed transactions          — begin / run / commit / rollback
 *
 * It is otherwise used unmodified: the durable store is `opfs://<id>`, and
 * {@link ./opfs-shim.ts} is what makes that URI resolve against Durable Object
 * SQLite.
 */

import { initSync, RelateDb } from "./relate-wasm/relate.js";
// The adjacent wasm-bindgen `.d.ts` describes the module's internals and has no
// default export; the `CompiledWasm` import is typed by `wasm.d.ts`.
// @ts-ignore
import wasmModule from "./relate-wasm/relate_bg.wasm";
import { installDurableOpfs, type ShimStorage } from "./opfs-shim.ts";

export type { RelateDb };

/** Preview features a store is opened with. `ontology` unlocks `db.ontology.*`. */
export const PREVIEW = "ontology";

/** OPFS store names are one segment of 1–64 `[A-Za-z0-9_-]`. */
const STORE_NAME = /^[A-Za-z0-9_-]{1,64}$/;

export function isValidStoreName(name: string): boolean {
  return STORE_NAME.test(name);
}

let initialized = false;

/**
 * Compile-once per isolate. Workers forbid building modules at runtime, so the
 * module is a statically imported `CompiledWasm` and goes straight to
 * `initSync`.
 */
function ensureWasm(): void {
  if (initialized) return;
  initSync({ module: wasmModule });
  initialized = true;
}

/**
 * Opening reads a module-global (`navigator.storage`) that the bundled snippet
 * consults *during* `prepareOpfs`, and Durable Objects of one class share an
 * isolate. Serialising every open keeps that global pointing at the right
 * storage for the duration of its own prepare; once `open` resolves the engine
 * holds its handles directly and never reads the global again.
 */
let openChain: Promise<unknown> = Promise.resolve();

/** Open (or create) the durable store for one object. */
export function openGraph(storage: ShimStorage, id: string): Promise<RelateDb> {
  if (!isValidStoreName(id)) {
    throw new Error(`relate: ${JSON.stringify(id)} is not a valid store name`);
  }
  const run = openChain.then(async () => {
    ensureWasm();
    installDurableOpfs(storage);
    return await RelateDb.open(`opfs://${id}`, null, PREVIEW);
  });
  openChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export { parseEnvelope } from "./wire.ts";
export type { WireEnvelope } from "./wire.ts";
