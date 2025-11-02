import { describe, it, expect, beforeEach } from "vitest"
import { env } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import { eq } from "drizzle-orm"
import * as schema from "../db/schema"
import { testClient } from "../test-helpers"

describe("Rooms API", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    db = drizzle(env.policy_detective_db, { schema })

    // Clean up tables before each test
    await db.delete(schema.roomCards)
    await db.delete(schema.rooms)
    // Note: cards table cleanup is done selectively in tests that need it
  })

  describe("GET /rooms", () => {
    it("should return empty array when no rooms exist", async () => {
      const response = await testClient.rooms.$get()
      expect(response.status).toBe(200)

      const rooms = await response.json()
      expect(Array.isArray(rooms)).toBe(true)
      expect(rooms).toHaveLength(0)
    })

    it("should return all rooms", async () => {
      // Insert test rooms
      await db.insert(schema.rooms).values([
        {
          id: crypto.randomUUID(),
          name: "Test Room 1",
          isPublic: true,
          maxPlayers: 3,
        },
        {
          id: crypto.randomUUID(),
          name: "Test Room 2",
          isPublic: false,
          password: "secret",
          maxPlayers: 2,
        },
      ])

      const response = await testClient.rooms.$get()
      expect(response.status).toBe(200)

      const rooms = await response.json()
      expect(rooms).toHaveLength(2)
    })
  })

  describe("POST /rooms - Validation", () => {
    it("should reject empty room name", async () => {
      const response = await testClient.rooms.$post({
        json: {
          name: "",
          hostPlayerId: crypto.randomUUID(),
          isPublic: true,
          maxPlayers: 3,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject room name exceeding 100 characters", async () => {
      const response = await testClient.rooms.$post({
        json: {
          name: "a".repeat(101),
          hostPlayerId: crypto.randomUUID(),
          isPublic: true,
          maxPlayers: 3,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject maxPlayers less than 1", async () => {
      const response = await testClient.rooms.$post({
        json: {
          name: "Test Room",
          hostPlayerId: crypto.randomUUID(),
          isPublic: true,
          maxPlayers: 0,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject maxPlayers greater than 10", async () => {
      const response = await testClient.rooms.$post({
        json: {
          name: "Test Room",
          hostPlayerId: crypto.randomUUID(),
          isPublic: true,
          maxPlayers: 11,
        },
      })

      expect(response.status).toBe(400)
    })

    it("should reject private room without password", async () => {
      const response = await testClient.rooms.$post({
        json: {
          name: "Test Room",
          hostPlayerId: crypto.randomUUID(),
          isPublic: false,
          maxPlayers: 3,
        },
      })

      expect(response.status).toBe(400)
    })
  })

  describe("POST /rooms", () => {
    // Helper function to setup test cards
    async function setupTestCards(count: number = 15) {
      // Clean up existing cards first
      await db.delete(schema.cards)
      // Insert test cards
      const cards = Array.from({ length: count }, (_, i) => ({
        title: `Card ${i + 1}`,
        description: `Description ${i + 1}`,
        imageKey: null,
        isActive: true,
      }))
      await db.insert(schema.cards).values(cards)
    }

    it("should create a new public room with 11 random cards", async () => {
      await setupTestCards(15)

      const newRoom = {
        name: "New Public Room",
        hostPlayerId: crypto.randomUUID(),
        isPublic: true,
        maxPlayers: 3,
      }

      const response = await testClient.rooms.$post({
        json: newRoom,
      })

      expect(response.status).toBe(201)

      const room = await response.json()
      expect(room.id).toBeDefined()
      expect(room.name).toBe(newRoom.name)
      expect(room.isPublic).toBe(true)

      // Verify 11 cards were assigned to the room
      const roomCards = await db
        .select()
        .from(schema.roomCards)
        .where(eq(schema.roomCards.roomId, room.id))
      expect(roomCards).toHaveLength(11)
    })

    it("should create a private room with password", async () => {
      await setupTestCards(15)

      const newRoom = {
        name: "Private Room",
        hostPlayerId: crypto.randomUUID(),
        isPublic: false,
        password: "secret123",
        maxPlayers: 2,
      }

      const response = await testClient.rooms.$post({
        json: newRoom,
      })

      expect(response.status).toBe(201)

      const room = await response.json()
      expect(room.isPublic).toBe(false)
      expect(room.password).toBe(newRoom.password)
    })

    it("should return error when less than 11 active cards", async () => {
      // Setup with only 5 cards (less than required 11)
      await setupTestCards(5)

      const response = await testClient.rooms.$post({
        json: {
          name: "Test Room",
          hostPlayerId: crypto.randomUUID(),
          isPublic: true,
          maxPlayers: 3,
        },
      })

      expect(response.status).toBe(400)
      const error = (await response.json()) as unknown as { message: string }
      expect(error.message).toContain("11枚未満")
    })
  })

  describe("GET /rooms/:id - Validation", () => {
    it("should reject invalid UUID format", async () => {
      const response = await testClient.rooms[":id"].$get({
        param: { id: "invalid-uuid" },
      })
      expect(response.status).toBe(400)
    })
  })

  describe("GET /rooms/:id", () => {
    it("should return room with cards", async () => {
      // Insert test cards
      const insertedCards = await db
        .insert(schema.cards)
        .values(
          Array.from({ length: 11 }, (_, i) => ({
            title: `Card ${i + 1}`,
            description: `Description ${i + 1}`,
            imageKey: null,
            isActive: true,
          })),
        )
        .returning()

      // Insert test room
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Test Room",
        isPublic: true,
        maxPlayers: 3,
      })

      // Link cards to room
      await db.insert(schema.roomCards).values(
        insertedCards.map((card) => ({
          roomId: roomId,
          cardId: card.id,
        })),
      )

      const response = await testClient.rooms[":id"].$get({
        param: { id: roomId },
      })
      expect(response.status).toBe(200)

      const room = await response.json()
      expect(room.id).toBe(roomId)
      expect(room.name).toBe("Test Room")
      expect(Array.isArray(room.cards)).toBe(true)
      expect(room.cards).toHaveLength(11)
    })

    it("should return 404 for non-existent room", async () => {
      const response = await testClient.rooms[":id"].$get({
        param: { id: "non-existent-id" },
      })
      expect(response.status).toBe(404)
    })
  })

  describe("POST /rooms/:id/join - Validation", () => {
    it("should reject invalid room UUID", async () => {
      const response = await testClient.rooms[":id"].join.$post({
        param: { id: "invalid-uuid" },
        json: { displayName: "Player 1" },
      })
      expect(response.status).toBe(400)
    })

    it("should reject empty display name", async () => {
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Test Room",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].join.$post({
        param: { id: roomId },
        json: { displayName: "" },
      })
      expect(response.status).toBe(400)
    })

    it("should reject display name exceeding 50 characters", async () => {
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Test Room",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].join.$post({
        param: { id: roomId },
        json: { displayName: "a".repeat(51) },
      })
      expect(response.status).toBe(400)
    })
  })

  describe("POST /rooms/:id/join", () => {
    it("should allow joining a public room", async () => {
      // Create a test room
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Public Room",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].join.$post({
        param: { id: roomId },
        json: { displayName: "Player 1" },
      })

      expect(response.status).toBe(201)

      const session = await response.json()
      expect(session.id).toBeDefined()
      expect(session.roomId).toBe(roomId)
      expect(session.displayName).toBe("Player 1")
    })

    it("should allow joining private room with correct password", async () => {
      // Create a private room
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Private Room",
        isPublic: false,
        password: "secret",
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].join.$post({
        param: { id: roomId },
        json: {
          displayName: "Player 1",
          password: "secret",
        },
      })

      expect(response.status).toBe(201)
    })

    it("should reject joining private room with wrong password", async () => {
      // Create a private room
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Private Room",
        isPublic: false,
        password: "secret",
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].join.$post({
        param: { id: roomId },
        json: {
          displayName: "Player 1",
          password: "wrong",
        },
      })

      expect(response.status).toBe(403)
      const error = (await response.json()) as unknown as { message: string }
      expect(error.message).toBe("Invalid password")
    })
  })

  describe("DELETE /rooms/:id - Validation", () => {
    it("should reject invalid UUID format", async () => {
      const response = await testClient.rooms[":id"].$delete({
        param: { id: "invalid-uuid" },
      })
      expect(response.status).toBe(400)
    })
  })

  describe("DELETE /rooms/:id", () => {
    it("should delete an existing room", async () => {
      const roomId = crypto.randomUUID()
      await db.insert(schema.rooms).values({
        id: roomId,
        name: "Room to Delete",
        isPublic: true,
        maxPlayers: 3,
      })

      const response = await testClient.rooms[":id"].$delete({
        param: { id: roomId },
      })

      expect(response.status).toBe(200)

      const result = await response.json()
      expect(result.message).toBe("Room deleted successfully")
    })

    it("should return 404 for non-existent room", async () => {
      const response = await testClient.rooms[":id"].$delete({
        param: { id: "non-existent-id" },
      })

      expect(response.status).toBe(404)
    })
  })
})
