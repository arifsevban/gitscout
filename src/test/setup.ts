import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, vi } from "vitest"

import { server } from "@/test/server"

// BotID loads Vercel's challenge script from the site's own origin, which only exists on Vercel.
vi.mock("botid/client/core", () => ({ initBotId: () => {} }))

beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
})

afterAll(() => server.close())
