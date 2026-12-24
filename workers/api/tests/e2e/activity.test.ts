import { expect, it } from "@effect/vitest";
import { ActivityRpcs, ActivityUnavailable } from "@repo/contracts/activity";
import { clientOverBinding } from "@repo/contracts/client";
import { env, exports } from "cloudflare:workers";
import { Effect, Schedule } from "effect";
import { afterEach, beforeEach, vi } from "vitest";

const activityApi = clientOverBinding(ActivityRpcs, {
  binding: exports.ActivityApi,
  service: "api",
  timeout: "30 seconds",
});

/**
 * GitHub's GraphQL API as the Worker meets it, serving a calendar only to the Worker's token.
 * Returns a wait for its nth request, because a refresh outlives the read that started it.
 */
function gitHub(answer: () => Response) {
  let requests = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const request = new Request(input, init);
    if (request.url !== "https://api.github.com/graphql")
      return Promise.reject(new Error(`Unexpected request to ${request.url}`));
    requests++;
    return Promise.resolve(
      request.headers.get("authorization") === "Bearer github-token"
        ? answer()
        : Response.json({ message: "Bad credentials" }, { status: 401 }),
    );
  });
  return (count: number) =>
    Effect.sleep("20 millis").pipe(
      Effect.repeat({ until: () => requests >= count }),
      Effect.timeout("3 seconds"),
    );
}

const calendar = (...weeks: { date: string; contributionCount: number }[][]) =>
  Response.json({
    data: {
      viewer: {
        contributionsCollection: {
          contributionCalendar: {
            weeks: weeks.map((contributionDays) => ({ contributionDays })),
          },
        },
      },
    },
  });

const monday = [{ date: "2026-12-21", contributionCount: 34 }];
const tuesday = [{ date: "2026-12-22", contributionCount: 95 }];

beforeEach(async () => {
  const { keys } = await env.CACHE.list();
  await Promise.all(keys.map(({ name }) => env.CACHE.delete(name)));
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-21T00:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.live("reports that activity is unavailable when GitHub fails and nothing is stored", () =>
  Effect.gen(function* () {
    const api = yield* activityApi;
    gitHub(() => new Response("Bad gateway", { status: 502 }));

    expect(yield* Effect.flip(api.getContributions())).toEqual(new ActivityUnavailable({}));
  }),
);

it.live("keeps a day's copy, then serves it once more while it fetches the next", () =>
  Effect.gen(function* () {
    const api = yield* activityApi;
    gitHub(() => calendar([{ date: "2026-12-20", contributionCount: 0 }], monday));
    const stored = [
      { date: "2026-12-20", count: 0 },
      { date: "2026-12-21", count: 34 },
    ];
    expect(yield* api.getContributions()).toEqual(stored);

    gitHub(() => calendar(monday, tuesday));
    vi.setSystemTime(new Date("2026-12-21T23:59:00Z"));
    expect(yield* api.getContributions()).toEqual(stored);

    vi.setSystemTime(new Date("2026-12-22T00:01:00Z"));
    expect(yield* api.getContributions()).toEqual(stored);
    const refreshed = yield* api.getContributions().pipe(
      Effect.repeat({
        until: (days) => days.at(-1)?.date === "2026-12-22",
        schedule: Schedule.spaced("20 millis"),
      }),
      Effect.timeout("3 seconds"),
    );
    expect(refreshed).toEqual([
      { date: "2026-12-21", count: 34 },
      { date: "2026-12-22", count: 95 },
    ]);
  }),
);

it.live("keeps serving the last copy while GitHub cannot be reached", () =>
  Effect.gen(function* () {
    const api = yield* activityApi;
    gitHub(() => calendar(monday));
    const stored = [{ date: "2026-12-21", count: 34 }];
    expect(yield* api.getContributions()).toEqual(stored);

    const requested = gitHub(() => new Response("Bad gateway", { status: 502 }));
    vi.setSystemTime(new Date("2027-02-01T00:00:00Z"));

    expect(yield* api.getContributions()).toEqual(stored);
    yield* requested(1);
    expect(yield* api.getContributions()).toEqual(stored);
    yield* requested(2);
  }),
);
