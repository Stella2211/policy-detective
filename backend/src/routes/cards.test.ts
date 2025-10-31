import { describe, it, expect, beforeEach } from "vitest"
import { SELF } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

describe("Cards API", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    // Get D1 database instance from test environment
    const env = await SELF.fetch("http://localhost").then(
      (res) => res as unknown as { env: { policy_detective_db: D1Database } },
    )
    db = drizzle(env.env.policy_detective_db, { schema })

    // Clean up cards table before each test
    await db.delete(schema.cards)
  })

  describe("GET /cards", () => {
    it("should return empty array when no cards exist", async () => {
      const response = await SELF.fetch("http://localhost/cards")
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

      const response = await SELF.fetch("http://localhost/cards")
      expect(response.status).toBe(200)

      const cards = await response.json()
      expect(Array.isArray(cards)).toBe(true)
      expect(cards).toHaveLength(2)
      expect(cards[0]).toHaveProperty("id")
      expect(cards[0]).toHaveProperty("title")
      expect(cards[0]).toHaveProperty("imageUrl")
      expect(typeof cards[0].id).toBe("number")
      expect(typeof cards[0].title).toBe("string")
      expect(cards[0].title).toBe("Test Card 1")
      expect(cards[0].imageUrl).toContain("cards/test1.jpg")
      expect(cards[1].imageUrl).toBe(null)
    })
  })

  describe("POST /cards", () => {
    it("should create a new card", async () => {
      const newCard = {
        title: "New Card",
        description: "New Description",
        imageKey: "cards/new.jpg",
      }

      const response = await SELF.fetch("http://localhost/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCard),
      })

      expect(response.status).toBe(201)

      const card = await response.json()
      expect(card).toHaveProperty("id")
      expect(card).toHaveProperty("title")
      expect(card).toHaveProperty("description")
      expect(card).toHaveProperty("imageUrl")
      expect(typeof card.id).toBe("number")
      expect(typeof card.title).toBe("string")
      expect(typeof card.description).toBe("string")
      expect(card.title).toBe(newCard.title)
      expect(card.description).toBe(newCard.description)
      expect(card.imageUrl).toContain(newCard.imageKey)
    })

    it("should create a card without imageKey", async () => {
      const newCard = {
        title: "Card Without Image",
        description: "No image",
      }

      const response = await SELF.fetch("http://localhost/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCard),
      })

      expect(response.status).toBe(201)

      const card = await response.json()
      expect(card).toHaveProperty("imageUrl")
      expect(card.imageUrl).toBe(null)
    })
  })

  describe("PUT /cards/:id", () => {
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

      const response = await SELF.fetch(
        `http://localhost/cards/${cardId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updateData),
        },
      )

      expect(response.status).toBe(200)

      const card = await response.json()
      expect(card).toHaveProperty("title")
      expect(card).toHaveProperty("description")
      expect(card).toHaveProperty("isActive")
      expect(typeof card.title).toBe("string")
      expect(typeof card.description).toBe("string")
      expect(typeof card.isActive).toBe("boolean")
      expect(card.title).toBe(updateData.title)
      expect(card.description).toBe(updateData.description)
      expect(card.isActive).toBe(false)
    })

    it("should return 404 for non-existent card", async () => {
      const response = await SELF.fetch("http://localhost/cards/99999", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Updated",
          description: "Updated",
          imageKey: null,
          isActive: true,
        }),
      })

      expect(response.status).toBe(404)
      const error = await response.json()
      expect(error).toHaveProperty("error")
      expect(typeof error.error).toBe("string")
      expect(error.error).toBe("Card not found")
    })
  })

  describe("DELETE /cards/:id", () => {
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

      const response = await SELF.fetch(
        `http://localhost/cards/${cardId}`,
        {
          method: "DELETE",
        },
      )

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result).toHaveProperty("message")
      expect(typeof result.message).toBe("string")
      expect(result.message).toBe("Card deleted successfully")

      // Verify card is deleted
      const cards = await db
        .select()
        .from(schema.cards)
        .where(schema.cards.id === cardId)
      expect(cards).toHaveLength(0)
    })

    it("should return 404 for non-existent card", async () => {
      const response = await SELF.fetch(
        "http://localhost/cards/99999",
        {
          method: "DELETE",
        },
      )

      expect(response.status).toBe(404)
      const error = await response.json()
      expect(error).toHaveProperty("error")
      expect(typeof error.error).toBe("string")
      expect(error.error).toBe("Card not found")
    })
  })
})
