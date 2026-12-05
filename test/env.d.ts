/// <reference types="@cloudflare/vitest-plugin/types" />

import type { Env as RelateEnv } from "../src/env.ts";

declare global {
  namespace Cloudflare {
    interface Env extends RelateEnv {}
  }
}
