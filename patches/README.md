# The Relate patches

`relate/` is a gitignored clone of `relatedb/relate` at the commit named in
`src/relate-wasm/MANIFEST.json`. The vendored bundle was built from that clone
**with the patches below applied**, so reproducing the bundle means reproducing
the tree.

## `0000-relate-wasm-pinned.patch`

The authoritative diff: from the pinned commit to the tree the bundle was built
from, as one patch. It applies cleanly to the pinned commit and is what CI
applies before `scripts/verify-wasm.mjs` checks that each surface the shim
depends on is really there.

```bash
git init relate
git -C relate remote add origin https://github.com/relatedb/relate
git -C relate fetch --depth 1 origin "$(node -p "require('./src/relate-wasm/MANIFEST.json').relateCommit")"
git -C relate checkout FETCH_HEAD
git -C relate apply patches/0000-relate-wasm-pinned.patch
```

## `0001`–`0004`

The per-concern record: checkpoint, statement deadline, error classification,
managed transactions. They are kept because they explain *why* each hunk exists,
and `scripts/verify-wasm.mjs` cites them by name when a surface is missing.

They are not the way to reproduce the tree. `0002` and `0004` were generated
against an intermediate tree and no longer apply to the pinned commit on their
own; `0000` is the union that does. A patch that no longer applies is a patch
nobody can use, so treat `0000` as the source and these as the commentary.
