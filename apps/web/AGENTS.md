# Web application

Adishwar Rishi's personal website. It is a TanStack Start app (React 19 and
Vite) with file-based routing from TanStack Router and TanStack Query wired into
SSR through `@tanstack/react-router-ssr-query`. Alchemy deploys it as a
Cloudflare Website.

## Run the app

- `pnpm dev` at the repository root runs the whole stack through Alchemy. Use
  it for anything that reads Cloudflare bindings (`env.ACTIVITY`, `env.ENVIRONMENT`).
  Alchemy prints the web URL. It listens on port 1337, or the next free port
  when 1337 is taken. `pnpm dev` inside `apps/web` runs the same root command.
- `pnpm dev:ui` inside `apps/web` runs Vite alone on `http://localhost:8080`
  for UI work. It provides no bindings, so the home page leaves the GitHub
  activity out, and a module that imports `cloudflare:workers`, as
  `src/server/api-client.server.ts` does, fails to load.

Alchemy injects the Cloudflare Vite integration during development and
deployment. Keep `vite.config.ts` free of deployment adapters such as
`@cloudflare/vite-plugin` or Nitro.

## Check changes

```bash
pnpm --filter @repo/web build
pnpm exec turbo test --filter @repo/web
pnpm --filter @repo/web typecheck
pnpm check
```

The E2E project runs the built Worker in `dist/`, so the Turbo test task builds
first.

## Build the interface

Every interactive component comes from ui-sdk (`@ui-sdk/react`), which ships
behaviour and ARIA with no styles. Follow the ui-sdk skill: read
`node_modules/@ui-sdk/react/docs/llms.txt`, then the page for each component
you use. Style parts with Tailwind through their `data-*` state attributes.
Text and links stay plain HTML, except a link an agent should follow. Render that
one through `Button`, as `src/features/paper/nav.tsx` does for the section links.

## Check the interface through the agent bridge

`src/lib/agent.ts` creates ui-sdk's agent bridge and registers its WebMCP
tools. In development the page also exposes it as `window.agent`. To check a
change in the running app, open it with `pnpm dev:ui` and evaluate in the page:

```js
agent.snapshot(); // each ui-sdk component: name, state, actions
await agent.act({ steps: [{ ref: "Copy email address", action: "press" }] });
```

Read names and state from the bridge. Take a screenshot for layout and colour.

The section links are buttons to the bridge, so `{ ref: "Work", action: "press" }`
goes to a section. A plain link isn't listed.

A name must match one component. The bridge matches whole words, so a list called
"Work history" would stop an agent from pressing "Work".

[Write tests](../../docs/testing.mdx#interface-tests) covers interface tests,
which drive the page through the same bridge.

## Layout

- `src/routes/`: file-based routes. The router plugin regenerates
  `src/routeTree.gen.ts`; leave that file to it.
- `src/features/paper/`: the home page, written as a letter. `content.ts` holds
  its copy and links. `start-paper.ts` drives the pen, the drawings and the
  WebGPU paper, and finds its elements by the ids and classes in `page.tsx` and
  `paper.css`.
- `src/features/activity/`: the year of GitHub contributions, drawn as a pencil
  rubbing or as Sydney at night. `drawing-of-the-day.ts` picks one for each date.
  `stage.ts` runs either drawing, and `rubbing.ts` and `lights.ts` paint them.
- `src/components/`: components every route shares, such as the toast region.
- `src/lib/`: `AppProviders`, which the router's `Wrap` option puts around
  every route, the agent bridge, and the query client.
- `src/server/`: server-only calls to the API Worker.
- `src/global-styles/tailwind.css`: the paper theme's colours, fonts and
  breakpoints, as Tailwind tokens.
- `tests/`: mirrors `src/`. A `.test.ts` file runs in Node, a `.test.tsx` file
  renders in Chromium, and `tests/e2e/` requests pages from the built Worker.

## Icons

`public/favicon.svg` is the source: the A from the signature in
`src/features/paper/drawings.ts`, in ink on paper beside the margin rule. The
stroke under the crossbar runs into the crossbar, where the signature leaves a
narrow loop, because that loop fills unevenly at this line weight. The line
repeats along a slanted edge to get a broad nib's thick and thin strokes. The
root `t3.json` also names this file as the project's icon in T3 Code.

After changing the SVG, regenerate the two rasters from `apps/web/public`:

```bash
rsvg-convert -w 180 -h 180 favicon.svg | magick - -background '#f1e9da' \
  -alpha remove -strip apple-touch-icon.png
rsvg-convert -w 16 -h 16 favicon.svg -o /tmp/16.png
rsvg-convert -w 32 -h 32 favicon.svg -o /tmp/32.png
magick /tmp/16.png /tmp/32.png favicon.ico
```

## Environment variables

Vite exposes only `VITE_*` variables to the client, and they are public. Keep
secrets out of them. Put local values in `.env.local`, which Git ignores, and
list each name with a safe placeholder in `.env.example`.
