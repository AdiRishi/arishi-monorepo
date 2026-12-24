import { ContributionDay, type Contributions } from "@repo/contracts/activity";
import { Effect, Schema } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

/** `viewer` is whoever owns the token, so the counts include private work. */
const query = `{
  viewer {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

const CalendarResponse = Schema.Struct({
  data: Schema.Struct({
    viewer: Schema.Struct({
      contributionsCollection: Schema.Struct({
        contributionCalendar: Schema.Struct({
          weeks: Schema.Array(
            Schema.Struct({
              contributionDays: Schema.Array(
                Schema.Struct({ date: ContributionDay.fields.date, contributionCount: Schema.Int }),
              ),
            }),
          ),
        }),
      }),
    }),
  }),
});

/** Reads the last year of contributions of the account that owns `token`. */
export const fetchContributions = Effect.fn("GitHub.fetchContributions")(
  function* (token: string) {
    const client = yield* HttpClient.HttpClient;
    const response = yield* HttpClientRequest.post("https://api.github.com/graphql").pipe(
      HttpClientRequest.bearerToken(token),
      // GitHub refuses a request without a user agent.
      HttpClientRequest.setHeader("user-agent", "contribution-calendar"),
      HttpClientRequest.bodyJson({ query }),
      Effect.flatMap(client.execute),
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(CalendarResponse)),
      Effect.timeout("10 seconds"),
    );
    const { weeks } = response.data.viewer.contributionsCollection.contributionCalendar;
    return weeks.flatMap((week) =>
      week.contributionDays.map(({ date, contributionCount }) => ({
        date,
        count: contributionCount,
      })),
    ) satisfies Contributions;
  },
  Effect.tapError((failure) => Effect.logError("GitHub contributions were not fetched", failure)),
  Effect.provide(FetchHttpClient.layer),
);
