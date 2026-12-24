import { ActivityRpcs } from "@repo/contracts/activity";
import { clientOverBinding } from "@repo/contracts/client";
import { env } from "cloudflare:workers";

export const activityApi = clientOverBinding(ActivityRpcs, {
  binding: env.ACTIVITY,
  service: "api",
  timeout: "3 seconds",
});
