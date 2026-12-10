import type { z } from "zod"

type Handler = (input: { data: unknown }) => unknown

type Builder = {
  validator: (schema: z.ZodType) => Builder
  handler: (fn: Handler) => (input?: { data?: unknown }) => Promise<unknown>
}

function build(schema?: z.ZodType): Builder {
  return {
    validator: (next) => build(next),
    // Parsing the way Start does: what the schema doesn't name never reaches the handler.
    handler: (fn) => async (input) => fn({ data: schema ? schema.parse(input?.data) : undefined })
  }
}

/**
 * Stands in for `@tanstack/react-start` in tests: outside Start's server runtime a server function can't be
 * called, so this runs the validator and the handler directly. Mock the module with
 * `vi.mock("@tanstack/react-start", () => startStub)`.
 */
export const startStub = {
  createServerFn: () => build(),
  createServerOnlyFn: <T>(fn: T) => fn
}
