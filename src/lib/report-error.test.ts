import { afterEach, describe, expect, it, vi } from "vitest"

import { reportAndToast, reportError } from "@/lib/report-error"

const toastError = vi.fn()
vi.mock("sonner", () => ({ toast: { error: (message: string) => toastError(message) } }))

describe("reportError", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toastError.mockReset()
  })

  it("logs an error named after the context, carrying the original as its cause", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const original = new DOMException("denied", "NotAllowedError")

    reportError(original, "Could not copy the card link")

    expect(consoleError).toHaveBeenCalledOnce()
    const logged = consoleError.mock.calls[0]?.[0]
    expect(logged).toBeInstanceOf(Error)
    expect((logged as Error).message).toBe("Could not copy the card link")
    expect((logged as Error).cause).toBe(original)
    expect(toastError).not.toHaveBeenCalled()
  })

  it("also shows the message as one error toast", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})

    reportAndToast(new Error("down"), "Could not copy", "Could not copy the card link")

    expect(consoleError).toHaveBeenCalledOnce()
    expect(toastError).toHaveBeenCalledOnce()
    expect(toastError).toHaveBeenCalledWith("Could not copy")
  })
})
