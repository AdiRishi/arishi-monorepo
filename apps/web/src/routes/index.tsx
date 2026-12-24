import { createFileRoute } from "@tanstack/react-router";

import { getActivity } from "@/features/activity/functions";
import { PaperPage } from "@/features/paper/page";

export const Route = createFileRoute("/")({
  loader: () => getActivity(),
  // A section link changes the URL's hash, which must not load the year or draw it again.
  staleTime: Infinity,
  component: HomePage,
});

function HomePage() {
  return <PaperPage activity={Route.useLoaderData()} />;
}
