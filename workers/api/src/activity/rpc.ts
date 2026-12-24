import { ActivityRpcs } from "@repo/contracts/activity";
import { rpcWebHandler } from "@repo/contracts/server";

import { apiRequest } from "../platform/worker-request.ts";
import { readContributions } from "./contributions.ts";

export const activityRpc = rpcWebHandler(
  ActivityRpcs,
  ActivityRpcs.toLayer({
    getContributions: () =>
      apiRequest.service.use(({ env, executionContext }) =>
        readContributions(env, executionContext),
      ),
  }),
);
