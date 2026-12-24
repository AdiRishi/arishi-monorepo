import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Function from "effect/Function";
import * as Record from "effect/Record";
import * as Schema from "effect/Schema";

import { resourceName } from "./resource-names.ts";

/** Primary hostname plus extra hostnames that serve the same site. */
export interface WebsiteDomain {
  readonly name: string;
  readonly aliases: readonly string[];
}

interface StagePolicy {
  readonly environment: "local" | "staging" | "production" | "preview" | "test";
  readonly web: { readonly workersDev: boolean; readonly domain: WebsiteDomain | null };
}

const stages = {
  dev: { environment: "local", web: { workersDev: true, domain: null } },
  staging: { environment: "staging", web: { workersDev: true, domain: null } },
  prod: {
    environment: "production",
    web: {
      workersDev: true,
      domain: { name: "adishwar-rishi.com", aliases: ["www.adishwar-rishi.com"] },
    },
  },
} as const;

const PreviewStage = Schema.TemplateLiteral([
  "pr-",
  Schema.String.check(Schema.isPattern(/^[1-9][0-9]*$/u)),
]);
const TestStage = Schema.TemplateLiteral([
  "test-",
  Schema.String.check(Schema.isPattern(/^[a-f0-9]{8}$/u)),
]);
export const Stage = Schema.Union([Schema.Literals(Record.keys(stages)), PreviewStage, TestStage]);
export type Stage = typeof Stage.Type;

export const decodeStage = Function.flow(
  Schema.decodeUnknownEffect(Stage),
  Effect.mapError((error) => new Config.ConfigError(error)),
);

export const stagePolicy = (stage: Stage) => {
  const policy: StagePolicy = Object.entries(stages).find(([name]) => name === stage)?.[1] ?? {
    environment: Schema.is(PreviewStage)(stage) ? "preview" : "test",
    web: { workersDev: true, domain: null },
  };

  return {
    environment: policy.environment,
    web: { ...policy.web, name: resourceName("web", stage) },
    api: { name: resourceName("api", stage) },
    cache: { name: resourceName("cache", stage) },
  };
};

export const deploymentConfig = Effect.fn("ApplicationPlatform.DeploymentConfig")(function* () {
  const stack = yield* Alchemy.Stack;
  const stage = yield* decodeStage(stack.stage);
  return { ...stagePolicy(stage), stage };
});

export type DeploymentConfig = Effect.Success<ReturnType<typeof deploymentConfig>>;
