/**
 * The reference Worker: one object, one Relate store.
 *
 * Routes are on `RelateObject`; this is only the router and the object name.
 */

import type { Env } from "./env.ts";

export { RelateObject } from "./do.ts";

const OBJECT_NAME = "default";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return new Response(`${JSON.stringify({ ok: true })}\n`, {
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }
    const stub = env.RELATE.get(env.RELATE.idFromName(OBJECT_NAME));
    return stub.fetch(request);
  },
} satisfies ExportedHandler<Env>;
