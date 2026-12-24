# Alchemy infrastructure

Before changing an Alchemy stack, resource, or binding, fetch
[Alchemy's documentation index](https://alchemy.run/llms.txt) and read the pages
relevant to the change. Confirm API details against the installed Alchemy
package when the documentation and the pinned version differ.

Workers are plain modules: `Cloudflare.Worker` points `main` at a Worker's
`src/index.ts`, and the Worker types its env with `InferEnv` from
`src/worker-bindings.ts`. Bindings between Workers can't form a cycle.

Every resource is named `arishi-<role>-<stage>`. Add its name to `stagePolicy` in
`src/deployment-config.ts` with `resourceName`, and pass it to the resource. The
stack refuses to plan with a name that Alchemy generated. The check in
`src/resource-names.ts` reads `name` and `title`. If a new type keeps its name in
another property, such as a Workflow's `workflowName`, add that property to the
check. Only a type that has no name at all goes in `unnamed`.

Integration journeys follow [Alchemy's testing guide](https://alchemy.run/testing/testing-a-stack/).
`pnpm test:integration` runs them against local providers with `dev: true` and
must not create cloud resources. [Write tests](../docs/testing.mdx) covers the rest.
