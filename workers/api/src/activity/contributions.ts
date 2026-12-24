import { cachified } from "@epic-web/cachified";
import { ActivityUnavailable, Contributions } from "@repo/contracts/activity";
import type { ApiEnv } from "@repo/infra/worker-bindings";
import { cloudflareKvCacheAdapter } from "cachified-adapter-cloudflare-kv";
import { Duration, Effect, Schema } from "effect";

import { fetchContributions } from "./github.ts";

/**
 * Reads the contributions from KV and asks GitHub for new ones once a day. A day-old copy is
 * still served while the new one is fetched, and for as long as GitHub cannot be reached.
 */
export const readContributions = (env: ApiEnv, executionContext: ExecutionContext) =>
  env.GITHUB_TOKEN === ""
    ? Effect.fail(new ActivityUnavailable({}))
    : Effect.tryPromise({
        try: () =>
          cachified({
            key: "contributions",
            cache: cloudflareKvCacheAdapter({ kv: env.CACHE, keyPrefix: "github" }),
            ttl: Duration.toMillis("1 day"),
            swr: Infinity,
            checkValue: Schema.toStandardSchemaV1(Contributions),
            getFreshValue: () => Effect.runPromise(fetchContributions(env.GITHUB_TOKEN)),
            waitUntil: (refresh) => executionContext.waitUntil(refresh),
          }),
        catch: () => new ActivityUnavailable({}),
      });
