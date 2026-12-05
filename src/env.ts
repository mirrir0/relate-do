import type { RelateObject } from "./do.ts";

export interface Env {
  RELATE: DurableObjectNamespace<RelateObject>;
}
