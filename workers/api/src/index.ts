import type { ApiEnv } from "@repo/infra/worker-bindings";
import { WorkerEntrypoint } from "cloudflare:workers";

import { activityRpc } from "./activity/rpc.ts";
import { apiRequest } from "./platform/worker-request.ts";

/** What the web app reads about Adi's activity on GitHub. */
export class ActivityApi extends WorkerEntrypoint<ApiEnv> {
  override fetch(request: Request): Promise<Response> {
    return activityRpc.handler(request, apiRequest.forRequest(this.env, this.ctx));
  }
}

export default {
  fetch: () => new Response("Not found", { status: 404 }),
} satisfies ExportedHandler<ApiEnv>;
