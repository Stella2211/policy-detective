import { describe, it, expect, beforeAll, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"
import {
  testClient,
  getValidTestToken,
  createAuthClient,
} from "../test-helpers"
import { applyMigrations } from "../test-setup"
import type { AppType } from "../index"
import type { hc } from "hono/client"

describe("Cards API", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>
  let authClient: ReturnType<typeof hc<AppType>>

  beforeAll(async () => {
    // マイグレーションを適用
    await applyMigrations()

    // 認証トークンを取得
    const token = await getValidTestToken()
    authClient = createAuthClient(token)
  })

  beforeEach(async () => {
    db = drizzle(env.policy_detective_db, { schema })

    // Clean up cards table before each test
    await db.delete(schema.cards)
  })

  describe("GET /cards", () => {
    it("should return empty array when no cards exist", async () => {
      const response = await testClient.cards.$get()
      expect(response.status).toBe(200)

      const cards = await response.json()
      expect(Array.isArray(cards)).toBe(true)
      expect(cards).toHaveLength(0)
    })

    it("should return all cards with imageUrl", async () => {
      // Insert test cards
      await db.insert(schema.cards).values([
        {
          title: "Test Card 1",
          description: "Description 1",
          imageKey: "cards/test1.jpg",
        },
        {
          title: "Test Card 2",
          description: "Description 2",
          imageKey: null,
        },
      ])

      const response = await testClient.cards.$get()
      expect(response.status).toBe(200)

      const cards = await response.json()
      expect(Array.isArray(cards)).toBe(true)
      expect(cards).toHaveLength(2)
      expect(cards[0].title).toBe("Test Card 1")
      expect(cards[0].imageUrl).toContain("cards/test1.jpg")
      expect(cards[1].imageUrl).toBe(null)
    })
  })

  describe("POST /admin/cards", () => {
    it("should create a new card", async () => {
      const newCard = {
        title: "New Card",
        description: "New Description",
        imageKey: "cards/new.jpg",
      }

      const response = await authClient.admin.cards.$post({
        json: newCard,
      })

      expect(response.status).toBe(201)

      const card = await response.json()
      expect(card.title).toBe(newCard.title)
      expect(card.description).toBe(newCard.description)
      expect(card.imageUrl).toContain(newCard.imageKey)
    })

    it("should create a card without imageKey", async () => {
      const newCard = {
        title: "Card Without Image",
        description: "No image",
      }

      const response = await authClient.admin.cards.$post({
        json: newCard,
      })

      expect(response.status).toBe(201)

      const card = await response.json()
      expect(card.imageUrl).toBe(null)
    })
  })

  describe("PUT /admin/cards/:id", () => {
    it("should update an existing card", async () => {
      // Insert a test card
      const inserted = await db
        .insert(schema.cards)
        .values({
          title: "Original Title",
          description: "Original Description",
          imageKey: null,
        })
        .returning()

      const cardId = inserted[0].id

      const updateData = {
        title: "Updated Title",
        description: "Updated Description",
        imageKey: "cards/updated.jpg",
        isActive: false,
      }

      const response = await authClient.admin.cards[":id"].$put({
        param: { id: cardId.toString() },
        json: updateData,
      })

      expect(response.status).toBe(200)

      const card = await response.json()
      expect(card.title).toBe(updateData.title)
      expect(card.description).toBe(updateData.description)
      expect(card.isActive).toBe(false)
    })

    it("should return 404 for non-existent card", async () => {
      const response = await authClient.admin.cards[":id"].$put({
        param: { id: "99999" },
        json: {
          title: "Updated",
          description: "Updated",
          imageKey: null,
          isActive: true,
        },
      })

      expect(response.status).toBe(404)
    })
  })

  describe("DELETE /admin/cards/:id", () => {
    it("should delete an existing card", async () => {
      // Insert a test card
      const inserted = await db
        .insert(schema.cards)
        .values({
          title: "Card to Delete",
          description: "Will be deleted",
          imageKey: null,
        })
        .returning()

      const cardId = inserted[0].id

      const response = await authClient.admin.cards[":id"].$delete({
        param: { id: cardId.toString() },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result.message).toBe("Card deleted successfully")
    })

    it("should return 404 for non-existent card", async () => {
      const response = await authClient.admin.cards[":id"].$delete({
        param: { id: "99999" },
      })

      expect(response.status).toBe(404)
    })
  })
})
