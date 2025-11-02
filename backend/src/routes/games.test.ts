import { describe, it, expect, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import { testClient } from "../test-helpers"

describe("Games API - Validation", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    db = drizzle(env.policy_detective_db, { schema })

    // Clean up tables before each test
    await db.delete(schema.games)
    await db.delete(schema.rooms)
  })

  describe("POST /games - Validation", () => {
    it("should reject invalid room UUID", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: "invalid-uuid",
          selectedCardId: 1,
          politicianPlayerId: "player1",
          detectivePlayerIds: ["player2"],
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject negative card ID", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: crypto.randomUUID(),
          selectedCardId: -1,
          politicianPlayerId: "player1",
          detectivePlayerIds: ["player2"],
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject empty politician player ID", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: crypto.randomUUID(),
          selectedCardId: 1,
          politicianPlayerId: "",
          detectivePlayerIds: ["player2"],
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject empty detective player IDs array", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: crypto.randomUUID(),
          selectedCardId: 1,
          politicianPlayerId: "player1",
          detectivePlayerIds: [],
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject more than 3 detectives", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: crypto.randomUUID(),
          selectedCardId: 1,
          politicianPlayerId: "player1",
          detectivePlayerIds: ["player2", "player3", "player4", "player5"],
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject empty detective player ID in array", async () => {
      const response = await testClient.games.$post({
        json: {
          roomId: crypto.randomUUID(),
          selectedCardId: 1,
          politicianPlayerId: "player1",
          detectivePlayerIds: [""],
        },
      })

      expect(response.status).toBe(400)
    })
  })

  describe("GET /games/:id - Validation", () => {
    it("should reject invalid UUID format", async () => {
      const response = await testClient.games[":id"].$get({
        param: { id: "invalid-uuid" },
      })

      expect(response.status).toBe(400)
    })
  })

  describe("PUT /games/:id - Validation", () => {
    it("should reject invalid UUID format", async () => {
      const response = await testClient.games[":id"].$put({
        param: { id: "invalid-uuid" },
        json: {
          questionsCount: 1,
          result: "detective_win",
          guessedCardId: null,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject negative questions count", async () => {
      const response = await testClient.games[":id"].$put({
        param: { id: crypto.randomUUID() },
        json: {
          questionsCount: -1,
          result: "detective_win",
          guessedCardId: null,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject questions count greater than 3", async () => {
      const response = await testClient.games[":id"].$put({
        param: { id: crypto.randomUUID() },
        json: {
          questionsCount: 4,
          result: "detective_win",
          guessedCardId: null,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject invalid result value", async () => {
      const response = await testClient.games[":id"].$put({
        param: { id: crypto.randomUUID() },
        json: {
          questionsCount: 1,
          result: "invalid_result" as "detective_win" | "politician_win",
          guessedCardId: null,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject negative guessed card ID", async () => {
      const response = await testClient.games[":id"].$put({
        param: { id: crypto.randomUUID() },
        json: {
          questionsCount: 1,
          result: "detective_win",
          guessedCardId: -1,
        },
      })

      expect(response.status).toBe(400)
    })
  })

  describe("GET /games/:id/questions - Validation", () => {
    it("should reject invalid UUID format", async () => {
      const response = await testClient.games[":id"].questions.$get({
        param: { id: "invalid-uuid" },
      })

      expect(response.status).toBe(400)
    })
  })
})
