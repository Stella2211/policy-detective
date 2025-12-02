import { describe, it, expect, beforeEach, vi } from "vitest"
import { isExhibitionMode, setExhibitionMode } from "./exhibitionMode"

describe("exhibitionMode", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe("isExhibitionMode", () => {
    it("should return false when not set", () => {
      expect(isExhibitionMode()).toBe(false)
    })

    it("should return true when enabled", () => {
      localStorage.setItem("policy-detective-exhibition-mode", "true")
      expect(isExhibitionMode()).toBe(true)
    })

    it("should return false for invalid values", () => {
      localStorage.setItem("policy-detective-exhibition-mode", "invalid")
      expect(isExhibitionMode()).toBe(false)
    })
  })

  describe("setExhibitionMode", () => {
    it("should set exhibition mode to true", () => {
      setExhibitionMode(true)
      expect(localStorage.getItem("policy-detective-exhibition-mode")).toBe(
        "true",
      )
    })

    it("should remove from storage when disabled", () => {
      setExhibitionMode(true)
      setExhibitionMode(false)
      expect(localStorage.getItem("policy-detective-exhibition-mode")).toBe(
        null,
      )
    })
  })

  describe("integration", () => {
    it("should correctly toggle exhibition mode", () => {
      expect(isExhibitionMode()).toBe(false)

      setExhibitionMode(true)
      expect(isExhibitionMode()).toBe(true)

      setExhibitionMode(false)
      expect(isExhibitionMode()).toBe(false)
    })
  })

  describe("localStorage error handling", () => {
    it("should return false when localStorage throws an error", () => {
      const originalGetItem = localStorage.getItem
      vi.spyOn(localStorage, "getItem").mockImplementation(() => {
        throw new Error("localStorage not available")
      })

      expect(isExhibitionMode()).toBe(false)

      localStorage.getItem = originalGetItem
    })

    it("should silently fail when localStorage.setItem throws an error", () => {
      const originalSetItem = localStorage.setItem
      vi.spyOn(localStorage, "setItem").mockImplementation(() => {
        throw new Error("localStorage not available")
      })

      expect(() => setExhibitionMode(true)).not.toThrow()

      localStorage.setItem = originalSetItem
    })
  })
})
