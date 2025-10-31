import { describe, it, expect, beforeEach } from "vitest"
import { SELF } from "cloudflare:test"
import { drizzle } from "drizzle-orm/d1"
import * as schema from "../db/schema"

describe("Rooms API", () => {
  let db: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    // Get D1 database instance from test environment
    const env = await SELF.fetch("http://localhost").then(
      (res) => res as unknown as { env: { policy_detective_db: D1Database } },
    )
    db = drizzle(env.env.policy_detective_db, { schema })

    // Clean up tables before each test
    await db.delete(schema.roomCards)
    await db.delete(schema.rooms)
    await db.delete(schema.cards)
  })

  describe("GET /rooms", () => {
    it("should return empty array when no rooms exist", async () => {
      const response = await SELF.fetch("http://localhost/rooms")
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

      const response = await SELF.fetch("http://localhost/rooms")
      expect(response.status).toBe(200)

      const rooms = await response.json()
      expect(rooms).toHaveLength(2)
    })
  })

  describe("POST /rooms", () => {
    beforeEach(async () => {
      // Insert enough active cards (11 minimum)
      const cards = Array.from({ length: 15 }, (_, i) => ({
        title: `Card ${i + 1}`,
        description: `Description ${i + 1}`,
        imageKey: null,
        isActive: true,
      }))
      await db.insert(schema.cards).values(cards)
    })

    it("should create a new public room with 11 random cards", async () => {
      const newRoom = {
        name: "New Public Room",
        isPublic: true,
        maxPlayers: 3,
      }

      const response = await SELF.fetch("http://localhost/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRoom),
      })

      expect(response.status).toBe(201)

      const room = (await response.json()) as {
        id: string
        name: string
        isPublic: boolean
      }
      expect(room.name).toBe(newRoom.name)
      expect(room.isPublic).toBe(true)

      // Verify 11 cards were assigned to the room
      const roomCards = await db
        .select()
        .from(schema.roomCards)
        .where(schema.roomCards.roomId === room.id)
      expect(roomCards).toHaveLength(11)
    })

    it("should create a private room with password", async () => {
      const newRoom = {
        name: "Private Room",
        isPublic: false,
        password: "secret123",
        maxPlayers: 2,
      }

      const response = await SELF.fetch("http://localhost/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRoom),
      })

      expect(response.status).toBe(201)

      const room = (await response.json()) as {
        isPublic: boolean
        password: string | null
      }
      expect(room.isPublic).toBe(false)
      expect(room.password).toBe(newRoom.password)
    })

    it("should return error when less than 11 active cards", async () => {
      // Delete all cards
      await db.delete(schema.cards)

      // Insert only 5 active cards
      const cards = Array.from({ length: 5 }, (_, i) => ({
        title: `Card ${i + 1}`,
        description: `Description ${i + 1}`,
        imageKey: null,
        isActive: true,
      }))
      await db.insert(schema.cards).values(cards)

      const response = await SELF.fetch("http://localhost/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Room",
          isPublic: true,
          maxPlayers: 3,
        }),
      })

      expect(response.status).toBe(400)
      const error = (await response.json()) as { error: string }
      expect(error.error).toContain("11枚未満")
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

      const response = await SELF.fetch(
        `http://localhost/rooms/${roomId}`,
      )
      expect(response.status).toBe(200)

      const room = (await response.json()) as {
        id: string
        name: string
        cards: Array<{ id: number; title: string }>
      }
      expect(room.id).toBe(roomId)
      expect(room.name).toBe("Test Room")
      expect(room.cards).toHaveLength(11)
    })

    it("should return 404 for non-existent room", async () => {
      const response = await SELF.fetch(
        "http://localhost/rooms/non-existent-id",
      )
      expect(response.status).toBe(404)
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

      const response = await SELF.fetch(
        `http://localhost/rooms/${roomId}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName: "Player 1" }),
        },
      )

      expect(response.status).toBe(201)

      const session = (await response.json()) as {
        id: string
        roomId: string
        displayName: string
      }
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

      const response = await SELF.fetch(
        `http://localhost/rooms/${roomId}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: "Player 1",
            password: "secret",
          }),
        },
      )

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

      const response = await SELF.fetch(
        `http://localhost/rooms/${roomId}/join`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            displayName: "Player 1",
            password: "wrong",
          }),
        },
      )

      expect(response.status).toBe(403)
      const error = (await response.json()) as { error: string }
      expect(error.error).toBe("Invalid password")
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

      const response = await SELF.fetch(
        `http://localhost/rooms/${roomId}`,
        {
          method: "DELETE",
        },
      )

      expect(response.status).toBe(200)

      const result = (await response.json()) as { message: string }
      expect(result.message).toBe("Room deleted successfully")
    })

    it("should return 404 for non-existent room", async () => {
      const response = await SELF.fetch(
        "http://localhost/rooms/non-existent-id",
        {
          method: "DELETE",
        },
      )

      expect(response.status).toBe(404)
    })
  })
})
