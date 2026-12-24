import type { ApiEnv } from "@repo/infra/worker-bindings";
import { kv, text, workerTest } from "@repo/testing/worker-config";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    workerTest<ApiEnv>({
      main: "./tests/e2e/worker.ts",
      bindings: {
        CACHE: kv,
        ENVIRONMENT: text("test"),
        GITHUB_TOKEN: text("github-token"),
      },
    }),
  ],
  test: {
    name: "e2e",
    include: ["tests/e2e/**/*.test.ts"],
    // A file's first request loads the Worker, which takes seconds while other suites run beside it.
    testTimeout: 60_000,
  },
});
