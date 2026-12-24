import * as Cloudflare from "@alchemy.run/cloudflare";
import * as GitHub from "@alchemy.run/github";
import { expect, it } from "@effect/vitest";
import * as Alchemy from "alchemy";
import * as Provider from "alchemy/Provider";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { Infrastructure } from "../alchemy.run.ts";
import { requireResourceNames } from "../src/resource-names.ts";

/** A stack as a pull request's preview job declares it, with no provider to deploy it. */
const pullRequest42 = Layer.mergeAll(
  Layer.sync(Alchemy.Stack, () => ({
    name: "ArishiMonorepo",
    stage: "pr-42",
    resources: {},
    bindings: {},
    actions: {},
  })),
  Layer.effect(Cloudflare.Providers, Provider.collection([])),
  Layer.effect(GitHub.Providers, Provider.collection([])),
  ConfigProvider.layer(
    ConfigProvider.fromUnknown({
      ACTIVITY_GITHUB_TOKEN: "token",
      GITHUB_ACTIONS: "true",
      GITHUB_REPOSITORY: "owner/repository",
      GITHUB_REPOSITORY_OWNER: "owner",
      GITHUB_SHA: "0000000",
      PULL_REQUEST: "42",
    }),
  ),
);

it.effect("names every resource the stack declares", () =>
  Effect.gen(function* () {
    yield* Infrastructure;
    yield* requireResourceNames();

    const { resources } = yield* Alchemy.Stack;
    expect(Object.keys(resources)).toContain("PreviewComment");
  }).pipe(Effect.provide(pullRequest42)),
);

it.effect("refuses resources that would get another name, and says which ones", () =>
  Effect.gen(function* () {
    yield* Cloudflare.KV.Namespace("Named", { title: "arishi-named-pr-42" });
    yield* Cloudflare.KV.Namespace("Sessions");
    yield* Cloudflare.R2.Bucket("Uploads", { name: "uploads" });

    const refusal = yield* requireResourceNames().pipe(
      Effect.catchDefect((defect) => Effect.succeed(String(defect))),
    );

    expect(refusal).toBe(
      "Error: Name these resources with resourceName() from infra/src/resource-names.ts: Sessions (Cloudflare.KV.Namespace), Uploads (Cloudflare.R2.Bucket)",
    );
  }).pipe(Effect.provide(pullRequest42)),
);
