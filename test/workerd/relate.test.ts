/**
 * The vendored Relate bundle, opened on Durable Object SQLite.
 *
 * These go through the reference Worker and the reference object, so what is
 * under test is the library as a host uses it: the OPFS shim, the wasm
 * initialisation, the envelope and the store's durability.
 */

import { SELF } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";

const post = (path: string, body: unknown) =>
  SELF.fetch(`https://relate-do.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(async () => {
  const response = await post("/reset", {});
  expect(response.status).toBe(200);
});

describe("relate", () => {
  it("runs Cypher and returns the engine envelope", async () => {
    const response = await post("/cypher", {
      script: "CREATE (n:Person {name: 'Ada', born: 1815}) RETURN n.name AS name, n.born AS born",
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { results: Array<{ rows: unknown[]; error: string | null }> };
    expect(body.results[0].error).toBeNull();
    expect(body.results[0].rows).toEqual([{ name: "Ada", born: 1815 }]);
  });

  it("keeps the store across statements", async () => {
    await post("/cypher", { script: "CREATE (n:Person {name: 'Ada'})" });
    await post("/cypher", { script: "CREATE (n:Person {name: 'Grace'})" });
    const response = await post("/execute", {
      query: "MATCH (n:Person) RETURN n.name AS name ORDER BY name",
    });
    const body = (await response.json()) as { rows: unknown[] };
    expect(body.rows).toEqual([{ name: "Ada" }, { name: "Grace" }]);
  });

  it("checkpoints without losing the store", async () => {
    await post("/cypher", { script: "CREATE (n:Person {name: 'Ada'})" });
    expect((await post("/checkpoint", {})).status).toBe(200);
    const response = await post("/execute", { query: "MATCH (n:Person) RETURN n.name AS name" });
    expect(((await response.json()) as { rows: unknown[] }).rows).toEqual([{ name: "Ada" }]);
  });

  it("classifies a syntax error rather than throwing", async () => {
    const response = await post("/execute", { query: "MATCH (" });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { error: string | null; errorCode?: string };
    expect(body.error).toBeTruthy();
    expect(body.errorCode).toMatch(/^Neo\./);
  });
});
