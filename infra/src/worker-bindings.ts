import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Config from "effect/Config";
import * as Redacted from "effect/Redacted";

import type { DeploymentConfig } from "./deployment-config.ts";

/**
 * Each deployable's bindings, declared once. A Worker imports its `InferEnv`
 * type from this module.
 */

/**
 * A deploy needs a token. The stack also runs locally and in tests without one, and the site then
 * leaves the activity out.
 */
const githubToken = (environment: DeploymentConfig["environment"]) => {
  const none = Redacted.make("");
  if (environment === "test") return Config.succeed(none);
  const token = Config.Redacted("ACTIVITY_GITHUB_TOKEN");
  return environment === "local" ? token.pipe(Config.withDefault(none)) : token;
};

export const apiBindings = (
  environment: DeploymentConfig["environment"],
  cache: Cloudflare.KV.Namespace,
) => ({
  CACHE: cache,
  ENVIRONMENT: environment,
  GITHUB_TOKEN: githubToken(environment),
});

export const websiteBindings = (
  environment: DeploymentConfig["environment"],
  api: Cloudflare.Worker,
) => ({
  ACTIVITY: Cloudflare.WorkerEntrypoint(api, "ActivityApi"),
  ENVIRONMENT: environment,
});

export type ApiEnv = Cloudflare.InferEnv<ReturnType<typeof apiBindings>>;
export type WebsiteEnv = Cloudflare.InferEnv<ReturnType<typeof websiteBindings>>;
