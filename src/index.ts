/**
 * `relate-do` — RelateDB's wasm bundle, opened on Durable Object SQLite.
 *
 * The library is two pieces:
 *
 * - `openGraph(storage, id)` compiles the vendored module once per isolate and
 *   opens `opfs://<id>` against the storage you give it.
 * - `installDurableOpfs(storage)` is what makes that URI resolve: a browser
 *   OPFS API implemented over `ctx.storage.sql`.
 *
 * Nothing here is Durable-Object-specific except the `storage` argument, so the
 * same code runs against any object with the same two SQL methods.
 */

export { openGraph, isValidStoreName, PREVIEW, type RelateDb } from "./relate.ts";
export { parseEnvelope, ENGINE_VERSION, type WireEnvelope } from "./wire.ts";
export { installDurableOpfs, CHUNK_SIZE, type ShimStorage, type SqlStorage } from "./opfs-shim.ts";
