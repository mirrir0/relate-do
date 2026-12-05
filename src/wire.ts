/**
 * The engine's own statement envelope.
 *
 * Relate returns one JSON string per statement (`relate::execute_wire`). The
 * fields are the engine's — `columns`, `rows`, `stats`, `error` — and the
 * classified error fields are the ones the wasm build carries beside the
 * message. This library does not translate them; it types them.
 */

export const ENGINE_VERSION = "1.5.1";

export interface WireEnvelope {
  columns: string[];
  columnTypes?: string[];
  rows: Array<Record<string, unknown>>;
  stats: Record<string, number>;
  notifications?: unknown[];
  elapsed_ms?: number;
  plan?: unknown;
  error: string | null;
  errorCode?: string;
  errorGqlStatus?: string;
  errorStage?: string;
  errorRetryable?: boolean;
  created?: Array<{ catalog?: string; schema: string; table: string }>;
}

export const parseEnvelope = (json: string): WireEnvelope => JSON.parse(json) as WireEnvelope;
