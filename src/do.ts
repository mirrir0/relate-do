/**
 * A reference Durable Object: one Relate store, opened on this object's SQLite.
 *
 * This is the shape a host repeats per graph. The library itself is
 * `openGraph`/`installDurableOpfs`; this class is here so the package can be
 * deployed and tested as a Worker.
 */

import { DurableObject } from "cloudflare:workers";
import { openGraph, parseEnvelope, type RelateDb } from "./relate.ts";
import type { ShimStorage } from "./opfs-shim.ts";
import type { WireEnvelope } from "./wire.ts";
import type { Env } from "./env.ts";

/** One object, one store. */
const STORE_ID = "graph";

export class RelateObject extends DurableObject<Env> {
  #db: RelateDb | null = null;
  #ready: Promise<void> | null = null;

  async #ensure(): Promise<RelateDb> {
    if (!this.#ready) {
      this.#ready = (async () => {
        // `ctx.storage.sql` is only present on a SQLite-backed Durable Object
        // (`new_sqlite_classes` in the migration).
        this.#db = await openGraph(this.ctx.storage as unknown as ShimStorage, STORE_ID);
      })().catch((error) => {
        this.#ready = null;
        this.#db = null;
        throw error;
      });
    }
    await this.#ready;
    return this.#db!;
  }

  /** Run a Cypher script; one envelope per statement. */
  async cypher(script: string, params: string | null = null): Promise<WireEnvelope[]> {
    const db = await this.#ensure();
    const envelopes = db.executeScript(script, params) as unknown as string[];
    return envelopes.map(parseEnvelope);
  }

  /** Run one Cypher statement. */
  async execute(query: string, params: string | null = null): Promise<WireEnvelope> {
    const db = await this.#ensure();
    return parseEnvelope(db.execute(query, params));
  }

  /** Fold the write-ahead log into the snapshot. */
  async checkpoint(): Promise<void> {
    const db = await this.#ensure();
    db.checkpoint();
  }

  /** Drop the store's contents, keeping the same backing. */
  async reset(): Promise<void> {
    const db = await this.#ensure();
    db.reset();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/health") return json({ ok: true });

      if (url.pathname === "/cypher" || url.pathname === "/execute") {
        if (request.method !== "POST") return json({ error: "use POST" }, 405);
        const body = (await request.json()) as { script?: string; query?: string; params?: string | null };
        const params = body.params ?? null;
        if (url.pathname === "/cypher") {
          if (typeof body.script !== "string") return json({ error: "`script` is required" }, 400);
          return json({ results: await this.cypher(body.script, params) });
        }
        if (typeof body.query !== "string") return json({ error: "`query` is required" }, 400);
        return json(await this.execute(body.query, params));
      }

      if (url.pathname === "/checkpoint") {
        await this.checkpoint();
        return json({ ok: true });
      }

      if (url.pathname === "/reset") {
        await this.reset();
        return json({ ok: true });
      }

      return json({ error: "not found" }, 404);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : String(error) }, 500);
    }
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(`${JSON.stringify(body, null, 2)}\n`, {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
