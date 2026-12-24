import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

const prefix = "arishi-";

/** What a dashboard lists a resource as, such as `arishi-cache-prod`. */
export const resourceName = (role: string, stage: string) => `${prefix}${role}-${stage}`;

/** Resource types that have no name of their own. */
const unnamed = new Set(["GitHub.Comment"]);

/**
 * Stops the plan when a resource in the stack is not named with `resourceName`. Alchemy would
 * otherwise give it a generated name that ends in random characters.
 */
export const requireResourceNames = Effect.fn("requireResourceNames")(function* () {
  const { resources, stage } = yield* Alchemy.Stack;
  const generated = Object.values(resources).filter(({ Type, Props }) => {
    if (unnamed.has(Type)) return false;
    const name: unknown = Props?.name ?? Props?.title;
    return !(
      Schema.is(Schema.String)(name) &&
      name.startsWith(prefix) &&
      name.endsWith(`-${stage}`)
    );
  });
  if (generated.length === 0) return;
  const list = generated.map(({ LogicalId, Type }) => `${LogicalId} (${Type})`).join(", ");
  return yield* Effect.die(
    new Error(`Name these resources with resourceName() from infra/src/resource-names.ts: ${list}`),
  );
});
