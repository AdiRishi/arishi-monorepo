import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

/** One day's GitHub contributions. The date is a calendar day, such as `2026-12-24`. */
export const ContributionDay = Schema.Struct({
  date: Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u)),
  count: Schema.Int,
});
export type ContributionDay = typeof ContributionDay.Type;

/** The last year of contributions, oldest day first. */
export const Contributions = Schema.Array(ContributionDay);
export type Contributions = typeof Contributions.Type;

export class ActivityUnavailable extends Schema.TaggedError<
  ActivityUnavailable,
  { readonly brand: unique symbol }
>()("ActivityUnavailable", {}) {}

/** What the web app reads from the API about Adi's activity on GitHub. */
export class ActivityRpcs extends RpcGroup.make(
  Rpc.make("getContributions", { success: Contributions, error: ActivityUnavailable }),
) {}
