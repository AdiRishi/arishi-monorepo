import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { Effect } from "effect";

import { runApiRequest } from "@/server/api-request";

import { drawingOfTheDay } from "./drawing-of-the-day";

/** The year's contributions and today's drawing of them, or null when the API has none to give. */
export const getActivity = createServerFn({ method: "GET" }).handler(async () => {
  try {
    // Loaded here because `pnpm dev:ui` serves the page without the Workers runtime.
    const { activityApi } = await import("@/server/api-client.server");
    const contributions = await runApiRequest(
      Effect.scoped(Effect.flatMap(activityApi, (api) => api.getContributions())),
      getRequest().signal,
    );
    return { contributions, drawing: drawingOfTheDay(new Date()) };
  } catch {
    return null;
  }
});
