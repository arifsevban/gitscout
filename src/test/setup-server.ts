import { afterAll, afterEach, beforeAll } from "vitest"

import { server } from "@/test/server"

// Server code runs in Node, so its tests skip jsdom and Testing Library: building a DOM for each of these files
// took most of the suite's time and made slow machines time out.
beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => server.resetHandlers())

afterAll(() => server.close())
