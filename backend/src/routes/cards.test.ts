import { describe, it, expect, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import { eq } from "drizzle-orm"
import * as schema from "../db/schema"
import { testClient } from "../test-helpers"

describe("Cards API", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>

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

      const response = await testClient.admin.cards.$post({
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

      const response = await testClient.admin.cards.$post({
        json: newCard,
      })

      expect(response.status).toBe(201)

      const card = await response.json()
      expect(card.imageUrl).toBe(null)
    })

    describe("Validation", () => {
      it("should reject empty title", async () => {
        const response = await testClient.admin.cards.$post({
          json: { title: "", description: "test" },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject title exceeding 200 characters", async () => {
        const response = await testClient.admin.cards.$post({
          json: {
            title: "a".repeat(201),
            description: "test",
          },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject empty description", async () => {
        const response = await testClient.admin.cards.$post({
          json: { title: "test", description: "" },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject description exceeding 1000 characters", async () => {
        const response = await testClient.admin.cards.$post({
          json: {
            title: "test",
            description: "a".repeat(1001),
          },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject missing title", async () => {
        const response = await testClient.admin.cards.$post({
          json: { description: "test" } as { title: string; description: string },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject missing description", async () => {
        const response = await testClient.admin.cards.$post({
          json: { title: "test" } as { title: string; description: string },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })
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

      const response = await testClient.admin.cards[":id"].$put({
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
      const response = await testClient.admin.cards[":id"].$put({
        param: { id: "99999" },
        json: {
          title: "Updated",
          description: "Updated",
          imageKey: null,
          isActive: true,
        },
      })

      expect(response.status).toBe(404)
      const error = (await response.json()) as unknown as { message: string }
      expect(error.message).toBe("Card not found")
    })

    describe("Validation", () => {
      it("should reject invalid card ID (non-numeric)", async () => {
        const response = await testClient.admin.cards[":id"].$put({
          param: { id: "abc" },
          json: {
            title: "Updated",
            description: "Updated",
            imageKey: null,
            isActive: true,
          },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })

      it("should reject empty title in update", async () => {
        const inserted = await db
          .insert(schema.cards)
          .values({
            title: "Original",
            description: "Original",
            imageKey: null,
          })
          .returning()

        const response = await testClient.admin.cards[":id"].$put({
          param: { id: inserted[0].id.toString() },
          json: {
            title: "",
            description: "Updated",
            imageKey: null,
            isActive: true,
          },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })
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

      const response = await testClient.admin.cards[":id"].$delete({
        param: { id: cardId.toString() },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result.message).toBe("Card deleted successfully")

      // Verify card is deleted
      const cards = await db
        .select()
        .from(schema.cards)
        .where(eq(schema.cards.id, cardId))
      expect(cards).toHaveLength(0)
    })

    it("should return 404 for non-existent card", async () => {
      const response = await testClient.admin.cards[":id"].$delete({
        param: { id: "99999" },
      })

      expect(response.status).toBe(404)
      const error = (await response.json()) as { message: string }
      expect(error.message).toBe("Card not found")
    })

    describe("Validation", () => {
      it("should reject invalid card ID (non-numeric)", async () => {
        const response = await testClient.admin.cards[":id"].$delete({
          param: { id: "invalid" },
        })

        expect(response.status).toBe(400)
        const error = (await response.json()) as unknown as { error: unknown }
        expect(error.error).toBeDefined()
      })
    })
  })
})
