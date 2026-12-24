import { ActivityRpcs, ActivityUnavailable, Contributions } from "@repo/contracts/activity";
import { rpcWebHandler } from "@repo/contracts/server";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Schema } from "effect";

let contributions: Contributions | undefined;

/** Sets what the API answers with. It has nothing to give until a test calls this. */
export const setContributions = (days: typeof Contributions.Encoded | undefined) => {
  contributions = days && Schema.decodeSync(Contributions)(days);
};

const activityRpc = rpcWebHandler(
  ActivityRpcs,
  ActivityRpcs.toLayer({
    getContributions: () =>
      contributions ? Effect.succeed(contributions) : Effect.fail(new ActivityUnavailable({})),
  }),
);

/** The API's activity entrypoint, as the web app reaches it. */
export class Activity extends WorkerEntrypoint {
  override fetch(request: Request) {
    return activityRpc.handler(request);
  }
}
