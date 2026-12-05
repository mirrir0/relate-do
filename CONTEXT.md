# relate-do

A RelateDB graph hosted inside a Cloudflare Durable Object. This is the
vocabulary the project uses for that.

## Language

**Bundle**:
The upstream `@relate/relate-wasm` build: JavaScript glue, WebAssembly module
and snippets, vendored as one unit.
_Avoid_: library, package, wasm

**Patch**:
A diff applied to the upstream Relate checkout before the bundle is built.
Patches are the source of truth; the vendored bundle is their result.
_Avoid_: change, modification

**Store**:
One durable graph, opened as `opfs://<id>`. A store is a set of files, not a
single value.
_Avoid_: database, graph file

**Slot**:
A fixed-size file in the store's pool. The engine's VFS addresses storage by
slot, so a store is catalog plus slots.
_Avoid_: chunk, page

**Shim**:
The implementation of the browser OPFS API over Durable Object SQLite, which
makes the bundle's `opfs://` open work without a browser.
_Avoid_: adapter, polyfill, backend

**Contract**:
The exact browser surface the bundle's `opfs.js` snippet calls, and the handle
methods it uses. The shim implements exactly this; anything new is a change.
_Avoid_: interface, API

**Envelope**:
The engine's own JSON result for one statement: columns, rows, stats, and a
classified error when there is one.
_Avoid_: response, result, payload

**Checkpoint**:
Folding the write-ahead log into the store's snapshot. On wasm it is explicit,
because there is no background checkpoint thread.
_Avoid_: commit, flush, save

**Object**:
The Durable Object that owns one store and serialises access to it.
_Avoid_: instance, container, worker
