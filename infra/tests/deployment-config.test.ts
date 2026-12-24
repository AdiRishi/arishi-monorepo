import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";

import { decodeStage, stagePolicy } from "../src/deployment-config.ts";

it.effect("accepts the supported deployment stages", () =>
  Effect.gen(function* () {
    expect(yield* decodeStage("dev")).toBe("dev");
    expect(yield* decodeStage("staging")).toBe("staging");
    expect(stagePolicy("staging").environment).toBe("staging");
    expect(stagePolicy("test-deadbeef").environment).toBe("test");
    expect(yield* decodeStage("prod")).toBe("prod");
    expect(yield* decodeStage("test-deadbeef")).toBe("test-deadbeef");
    expect(yield* decodeStage("pr-42")).toBe("pr-42");
  }),
);

it("gives each pull request its own resources without claiming the production domains", () => {
  expect(stagePolicy("pr-42")).toEqual({
    environment: "preview",
    web: { name: "arishi-web-pr-42", workersDev: true, domain: null },
    api: { name: "arishi-api-pr-42" },
    cache: { name: "arishi-cache-pr-42" },
  });
});

it("keeps both production hostnames on the web Worker", () => {
  expect(stagePolicy("prod")).toEqual({
    environment: "production",
    web: {
      name: "arishi-web-prod",
      workersDev: true,
      domain: { name: "adishwar-rishi.com", aliases: ["www.adishwar-rishi.com"] },
    },
    api: { name: "arishi-api-prod" },
    cache: { name: "arishi-cache-prod" },
  });
});

it.effect("rejects unsupported deployment stages", () =>
  Effect.gen(function* () {
    for (const stage of ["production", "test", "test-local", "test-123", "pr-", "pr-0", "pr-abc"]) {
      const invalid = yield* Effect.flip(decodeStage(stage));
      expect(invalid._tag).toBe("ConfigError");
    }
  }),
);
